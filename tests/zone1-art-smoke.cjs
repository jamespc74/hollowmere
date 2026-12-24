// Offline real-game battle preview. Route all requests except the isolated HTML to abort.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync(process.env.GAME_HTML||path.join(__dirname,'../index.html'),'utf8'),marker='/* ---------- boot ---------- */', out=process.env.PREVIEW_DIR, baseline=process.env.BASELINE_MODE==='1';
const hook=`
window.__zonePreview={
 start(name,zi=0,boss=false,day='day'){
  localStorage.setItem('mythoria.tips','0');Q=true;S=DEF();S.name='Preview Warrior';S.cls='warrior';S.race='human';S.lvl=zi?22:12;S.zone=zi;S.mode='zone';S.autoWB=false;S.autoEquip=false;S.gold=2500;SLOTS=[S,null,null,null];SLOT=0;entered=true;PT=null;run=null;
  for(const sl of SLK)S.gear[sl]=makeItem(S.lvl,2,sl);S.hp=stats().hp;
  $('#login').classList.remove('on');stReset();setPage('adv');renderAbar();renderAll();
  const mob=mkMob(name,boss?20:S.lvl,{boss,gate:boss});T.target=mob;T.respawn=0;mob.hp=Math.round(mob.max*.78);
  Q=false;updateBars();syncStage();if(day==='night') $('#stTod').style.background=TODCSS.night;else $('#stTod').style.background='none';$('#stWx').innerHTML='';Q=true;
  return {name:mob.name,monster:!!$('#stMonIn svg'),painted:$('#stage').classList.contains('zpaint1'),bg:!!$('#stBg .z1bg'),src:$('#stMonIn image')?.getAttribute('href')||'',boss:$('#stMon').classList.contains('boss')};
 },
 motion(){const e=$('#stMonIn');Q=false;stageHit(false,false);Q=true;return {animations:e.getAnimations().length,connected:e.isConnected};},
 exitZone(){return this.start('Rotfang Wolf',1,false);}
};
`;
const creatures=['Gnarled Boar','Vale Wolf','Mossmaw Toad','Thistle Imp','Briar Rat','Thornback Stag','Old Thistletusk'];
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const [width,height] of [[390,844],[320,568],[1280,800]]){const p=await b.newPage({viewport:{width,height},deviceScaleFactor:width===390?2:1,isMobile:width<600,hasTouch:width<600,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(String(e)));await p.addInitScript(()=>Object.defineProperty(navigator,'onLine',{get:()=>false}));await p.route('**/*',r=>r.request().url()==='http://mythoria.local/'?r.fulfill({contentType:'text/html',body:html.replace(marker,hook+'\n'+marker)}):r.abort());await p.goto('http://mythoria.local/',{waitUntil:'domcontentloaded'});
 for(const name of width===390?creatures:['Gnarled Boar','Old Thistletusk']){const data=await p.evaluate(([name,boss])=>__zonePreview.start(name,0,boss),[name,name==='Old Thistletusk']);assert.equal(data.name,name);assert(data.monster);assert.equal(data.boss,name==='Old Thistletusk');if(!baseline){assert(data.painted&&data.bg, name+' background');assert(data.src.startsWith('data:image/webp;base64,'),name+' sprite');const loaded=await p.evaluate(async()=>{const bg=document.querySelector('#stBg .z1bg'),sprite=document.querySelector('#stMonIn image').getAttribute('href'),i=new Image();i.src=sprite;await Promise.all([bg.decode(),i.decode()]);return [bg.naturalWidth,i.naturalWidth,i.naturalHeight];});assert(loaded.every(n=>n>0),'decoded art');}
 await p.waitForTimeout(700);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width,'viewport overflow');if(out&&width===390&&['Gnarled Boar','Mossmaw Toad','Old Thistletusk'].includes(name)){fs.mkdirSync(out,{recursive:true});await p.screenshot({path:path.join(out,name.toLowerCase().replaceAll(' ','-')+'.png')});}
 if(!baseline){const motion=await p.evaluate(()=>__zonePreview.motion());assert(motion.connected&&motion.animations>0,'monster hit animation stays active');}}
 if(!baseline){const other=await p.evaluate(()=>__zonePreview.exitZone());assert(!other.painted&&!other.bg,'other zone not changed');}
 assert.deepEqual(errors,[],width+' page errors');console.log(width+'x'+height+' Zone 1 preview passed');await p.close();
 }
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
