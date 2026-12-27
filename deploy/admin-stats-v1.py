from pathlib import Path
import tempfile,subprocess,shutil,os,sys
js=r"""const cmCols=[
 ["name","Σημείο","Πατήστε μια γραμμή για να δείτε το σημείο"],
 ["view","Προβ.","Προβολές σημείου"],["nav","Πλοηγ.","Ενάρξεις πλοήγησης"],
 ["gps","GPS","Αυτόματες αφίξεις, μαζί με τις παλιές χωρίς ένδειξη τρόπου"],
 ["manual","Χειρ.","Ο χρήστης πάτησε «Έφτασα»"],["arrive","Αφίξεις","GPS και χειροκίνητες μαζί"],
 ["rate","%","Αφίξεις προς ενάρξεις πλοήγησης στην ίδια περίοδο"],["link","QR","Από QR ή σύνδεσμο"]
];
function cmSummary(rows,name){
 const places=new Map(),total={name:"Σύνολο"};
 for(const r of rows){
   if(!places.has(r.place_id)) places.set(r.place_id,{id:r.place_id,name:name(r.place_id)});
   for(const o of [total,places.get(r.place_id)]){
     const key=r.kind==="arrive"?(r.mode==="manual"?"manual":"gps"):r.kind;
     if(["gps","manual","view","nav","link"].includes(key))o[key]=(o[key]||0)+Number(r.n);
   }
 }
 const list=[...places.values()];
 for(const o of [...list,total]){
   for(const k of ["gps","manual","view","nav","link"])o[k]??=0;
   o.arrive=o.gps+o.manual;o.rate=o.nav?100*o.arrive/o.nav:null;
 }
 return {list,total};
}
const cmRate=x=>x==null?"—":x.toLocaleString("el-GR",{maximumFractionDigits:1})+"%";
function cmReport(v,name){
 const {list,total}=cmSummary(v.rows.filter(r=>!v.place||r.place_id===v.place),name);
 const key=v.sortKey||"view",dir=v.sortDir||-1;
 list.sort((a,b)=>a[key]==null&&b[key]!=null?1:b[key]==null&&a[key]!=null?-1:
 (key==="name"?a.name.localeCompare(b.name,"el",{numeric:true}):a[key]-b[key])*dir||a.name.localeCompare(b.name,"el",{numeric:true}));
 return {list,total,key,dir};
}
function cmChart(series){
 const max=Math.max(1,...series.flatMap(x=>[x.v,x.n,x.a]));
 const bars=series.map(x=>{
 const label=x.k+" · Προβολές "+x.v+" · Πλοηγήσεις "+x.n+" · Αφίξεις "+x.a;
 return '<div tabindex="0" title="'+label+'" aria-label="'+label+'" style="flex:1;min-width:0;display:flex;align-items:end;height:124px;position:relative">'+
 [x.v,x.n,x.a].map((n,i)=>'<i style="flex:1;background:'+["#0f3d5e","#e98016","#22834a"][i]+';height:'+(n?Math.max(2,120*n/max):0)+'px"></i>').join("")+'</div>';
 }).join("");
 return '<div style="display:flex;gap:2px;border-bottom:1px solid #ccc">'+bars+'</div><div style="display:flex;font-size:10px">'+series.map((x,i)=>'<span style="flex:1;min-width:0">'+(i%(series.length>14?5:1)===0?esc(x.l):"")+'</span>').join("")+'</div><div class="legend"><span><i style="background:#0f3d5e"></i>Προβολές</span><span><i style="background:#e98016"></i>Πλοηγήσεις</span><span><i style="background:#22834a"></i>Αφίξεις</span></div>';
}
function cmTable(v,name){
 const {list,total:t,key,dir}=cmReport(v,name);
 const row=o=>'<tr '+(o===t?'style="font-weight:bold;background:#e6f4ee"':'data-pl="'+esc(o.id)+'"')+'>'+cmCols.map(([k,,tip],i)=>'<td title="'+tip+'" style="padding:8px 6px;'+(i?'text-align:right;':'position:sticky;left:0;background:#f3f8fa;min-width:105px;max-width:145px;white-space:normal;overflow-wrap:anywhere;')+'">'+(k==="rate"?cmRate(o[k]):esc(String(o[k])))+'</td>').join("")+'</tr>';
 return '<div style="background:#e6f4ee;color:#164b36;padding:10px;border-radius:8px;font-size:14px"><b>'+t.arrive+' αφίξεις · '+cmRate(t.rate)+'</b><br>GPS '+t.gps+' · Χειροκίνητες '+t.manual+' · Πλοηγήσεις '+t.nav+'</div><p class="small-note">Σύρετε οριζόντια για όλες τις στήλες. Πατήστε τίτλο για ταξινόμηση.</p><div id="cmScroll" style="overflow:auto;max-width:100%"><table class="stbl" style="width:max-content;min-width:100%;table-layout:auto"><thead><tr>'+cmCols.map(([k,l,tip],i)=>'<th title="'+tip+'" style="padding:4px;'+(i?'':'position:sticky;left:0;background:white;')+'"><button type="button" style="font:inherit;font-weight:bold;background:transparent;border:0;color:#174965;cursor:pointer;padding:5px 1px" data-cmsort="'+k+'">'+l+(key===k?(dir===1?" ↑":" ↓"):"")+'</button></th>').join("")+'</tr></thead><tbody>'+list.map(row).join("")+row(t)+'</tbody></table></div><p class="small-note">% = αφίξεις / ενάρξεις στην περίοδο. Δεν αντιστοιχίζονται μεμονωμένες διαδρομές. Χωρίς ενάρξεις εμφανίζεται —. Οι παλιές αφίξεις περιλαμβάνονται στο GPS.</p><button class="btn" data-act="xlsx">↓ Excel (.xlsx)</button>';
}
function cmWorkbook(rows){
 const enc=new TextEncoder(),parts=[],central=[];let offset=0;
 const num=(v,n=4)=>Array.from({length:n},(_,i)=>(v>>>(8*i))&255),short=v=>num(v,2);
 function add(path,text){
   const b=enc.encode(text),p=enc.encode(path);let crc=-1;
   for(const x of b){crc^=x;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
   const h=[...short(20),0,0,0,0,0,0,33,0,...num(~crc),...num(b.length),...num(b.length),...short(p.length),0,0];
   const header=new Uint8Array([80,75,3,4,...h,...p]);parts.push(header,b);
   central.push(new Uint8Array([80,75,1,2,20,0,...h,...new Array(10).fill(0),...num(offset),...p]));offset+=header.length+b.length;
 }
 const ns="http://schemas.openxmlformats.org/",rel=ns+"officeDocument/2006/relationships";
 const links=(type,target)=>'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+type+'" Target="'+target+'"/></Relationships>';
 add("[Content_Types].xml",'<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
 add("_rels/.rels",links("officeDocument","xl/workbook.xml"));
 add("xl/_rels/workbook.xml.rels",links("worksheet","worksheets/sheet1.xml"));
 const sheet=ns+"spreadsheetml/2006/main";
 add("xl/workbook.xml",'<workbook xmlns="'+sheet+'" xmlns:r="'+rel+'"><sheets><sheet name="CampusMap" sheetId="1" r:id="rId1"/></sheets></workbook>');
 const xml=x=>String(x).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[c]);
 add("xl/worksheets/sheet1.xml",'<worksheet xmlns="'+sheet+'"><cols><col min="1" max="1" width="46" customWidth="1"/><col min="2" max="8" width="19" customWidth="1"/></cols><sheetData>'+rows.map(r=>'<row>'+r.map(x=>typeof x==="number"?'<c><v>'+x+'</v></c>':'<c t="inlineStr"><is><t>'+xml(x??"—")+'</t></is></c>').join("")+'</row>').join("")+'</sheetData></worksheet>');
 return new Blob([...parts,...central,new Uint8Array([80,75,5,6,0,0,0,0,...short(central.length),...short(central.length),...num(central.reduce((a,b)=>a+b.length,0)),...num(offset),0,0])],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}
function cmExport(v){
 const {list,total}=cmReport(v,id=>data.places.find(p=>p.id===id)?.name||id);
 const rows=[["Σημείο","Προβολές","Πλοηγήσεις","GPS","Χειροκίνητες","Αφίξεις","Αφίξεις (%)","QR / σύνδεσμος"],...[...list,total].map(o=>cmCols.map(([k])=>k==="rate"&&o.rate!=null?+o.rate.toFixed(2):o[k]))];
 rows.push(["Περίοδος",v.from,v.to],["GPS μαζί με παλιές αφίξεις"]);
 const a=document.createElement("a");a.href=URL.createObjectURL(cmWorkbook(rows));a.download="CampusMap-"+v.from+"-"+v.to+".xlsx";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
"""
test=sys.argv[1:]==['--test']
file=Path('admin.html' if test else '/var/www/campusmap/admin.html')
s=file.read_text()
def replace(a,b):
 global s
 if s.count(a)!=1:sys.exit('Stopped, unexpected admin version: '+a[:60])
 s=s.replace(a,b)
