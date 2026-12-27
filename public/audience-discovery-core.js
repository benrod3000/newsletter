// Independent local analysis: no DOM, network, storage, or app SDK imports.
export const MAX_BYTES = 5 * 1024 * 1024
export const MAX_ROWS = 50000
const MAX_COLUMNS = 128
const MAX_FIELD = 16384

export function parseCsv(text) {
  if (typeof text !== 'string' || text.length > MAX_BYTES) throw new Error('Choose a UTF-8 CSV no larger than 5 MB.')
  text = text.replace(/^\uFEFF/, '')
  const rows = [], rowNumbers = []
  let recordNumber = 0
  let row = [], field = '', quoted = false, closed = false
  function pushField() {
    row.push(field)
    if (row.length > MAX_COLUMNS) throw new Error('CSV exceeds 128 columns.')
    field = ''; closed = false
  }
  function pushRow() {
    pushField()
    // Count CSV records, including blank rows. Embedded newlines stay in their field.
    recordNumber++
    if (row.some(v => v.trim() !== '')) {
      rows.push(row)
      rowNumbers.push(recordNumber)
    }
    if (rows.length > MAX_ROWS + 1) throw new Error('CSV exceeds 50,000 data rows.')
    row = []
  }
  for (let i=0;i<text.length;i++) {
    const ch=text[i]
    if (ch === '\0') throw new Error('Choose a UTF-8 text CSV.')
    if (quoted) {
      if (ch === '"') {
        if (text[i+1] === '"') { field+='"'; i++ }
        else { quoted=false; closed=true }
      } else field+=ch
    } else if (ch === ',') pushField()
    else if (ch === '\n' || ch === '\r') {
      pushRow()
      if (ch === '\r' && text[i+1] === '\n') i++
    } else if (ch === '"') {
      if (field.length || closed) throw new Error('Malformed CSV quoting.')
      quoted=true
    } else if (closed) {
      if (ch !== ' ' && ch !== '\t') throw new Error('Unexpected text after a quoted field.')
    } else field+=ch
    if (field.length > MAX_FIELD) throw new Error('CSV contains a field larger than 16,384 characters.')
  }
  if (quoted) throw new Error('CSV contains an unclosed quoted field.')
  if (field.length || row.length || closed) pushRow()
  if (rows.length < 2) throw new Error('CSV needs a header and at least one nonempty data row.')
  const [headers,...data]=rows
  if (data.some(row=>row.length!==headers.length)) throw new Error('CSV rows have different column counts. Check the delimiter and quoting.')
  return { headers, rows:data, rowNumbers:rowNumbers.slice(1) }
}
const normalize = s => s.trim().toLowerCase().replace(/[^a-z0-9]+/g,'')
const aliases = {
  email:['email','emailaddress','subscriberemail','contactemail'],
  status:['status','subscriptionstatus','emailstatus','marketingstatus'],
  city:['city','town','locality'],
  region:['region','state','province','stateprovince'],
  country:['country','countrycode','countryname'],
  lat:['latitude','lat'], lng:['longitude','lon','lng'],
  source:['coordinatesource','locationsource'],
}
export function detectColumns(headers) {
  const names=headers.map(normalize)
  const mapping={}
  for(const [key,values] of Object.entries(aliases)) {
    const indices=names.map((name,i)=>values.includes(name)?i:-1).filter(i=>i>=0)
    mapping[key]=indices.length===1?indices[0]:-1
  }
  return mapping
}
function emailShape(value) {
  return value.length<=254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}
