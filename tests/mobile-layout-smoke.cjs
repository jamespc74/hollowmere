// Isolated UI fixture: no real accounts, remote requests, or player saves.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync(process.env.GAME_HTML||path.join(__dirname,'../index.html'),'utf8');
const marker='/* ---------- boot ---------- */';
assert.equal(html.split(marker).length,2);
const hook=`window.__mobileTest={start(cls='warrior'){
 localStorage.setItem('mythoria.tips','0');Q=true;S=DEF();S.name='Local Test Guardian';S.cls=cls;S.lvl=35;S.race='human';S.gold=125000;S.zone=1;
 SLOTS=[S,null,null,null];SLOT=0;for(const sl of SLK){RCAP=2;S.gear[sl]=makeItem(S.lvl,2,sl);RCAP=9;}
 for(let i=0;i<18;i++)S.bag.push(makeItem(S.lvl,2,SLK[i%SLK.length]));S.hp=stats().hp;
 $('#login').classList.remove('on');entered=true;setPage('adv');renderAbar();renderAll();T.target=mkMob(ZONES[S.zone].mobs[0],S.lvl);updateBars();Q=false;syncStage();Q=true;
},class(cls){S.cls=cls;renderAbar();updateBars();},page(k){setPage(k);renderAll();}};`;
const dims=[[320,568],[375,667],[390,844],[430,932],[1280,800]];
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const [width,height] of dims){const mobile=width<600,p=await b.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),errors=[];
 p.setDefaultTimeout(7000);p.on('pageerror',e=>errors.push(String(e)));await p.route('**/*',r=>r.request().url()==='http://mythoria.local/'?r.fulfill({contentType:'text/html',body:html.replace(marker,hook+'\n'+marker)}):r.abort());
 await p.goto('http://mythoria.local/',{waitUntil:'domcontentloaded'});await p.evaluate(()=>__mobileTest.start());
 const box=selector=>p.locator(selector).first().boundingBox();
 const overflow=async label=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width,`${width} ${label}: horizontal overflow`);
 const inWidth=async (sel,label)=>{for(const el of await p.locator(sel).all()){const r=await el.boundingBox();if(r)assert(r.x>=-1&&r.x+r.width<=width+1,`${width} ${label} outside viewport`);}};
 await overflow('Adventure');
 if(mobile){const nav=await box('#bnav'),stage=await box('#stage');assert.equal(Math.round(nav.y+nav.height),height,'bottom navigation anchored');
  assert(stage.height<300,'stage adapts to phone');for(const cls of ['warrior','mage','rogue','priest']){await p.evaluate(cls=>__mobileTest.class(cls),cls);await inWidth('#abar .ab',cls+' ability');for(const ab of await p.locator('#abar .ab').all()){const r=await ab.boundingBox();assert(r.width>=44&&r.height>=44,`${cls} ability too small`);assert(r.y+r.height<=nav.y+1,`${cls} ability hidden by navigation`);}await overflow(cls);}
  const xp=await box('.xpwrap');assert(xp.y+xp.height<=nav.y+1,'XP visible without scroll');
  if(width>=375&&height>=844){const r=await box('#lootTk');assert(r.y+r.height<=nav.y+1,'live loot visible without scroll');}
 }
 await p.locator('#bnav [data-arg="hero"]').click();await overflow('Hero');await inWidth('#heroBody .cs-tb button','Hero toolbar');await inWidth('#heroBody .cs-btns button','upgrade actions');
 await p.locator('#bnav [data-arg="bag"]').click();await overflow('Bag');await inWidth('#bagBody .bgtb button','bag toolbar');
 if(mobile)for(const btn of await p.locator('#hpBag .bgtb button').all()){const r=await btn.boundingBox();assert(r.height>=44,'bag action too small');}
 await p.locator('#hpBag [data-act="bsm"]').click();assert.equal(await p.locator('#hpBag [data-act="bsm"]').getAttribute('aria-pressed'),'true');await p.locator('#hpBag [data-act="bsm"]').click();
 await p.locator('#hpBag [data-act="itemopen"][data-arg^="bag:"]').first().click();assert(await p.locator('#itemModal.on').count(),'item details open');await inWidth('#itemBody button','item action');await p.evaluate(()=>document.querySelector('#itemModal').classList.remove('on'));
 if(mobile){await p.locator('#bnav [data-act="more"]').click();assert(await p.locator('#drawer.on').count(),'More opens');await p.waitForFunction(()=>{const d=document.querySelector('#drawer').getBoundingClientRect(),c=document.querySelector('#drawerClose').getBoundingClientRect();return d.y>=-1&&d.bottom<=innerHeight+1&&c.height>=43.5});const drawer=await box('#drawer'),close=await box('#drawerClose');assert(drawer.y>=-1&&drawer.y+drawer.height<=height+1&&close.height>=43.5,'More drawer fits');
  await p.locator('#drawer [data-q="mail"]').click();assert(await p.locator('#pg-mail.win').count(),'Mail opens');const win=await box('#pg-mail'),nav=await box('#bnav');assert(win.y>=-1&&win.y+win.height<=nav.y+1,'Mail stays above navigation');await p.locator('#pg-mail').evaluate(e=>{e.scrollTop=e.scrollHeight;});const closer=await box('#pg-mail [data-act="winclose"]');assert(closer.y>=win.y-1&&closer.y+closer.height<=win.y+win.height+1,'Mail close stays in view');await p.locator('#pg-mail [data-act="winclose"]').click();
  await p.locator('#bnav [data-act="more"]').click();await p.locator('#drawer [data-win="dung"]').click();assert(await p.locator('#pg-dung.win').count(),'Dungeons opens');await overflow('Dungeons');
  await p.locator('#pg-dung').evaluate(e=>{e.scrollTop=e.scrollHeight;});const heading=await box('#pg-dung>.wint');assert(heading.y>=0&&heading.y+heading.height<=height,'Dungeon header remains visible');
 }else{assert((await box('#bnav')).width<300,'desktop rail preserved');}
 assert.deepEqual(errors,[],`${width} page errors`);console.log(`${width}x${height}: PASS`);await p.close();
 }
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
