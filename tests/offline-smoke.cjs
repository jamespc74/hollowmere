// Offline-only browser regression and seeded combat fixtures. No production requests are permitted.
const fs=require('node:fs'), path=require('node:path'), {chromium}=require('playwright'), assert=require('node:assert/strict');
const html=fs.readFileSync(process.env.GAME_HTML || path.join(__dirname,'../index.html'),'utf8');
const baseline=process.env.BASELINE==='1';
const marker='/* ---------- boot ---------- */';
assert.equal(html.split(marker).length,2);
const hook=`
window.__test = {
 fixture(cls='warrior',level=25) {
  S=DEF(); S.name='Local test hero'; S.cls=cls; S.lvl=level; S.race='human'; S.gold=10000; S.gqFill=false; S.autoEquip=false; S.autoSell=false;
  SLOTS=[S,null,null,null]; SLOT=0; GQ2=null; GR=null; run=null; HCPK=null; Object.keys(DSEL).forEach(k=>delete DSEL[k]); PVL=[]; Q=true; entered=false; 
  for(const k of Object.keys(T)) delete T[k]; Object.assign(T,{res:50,stun:0,cast:null,spT:5,enr:false,dots:[],lt:null,swing:0,mob:0,cd:[0,0,0,0],buff:{dmg:0,def:0,dodge:0,crit:0},bt:{dmg:0,def:0,dodge:0,crit:0},target:null,respawn:1,boss:false,dung:0,draught:0,chill:0,ls:0,sc:0,shield:0});
  for(const sl of SLK){ RCAP=2; S.gear[sl]=makeItem(level,2,sl); RCAP=9; }
  S.hp=stats().hp; return S;
 },
 queue() {return GQ2},
 join:gqJoin, start:gqStart, leave:gqLeave, recover(){GQ2=null;return gqReturnKey()}, exit:()=>{entered=true; toSelect(); return JSON.parse(localStorage.getItem(SAVEKEY2)).s[0]},
 key(i,d){const id=DUNG[i].id; S.clears[id+':'+(d-1)]=1; dkOf()[id+':'+d]=1; return id+':'+d;},
 why(i,d){return dfWhy(DUNG[i],d)},
 card(i,d){DSEL[DUNG[i].id]=d; return dungCard(DUNG[i],i)},
 wiki(){return WIKI.find(x=>x[0]==='dungeons')[3]()},
 wikiRaid(){return WIKI.find(x=>x[0]==='raids')[3]()},
 first(){return DUNG[0]},
 hire:mercHire,dismiss:mercDismiss, cost:mercCost,
 copies(){PVL=[{key:'f'.repeat(40),n:'Offline copy',c:'priest',L:S.lvl,t:Date.now(),dmg:100,hp:1000}]},
 state(){return S},
 encounter(cls,lv,kind,seed){
  const oldRandom=Math.random, oldTime=Date.now, oldTod=tod; tod=()=>({k:'day',night:false}); let clock=Date.UTC(2026,11,23,12), x=seed>>>0;
  Math.random=()=>{x=(1664525*x+1013904223)>>>0;return x/4294967296}; Date.now=()=>clock;
  try {
   this.fixture(cls,lv); const hp0=S.hp, z=ZONES[0]; T.target=kind==='gate'?gateBoss(0):mkMob(z.mobs[0],lv+(kind==='elite'?1:0),kind==='elite'?(typeof zoneEliteMods==='function'?zoneEliteMods():{hp:2.6,dmg:1.3}):{});
   if(kind==='gate'){T.target.gate=true;T.target.elite=true} else if(kind==='elite') T.target.elite=true;
   const target=T.target;
   let ticks=0,min=1;
   while(ticks<18000&&T.target===target&&!S.dead){clock+=100;tick();ticks++;min=Math.min(min,S.hp/stats().hp);}
   return {won:!S.dead&&target.hp<=0,time:ticks/10,minHp:Math.round(min*100),endHp:Math.round(S.hp/stats().hp*100),startHp:hp0};
  } finally {Math.random=oldRandom;Date.now=oldTime;tod=oldTod}
 }
}; 
`;
const instrumented=html.replace(marker,hook+'\n'+marker);
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 const errors=[]; page.on('pageerror',e=>errors.push(String(e)));
 await page.route('**/*',r=>r.request().url()==='http://mythoria.local/'?r.fulfill({contentType:'text/html',body:instrumented}):r.abort());
 await page.goto('http://mythoria.local/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__test);
 if(!baseline){
 const result=await page.evaluate(()=>{
  const t=__test, out={}, s=t.fixture();
  const k=t.key(0,1); out.first=t.first().n;
  out.wiki=t.wiki().includes('Dungeons have three difficulties')&&t.wiki().includes('dungeon level +10')&&!t.wiki().includes('dungeon level +15');
  out.raid=t.wikiRaid().includes('Mythic');
  out.locked=t.card(0,2).includes('Clear '+t.first().n+' on Heroic first');
  out.ready=t.card(0,1).includes('data-act="gqjoin"');
  t.join(0,1,'tank'); out.queued=t.queue()?.k==='0:1'&&s.dkey[k]===0&&t.card(0,1).includes('Queued');
  out.other=t.card(0,0).includes('Leave your current queue'); t.join(0,0,'tank');
  out.blockSwitch=t.queue()?.k==='0:1'&&s.dkey[k]===0; t.leave(); out.refund=s.dkey[k]===1;
  t.join(0,1,'tank'); out.exitRefund=t.exit().dkey[k]===1;
  const recover=t.fixture();const rk=t.key(0,1);t.join(0,1,'tank');out.persistHold=recover.qKeyHold===rk;out.recover=t.recover()&&recover.dkey[rk]===1&&!recover.qKeyHold&&!t.recover();
  const party=t.fixture();const pk=t.key(0,1);party.dkey[pk]=0;party.pkey=1;t.join(0,1,'tank');out.partyReserved=party.pkey===0&&party.qKeyHold==='pkey';t.leave();out.partyRefund=party.pkey===1&&!party.qKeyHold;
  const ready=t.fixture();const consumed=t.key(0,1);t.join(0,1,'tank');t.hire('0:1','heal',true);t.hire('0:1','dps',true);t.hire('0:1','dps',true);t.start('0:1');out.startConsumes=ready.dkey[consumed]===0&&!ready.qKeyHold&&!t.queue()&&ready.mode==='group';
  const a=t.fixture(); t.join(0,0,'tank'); const base=t.cost(false,'heal'), discounted=Math.round(base*.6);
  a.gold=discounted; t.copies(); out.afford=t.hire('0:0','heal',true)===discounted&&a.gold===0;
  a.lvl=26; t.dismiss(0); out.copyRefund=a.gold===Math.round(discounted*.5);
  const b=t.fixture(); t.join(0,0,'tank'); b.gold=base; out.regular=t.hire('0:0','heal',true)===base&&b.gold===0; b.lvl=26; t.dismiss(0);out.regularRefund=b.gold===Math.round(base*.5);
  return out;
 });
 console.log('Dungeon regression:',JSON.stringify(result)); console.log('Page errors:',errors);
 assert.equal(errors.length,0); for(const [k,v] of Object.entries(result)) if(k!=='first') assert.equal(v,true,k);
 // Render the actual patched card inside the browser to check narrow-width controls.
 await page.evaluate(()=>{__test.fixture(); const card=__test.card(0,1);const el=document.createElement('main');el.id='test-card';el.style.cssText='position:absolute;inset:0 8px auto;z-index:100000;background:#12151d;padding:8px';el.innerHTML=card;document.body.append(el);el.querySelector('details').open=true;});
 console.log('Mobile card:',await page.locator('#test-card').evaluate(e=>({width:e.clientWidth,scrollWidth:e.scrollWidth,lock:e.querySelector('.gqbox').innerText})));
 if(process.env.SCREENSHOT) await page.screenshot({path:process.env.SCREENSHOT});
 }
 const batch=await page.evaluate(()=>{
 const rows=[];for(const cls of ['warrior','rogue','mage','priest'])for(const [lv,kind] of [[12,'normal'],[15,'normal'],[19,'normal'],[19,'elite'],[20,'gate']]){
  const r=[]; for(let n=1;n<=20;n++)r.push(__test.encounter(cls,lv,kind,n+300));let w=r.filter(x=>x.won);
  rows.push({cls,lv,kind,wins:w.length,total:r.length,median:w.length?w.map(x=>x.time).sort((a,b)=>a-b)[Math.floor(w.length/2)]:null,medianMinHp:r.map(x=>x.minHp).sort((a,b)=>a-b)[Math.floor(r.length/2)]});
 }return rows;
 });
 console.log('Balance fixtures:',JSON.stringify(batch));if(process.env.RESULTS) fs.writeFileSync(process.env.RESULTS,JSON.stringify(batch,null,2));
 assert.equal(errors.length,0,'unexpected browser errors');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
