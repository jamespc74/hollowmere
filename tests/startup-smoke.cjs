const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),http=require('node:http'),{chromium}=require('playwright');
const patched=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const texts={patched};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const base='http://mythoria-offline.local';
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 for(const [kind,width,height,method,slowFont] of [
 ['patched',390,844,'tap',false],
 ['patched',320,568,'background',true],
 ['patched',1280,800,'keyboard',false],
 ['patched',1280,800,'space',true],

 ]){
 const p=await b.newPage({viewport:{width,height},isMobile:width<600,hasTouch:width<600});
 let unblock; const src=texts[kind],split=src.lastIndexOf('<script>'),end=src.lastIndexOf('</script>');const markup=src.slice(0,split)+'<script src="/boot.js"></script>'+src.slice(end+9),script=src.slice(split+8,end).replace('/* ---------- boot ---------- */',"window.__startupTest={mail(){setPage('mail');renderAll();},updates(){MP.db={};MP.uid='offline-test';MTAB='upd';try{return mailHTML();}finally{MP.db=null;MP.uid=null;}}};\n/* ---------- boot ---------- */");
 const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{localStorage.setItem('hollowmere.chars.v2',JSON.stringify({s:[{name:'Offline Fixture',cls:'warrior',lvl:1,race:'human',gold:123,dpv:4,last:Date.now()},null,null,null]}));localStorage.setItem('mythoria.tips','0');localStorage.setItem('mythoria.music','{"on":0}');});
 await p.route('**/*',async r=>{
  const u=r.request().url();if(u===base+'/'+kind)return r.fulfill({contentType:'text/html',body:markup});
  if(u===base+'/boot.js'){await new Promise(resolve=>unblock=resolve);return r.fulfill({contentType:'text/javascript',body:script});}
  if(slowFont && u.includes('fonts.googleapis.com')){await wait(400);return r.fulfill({contentType:'text/css',body:'@font-face{font-family:Cinzel;src:url(https://fonts.gstatic.com/test-failure.woff2)}'});}
  if(slowFont && u.includes('fonts.gstatic.com'))await wait(250);
  return r.abort();
 });
 await p.goto(base+'/'+kind,{waitUntil:'commit'});
 await p.locator('#lgTap').waitFor({state:'attached'});await wait(130);
 const snapshot=()=>p.locator('#lgTap').evaluate(e=>({count:document.querySelectorAll('#lgTap').length,visible:!!(e.offsetWidth&&e.offsetHeight&&getComputedStyle(e).display!=='none'),y:e.getBoundingClientRect().y,title:!!document.querySelector('#lgTitle svg'),background:!!document.querySelector('#lgBg svg'),hidden:e.hidden}));
 const early=await snapshot();assert.equal(early.title,false);assert.equal(early.background,false);assert.equal(early.count,1);assert.equal(early.visible,kind==='original');
 assert.equal(await p.getByRole('button',{name:'Touch to begin'}).count(),0);
 if(kind!=='original'){await p.mouse.click(width/2,height/2);assert((await snapshot()).hidden);}
 assert(unblock);unblock();await p.waitForLoadState('domcontentloaded');await p.locator('#lgTitle svg').waitFor({state:'visible'});await p.locator('#lgTap').waitFor({state:'visible'});
 const after=await snapshot();assert.equal(after.count,1);assert.equal(after.title,true);assert.equal(after.background,true);assert.equal(after.visible,true);

 if(kind==='original'){assert(Math.abs(after.y-early.y)>25);console.log('REPRODUCED initial early prompt relocation', {earlyY:early.y,readyY:after.y,shift:after.y-early.y});}
 else{
  assert.equal(await p.getByRole('button',{name:'Touch to begin'}).count(),1);
  await wait(550);const steady=await snapshot();assert.equal(steady.visible,true);assert(Math.abs(after.y-steady.y)<1);
  if(method==='tap')await p.getByRole('button',{name:'Touch to begin'}).tap();
  if(method==='background')await p.touchscreen.tap(width/2,45);
  if(method==='keyboard')await p.keyboard.press('Enter');
  if(method==='space')await p.keyboard.press('Space');
  await p.locator('#lgSelect').waitFor({state:'visible'});assert.equal((await snapshot()).visible,false);
  assert.equal(await p.locator('#lgSelect .slotc.pick').count(),1);assert.equal(await p.getByRole('button',{name:/Enter World/}).count(),1);

  if(method==='keyboard'||method==='space')await p.keyboard.press('Enter');else await p.getByRole('button',{name:/Enter World/}).tap();
  await p.locator('#login').waitFor({state:'hidden'});assert.equal((await snapshot()).visible,false);
  const hero=await p.evaluate(()=>JSON.parse(localStorage.getItem('hollowmere.chars.v2')).s[0]);assert.equal(hero.name,'Offline Fixture');assert.equal(hero.race,'human');
  await p.evaluate(()=>__startupTest.mail());assert.match(await p.locator('#mailBody').innerText(),/Version 294: cleaner game startup/);assert.match(await p.evaluate(()=>__startupTest.updates()),/Version 294: cleaner game startup/);
  console.log('PASS',kind,width,height,method,slowFont?'delayed/failed font':'failed external assets','one ready prompt, select hero, enter world, update mail');
 }
 assert.deepEqual(errors,[]);
 await p.close();
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
