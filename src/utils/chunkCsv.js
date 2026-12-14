// Keep quoted multiline records intact and cap the actual JSON request size.
export function chunkCsv(text, maxRows = 5000, maxBytes = 3500000) {
  const records = [];
  let start = 0, quoted = false, field = "", closed = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') i++;
        else { quoted = false; closed = true; }
      }
    } else if (ch === '"') {
      if (field.trim() || closed) throw new Error("Unexpected quote in CSV field");
      quoted = true;
    } else if (ch === ",") { field = ""; closed = false; }
    else if (ch === "\n" || ch === "\r") {
      const record = text.slice(start, i);
      if (record.trim()) records.push(record);
      if (ch === "\r" && text[i + 1] === "\n") i++;
      start = i + 1; field = ""; closed = false;
    } else {
      if (closed && ch.trim()) throw new Error("Unexpected text after quoted CSV field");
      field += ch;
    }
  }
  if (quoted) throw new Error("Unclosed quoted CSV field");
  if (text.slice(start).trim()) records.push(text.slice(start));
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