if 'function cmWorkbook(' in s:sys.exit('Already installed')
if 'function sb(' not in s or 'rpc/${fn}' not in s:
 sys.exit('Different stats API. No changes. Run: grep -A14 "function loadStats" /var/www/campusmap/admin.html')
replace('function renderStats() {',js+'\nfunction renderStats() {')
start=s.index('async function loadStats() {')
end=s.index('catch (e)',start)
s=s[:start]+'''async function loadStats() {
  const request=stv, seq=request.seq=(request.seq||0)+1;
  request.rows=null;request.error=null;render();
  const {from,to}=statsRange(request.period);
  request.from=ymd(from);request.to=ymd(to);
  try {
    const result=await sb("rpc/campus_arrival_report_v1",{method:"POST",body:JSON.stringify({p_from:request.from,p_to:request.to,p_month:request.period==="12m"})});
    if(stv!==request||seq!==request.seq)return;
    if(!Array.isArray(result))throw new Error("Μη αναμενόμενα δεδομένα στατιστικών");
    request.rows=result;
  }
  '''+s[end:]
replace('catch (e) {\n    if (e.message === "login") { stv = null;', 'catch (e) {\n    if(stv!==request||seq!==request.seq)return;\n    if (e.message === "login") { stv = null;')
start=s.index('const series = keys.map',s.index('function renderStats()'))
end=s.index('body = `<div class="tiles">',start)
s=s[:start]+'''const series=keys.map(([k,l])=>({k,l,v:per(k,"view"),n:per(k,"nav"),a:per(k,"arrive")}));
    const chart=cmChart(series),table=cmTable(v,name);
    '''+s[end:]
