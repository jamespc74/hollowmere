const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{chromium}=require('playwright');
const game=fs.readFileSync(process.env.GAME_HTML||path.join(__dirname,'../index.html'),'utf8');
const hook=[
"window.__wp={ready(){return !!WARRIOR_PAPER;},artCount(){return {heads:Object.values(WARRIOR_PAPER.customHeads).reduce((n,a)=>n+a.length,0),unique:new Set(Object.values(WARRIOR_PAPER.customHeads).flat().map(x=>x.data)).size};},",
"start(){localStorage.setItem('mythoria.tips','0');Q=true;GFX='high';gfxApply();S=DEF();S.name='Prototype Warrior';S.cls='warrior';S.race='human';S.lk=DEFLK;S.stance='shield';S.lvl=100;S.zone=4;S.zp=99;S.zbp=99;S.gold=500000;S.vis={helm:true,armor:true};S.autoEquip=false;S.autoZone=false;SLOTS=[S,null,null,null];SLOT=0;entered=true;PT=null;run=null;$('#login').classList.remove('on');stReset();T.target=null;T.respawn=10000000; starterKit();S.hp=stats().hp;setPage('hero');renderAbar();renderAll();renderPage();Q=true;},",
`item(slot,r,t=0){const it=makeItem(r>=4?100:r>=2?55:6,r===0?2:r,slot);it.r=r===0?2:r;it.t=t;if(r===0){it.st=1;it.name="Initiate's "+(slot==='weapon'?'Iron Longsword':slot==='head'?'Iron Greathelm':slot==='chest'?'Iron Breastplate':slot==='legs'?'Iron Legplates':slot==='feet'?'Iron Sabatons':'Charm');}S.gear[slot]=it;return it;},`,
"setAll(r){for(const k of SLK)this.item(k,r);S.hp=stats().hp;dirty=true;if(PAGE==='hero')renderPage();},",
"slot(k,r,t=0){this.item(k,r,t);renderPage();},",
"renameWeapon(name){S.gear.weapon.name=name;renderPage();},",
"upgrade(k){S.up.hone=10000;S.up.plate=10000;S.up.core=10000;S.up.shard=10000;S.gold=100000000;const it=S.gear[k],before=it.t;const ok=doUp(it);renderPage();return {ok,before,after:it.t};},",
"toggle(k,on){S.vis[k]=on;renderPage();},",
"parts(){return wpParts(S);},",
"character(race,lk,stance){S.race=race;S.lk=lk;S.stance=stance;renderPage();},",
"creation(race='human',sex='m',helm=true,armor=true,tab='cls',custom=false){EDITLK=false;pickCls='warrior';pickRace=race;pickFac=race==='elf'?'dusk':'dawn';PLK=lkParse(DEFLK);PLK.g=sex;if(custom)PLK.hc=3;PVIS={helm,armor};CCT=tab;$('#create').classList.add('on');renderCreate();},",
"look(lk,race,stance,helm=true,armor=true){S.lk=lk;S.race=race;S.stance=stance;S.vis={helm,armor};renderPage();},",
"wardrobe(){openLook();},",
"closeWardrobe(){endLook();$('#create').classList.remove('on');renderPage();},",
"currentLook(){return {lk:S.lk,race:S.race,stance:S.stance,vis:S.vis};},",
"state(){return {stats:stats(true),style:styleCur(),name:S.name,gear:Object.fromEntries(SLK.map(k=>[k,{r:S.gear[k].r,t:S.gear[k].t,id:S.gear[k].id}]))}}",
"};"
].join('\n');
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
for(const [width,height] of [[390,844],[320,568],[1280,800]]){
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:width===390?2:1,isMobile:width<600,hasTouch:width<600});const errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 await p.addInitScript(()=>Object.defineProperty(navigator,'onLine',{get:()=>false}));
 await p.route('**/*',r=>r.request().url()==='http://mythoria.local/warrior-art.js'?r.fulfill({contentType:'text/javascript',body:fs.readFileSync(process.env.ART_JS||path.join(__dirname,'../warrior-art.js'),'utf8')}):r.request().url()==='http://mythoria.local/?warriorPrototype=1'?r.fulfill({contentType:'text/html',body:game.replace('/* ---------- boot ---------- */',hook+'\n/* ---------- boot ---------- */')}):r.request().url().startsWith('blob:')?r.continue():r.abort());
 await p.goto('http://mythoria.local/?warriorPrototype=1',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__wp&&__wp.ready());await p.evaluate(()=>__wp.start());assert.deepEqual(await p.evaluate(()=>__wp.artCount()),{heads:24,unique:24});
 const tiers=async()=>p.locator('.wp-mid .wp-doll [data-slot]').evaluateAll(e=>Object.fromEntries(e.map(x=>[x.dataset.slot,+x.dataset.artTier])));
 const snap=async(name)=>{await p.waitForTimeout(width===390?450:80);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width,'viewport overflow');assert(await p.locator('.wp-mid .wp-doll').isVisible());const overlays=await p.locator('.overlay.on').evaluateAll(a=>a.map(x=>({id:x.id,text:x.innerText.slice(0,120)})));if(overlays.length)console.log('overlay',overlays);assert.equal(overlays.length,0,'no overlay obscures preview');if(width===390){fs.mkdirSync(process.env.PREVIEW_DIR||path.join(__dirname,'phone'),{recursive:true});await p.screenshot({path:path.join(process.env.PREVIEW_DIR||path.join(__dirname,'phone'),name+'.png')});}};

 await p.evaluate(()=>{__wp.look('m10100','human','2h',true,true);__wp.setAll(0);});await snap('folio-starter');
 assert.equal(await p.locator('.wp-cscr').count(),1);assert.equal(await p.locator('.wp-stage-heading .wp-visibility button').count(),2);const stageHead=await p.locator('.wp-stage-heading').boundingBox(),stageArt=await p.locator('.wp-mid .wp-doll').boundingBox();assert(stageArt.y>=stageHead.y+stageHead.height-2,'equipment heading must not cover hero');
 assert.equal(await p.locator('.ct .wp-slot-name').count(),6);
 await p.evaluate(()=>{__wp.look('m30100','orc','2h',false,true);__wp.setAll(4);});await snap('folio-legendary');
 await p.evaluate(()=>__wp.creation('human','m',false,true,'look'));
 assert.equal(await p.locator('#create.wp-create').count(),1);const footer=await p.locator('#create .cc-foot').boundingBox();assert(footer&&footer.y+footer.height<=height+1,'creation footer in viewport');await p.waitForTimeout(200);
 if(width===390){await p.screenshot({path:path.join(process.env.PREVIEW_DIR,'folio-creation.png')});}
 const root=p.locator('#cPrev .wc-doll');assert.equal(await root.count(),1);
 for(const k of ['lkSk','lkHs','lkHc','lkEc'])assert(!(await p.locator('#'+k).isVisible()),k+' hidden');
 const random=p.locator('#wpRandomLook');assert(await random.isVisible());const body=await root.getAttribute('data-preview-sex'),race=await root.getAttribute('data-preview-race');
 const read=()=>root.locator('[data-hairstyle]').evaluate(e=>[e.dataset.hairstyle,e.dataset.skinTone,e.dataset.hairColor,e.dataset.eyeColor].join(':'));
 let prior=await read();for(let i=0;i<5;i++){await random.click();let current=await read();assert.notEqual(current,prior);assert.equal(await root.getAttribute('data-preview-sex'),body);assert.equal(await root.getAttribute('data-preview-race'),race);prior=current;}
 await p.waitForTimeout(180);if(width===390)await p.screenshot({path:path.join(process.env.PREVIEW_DIR,'folio-random-look.png')});
 await p.locator('#create button[data-cct="gear"]').evaluate(e=>e.click());assert(!(await p.locator('#lkOd').isVisible()));await p.waitForTimeout(180);if(width===390)await p.screenshot({path:path.join(process.env.PREVIEW_DIR,'folio-armor.png')});
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
 assert.deepEqual(errors,[]);console.log(width+'x'+height+' Warrior folio, randomized look, hidden color controls and fixed viewport passed');await p.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
