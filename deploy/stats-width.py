from pathlib import Path
import os, tempfile, shutil,sys
test=sys.argv[1:]==['--test']
p=Path('out.html' if test else '/var/www/campusmap/admin.html')
s=p.read_text()
if 'cm-responsive-v2' in s:sys.exit('Already installed')
if s.count('</head>')!=1 or 'function cmTable(' not in s or 'id="cmScroll"' not in s:sys.exit('Unknown admin version. No changes.')
css="""<style id="cm-responsive-v2">
@media(min-width:820px){
 #sheetBox:has(#stPlace){width:min(920px,calc(100vw - 64px))!important;max-width:none!important;right:auto}
}
#cmScroll{container-type:inline-size;width:100%;box-sizing:border-box}
#cmScroll .stbl{width:100%!important;table-layout:fixed!important}
#cmScroll :is(th,td){min-width:0!important;max-width:none!important;position:static!important;white-space:normal!important;overflow-wrap:anywhere;box-sizing:border-box}
#cmScroll :is(th,td):first-child{width:30%}
#cmScroll th button{white-space:normal;overflow-wrap:anywhere;width:100%;font-size:12px!important}
@container(max-width:680px){
 #cmScroll :is(table,thead,tbody){display:block}
 #cmScroll tr{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border:1px solid #d5e3eb;border-radius:10px;overflow:hidden;margin:8px 0}
 #cmScroll :is(th,td){display:block;text-align:center!important;padding:7px 2px!important;border:none;width:auto!important;font-size:14px}
 #cmScroll th{background:#edf4f8;padding:2px!important}
 #cmScroll th button{min-height:34px}
 #cmScroll td:first-child{grid-column:1/-1;text-align:left!important;padding:9px!important;font-weight:700;color:#123e57}
 #cmScroll td:nth-child(6){grid-column:span 2;color:#17693b;font-weight:700}
 #cmScroll td:nth-child(n+6){background:#eaf7ef}
 #cmScroll td:not(:first-child)::before{display:block;font:600 11px/1.3 sans-serif;color:#465e6a;margin-bottom:3px}
 #cmScroll td:nth-child(2)::before{content:"Προβολές"}
 #cmScroll td:nth-child(3)::before{content:"Πλοηγ."}
 #cmScroll td:nth-child(4)::before{content:"GPS"}
 #cmScroll td:nth-child(5)::before{content:"Χειροκ."}
 #cmScroll td:nth-child(6)::before{content:"Σύνολο αφίξεων"}
 #cmScroll td:nth-child(7)::before{content:"Ποσοστό"}
 #cmScroll td:nth-child(8)::before{content:"QR"}
}
</style>"""
s=s.replace('</head>',css+'\n</head>').replace('Σύρετε οριζόντια για όλες τις στήλες. ','').replace("t.arrive+' αφίξεις · '","t.arrive+(t.arrive===1?' άφιξη · ':' αφίξεις · ')")
if test:Path('wide.html').write_text(s);sys.exit()
bak=Path(tempfile.mkdtemp(prefix='campus-width-',dir='/var/backups'))/'admin.html'
shutil.copy2(p,bak)
print('Backup:',bak)
st=p.stat()
with tempfile.NamedTemporaryFile(dir=p.parent,delete=False) as t:
 t.write(s.encode());os.fchown(t.fileno(),st.st_uid,st.st_gid);os.fchmod(t.fileno(),st.st_mode&0o777)
os.replace(t.name,p)
print('Responsive stats installed.')