function coordinate(value, limit) {
  const s=value.trim()
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)) return null
  const n=Number(s)
  return Number.isFinite(n)&&Math.abs(n)<=limit?n:null
}
function marketValue(s) {
  const v=s.trim().replace(/\s+/g,' ')
  // Only plausible locality labels. Do not render arbitrary contact fields.
  return v.length<=70 && /^[\p{L}\p{M}\p{N} .,'’()/-]+$/u.test(v) && /\p{L}/u.test(v)?v:''
}
function statusLabel(s) {
  const v=normalize(s)
  if (['subscribed','confirmed','active','optedin','eligible'].includes(v)) return 'positive'
  if (['unsubscribed','optedout','suppressed','bounced','complained','blocked'].includes(v)) return 'negative'
  if (['pending','unconfirmed','notconfirmed'].includes(v)) return 'pending'
  return 'unknown'
}
export function analyzeAudience(parsed, mapping=detectColumns(parsed.headers)) {
  if (!Number.isInteger(mapping.email)||mapping.email<0||mapping.email>=parsed.headers.length) throw new Error('Select an email column to analyze this file.')
  const get=(row,key)=>Number.isInteger(mapping[key])&&mapping[key]>=0?(row[mapping[key]]??'').trim():''
  const contacts=new Map()
  let invalid=0, missingEmail=0, duplicates=0
  const examples={missing:[],invalid:[],duplicates:[],conflicts:[],restricted:[]}
  const remember=(group,value)=>{if(group.length<3)group.push(value)}
  for(const [index,row] of parsed.rows.entries()) {
    const number=parsed.rowNumbers?.[index] ?? index+2
    const email=get(row,'email').toLowerCase()
    if (!email) {missingEmail++;remember(examples.missing,number);continue}
    if (!emailShape(email)) {invalid++;remember(examples.invalid,number);continue}
    const lat=coordinate(get(row,'lat'),90),lng=coordinate(get(row,'lng'),180)
    const located=lat!==null&&lng!==null
    const source=get(row,'source').toLowerCase()
    const city=marketValue(get(row,'city')),region=marketValue(get(row,'region')),country=marketValue(get(row,'country'))
    const label=city?[city,region,country].filter(Boolean).join(', '):''
    const status=statusLabel(get(row,'status'))
    const evidence={first:number,negativeRow:status==='negative'?number:null,otherRow:status!=='negative'?number:null,status,located,point:located?lat+','+lng:'',source,market:label}
    if (!contacts.has(email)) contacts.set(email,evidence)
    else {
      duplicates++
      const old=contacts.get(email)
      // Duplicate records must not inflate counts or imply permission. Conflicting
      // status or location evidence becomes ambiguous, not a chosen winner.
      remember(examples.duplicates,[old.first,number])
      if(old.status!=='conflict' && old.status!==status) old.conflictRow=number
      old.negativeRow ??= evidence.negativeRow
      old.otherRow ??= evidence.otherRow
      old.status=old.status===status?status:'conflict'
      if (old.point!==evidence.point) {old.located=false;old.point='';old.source=''}
      else if(old.source!==source) old.source=''
      if(old.market.toLowerCase()!==label.toLowerCase()) old.market=''
    }
  }
  const total=contacts.size
  const statuses={positive:0,negative:0,pending:0,unknown:0,conflict:0}
  let located=0,knownSource=0,cityCoverage=0,restrictedConflicts=0
  const markets=new Map()
  for(const record of contacts.values()) {
    statuses[record.status]++
    if(record.status==='conflict' && record.negativeRow!==null){
      restrictedConflicts++
      remember(examples.restricted,[record.negativeRow,record.otherRow])
    } else if(record.status==='conflict') remember(examples.conflicts,[record.first,record.conflictRow])
    if(record.located){located++;if(['ip_estimate','browser_reported'].includes(record.source))knownSource++}
    if(record.market){
      cityCoverage++
      const key=record.market.toLowerCase()
      const old=markets.get(key)
      markets.set(key,{label:old?.label??record.market,count:(old?.count??0)+1})
    }
  }
  // No raw contacts, emails, coordinates or source rows leave this function.
  return {rows:parsed.rows.length,examples,restrictedConflicts,total,missingEmail,invalid,duplicates,located,knownSource,cityCoverage,statuses,
    markets:[...markets.values()].filter(m=>m.count>=3).sort((a,b)=>b.count-a.count||a.label.localeCompare(b.label)).slice(0,8)}
}
export function discoveryReport(r) {
  // Deliberately omit user-provided locality labels as well as identifiers.
  return ['VELOCE | PRIVATE AUDIENCE DISCOVERY','Local CSV analysis — not verified consent or deliverability','',
    'Data rows: '+r.rows,'Unique email-shaped addresses: '+r.total,'Duplicate valid-email rows: '+r.duplicates,
    'Missing email: '+r.missingEmail,'Malformed email: '+r.invalid,'Usable coordinate pairs: '+r.located,
    'Recognized coordinate source labels: '+r.knownSource,'City labels on file: '+r.cityCoverage,
    'Positive status labels: '+r.statuses.positive,'Opt-out / suppression / bounce labels: '+r.statuses.negative,
    'Pending labels: '+r.statuses.pending,'Unknown status labels: '+r.statuses.unknown,'Conflicting duplicate status labels: '+r.statuses.conflict,
    'Conflicts including a restriction: '+r.restrictedConflicts,
    '', 'Review consent records independently before sending. No validation, geocoding, or external enrichment performed.',
    'This report contains aggregate counts only. No email addresses or locality values.'].join('\n')
}
