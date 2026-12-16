import sys,json,subprocess
d=json.load(open(sys.argv[1]));t=open('/home/claude/news/tpl/card.html').read()
st="".join(f'<div class="s"><div class="n">{n}</div><div class="l">{l}</div></div>' for n,l in d["stats"])
for k,v in [("TAG",d["tag"]),("KICK",d["kick"]),("H1",d["h1"]),("SUB",d["sub"]),("STATS",st),("FOOT",d["foot"])]:t=t.replace("{{"+k+"}}",v)
open('/tmp/card_r.html','w').write(t)
js="const {chromium}=require('/opt/npm-tools/node_modules/playwright');(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const p=await b.newPage({viewport:{width:1200,height:675},deviceScaleFactor:1.5});await p.goto('file:///tmp/card_r.html');await p.waitForTimeout(300);await p.screenshot({path:'%s',type:'jpeg',quality:92});await b.close()})();"%sys.argv[2]
open('/tmp/card_r.js','w').write(js);subprocess.run(['node','/tmp/card_r.js'],check=True)
