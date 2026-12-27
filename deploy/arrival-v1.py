from pathlib import Path
import tempfile,subprocess,os,shutil,re,sys
root=Path('/var/www/campusmap')
idx=root/'index.html'
common=root/'common.js'
a=idx.read_text()
b=common.read_text()
def sub(s,old,new):
    if s.count(old)!=1: raise SystemExit('Unexpected source or patch already installed: '+old[:60])
    return s.replace(old,new)
a=sub(a,'function navState(p) {', '''// campus-arrival-v1
let trip = null;
function finishTrip(mode) {
  if (!navOn || !selected || !trip || trip.id !== selected.id || trip.mode) return;
  trip.mode = mode;
  stats.track(selected.id, "arrive", mode);
}
function arrivalSample(coords, timestamp) {
  if (!navOn || !selected || !trip || trip.mode || trip.id !== selected.id) return;
  const d=dist({lat:coords.latitude,lng:coords.longitude},selected);
  trip.distance=d; trip.time=timestamp;
  if (!Number.isFinite(timestamp) || Math.abs(Date.now()-timestamp)>15000 ||
      !(d<=15 && dist(me,selected)<=15 && coords.accuracy>0 && coords.accuracy<=15)) {
    trip.first=trip.last=null; return;
  }
  if (trip.last==null || timestamp-trip.last>15000 || timestamp<trip.last) trip.first=timestamp;
  trip.last=timestamp;
  if (timestamp-trip.first>=3000) finishTrip("auto");
}
function canConfirm() {
  return navOn && selected && trip && trip.id===selected.id && !trip.mode &&
    trip.distance<=30 && Math.abs(Date.now()-trip.time)<=30000;
}
function navState(p) {''')
a=sub(a,'const k = d <= ARRIVE_M ? "arrived" : d <= Math.max(NEAR_M, me.acc) ? "near" : "far";','const k = trip && trip.id===p.id && trip.mode ? "arrived" : d <= Math.max(30, me.acc) ? "near" : "far";')
a=sub(a,'A11y.buzz([250, 120, 250]); stats.track(selected.id, "arrive");','A11y.buzz([250, 120, 250]);')
a=sub(a,'me = gps.add(pos.coords);','me = gps.add(pos.coords);\n    arrivalSample(pos.coords, pos.timestamp);')
a=sub(a,'stats.track(selected.id, "nav");','trip = {id:selected.id};\n  stats.track(selected.id, "nav");')
a=sub(a,'function select(id, pan) {','function select(id, pan) {\n  if (navOn && id && selected?.id !== id) stopNav();')
a=sub(a,'${navBlock(p, s)}','''${navBlock(p, s)}
    ${canConfirm() ? '<button type="button" class="btn main wide" id="confirmArrival">✓ ' + (CM.LANG==="en" ? "I have arrived" : "Έφτασα στον προορισμό") + '</button>' : ""}''')
a=sub(a,'if (id === "goBtn") navOn ? stopNav() : startNav();','''if (id === "confirmArrival" && canConfirm()) {
    finishTrip("manual"); renderCard(); announce(); guide(); return;
  }
  if (id === "goBtn") navOn ? stopNav() : startNav();''')
a,n=re.subn(r'(<script src="(?:\./)?common\.js)(?:\?[^"]*)?(")',r'\1?v=arrival-v1\2',a)
if n!=1: raise SystemExit('Unexpected common.js reference')
b=sub(b,'track(placeId, kind) {','track(placeId, kind, arrivalMode) {')
b=sub(b,'place_id: placeId, kind, src:', 'place_id: placeId, kind, ...(kind==="arrive" && arrivalMode ? {arrival_mode: arrivalMode} : {}), src:')
b=sub(b,'src: window.CampusApp ? "app" : "web" }) }).catch(() => {});','src: window.CampusApp ? "app" : "web" }) }).then(r => {if (!r.ok) console.warn("Campus event rejected",kind,r.status);}).catch(() => console.warn("Campus event offline",kind));')
if '--test' in sys.argv:
    Path('patched.html').write_text(a)
    Path('patched.js').write_text(b)
    sys.exit(0)
backup=Path(tempfile.mkdtemp(prefix='campus-arrivals-',dir='/var/backups'))
print('Backup:',backup,flush=True)
files=[(common,b),(idx,a)]
for path,_ in files: shutil.copy2(path,backup/path.name)
sql="""BEGIN;
SET LOCAL lock_timeout='5s';
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS arrival_mode text
  CHECK (arrival_mode IS NULL OR (kind='arrive' AND arrival_mode IN ('manual','auto')));
NOTIFY pgrst, 'reload schema';
COMMIT;"""
subprocess.run(['docker','exec','-i','supabase-db','psql','-X','-v','ON_ERROR_STOP=1','-U','postgres','-d','postgres'],input=sql,text=True,check=True)
def write(path,s):
    stat=path.stat()
    with tempfile.NamedTemporaryFile(dir=root,delete=False) as t:
        t.write(s.encode())
        os.fchown(t.fileno(),stat.st_uid,stat.st_gid)
        os.fchmod(t.fileno(),stat.st_mode&0o777)
    os.replace(t.name,path)
try:
    for path,s in files:write(path,s)
    for path,s in files:
        if path.read_text()!=s:raise RuntimeError('Verification failed')
except BaseException:
    for path,_ in files:write(path,(backup/path.name).read_text())
    raise
print('CampusMap arrival tracking installed. Reload the map.')
