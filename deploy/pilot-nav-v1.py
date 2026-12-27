import os,sys,shutil,tempfile,subprocess
from pathlib import Path
test=sys.argv[1:]==["--test"]
root=Path('.') if test else Path('/var/www/campusmap')
files=['common.js','index.html','admin.html']
original={f:(root/f).read_text() for f in files}
new=original.copy()
def edit(f,old,replacement):
 if new[f].count(old)!=1:sys.exit("Unrecognized or already updated file: "+f+" / "+old[:55]+". No changes.")
 new[f]=new[f].replace(old,replacement)
i,c,a='index.html','common.js','admin.html'
edit(c,'track(placeId, kind, arrivalMode) {','track(placeId, kind, arrivalMode, navId) {')
edit(c,'place_id: placeId, kind, ...(kind===','place_id: placeId, kind, ...(navId ? {navigation_id:navId} : {}), ...(kind===')
edit(c,'track(placeId, kind, arrivalMode, navId) {','''stage(navId, stage) {
        if (!navId) return;
        try {
          fetch(url+"/rest/v1/campus_nav_steps_v1",{method:"POST",keepalive:true,
            headers:{apikey:key,"Content-Type":"application/json",Prefer:"return=minimal"},
            body:JSON.stringify({navigation_id:navId,stage})})
            .then(r=>{if(!r.ok)console.warn("Navigation stage rejected",r.status)})
            .catch(()=>console.warn("Navigation stage offline"));
        } catch(e) {}
      },
      track(placeId, kind, arrivalMode, navId) {''')
edit(i,'common.js?v=arrival-v1','common.js?v=pilot-2')
edit(i,'let trip = null;', '''let trip = null;
function navStep(step) {
  if (!navOn || !trip || trip.mode || trip.steps.has(step)) return;
  trip.steps.add(step);
  stats.stage?.(trip.key,step);
}''')
edit(i,'trip = {id:selected.id};','''trip = {id:selected.id,steps:new Set(),key:window.crypto?.randomUUID?.()};
  if (!trip.key && window.crypto?.getRandomValues) {
    const bytes=window.crypto.getRandomValues(new Uint8Array(16));
    bytes[6]=(bytes[6]&15)|64; bytes[8]=(bytes[8]&63)|128;
    trip.key=Array.from(bytes,n=>n.toString(16).padStart(2,"0")).join("");
  }''')
edit(i,'stats.track(selected.id, "nav");','''stats.track(selected.id, "nav", null, trip.key);
  if (!navigator.geolocation) { navStep("unavailable"); toast(t("noGeo")); stopAll(); return; }''')
edit(i,'stats.track(selected.id, "arrive", mode);','stats.track(selected.id, "arrive", mode, trip.key);')
edit(i,'trip.distance=d; trip.time=timestamp;', '''trip.distance=d; trip.time=timestamp;
  if (Number.isFinite(d) && Number.isFinite(timestamp) && Math.abs(Date.now()-timestamp)<=15000) {
    navStep("ready");
    if (d<=30 && coords.accuracy>0 && coords.accuracy<=30) navStep("near");
  }''')
edit(i,'if (err.code === 1) { toast(t("geoDenied")','''navStep(err.code===1?"denied":"error");
    if (err.code === 1) { toast(t("geoDenied")''')
edit(i,'function stopNav() { navOn = false;', 'function stopNav() { navStep("stop"); navOn = false;')
for before in ['filter = b.dataset.k; selected = null;', 'if (i.dataset.a === "onlyAcc") { selected = null;']:
 edit(i,before,before.replace('selected = null;', 'selected = null; if (navOn) stopNav();'))
edit(a,'request.rows=result;', '''request.rows=result;
    request.diag=null;
    render();
    try {
      const diag=await sb("rpc/campus_nav_summary_v1",{method:"POST",body:JSON.stringify({p_from:request.from,p_to:request.to})});
      if(stv!==request||seq!==request.seq)return;
      request.diag=Array.isArray(diag)?diag:false;
    } catch (e) {
      if(stv!==request||seq!==request.seq)return;
      request.diag=false;
    }''')
