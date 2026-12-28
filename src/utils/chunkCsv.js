// Keep quoted multiline records intact and cap the actual JSON request size.
export function chunkCsv(text, maxRows = 5000, maxBytes = 3500000, inspect) {
  const records = [];
  let fields = [], recordNumber = 0;
  const finish = (end) => {
    const record = text.slice(start, end);
    recordNumber++;
    if (record.trim() && (!inspect || inspect([...fields, field.trim()], records.length === 0, recordNumber))) records.push(record);
    fields = [];
  };
  let start = 0, quoted = false, field = "", closed = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { if (inspect) field += '"'; i++; }
        else { quoted = false; closed = true; }
      } else if (inspect) field += ch;
    } else if (ch === '"') {
      if (field.trim() || closed) throw new Error("Unexpected quote in CSV field");
      field = ""; quoted = true;
    } else if (ch === ",") { if (inspect) fields.push(field.trim()); field = ""; closed = false; }
    else if (ch === "\n" || ch === "\r") {
      finish(i);
      if (ch === "\r" && text[i + 1] === "\n") i++;
      start = i + 1; field = ""; closed = false;
    } else {
      if (closed && ch.trim()) throw new Error("Unexpected text after quoted CSV field");
      field += ch;
    }
  }
  if (quoted) throw new Error("Unclosed quoted CSV field");
  finish(text.length);
  if (records.length < 2) throw new Error("CSV needs a header row and at least one data row");
  const [header, ...rows] = records;
  const encoder = new TextEncoder();
  const size = (s) => encoder.encode(JSON.stringify(s)).length;
  const headerBytes = size(header) + 128;
  let batch = [], bytes = headerBytes;
  const chunks = [];
  for (const row of rows) {
    const rowBytes = size(row) + 2;
    if (headerBytes + rowBytes > maxBytes) throw new Error("A CSV record is too large to upload");
    if (batch.length >= maxRows || bytes + rowBytes > maxBytes) {
      chunks.push([header, ...batch].join("\n")); batch = []; bytes = headerBytes;
    }
    batch.push(row); bytes += rowBytes;
  }
  if (batch.length) chunks.push([header, ...batch].join("\n"));
  return { chunks, rows: rows.length };
}

const supported = new Set([
  "email", "first_name", "last_name", "phone_number", "date_of_birth",
  "country", "region", "city", "timezone", "locale", "utm_source", "utm_medium",
  "utm_campaign", "postal_code", "latitude", "longitude",
]);

// Group only the labels supplied by the file. Never derive a map point from a city.
function citySummary(seen) {
  const places = new Map();
  let labeled = 0, conflicts = 0;
  for (const { place } of seen.values()) {
    if (place === null) { conflicts++; continue; }
    if (!place) continue;
    labeled++;
    const entry = places.get(place.key);
    if (entry) entry.count++;
    else places.set(place.key, { label: place.label, count: 1 });
  }
  const top = [...places.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'en')).slice(0, 3);
  return { total: seen.size, labeled, conflicts, top };
}

// Preview and upload use the same logical records. Never infer consent from a file.
export function prepareCsv(text, maxRows = 5000) {
  if (!text.trim()) return null;
  const seen = new Map();
  let cityColumns;
  let emailIndex = -1, invalid = 0, duplicates = 0, ignored = [], columns = 0;
  const invalidRows = [], duplicateRows = [], restrictionRows = [], restrictedPairs = [];
  let restricted = 0, restrictionColumns = [];
  // These hints never authorize a send or change the CSV payload.
  const negativeStatus = new Set(["unsubscribed", "optedout", "suppressed", "bounced", "complained", "blocked"]);
  const flag = (value) => (value ?? "").trim().toLowerCase().replace(/[ _-]/g, "");
  try {
    const result = chunkCsv(text, maxRows, undefined, (fields, header, record) => {
      if (!fields.some(Boolean)) return false;
      if (header) {
        const keys = fields.map(h => h.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, ""));
        emailIndex = keys.indexOf("email");
        if (emailIndex < 0 || keys.lastIndexOf("email") !== emailIndex)
          throw new Error("Use exactly one column named email in the first row.");
        if (new Set(keys).size !== keys.length)
          throw new Error("Two columns have the same name. Rename one before importing.");
        columns = keys.length;
        if (keys.includes("city")) cityColumns = ["city", "region", "country"].map(key => keys.indexOf(key));
        restrictionColumns = keys.flatMap((key, index) => {
          const name = flag(key);
          if (["status", "subscriptionstatus", "emailstatus", "marketingstatus"].includes(name))
            return [{ index, matches: value => negativeStatus.has(value) }];
          if (name === "consentemailmarketing")
            return [{ index, matches: value => ["false", "no", "0"].includes(value) }];
          if (["unsubscribed", "suppressed", "optedout"].includes(name))
            return [{ index, matches: value => ["true", "yes", "1"].includes(value) }];
          return [];
        });
        ignored = fields.filter((_, i) => !supported.has(keys[i])).map(h => h || "(unnamed)");
        return true;
      }
      if (fields.length > columns) throw new Error("Extra fields in record " + record + ". Check the commas and column names.");
      const email = fields[emailIndex]?.toLowerCase().trim();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        invalid++;
        if (invalidRows.length < 5) invalidRows.push(record);
        return false;
      }
      const limited = restrictionColumns.some(({index, matches}) => matches(flag(fields[index])));
      if (limited) {
        restricted++;
        if (restrictionRows.length < 3) restrictionRows.push(record);
      }
      const prior = seen.get(email);
      if (prior) {
        duplicates++;
        if (duplicateRows.length < 3) duplicateRows.push([prior.first, record]);
        if (!prior.flagged && limited !== prior.limited && restrictedPairs.length < 3) {
          restrictedPairs.push([prior.first, record]);
          prior.flagged = true;
        }
      } else seen.set(email, { first: record, limited, flagged: false });
      if (cityColumns) {
        const parts = cityColumns.map(index => (fields[index] || "").replace(/\s+/g, " ").trim());
        // Avoid displaying contact addresses accidentally mapped into a place column.
        if (parts[0] && parts.every(value => value.length <= 100 && !value.includes("@"))) {
          const contact = seen.get(email);
          const key = JSON.stringify(parts).toLowerCase();
          if (contact.place === undefined) contact.place = { key, label: parts.filter(Boolean).join(", ") };
          else if (contact.place?.key !== key) contact.place = null;
        }
      }
      return true;
    });
    return { ...result, cities: cityColumns ? citySummary(seen) : null, unique: seen.size, invalid, invalidRows, duplicates, duplicateRows, restricted, restrictionRows, restrictedPairs, ignored };
  } catch (error) {
    return { error: invalid && !seen.size && error.message.startsWith("CSV needs")
      ? "No valid email addresses found. Check the email column." : error.message };
  }
}
