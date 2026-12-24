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
for(const [width,height] of [[390,844]]){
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
 const snap=async(name)=>{if(width<600){fs.mkdirSync(process.env.PREVIEW_DIR,{recursive:true});await page.waitForTimeout(300);await page.screenshot({path:path.join(process.env.PREVIEW_DIR,width+'-'+name+'.png')});}};
 await page.evaluate(()=>{__wcTest.look('human','m',1,'shield',false,true);__wcTest.all(4);});
 await hero.waitFor();assert.equal(await hero.locator('[data-painted-weapon=true]').count(),1);assert.equal(await hero.locator('[data-integral-shield=true]').count(),1);
 const fit=await page.evaluate(()=>{const b=s=>{const d=document.querySelector(s).getBoundingClientRect();return {top:Math.round(d.top),bottom:Math.round(d.bottom),height:Math.round(d.height)}};return {hero:b('#heroBody .wp-cscr'),stage:b('#heroBody .wp-cscr .cs-stage'),stats:b('#heroBody .wp-cscr .cs-stats'),actions:b('#heroBody .wp-cscr .cs-btns'),nav:b('#bnav'),height:innerHeight,round:getComputedStyle(document.querySelector('#heroBody .wp-cscr .ct')).borderRadius,navPosition:getComputedStyle(document.querySelector('#bnav')).position}});
 console.log('FIT',width,JSON.stringify(fit));assert.equal(fit.nav.bottom,height);assert.equal(fit.navPosition,'fixed');assert.equal(fit.round,'12px');assert.equal(await page.locator('#heroBody .wp-cscr .cs-crest').count(),1);assert(!(await page.locator('#heroBody .wp-cscr .cs-crest').isVisible()),'legacy crest hidden only on Warrior header');
 if(width>=390)assert(fit.actions.bottom<=fit.nav.top-8,'hero controls should finish with breathing room above the nav');
 if(width===320){await page.evaluate(()=>{let el=document.querySelector('#heroBody .wp-cscr .cs-btns');for(let n=el;n;n=n.parentElement){if(n.scrollHeight>n.clientHeight+2)n.scrollTop=n.scrollHeight;}window.scrollTo(0,document.documentElement.scrollHeight);});await page.waitForTimeout(250);const bottom=await page.locator('#heroBody .wp-cscr .cs-btns').boundingBox(),nav=await page.locator('#bnav').boundingBox();assert(bottom.y+bottom.height<=nav.y-8,'short phone can scroll to a clear gap above nav');await snap('bottom-scroll');}
 const opts=page.locator('#heroBody .wp-hero-options');
 assert.equal(await opts.count(),1);assert.equal(await opts.evaluate(e=>e.open),false);
 assert(!(await opts.locator('[data-act="subopen"]').isVisible()));
 await snap('hero-clean');
 await opts.locator('summary[aria-label="Hero options"]').click();
 assert(await opts.evaluate(e=>e.open));
 for(const selector of ['[data-act="subopen"]','[data-act="rsjournal"]','[data-act="heroes"]','[data-arg="asc"]','.hfold summary','[data-arg="helm"]','[data-arg="armor"]'])assert(await opts.locator(selector).isVisible(),selector+' accessible');
 await snap('hero-options-open');
 await opts.locator('[data-act="vis"][data-arg="helm"]').click();await page.waitForTimeout(150);assert.equal((await page.evaluate(()=>__wcTest.state())).vis.helm,true);
 assert(await opts.evaluate(e=>e.open));await opts.locator('[data-act="vis"][data-arg="helm"]').click();await page.waitForTimeout(100);
 await opts.locator('summary[aria-label="Hero options"]').click();await snap('hero-closed-again');
 const m={count:1};
 assert.deepEqual(errors,[]);console.log(width+'x'+height+' passed: rounded equipment slots, pinned nav, full painted weapon/shield, clear gap above navigation (scroll if short phone).');await page.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
