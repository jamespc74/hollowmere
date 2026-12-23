// Seeded Mythic+ benchmark through the real game loop. All network requests blocked.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const source=fs.readFileSync(process.env.GAME_HTML||path.join(__dirname,'../index.html'),'utf8');
const marker='/* ---------- boot ---------- */';
const hook=`
window.__keyBench={
 run(cls,lv,i,k,rar,tier,seed,week=0,cores=false){
  const oldRandom=Math.random,oldTime=Date.now,oldTod=tod,oldIntro=showIntro,oldToast=toast,oldSave=save,oldAddXp=addXp,oldQ=Q;
  let clock=Date.UTC(2026,11,23,12)+week*7*864e5,x=seed>>>0;
  Math.random=()=>{x=(1664525*x+1013904223)>>>0;return x/4294967296};Date.now=()=>clock;tod=()=>({k:'day',night:false});showIntro=()=>{};toast=()=>{};save=()=>{};addXp=()=>{};Q=true;
  try{
   S=DEF();S.name='Isolated key benchmark';S.cls=cls;S.lvl=lv;S.race='human';S.zone=Math.max(0,ZONES.filter(z=>!z.asc&&z.min<=lv).length-1);S.gold=100000;S.autoEquip=false;S.autoSell=false;S.autoAttune=true;S.autoZone=false;S.mode='zone';
   SLOTS=[S,null,null,null];SLOT=0;entered=false;GR=null;GQ2=null;PT=null;PFX=null;run=null;RL=null;KSMY=0;ILX=0;dpsReset();
   for(const key of Object.keys(T)) delete T[key];Object.assign(T,{res:100,stun:0,cast:null,spT:5,enr:false,dots:[],lt:null,swing:0,mob:0,cd:[0,0,0,0],buff:{dmg:0,def:0,dodge:0,crit:0},bt:{dmg:0,def:0,dodge:0,crit:0},target:null,respawn:1,boss:false,dung:0,draught:0,chill:0,ls:0,sc:0,shield:0});
   for(const sl of SLK){RCAP=rar;const it=makeItem(lv,rar,sl);it.t=tier;it.power=Math.round(it.p0*(1+TST*tier));it.vit=Math.round(it.v0*(1+TST*tier));if(cores){it.so=Array.from({length:socN(it)},()=> 'ember');}S.gear[sl]=it;}RCAP=9;
   const bi=BUILDS[cls].findIndex(b=>b[1]==='Keys');if(bi>=0)tpRec(bi);
   S.hp=stats().hp;S.ks={d:i,k};S.clears[DUNG[i].id]=1;
   if(!startKey())throw Error('start failed');
   const r=run, hp=r.mobs.reduce((sum,m)=>sum+m.max,0), st=stats(), lim=r.lim;
   let ticks=0,minHp=1;
   while(run===r&&r.t<lim*3&&ticks<lim*30+100){clock+=100;tick();ticks++;if(!S.dead)minHp=Math.min(minHp,S.hp/stats().hp);}
   const cleared=run!==r&&S.mode==='zone',timed=cleared&&r.t<=lim;
   return {cls,lv,d:DUNG[i].id,k,rar,tier,seed,week,cores,cleared,timed,time:Math.round(r.t),limit:lim,ratio:+(r.t/lim).toFixed(3),rooms:r.i,total:r.mobs.length,deaths:r.deaths,remaining:T.target?Math.round(100*T.target.hp/T.target.max):0,minHp:Math.round(minHp*100),dps:Math.round(st.dmg/1.5*(1+st.crit)),hp,affixes:r.af};
  }finally{Math.random=oldRandom;Date.now=oldTime;tod=oldTod;showIntro=oldIntro;toast=oldToast;save=oldSave;addXp=oldAddXp;Q=oldQ;}
 }
};
`;
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});let errs=[];page.on('pageerror',e=>errs.push(String(e)));await page.route('**/*',r=>r.request().url()==='http://mythoria.local/'?r.fulfill({contentType:'text/html',body:source.replace(marker,hook+'\n'+marker)}):r.abort());await page.goto('http://mythoria.local/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__keyBench);
 const results=[];const configs=process.env.CONFIGS?JSON.parse(process.env.CONFIGS):[[20,0,1,3,2],[20,0,3,3,2],[50,1,1,3,4],[50,1,5,3,4],[100,0,5,4,8],[100,1,5,4,8],[100,2,5,4,8],[100,3,5,4,8],[100,4,5,4,8],[100,4,10,4,8],[100,4,15,4,10],[100,6,10,4,8]];
 for(const cfg of configs){
   const batch=await page.evaluate(({cfg,seeds})=>{const a=[];for(const cls of ['warrior','rogue','mage','priest'])for(let seed=1;seed<=seeds;seed++)a.push(__keyBench.run(cls,...cfg.slice(0,5),seed+400,cfg[5]||0,!!cfg[6]));return a;},{cfg,seeds:Number(process.env.SEEDS||3)});
   results.push(...batch);console.log(JSON.stringify({cfg,classes:batch.reduce((a,b)=>{(a[b.cls]??=[]).push([b.timed,b.time,b.rooms,b.deaths,b.remaining]);return a},{})}));
 }
 fs.writeFileSync(process.env.OUT||'/tmp/mythoria-keys/results.json',JSON.stringify(results,null,2));console.log('Errors:',JSON.stringify(errs));assert.deepEqual(errs,[]);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});