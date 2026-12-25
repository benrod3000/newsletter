// Keep quoted multiline records intact and cap the actual JSON request size.
export function chunkCsv(text, maxRows = 5000, maxBytes = 3500000, inspect) {
  const records = [];
  let fields = [];
  const finish = (end) => {
    const record = text.slice(start, end);
    if (record.trim() && (!inspect || inspect([...fields, field.trim()], records.length === 0))) records.push(record);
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

// Preview and upload use the same logical records. Never infer consent from a file.
export function prepareCsv(text, maxRows = 5000) {
  if (!text.trim()) return null;
  const seen = new Set();
  let emailIndex = -1, invalid = 0, duplicates = 0, ignored = [], columns = 0;
  const invalidRows = [];
  let record = 0;
  try {
    const result = chunkCsv(text, maxRows, undefined, (fields, header) => {
      if (!fields.some(Boolean)) return false;
      record++;
      if (header) {
        const keys = fields.map(h => h.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, ""));
        emailIndex = keys.indexOf("email");
        if (emailIndex < 0 || keys.lastIndexOf("email") !== emailIndex)
          throw new Error("Use exactly one column named email in the first row.");
        if (new Set(keys).size !== keys.length)
          throw new Error("Two columns have the same name. Rename one before importing.");
        columns = keys.length;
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
      if (seen.has(email)) duplicates++;
      seen.add(email);
      return true;
    });
    return { ...result, unique: seen.size, invalid, invalidRows, duplicates, ignored };
  } catch (error) {
    return { error: invalid && !seen.size && error.message.startsWith("CSV needs")
      ? "No valid email addresses found. Check the email column." : error.message };
  }
}