replace('function statsClick(e) {','''function statsClick(e) {
  const sort=e.target.closest("[data-cmsort]");
  if(sort){
    const x=$("#cmScroll").scrollLeft,y=$("#sheet").scrollTop,k=sort.dataset.cmsort;
    stv.sortDir=(stv.sortKey||"view")===k?-(stv.sortDir||-1):(k==="name"?1:-1);
    stv.sortKey=k;renderStats();$("#cmScroll").scrollLeft=x;$("#sheet").scrollTop=y;return;
  }
  if(e.target.closest('[data-act="xlsx"]'))return cmExport(stv);''')
s=s.replace('«Αφίξεις» = όσοι έφτασαν με την πλοήγηση.', '«Αφίξεις» = συμβάντα GPS ή επιβεβαίωσης χρήστη.')
s=s.replace('...(stv.rows || []).map(r =>','...(stv.rows || []).filter(r=>!stv.place||r.place_id===stv.place).map(r =>')
if test:Path('out.html').write_text(s);sys.exit()
sql="""BEGIN;
SET LOCAL lock_timeout='5s';
CREATE FUNCTION public.campus_arrival_report_v1(p_from date,p_to date,p_month boolean)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=pg_catalog AS $fn$
BEGIN
 IF public.is_route_admin() IS NOT TRUE THEN RAISE EXCEPTION 'Administrator required' USING ERRCODE='42501'; END IF;
 IF p_to-p_from NOT BETWEEN 0 AND 366 THEN RAISE EXCEPTION 'Invalid date range'; END IF;
 RETURN (SELECT coalesce(jsonb_agg(q),'[]'::jsonb) FROM (
 SELECT date_trunc(CASE WHEN p_month THEN 'month' ELSE 'day' END,e.created_at AT TIME ZONE 'Europe/Athens')::date AS day,
 e.place_id,e.kind, CASE WHEN e.kind='arrive' THEN coalesce(e.arrival_mode,'auto') END AS mode,count(*) AS n
 FROM public.events e WHERE e.created_at >= (p_from::timestamp AT TIME ZONE 'Europe/Athens')
 AND e.created_at < ((p_to+1)::timestamp AT TIME ZONE 'Europe/Athens')
 GROUP BY 1,2,3,4 ORDER BY 1,2,3) q);
END; $fn$;
REVOKE ALL ON FUNCTION public.campus_arrival_report_v1(date,date,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.campus_arrival_report_v1(date,date,boolean) TO authenticated;
SET LOCAL ROLE authenticated;
SELECT public.is_route_admin(),count(arrival_mode) FROM public.events WHERE false;
RESET ROLE;
NOTIFY pgrst,'reload schema';
COMMIT;"""
backup=Path(tempfile.mkdtemp(prefix='campus-stats-',dir='/var/backups'))/'admin.html'
shutil.copy2(file,backup);print('Backup:',backup,flush=True)
with tempfile.NamedTemporaryFile(dir=file.parent,delete=False) as t:
 t.write(s.encode());st=file.stat();os.fchown(t.fileno(),st.st_uid,st.st_gid);os.fchmod(t.fileno(),st.st_mode&0o777)
try:
 subprocess.run(['docker','exec','-i','supabase-db','psql','-X','-v','ON_ERROR_STOP=1','-U','postgres','-d','postgres'],input=sql,text=True,check=True)
 os.replace(t.name,file)
finally:Path(t.name).unlink(missing_ok=True)
print('CampusMap admin statistics installed.')