edit(a,'function cmTable(v,name){','''function cmPilot(v) {
  if(!Array.isArray(v.diag))return v.diag===false?'<p class="small-note">Μη διαθέσιμα διαγνωστικά GPS.</p>':"";
  const set=v.diag.filter(r=>!v.place||v.place===r.place_id);
  const n=k=>set.reduce((s,r)=>s+Number(r[k]),0);
  const total=n("starts"), arrived=n("arrivals");
  const lines=[["Ενάρξεις",total],["Λήψη θέσης",n("ready")],["Προσέγγιση ≤30 μ.",n("near")],["Αφίξεις GPS ή χειροκίνητες",arrived],["Διακοπή πριν την άφιξη",n("stops")],["Άρνηση άδειας",n("denied")],["Σφάλμα ή έλλειψη GPS",n("errors")]];
  return '<details style="margin:12px 0;font-size:14px"><summary style="cursor:pointer;font-weight:700">Διαγνωστικά πλοήγησης · '+(total?arrived+"/"+total+" ("+cmRate(100*arrived/total)+")":"χωρίς νέες διαδρομές")+'</summary>'+
    lines.map(([k,x])=>'<div style="display:flex;justify-content:space-between;padding:5px 0"><span>'+k+'</span><b>'+x+'</b></div>').join("")+
    '<p class="small-note">Μόνο νέες πλοηγήσεις με κωδικό, με βάση την ημερομηνία έναρξης. Κάθε στάδιο μετρά μία φορά ανά διαδρομή. Σφάλματα GPS μπορεί να ξεπεραστούν. Απουσία καταγραφής άφιξης δεν σημαίνει αποτυχία.</p></details>';
}
function cmTable(v,name){''')
edit(a,'table=cmTable(v,name);','table=cmPilot(v)+cmTable(v,name);')
sql="""BEGIN;
SET LOCAL lock_timeout='5s';
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS navigation_id uuid;
CREATE INDEX IF NOT EXISTS campus_nav_events_v1 ON public.events(navigation_id,kind) WHERE navigation_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS public.campus_nav_steps_v1(
 navigation_id uuid NOT NULL,
 stage text NOT NULL CHECK(stage IN ('ready','near','denied','error','unavailable','stop')),
 PRIMARY KEY(navigation_id,stage));
ALTER TABLE public.campus_nav_steps_v1 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.campus_nav_steps_v1 FROM PUBLIC,anon,authenticated;
GRANT INSERT ON public.campus_nav_steps_v1 TO anon,authenticated;
GRANT SELECT ON public.campus_nav_steps_v1 TO authenticated;
DROP POLICY IF EXISTS pilot_add ON public.campus_nav_steps_v1;
CREATE POLICY pilot_add ON public.campus_nav_steps_v1 FOR INSERT TO anon,authenticated WITH CHECK(true);
DROP POLICY IF EXISTS pilot_read ON public.campus_nav_steps_v1;
CREATE POLICY pilot_read ON public.campus_nav_steps_v1 FOR SELECT TO authenticated USING(public.is_route_admin());
CREATE OR REPLACE FUNCTION public.campus_nav_summary_v1(p_from date,p_to date)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=pg_catalog AS $fn$
BEGIN
 IF public.is_route_admin() IS NOT TRUE THEN RAISE EXCEPTION 'Administrator required' USING ERRCODE='42501'; END IF;
 IF p_to-p_from NOT BETWEEN 0 AND 366 THEN RAISE EXCEPTION 'Invalid date range'; END IF;
 RETURN (WITH trips AS (
 SELECT DISTINCT e.place_id,e.navigation_id FROM public.events e
 WHERE e.kind='nav' AND e.navigation_id IS NOT NULL
 AND e.created_at >= (p_from::timestamp AT TIME ZONE 'Europe/Athens')
 AND e.created_at < ((p_to+1)::timestamp AT TIME ZONE 'Europe/Athens')
 ), flags AS (
 SELECT t.place_id,t.navigation_id,
 EXISTS(SELECT 1 FROM public.events a WHERE a.navigation_id=t.navigation_id AND a.place_id=t.place_id AND a.kind='arrive') AS arrived,
 bool_or(s.stage='ready') AS ready,bool_or(s.stage='near') AS nearby,
 bool_or(s.stage='stop') AS stopped,bool_or(s.stage='denied') AS denied,
 bool_or(s.stage IN ('error','unavailable')) AS failed
 FROM trips t LEFT JOIN public.campus_nav_steps_v1 s USING(navigation_id)
 GROUP BY t.place_id,t.navigation_id)
 SELECT coalesce(jsonb_agg(q),'[]'::jsonb) FROM (
 SELECT place_id,count(*) AS starts,count(*) FILTER(WHERE arrived) AS arrivals,
 count(*) FILTER(WHERE ready) AS ready,count(*) FILTER(WHERE nearby) AS near,
 count(*) FILTER(WHERE stopped AND NOT arrived) AS stops,count(*) FILTER(WHERE denied) AS denied,
 count(*) FILTER(WHERE failed) AS errors FROM flags GROUP BY place_id) q);
END; $fn$;
REVOKE ALL ON FUNCTION public.campus_nav_summary_v1(date,date) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.campus_nav_summary_v1(date,date) TO authenticated;
NOTIFY pgrst,'reload schema';
COMMIT;"""
if test:
 for f in files:Path('new-'+f).write_text(new[f])
 Path('nav.sql').write_text(sql)
 sys.exit()
backup=Path(tempfile.mkdtemp(prefix='campus-pilot-',dir='/var/backups'))
for f in files:shutil.copy2(root/f,backup/f)
print('Backup:',backup,flush=True)
def write(f,s):
 st=(root/f).stat()
 with tempfile.NamedTemporaryFile(dir=root,delete=False) as t:
  t.write(s.encode());os.fchown(t.fileno(),st.st_uid,st.st_gid);os.fchmod(t.fileno(),st.st_mode&0o777)
 os.replace(t.name,root/f)
subprocess.run(['docker','exec','-i','supabase-db','psql','-X','-v','ON_ERROR_STOP=1','-U','postgres','-d','postgres'],input=sql,text=True,check=True)
try:
 for f in files:write(f,new[f])
except BaseException:
 for f in files:write(f,original[f])
 raise
print('CampusMap pilot diagnostics installed.')
