const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{chromium}=require('playwright');
const dir=process.env.PREVIEW_SOURCE||path.resolve(__dirname,'..');
const game=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const hook=[
"window.__wcTest={",
"common(){return !!WARRIOR_PAPER;},",
"load(key){wpEnsurePack(key);},loaded(key){return !!WARRIOR_PAPER?.coherent?.[key];},",
"start(){localStorage.setItem('mythoria.tips','0');Q=true;GFX='high';gfxApply();S=DEF();S.name='Preview Warrior';S.cls='warrior';S.race='human';S.lk=DEFLK;S.stance='2h';S.lvl=100;S.zone=4;S.gold=10000000;S.vis={helm:true,armor:true};S.autoEquip=false;S.autoZone=false;SLOTS=[S,null,null,null];SLOT=0;entered=true;PT=null;run=null;$('#login').classList.remove('on');stReset();T.target=null;T.respawn=10000000;starterKit();S.hp=stats().hp;setPage('hero');renderAbar();renderAll();renderPage();Q=true;},",
"item(slot,r,t=0){const it=makeItem(r>=4?100:r>=2?55:6,r===0?2:r,slot);it.r=r===0?2:r;it.t=t;if(r===0){it.st=1;it.name=\"Initiate's \"+(slot==='weapon'?'Iron Longsword':slot==='head'?'Iron Greathelm':slot==='chest'?'Iron Breastplate':slot==='legs'?'Iron Legplates':slot==='feet'?'Iron Sabatons':'Charm');}S.gear[slot]=it;return it;},",
"all(r){for(const k of SLK)this.item(k,r);S.hp=stats().hp;renderPage();},",
"slot(k,r,t=0){this.item(k,r,t);renderPage();},",
"upgrade(k){S.up.hone=10000;S.up.plate=10000;S.up.core=10000;S.up.shard=10000;S.gold=100000000;const it=S.gear[k],before=it.t;const ok=doUp(it);renderPage();return {ok,before,after:it.t};},",
"look(race,sex,preset,stance,helm=true,armor=true){S.race=race;S.lk=sex+'1'+preset+'100';S.stance=stance;S.vis={helm,armor};renderPage();},",
"vis(k,on){S.vis[k]=on;renderPage();},",
"cosmetic(k){S.vis.skin=k;renderPage();},",
"creation(race,g,hs=0){EDITLK=false;pickCls='warrior';pickRace=race;pickFac='dawn';PLK=lkParse(g+'1'+hs+'100');PVIS={helm:true,armor:true};CCT='look';$('#create').classList.add('on');renderCreate();},",
"wardrobe(){openLook();},",
"close(){endLook();$('#create').classList.remove('on');renderPage();},",
"state(){return {race:S.race,lk:S.lk,stance:S.stance,vis:S.vis,gear:Object.fromEntries(SLK.map(k=>[k,[S.gear[k]?.id,S.gear[k]?.r,S.gear[k]?.t]])),stats:stats(true)}},",
"matrix(){let count=0,missing=[];for(const race of ['human','elf','orc'])for(const g of ['m','f'])for(let preset=0;preset<2;preset++)for(const stance of ['2h','shield'])for(let t=0;t<4;t++)for(const head of [0,1,2,3]){const gear=Object.fromEntries(['head','chest','legs','feet','weapon'].map(k=>[k,{r:k==='head'?[0,0,2,4][head]:[0,0,2,4][t],t:0,st:(k==='head'?head:t)===1?1:0,name:'Longsword'}]));if(!head)gear.head=null;else if(head===1){gear.head.r=2;gear.head.st=1;}if(t===1)for(const k of ['chest','legs','feet','weapon']){gear[k].r=2;gear[k].st=1;}if(!t)for(const k of ['chest','legs','feet'])gear[k]=null;const c={cls:'warrior',race,lk:g+'1'+preset+'100',stance,vis:{helm:true,armor:true},gear};const svg=wpCoherent(c);if(!svg.includes('wp-coherent')||svg.includes('wp-art-wait')||(stance==='shield'&&(!svg.includes('data-integrated-grip')||!svg.includes('data-integral-shield')||!svg.includes('data-slot=\"weapon\"'))))missing.push([race,g,preset,stance,t,head]);count++}return {count,missing}}",
"};"
].join('\n');
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
for(const [width,height] of [[390,844],[320,568],[1280,800]]){
 const page=await b.newPage({viewport:{width,height},deviceScaleFactor:width===390?2:1,isMobile:width<600,hasTouch:width<600}),errors=[],requests=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>Object.defineProperty(navigator,'onLine',{get:()=>false}));
 await page.route('**/*',r=>{const u=r.request().url();requests.push(u);
  if(u==='http://mythoria.local/?warriorPrototype=1')return r.fulfill({contentType:'text/html',body:game.replace('/* ---------- boot ---------- */',hook+'\n/* ---------- boot ---------- */')});
  const m=u.match(/^http:\/\/mythoria\.local\/(warrior-art(?:-(?:human|elf|orc)[mf])?\.js)$/);if(m)return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(dir,m[1]),'utf8')});
  return u.startsWith('blob:')?r.continue():r.abort();
 });
 await page.goto('http://mythoria.local/?warriorPrototype=1',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__wcTest?.common());await page.evaluate(()=>__wcTest.start());
 const hero=page.locator('.wp-mid .wp-coherent'),creator=page.locator('#cPrev .wp-coherent');
 await hero.waitFor();assert(requests.some(x=>x.endsWith('warrior-art-humanm.js')));assert(!requests.some(x=>/warrior-art-(elf|orc)/.test(x)),'only chosen body asset pack loads initially');
 const snap=async(name)=>{if(width===390){fs.mkdirSync(process.env.PREVIEW_DIR,{recursive:true});await page.waitForTimeout(300);await page.screenshot({path:path.join(process.env.PREVIEW_DIR,name+'.png')});}};
 const tiers=()=>hero.locator('[data-slot]').evaluateAll(es=>Object.fromEntries(es.map(e=>[e.dataset.slot,Number(e.dataset.artTier)])));
 assert.deepEqual(await tiers(),{chest:1,legs:1,feet:1,head:1,weapon:1});
 await snap('starter-helm');await page.evaluate(()=>__wcTest.vis('helm',false));await snap('starter-face');
 await page.evaluate(()=>__wcTest.slot('weapon',4));const geom=await hero.locator('[data-slot="weapon"]').evaluate(e=>({guard:+e.dataset.guardTop,bottom:+e.dataset.handBottom}));assert(geom.guard>geom.bottom+3);
 await page.evaluate(()=>{__wcTest.slot('feet',2,4)});const up=await page.evaluate(()=>__wcTest.upgrade('feet'));assert(up.ok&&up.before===4&&up.after===5);assert.equal((await tiers()).feet,3);assert.equal((await tiers()).chest,1);await snap('mixed-gear');
 await page.evaluate(()=>__wcTest.all(4));await snap('legendary-face');await page.evaluate(()=>__wcTest.vis('helm',true));await snap('legendary-helm');
 await page.evaluate(()=>__wcTest.slot('head',2));await snap('mixed-helm');assert.equal((await tiers()).head,2);assert.equal((await tiers()).chest,3);
 // Each race/body loads its own illustrated asset pack; all gear combinations are verified in entry point.
 for(const race of ['human','elf','orc'])for(const g of ['m','f']){
  await page.evaluate(([race,g])=>__wcTest.look(race,g,0,'2h',false,true),[race,g]);await page.waitForFunction(k=>__wcTest.loaded(k),race+g);await hero.waitFor();assert.equal(await hero.getAttribute('data-preview-race'),race);assert.equal(await hero.getAttribute('data-preview-sex'),g);
  await page.evaluate(()=>__wcTest.all(2));assert.equal((await tiers()).chest,2);
  await page.evaluate(([race,g])=>__wcTest.look(race,g,1,'shield',true,true),[race,g]);assert(await hero.isVisible());assert.equal((await tiers()).shield,2);assert.equal(await hero.locator('[data-integral-shield=true]').count(),1);assert.equal((await tiers()).head,2);await snap('shield-rare-'+race+'-'+g);await page.evaluate(()=>__wcTest.all(4));const weapon=hero.locator('[data-slot="weapon"]');assert.equal(await weapon.count(),1);assert.equal(await weapon.getAttribute('data-integrated-grip'),'true');assert(await weapon.locator('image').count()===1||await weapon.getAttribute('data-painted-weapon')==='true');if(width===320){const box=await hero.boundingBox();assert(box.y+box.height<=height-59,'full Warrior must fit above fixed mobile navigation');}await snap('shield-'+race+'-'+g);
  await page.evaluate(()=>__wcTest.slot('legs',2));assert.equal((await tiers()).legs,2);assert.equal((await tiers()).chest,3);assert.equal(await weapon.count(),1);await snap('shield-mixed-'+race+'-'+g);await page.evaluate(()=>__wcTest.all(4));
  await page.evaluate(()=>__wcTest.vis('armor',false));assert.equal((await tiers()).chest,0);assert.equal((await tiers()).legs,0);assert.equal((await tiers()).feet,0);assert.equal((await tiers()).weapon,3);await page.evaluate(()=>__wcTest.vis('armor',true));await page.evaluate(()=>__wcTest.all(0));await page.evaluate(()=>__wcTest.vis('helm',false));await snap('shield-starter-'+race+'-'+g);
 }
 const m=await page.evaluate(()=>__wcTest.matrix());assert.equal(m.count,384);assert.deepEqual(m.missing,[]);
 // Check creator and wardrobe; no color controls, actual random button, pinned footer.
 await page.evaluate(()=>__wcTest.creation('human','m'));await creator.waitFor();
 assert.equal(await creator.getAttribute('data-helmet'),'off');
 const footer=await page.locator('#create .cc-foot').boundingBox();assert(footer&&footer.y+footer.height<=height+1);
 for(const name of ['lkSk','lkHs','lkHc','lkEc'])assert(!(await page.locator('#'+name).isVisible()));
 const a=await creator.getAttribute('data-preset');await page.locator('#wpRandomLook').click();assert.notEqual(await creator.getAttribute('data-preset'),a);assert.equal(await creator.getAttribute('data-preview-race'),'human');assert.equal(await creator.getAttribute('data-preview-sex'),'m');await snap('creator-random');
 await page.locator('#create button[data-cct="gear"]').click();assert(!(await page.locator('#lkOd').isVisible()));assert.equal(await creator.getAttribute('data-helmet'),'on');await snap('creator-armor-helm');
 await page.locator('#create [data-vis="helm"]').click();assert.equal(await creator.getAttribute('data-helmet'),'off');await snap('creator-armor-face');
 await page.locator('#create [data-vis="armor"]').click();assert.equal(await creator.getAttribute('data-armor'),'off');await snap('creator-plain');
 await page.evaluate(()=>{__wcTest.close();__wcTest.look('human','m',0,'2h',false,true);__wcTest.all(2);__wcTest.wardrobe();});
 await creator.waitFor();const before=await page.evaluate(()=>__wcTest.state());await page.locator('#wpRandomLook').click();assert.deepEqual(await page.evaluate(()=>__wcTest.state()),before);await page.locator('#beginBtn').evaluate(e=>e.click());await page.waitForTimeout(150);
 const after=await page.evaluate(()=>__wcTest.state());assert.notEqual(after.lk,before.lk);assert.deepEqual(after.gear,before.gear);assert.equal(after.race,before.race);
 // Preserve already-owned cosmetic appearances instead of silently replacing them.
 await page.evaluate(()=>__wcTest.cosmetic('blood'));assert.equal(await page.locator('.wp-mid .wp-coherent').count(),0);assert.equal((await page.evaluate(()=>__wcTest.state())).vis.skin,'blood');
 await page.evaluate(()=>__wcTest.cosmetic(undefined));await hero.waitFor();assert.deepEqual((await page.evaluate(()=>__wcTest.state())).gear,after.gear);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
 const stageHead=await page.locator('.wp-stage-heading').boundingBox(),stageArt=await hero.boundingBox();assert(stageArt.y>=stageHead.y+stageHead.height-2);
 assert.deepEqual(errors,[]);console.log(width+'x'+height+' passed: actual gear upgrades, random looks, all '+m.count+' body/stance/tier/helm combinations, whole illustrated hand and weapon, palette layout and persisted wardrobe.');await page.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
