// Real crafting odds UI; isolate the game from production requests and saves.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),marker='/* ---------- boot ---------- */';
const hook=`
window.__craftUI={
 start(){Q=true;S=DEF();S.name='Local Craft Fixture';S.cls='warrior';S.race='human';S.lvl=100;S.gold=100000;SLOTS=[S,null,null,null];SLOT=0;entered=true;for(const k of ['ore','herb','hide']) S.prof[k]={l:50,x:0};S.mst={smith:{r:10,x:0}};S.spec=['smith'];S.mats.cata=2;S.useCata=false;for(const sl of SLK) S.gear[sl]=makeItem(100,4,sl);S.hp=stats().hp;$('#login').classList.remove('on');SUB.prof='gear';setPage('prof');renderAll();},
 state(){const labels=[...document.querySelectorAll('.forgei .fch.r2 b,.forgei .fch.r3 b,.forgei .fch.r4 b')].map(e=>e.textContent);return {labels,bt:document.querySelector('.forgei .fch.bt b').textContent,cat:S.mats.cata,text:document.querySelector('.forgei').textContent};},
 empty(){S.mats.cata=0;renderPage();}
};
`;
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{for(const [width,height] of [[320,568],[390,844],[1280,800]]){const p=await b.newPage({viewport:{width,height},hasTouch:width<600,isMobile:width<600}),errors=[];p.on('pageerror',e=>errors.push(String(e)));await p.route('**/*',r=>r.request().url()==='http://mythoria.local/'?r.fulfill({contentType:'text/html',body:html.replace(marker,hook+'\n'+marker)}):r.abort());await p.goto('http://mythoria.local/',{waitUntil:'domcontentloaded'});await p.evaluate(()=>__craftUI.start());let x=await p.evaluate(()=>__craftUI.state());assert.deepEqual(x.labels,['17.5%','52.2%','30.3%']);assert.equal(x.bt,'9.0%');assert.equal(x.cat,2);
 await p.locator('.forgei .catab').click();x=await p.evaluate(()=>__craftUI.state());assert.deepEqual(x.labels,['16.5%','50.4%','33.1%']);assert.equal(x.bt,'14.0%');assert.equal(x.cat,2);assert(x.text.includes('Includes one Ember Catalyst'));
 await p.evaluate(()=>__craftUI.empty());x=await p.evaluate(()=>__craftUI.state());assert.deepEqual(x.labels,['17.5%','52.2%','30.3%']);assert.equal(x.bt,'9.0%');assert(x.text.includes('No Ember Catalysts available'));
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);const box=await p.locator('.forgei').evaluate(e=>({w:e.clientWidth,sw:e.scrollWidth}));assert(box.sw<=box.w+1,'forge card overflow');assert.deepEqual(errors,[]);console.log(width+'x'+height+' crafting odds UI passed.');await p.close();}}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
