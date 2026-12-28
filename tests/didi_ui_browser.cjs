const { chromium } = require('playwright');
const fs = require('fs');
const http = require('http');
const assert = require('node:assert/strict');
const path = require('path');
const panelDir = path.resolve(__dirname,'../panel');
const outDir = process.env.UI_SCREENSHOTS || '/tmp/didi-ui-checks';
fs.mkdirSync(outDir,{recursive:true});
(async () => {
 let fixtureReady = false;
 const server = http.createServer((req,res)=>{
   const p = new URL(req.url,'http://127.0.0.1').pathname;
   if(p.includes('/api/')) {res.writeHead(fixtureReady ? 503 : 401,{'Content-Type':'application/json'}); return res.end('{"error":"fixture"}');}
   const file = path.join(panelDir,p==='/'?'index.html':p);
   if(!file.startsWith(panelDir+path.sep) || !fs.existsSync(file)){res.writeHead(404);return res.end();}
   const suffix=path.extname(file);res.setHeader('content-type',({'.js':'application/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'})[suffix]||'application/octet-stream');
   let body=fs.readFileSync(file);if(suffix==='.html')body=body.toString('utf8').replace('__BASE_PATH__','');res.end(body);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try {
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 await page.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:'+server.address().port+'/') ? route.continue() : route.abort());
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof didiUpdateView==='function');
 await page.waitForTimeout(500); fixtureReady = true;
 await page.evaluate(()=>{
   document.getElementById('login').classList.add('hidden');
   document.getElementById('app').classList.remove('hidden');
   const links=Array.from({length:8},(_,i)=>({key:String(i+1),name:'Link '+(i+1),ip:i<2?'203.0.113.1':'203.0.113.'+(i+1),eng:i%2?'FRP':'Backhaul',state:i===2?'down':i===1?'warn':'ok',lat:i===2?'':(20+i)+' ms',rate:{dn:10000*i,up:0},ports:['80','443']}));
   didiUpdateView({system:{cpu_pct:42}},links,40000,1000);
   const hero=document.getElementById('heroLink');hero.classList.add('topo');
   const host=document.createElement('div');host.className='hero-topo-host';hero.appendChild(host);didiRenderLinks(host,heroTopo(links,'This server','192.0.2.1'));
   document.getElementById('dashGrid').classList.remove('dash-loading');
 });
 assert.equal(await page.locator('#heroLink .didi-link').count(),8);
 assert.equal(await page.locator('#heroLink .didi-endpoint').count(),7);
 await page.screenshot({path:path.join(outDir,'dashboard.png')});
 await page.evaluate(()=>{document.getElementById('tab-dashboard').hidden=true;document.getElementById('tab-tunnel').hidden=false;});
 assert.equal(await page.locator('#didiCount-total').innerText(),'8');
 assert.equal(await page.locator('#didiCount-ok').innerText(),'6');
 await page.locator('#didiTunnelFilter').selectOption('warn');
 assert.equal(await page.locator('#didiTunnelCards .didi-link').count(),1);
 await page.locator('#didiTunnelSearch').fill('no match');
 assert.equal(await page.locator('#didiTunnelCards .didi-link').count(),0);
 await page.locator('#didiTunnelSearch').fill('');
 await page.locator('#didiTunnelFilter').selectOption('all');
 const card=page.locator('#didiTunnelCards .didi-link').first();
 await card.focus();
 await page.evaluate(()=>{_didiLinks[0].lat='99 ms';didiRenderInventory();});
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.gotoLink),'1');
 await page.evaluate(()=>{_didiStale=true;didiRenderInventory();});
 assert.match(await page.locator('#didiFresh').innerText(),/Last available/);
 await page.screenshot({path:path.join(outDir,'inventory.png')});
 await page.setViewportSize({width:390,height:844});
 await page.evaluate(()=>{setLanguage('fa',true);document.documentElement.dataset.t='light';document.body.dataset.t='light';});
 await page.waitForFunction(()=>window.FA_TEXT && document.getElementById('didiOverviewTitle').textContent.includes('تونل'));
 await page.waitForTimeout(300);
 assert.equal(await page.locator('html').getAttribute('dir'),'rtl');
 assert.equal(await page.locator('#didiTunnelCards .didi-link').count(),8);
 const noOverflow=await page.locator('.didi-overview').evaluate(el=>el.scrollWidth<=el.clientWidth+2);
 assert.ok(noOverflow,'mobile inventory does not overflow');
 await page.screenshot({path:path.join(outDir,'mobile-rtl.png')});
 await page.evaluate(()=>{document.getElementById('tab-tunnel').hidden=true;document.getElementById('tab-terminal').hidden=false;});
 await page.locator('#termFullBtn').scrollIntoViewIfNeeded();
 await page.locator('#termFullBtn').click();
 assert.ok(await page.locator('#termFullExit').isVisible());
 await page.screenshot({path:path.join(outDir,'terminal-fullscreen.png')});
 await page.locator('#termFullExit').click();
 assert.ok(!(await page.locator('#termFullExit').isVisible()));
 assert.equal(await page.locator('#termBox').getAttribute('dir'),'ltr');
 if(errors.length){console.log('Page errors:',errors.slice(0,8));}
 assert.ok(errors.length===0,'no uncaught browser errors');
 console.log('PASS: dashboard grouping (8 links / 7 endpoints); inventory search and filter; keyboard focus after refresh; stale state; mobile RTL/no overflow; terminal fullscreen exit.');
 } finally {await browser.close();server.close();}
})().catch(err=>{console.error(err);process.exit(1)});
