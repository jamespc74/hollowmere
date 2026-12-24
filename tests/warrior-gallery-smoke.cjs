const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{chromium}=require('playwright');
const dir=process.env.PREVIEW_SOURCE||path.resolve(__dirname,"..");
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
"state(){return {gold:S.gold,lc:S.lc,race:S.race,lk:S.lk,stance:S.stance,vis:S.vis,gear:Object.fromEntries(SLK.map(k=>[k,[S.gear[k]?.id,S.gear[k]?.r,S.gear[k]?.t]])),stats:stats(true)}},",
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
 await page.locator('.wp-mid .wp-coherent').waitFor();
 await page.evaluate(()=>{__wcTest.look('elf','m',1,'shield',false,true);__wcTest.all(4)});
 await page.waitForFunction(()=>__wcTest.loaded('elfm'));
 const state=await page.evaluate(()=>__wcTest.state());
 await page.evaluate(()=>__wcTest.wardrobe());
 await page.waitForFunction(()=>__wcTest.loaded('elff')&&document.querySelectorAll('#wpGallery .wp-gallery-card:not([disabled])').length===4);
 const cards=page.locator('#wpGallery .wp-gallery-card');
 assert.equal(await cards.count(),4);
 assert.equal(await page.locator('#wpGallery [data-wp-look="m:1"]').getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('#cPrev .wp-coherent').getAttribute('data-preset'),'1');
 const img=await page.locator('#wpGallery img').evaluateAll(es=>es.every(e=>e.complete&&e.naturalWidth>0));assert(img,'Gallery portraits decoded');
 fs.mkdirSync(path.join(dir,'appearance-gallery'),{recursive:true});
 await page.screenshot({path:path.join(dir,'appearance-gallery',width+'-elf-gallery.png')});
 // selecting updates the live preview, but not the saved hero until Apply.
 await page.locator('#wpGallery [data-wp-look="f:0"]').click();
 assert.equal(await page.locator('#cPrev .wp-coherent').getAttribute('data-preview-sex'),'f');
 assert.equal(await page.locator('#cPrev .wp-coherent').getAttribute('data-preset'),'0');
 assert.deepEqual(await page.evaluate(()=>__wcTest.state()),state,'Preview must not modify real hero');
 await page.locator('#wpRandomLook').click();
 assert.equal(await page.locator('#cPrev .wp-coherent').getAttribute('data-preview-sex'),'f');
 assert.equal(await page.locator('#cPrev .wp-coherent').getAttribute('data-preset'),'1');
 await page.locator('#cancelCreate').click();
 assert.deepEqual(await page.evaluate(()=>__wcTest.state()),state,'Cancel must not modify real hero');
 await page.evaluate(()=>__wcTest.wardrobe());
 await page.locator('#wpGallery [data-wp-look="f:0"]').click();
 await page.locator('#beginBtn').click();
 const newState=await page.evaluate(()=>__wcTest.state());
 assert(newState.lk.startsWith('f'));assert.equal(newState.race,state.race);assert.equal(newState.stance,state.stance);assert.equal(newState.gold,state.gold);assert.deepEqual(newState.gear,state.gear);assert.deepEqual(newState.stats,state.stats);
 await page.evaluate(()=>__wcTest.wardrobe());assert.equal(await page.locator('#wpGallery [data-wp-look="f:0"]').getAttribute('aria-pressed'),'true');
 await page.locator('#cancelCreate').click();
 await page.evaluate(()=>__wcTest.creation('human','m',0));await page.waitForFunction(()=>__wcTest.loaded('humanm')&&__wcTest.loaded('humanf'));await page.locator('#wpGallery [data-wp-look="m:1"]').click();assert.equal(await page.locator('#cPrev .wp-coherent').getAttribute('data-preset'),'1');
 await page.screenshot({path:path.join(dir,'appearance-gallery',width+'-human-creation-gallery.png')});
 await page.evaluate(()=>__wcTest.creation('orc','m',0));await page.waitForFunction(()=>__wcTest.loaded('orcm')&&__wcTest.loaded('orcf')&&document.querySelectorAll('#wpGallery .wp-gallery-card:not([disabled])').length===4);
 for(const g of ['m','f'])for(const i of [0,1]){await page.locator('#wpGallery [data-wp-look="'+g+':'+i+'"]').click();assert.equal(await page.locator('#cPrev .wp-coherent').getAttribute('data-preview-sex'),g);assert.equal(await page.locator('#cPrev .wp-coherent').getAttribute('data-preset'),String(i));}
 await page.screenshot({path:path.join(dir,'appearance-gallery',width+'-orc-creation-gallery.png')});

 assert.deepEqual(errors,[]);
 console.log('PASS',width,height,'four visible choices per race, exact portrait assets, select/random/cancel/apply, preserved gear and stats; no external requests succeeded');await page.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
