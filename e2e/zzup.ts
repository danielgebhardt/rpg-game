import { chromium } from 'playwright';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
let root='/tmp/oldmain/dist'; let log=false;
const T:any={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png','.woff2':'font/woff2'};
const s=http.createServer((q,r)=>{let u=q.url!.split('?')[0].replace('/rpg-game/','/');if(u.endsWith('/'))u+='index.html';const f=root+u;const ok=fs.existsSync(f); if(log)console.log(ok?200:404,u);if(!ok)return void r.writeHead(404).end();r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream','cache-control':'max-age=600'});fs.createReadStream(f).pipe(r)});
await new Promise<void>(r=>s.listen(0,()=>r())); const url=`http://127.0.0.1:${(s.address() as any).port}/rpg-game/`;
const c=await chromium.launchPersistentContext(fs.mkdtempSync('/tmp/up-'),{executablePath:'/opt/pw-browsers/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'],viewport:{width:412,height:915}});
const p=await c.newPage(); p.on('console',m=>console.log('C',m.text())); const act=(n:string)=>p.waitForFunction(`window.__rpg?.game?.scene?.isActive('${n}')`,null,{timeout:20000});
await p.goto(url); await act('title'); await p.evaluate(()=>navigator.serviceWorker.ready); await p.reload(); await act('title');

root='/home/user/rpg-game/dist'; log=true;
await p.reload(); await act('pick'); 
const st=()=>p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();return [r?.installing?.state,r?.waiting?.state,r?.active?.state,await caches.keys()]});

const cdp=await c.newCDPSession(p); await cdp.send('ServiceWorker.enable'); cdp.on('ServiceWorker.workerVersionUpdated',(e:any)=>console.log('V',JSON.stringify(e.versions.map((v:any)=>[v.versionId,v.runningStatus,v.status])))); cdp.on('ServiceWorker.workerErrorReported',(e:any)=>console.log('ERR',JSON.stringify(e)));
console.log('fetch',await p.evaluate(()=>fetch('sw.js',{cache:'reload'}).then(r=>r.text()).then(t=>t.length)));
for(let i=0;i<4;i++){console.log(i*2+'s',JSON.stringify(await st()));await new Promise(r=>setTimeout(r,2000));}
console.log('getReg.update',await p.evaluate(()=>Promise.race([navigator.serviceWorker.getRegistration().then(r=>r!.update()).then(()=>'ok',e=>String(e)),new Promise(r=>setTimeout(()=>r('hangs'),5000))])));
await p.close(); const q=await c.newPage(); await q.goto(url); await new Promise(r=>setTimeout(r,8000));
console.log('second launch',await q.evaluate(()=>caches.keys()));
await c.close(); s.close();
