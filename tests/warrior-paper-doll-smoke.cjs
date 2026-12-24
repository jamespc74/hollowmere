const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{chromium}=require('playwright');
const game=fs.readFileSync(process.env.GAME_HTML||path.join(__dirname,'../index.html'),'utf8');
const hook=[
"window.__wp={",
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
"state(){return {stats:stats(true),style:styleCur(),name:S.name,gear:Object.fromEntries(SLK.map(k=>[k,{r:S.gear[k].r,t:S.gear[k].t,id:S.gear[k].id}]))}}",
"};"
].join('\n');
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
for(const [width,height] of [[390,844],[320,568],[1280,800]]){
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:width===390?2:1,isMobile:width<600,hasTouch:width<600});const errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 await p.addInitScript(()=>Object.defineProperty(navigator,'onLine',{get:()=>false}));
 await p.route('**/*',r=>r.request().url()==='http://mythoria.local/?warriorPrototype=1'?r.fulfill({contentType:'text/html',body:game.replace('/* ---------- boot ---------- */',hook+'\n/* ---------- boot ---------- */')}):r.request().url().startsWith('blob:')?r.continue():r.abort());
 await p.goto('http://mythoria.local/?warriorPrototype=1',{waitUntil:'domcontentloaded'});await p.evaluate(()=>__wp.start());
 const tiers=async()=>p.locator('.wp-doll [data-slot]').evaluateAll(e=>Object.fromEntries(e.map(x=>[x.dataset.slot,+x.dataset.artTier])));
 const snap=async(name)=>{await p.waitForTimeout(450);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width,'viewport overflow');assert(await p.locator('.wp-doll').isVisible());const overlays=await p.locator('.overlay.on').evaluateAll(a=>a.map(x=>({id:x.id,text:x.innerText.slice(0,120)})));if(overlays.length)console.log('overlay',overlays);assert.equal(overlays.length,0,'no overlay obscures preview');if(width===390){fs.mkdirSync(process.env.PREVIEW_DIR||path.join(__dirname,'phone'),{recursive:true});await p.screenshot({path:path.join(process.env.PREVIEW_DIR||path.join(__dirname,'phone'),name+'.png')});}};
 assert.deepEqual(await tiers(),{legs:1,feet:1,weapon:1,chest:1,head:1,shield:1});const chestIcon=()=>p.locator('.ct[data-arg="eq:chest"] [data-icon-slot="chest"]').getAttribute('data-art-tier');
 assert.equal(await chestIcon(),'1');const slotArt=await p.locator('.ct .wp-icon').evaluateAll(a=>a.map(e=>({slot:e.dataset.iconSlot,box:e.getAttribute('viewBox'),w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height})));assert.equal(slotArt.length,6);assert(slotArt.every(x=>x.box==='0 0 64 64'&&Math.abs(x.w-slotArt[0].w)<1&&Math.abs(x.h-slotArt[0].h)<1));assert.deepEqual(slotArt.map(x=>x.slot).sort(),['chest','feet','head','legs','trinket','weapon']);await snap('01-starter');
 await p.evaluate(()=>__wp.slot('weapon',4));assert.deepEqual(await tiers(),{legs:1,feet:1,weapon:3,chest:1,head:1,shield:3});await snap('02-mixed-weapon');
 await p.evaluate(()=>__wp.slot('chest',2));assert.deepEqual(await tiers(),{legs:1,feet:1,weapon:3,chest:2,head:1,shield:3});assert.equal(await chestIcon(),'2');await snap('03-mixed-chest');
 await p.evaluate(()=>__wp.setAll(2));assert.deepEqual(await tiers(),{legs:2,feet:2,weapon:2,chest:2,head:2,shield:2});await snap('04-rare');
 const blade=()=>p.locator('.wp-doll [data-slot="weapon"]').evaluate(e=>({kind:e.dataset.weaponKind,w:Math.round(e.getBoundingClientRect().width),h:Math.round(e.getBoundingClientRect().height),tier:e.dataset.artTier}));
 await p.evaluate(()=>__wp.renameWeapon('Silversteel Longsword'));const long=await blade();
 await p.evaluate(()=>__wp.renameWeapon('Silversteel Broadsword'));const broad=await blade();assert.equal(broad.kind,'broadsword');assert.notEqual(broad.w,long.w);assert.equal(broad.tier,long.tier);
 await p.evaluate(()=>__wp.renameWeapon('Silversteel Greatsword'));const great=await blade();assert.equal(great.kind,'greatsword');assert.notEqual(great.h,long.h);assert.equal(great.tier,long.tier);assert.deepEqual(await tiers(),{legs:2,feet:2,weapon:2,chest:2,head:2,shield:2});await snap('09-greatsword');
 await p.evaluate(()=>__wp.setAll(4));assert.deepEqual(await tiers(),{legs:3,feet:3,weapon:3,chest:3,head:3,shield:3});assert.equal(await chestIcon(),'3');await snap('05-legendary');
 const helmIconBefore=await p.locator('.ct[data-arg="eq:head"] .wp-icon image').getAttribute('href');const beforeVisibility=await p.evaluate(()=>__wp.state());
 await p.evaluate(()=>__wp.toggle('helm',false));assert.equal((await tiers()).head,0);assert.equal(await p.locator('.ct[data-arg="eq:head"] .wp-icon image').getAttribute('href'),helmIconBefore);assert.deepEqual(await p.evaluate(()=>__wp.state()),beforeVisibility);await snap('06-hide-helm');
 await p.evaluate(()=>__wp.toggle('armor',false));assert.deepEqual(await tiers(),{legs:0,feet:0,weapon:3,chest:0,head:0,shield:3});await p.evaluate(()=>{__wp.toggle('armor',true);__wp.toggle('helm',true);});
 await p.evaluate(()=>{__wp.setAll(2);__wp.slot('feet',2,4);});const up=await p.evaluate(()=>__wp.upgrade('feet'));assert(up.ok&&up.before===4&&up.after===5,JSON.stringify(up));assert.deepEqual(await tiers(),{legs:2,feet:3,weapon:2,chest:2,head:2,shield:2});await snap('07-boots-upgrade');
 // Existing appearance retained by fallback outside supported prototype.
 await p.evaluate(()=>__wp.character('elf','m10100','shield'));assert.equal(await p.locator('.wp-doll').count(),0);
 await p.evaluate(()=>__wp.character('human','f10100','shield'));assert.equal(await p.locator('.wp-doll').count(),0);
 await p.evaluate(()=>__wp.character('human','m10100','2h'));assert.equal(await p.locator('.wp-two').count(),1);
 await p.evaluate(()=>__wp.setAll(0));assert.deepEqual(await tiers(),{legs:1,feet:1,chest:1,head:1,weapon:1});assert.equal(await p.locator('.wp-two [data-slot="shield"]').count(),0);await snap('10-twohand-starter');
 await p.evaluate(()=>__wp.slot('weapon',4));assert.deepEqual(await tiers(),{legs:1,feet:1,chest:1,head:1,weapon:3});await snap('11-twohand-mixed');
 await p.evaluate(()=>__wp.setAll(4));assert.deepEqual(await tiers(),{legs:3,feet:3,chest:3,head:3,weapon:3});await snap('12-twohand-legendary');
 for(const race of ['human','elf','orc'])for(const sex of ['m','f']){
  await p.evaluate(([race,sex])=>__wp.creation(race,sex,true,true,'look'),[race,sex]);const root=p.locator('#cPrev .wc-doll');assert.equal(await root.count(),1);assert.equal(await root.getAttribute('data-preview-race'),race);assert.equal(await root.getAttribute('data-preview-sex'),sex);assert.equal(await root.getAttribute('data-helmet'),'off');assert.equal(await root.getAttribute('data-armor'),'on');assert.equal(await root.locator('[data-grip-tier]').count(),1);assert.equal(await root.locator('[data-slot="shield"]').count(),0);assert.equal(await root.getAttribute('data-stance'),'2h');
  await p.waitForTimeout(320);if(width===390)await p.screenshot({path:path.join(process.env.PREVIEW_DIR||path.join(__dirname,'phone'),'creation-'+race+'-'+sex+'.png')});}
 await p.evaluate(()=>__wp.creation('human','m',true,true,'gear'));assert.equal(await p.locator('#cPrev .wc-doll').getAttribute('data-helmet'),'on');await p.waitForTimeout(320);if(width===390)await p.screenshot({path:path.join(process.env.PREVIEW_DIR||path.join(__dirname,'phone'),'creation-helm-on.png')});
 await p.evaluate(()=>__wp.creation('elf','f',false,false,'gear'));assert.equal(await p.locator('#cPrev .wc-doll').getAttribute('data-armor'),'off');assert.equal(await p.locator('#cPrev .wc-doll').getAttribute('data-helmet'),'off');await p.waitForTimeout(320);if(width===390)await p.screenshot({path:path.join(process.env.PREVIEW_DIR||path.join(__dirname,'phone'),'creation-no-armor.png')});
 await p.evaluate(()=>__wp.creation('human','m',true,false,'gear'));assert.equal(await p.locator('#cPrev .wc-doll').getAttribute('data-helmet'),'on');assert.equal(await p.locator('#cPrev .wc-doll').getAttribute('data-armor'),'off');
 await p.evaluate(()=>__wp.creation('human','m',true,true,'look',true));assert.equal(await p.locator('#cPrev .wc-doll').count(),0,'unsupported custom options preserve the existing live renderer');
 assert.deepEqual(errors,[]);console.log(width+'x'+height+' Warrior paper doll passed per-slot changes, actual boots upgrades and intact appearance fallback');await p.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
