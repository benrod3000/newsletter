import { MAX_BYTES, parseCsv, detectColumns, analyzeAudience, discoveryReport } from './audience-discovery-core.js'
const el=id=>document.getElementById(id)
const fields=[['email','Email (required)'],['status','Subscription status'],['city','City'],['region','State / region'],['country','Country'],['lat','Latitude'],['lng','Longitude'],['source','Coordinate source']]
let parsed=null,report=null,version=0
function showError(message){el('error').textContent=message;el('error').hidden=false;el('error').scrollIntoView({block:'center'})}
function hideError(){el('error').hidden=true;el('error').textContent=''}
function resetResults(){report=null;el('results').hidden=true;el('cleanup').hidden=true;for(const id of ['metrics','statuses','markets','steps','row-examples'])el(id).replaceChildren();for(const id of ['summary','results-title','report-type','takeaway'])el(id).textContent=''}
function clear(){version++;parsed=null;resetResults();el('mapping').hidden=true;el('fields').replaceChildren();el('csv-file').value='';el('status').textContent='';hideError()}
function load(text){
  parsed=parseCsv(text)
  const mapping=detectColumns(parsed.headers)
  el('fields').replaceChildren()
  for(const [key,label] of fields){
    const wrap=document.createElement('label');wrap.textContent=label
    const select=document.createElement('select');select.id='map-'+key
    const none=document.createElement('option');none.value='-1';none.textContent='Not selected';select.append(none)
    parsed.headers.forEach((h,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=(i+1)+'. '+(h.trim().slice(0,80)||'(blank header)');select.append(o)})
    select.value=String(mapping[key]);wrap.append(select);el('fields').append(wrap)
  }
  el('mapping').hidden=false
  el('status').textContent=parsed.rows.length.toLocaleString()+' nonempty data rows read locally.'
}
el('csv-file').addEventListener('change',async event=>{
  const file=event.target.files?.[0];clear();if(!file)return
  const token=version
  if(file.size>MAX_BYTES){showError('Choose a UTF-8 CSV no larger than 5 MB.');return}
  el('status').textContent='Reading locally…'
  try{
    const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
    if(token!==version)return
    load(text)
  }catch(error){if(token===version){parsed=null;el('status').textContent='';showError(error instanceof Error&&error.message.startsWith('CSV')?error.message:'Could not read a valid UTF-8 CSV. Check the format and try again.')}}
})
el('sample').addEventListener('click',()=>{
  clear()
  const cities=[['Los Angeles','CA','US','34.0522','-118.2437'],['Los Angeles','CA','US','34.0522','-118.2437'],['San Diego','CA','US','32.7157','-117.1611'],['Denver','CO','US','39.7392','-104.9903']]
  const rows=Array.from({length:200},(_,i)=>{const [city,region,country,lat,lng]=cities[i%4];return ['contact'+(i+1)+'@example.com',i%10===0?'pending':i%10===1?'unsubscribed':'subscribed',i<180?city:'',i<180?region:'',i<180?country:'',i<160?lat:'',i<160?lng:'',i<120?'ip_estimate':''].join(',')})
  load(['email,status,city,state,country,latitude,longitude,coordinate_source',...rows,rows[0],',pending,,,,,,','not-an-email,active,,,,,,'].join('\n'))
  analyze(true)
})
function node(tag,content,className){const n=document.createElement(tag);if(content!==undefined)n.textContent=String(content);if(className)n.className=className;return n}
function metric(label,value,detail,denominator){
  const card=node('div',undefined,'metric');card.append(node('small',label),node('strong',value.toLocaleString()),node('small',detail))
  if(denominator>0){const p=node('progress');p.max=denominator;p.value=value;p.setAttribute('aria-label',label);card.append(p)}
  el('metrics').append(card)
}
function stat(parent,label,n,total){
  const row=node('div',undefined,'stat');row.append(node('span',label),node('strong',n.toLocaleString()))
  if(total>0){const p=node('progress');p.max=total;p.value=n;p.setAttribute('aria-label',label);row.append(p)}
  el(parent).append(row)
}
function showExamples(r){
  const refs=r.examples
  const pairs=rows=>rows.map(([a,b])=>a+' and '+b).join(', ')
  function add(label,detail){
    const li=node('li')
    li.append(node('strong',label+' '),document.createTextNode(detail))
    el('row-examples').append(li)
    el('cleanup').hidden=false
  }
  if(r.restrictedConflicts) add('Keep restrictions in place.',
    'Compare rows '+pairs(refs.restricted)+'. Each pair includes an opt-out, suppression or bounce. Don’t keep only the subscribed copy.')
  if(r.statuses.conflict>r.restrictedConflicts) add('Check conflicting status labels.',
    'Compare rows '+pairs(refs.conflicts)+'. Verify permission against the original signup records.')
  if(refs.duplicates.length) add('Repeated email addresses.',
    'Compare rows '+pairs(refs.duplicates)+'. Each pair counts as one address.')
  if(refs.missing.length) add('Missing email.', 'Check row numbers '+refs.missing.join(', ')+'.')
  if(refs.invalid.length) add('Invalid email format.', 'Check row numbers '+refs.invalid.join(', ')+'.')
}
function render(r,sample){
  showExamples(r)
  el('report-type').textContent=sample?'FICTIONAL SAMPLE · LOS ANGELES':'YOUR PRIVATE CSV REPORT'
  const top=r.markets[0]
  const tied=top && r.markets[1]?.count===top.count
  el('results-title').textContent=top
    ? top.label+' appears on '+top.count.toLocaleString()+' of '+r.total.toLocaleString()+' distinct addresses'
    : r.total ? 'No city group to display yet' : 'No usable email addresses found'
  el('takeaway').textContent=top
    ? (tied?'This city shares the top spot. ':'This is the most common city label. ')+
      'Use it to decide where to look first. A city label alone can’t tell you who lives near a venue or who wants an email.'
    : r.total ? 'Check that you matched a City column. A city needs at least three distinct addresses to appear.'
      : 'Check your email column and try the file again.'

  el('summary').textContent=r.rows.toLocaleString()+' data rows → '+r.total.toLocaleString()+' distinct email-shaped addresses. Counts describe this file, not a verified subscriber list.'
  metric('Distinct email-shaped addresses',r.total,'Syntax only; not mailbox validation.',r.rows)
  metric('Duplicate valid-email rows',r.duplicates,'Repeated addresses counted once.',r.rows)
  metric('Missing or malformed email',r.missingEmail+r.invalid,'Rows excluded from address-level analysis.',r.rows)
  metric('City labels on file',r.cityCoverage,'Supplied locality labels.',r.total)
  metric('Usable coordinate pairs',r.located,'Valid numeric ranges, not verified accuracy.',r.total)
  metric('Recognized location-source labels',r.knownSource,'Supplied IP or browser labels, not authenticated evidence.',r.total)
  for(const [label,key] of [['Positive status','positive'],['Opt-out / suppression / bounce','negative'],['Pending','pending'],['Unknown','unknown'],['Conflicting duplicate status','conflict']])stat('statuses',label,r.statuses[key],r.total)
  if(!r.markets.length)el('markets').append(node('p','No locality group has at least three distinct addresses, or no city column was selected.'))
  for(const m of r.markets)stat('markets',m.label,m.count,r.total)
  const steps=[]
  if(r.missingEmail+r.invalid)steps.push('Correct missing or malformed addresses in your original CSV, then run the check again.')
  if(r.statuses.unknown+r.statuses.conflict+r.statuses.pending)steps.push('Review permission and confirmation evidence separately; do not infer marketing consent.')
  if(r.statuses.negative || r.restrictedConflicts)steps.push('Preserve opt-out, suppression and bounce restrictions.')
  if(r.located<r.total)steps.push((r.total-r.located).toLocaleString()+' of '+r.total.toLocaleString()+
    ' distinct addresses lack a usable coordinate pair. Check both latitude and longitude columns before planning a radius. City names alone won’t place contacts on a map.')
  steps.push('Validate your data independently before sending. Geographic labels do not verify a home address.')
  for(const s of steps)el('steps').append(node('li',s))
  el('results').hidden=false
}
function analyze(sample){
  resetResults();hideError();if(!parsed)return
  try{
    const mapping=Object.fromEntries(fields.map(([key])=>[key,Number(el('map-'+key).value)]))
    const used=Object.values(mapping).filter(v=>v>=0)
    if(new Set(used).size!==used.length)throw new Error('Choose a different column for each selected field.')
    report=analyzeAudience(parsed,mapping);render(report,sample)
    // Retain only aggregates after analysis; reselect the file to change mapping.
    parsed=null;el('fields').replaceChildren();el('mapping').hidden=true
    el('status').textContent=sample?'Fictional sample ready. Choose a CSV to see your own report.':'Analysis complete. Choose the file again to change column mapping.'
    el('results-title').focus()
    el('results-title').scrollIntoView({block:'center'})
  }catch(error){showError(error instanceof Error?error.message:'Analysis failed.')}
}
el('analyze').addEventListener('click',()=>analyze(false))
for(const id of ['clear','clear-results'])el(id).addEventListener('click',()=>{clear();el('csv-file').focus()})
el('download').addEventListener('click',()=>{
  if(!report)return
  const url=URL.createObjectURL(new Blob([discoveryReport(report)],{type:'text/plain;charset=utf-8'}))
  const link=node('a');link.href=url;link.download='veloce-audience-discovery.txt';document.body.append(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
})
window.addEventListener('pagehide',clear)
