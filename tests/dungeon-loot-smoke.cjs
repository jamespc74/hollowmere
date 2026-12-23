// Local-only reward progression regression; all production network requests are blocked.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const source=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const marker='/* ---------- boot ---------- */';
const hook=`
window.__lootTest={
 fixture(level=100){
  S=DEF();S.name='Test Hero';S.cls='warrior';S.lvl=level;S.race='human';S.gold=0;S.autoEquip=false;S.autoSell=false;S.up={hone:0,core:0,ksh:0,plate:0,shard:0};SLOTS=[S,null,null,null];SLOT=0;Q=true;entered=false;GR=null;GQ2=null;run=null;RL=null;ILX=0;
  Object.assign(T,{buff:{dmg:0,crit:0},bt:{dmg:0,crit:0},dots:[],target:null});return S;
 },
 rows(d,df){const x=document.createElement('div');x.innerHTML=lootHTML(d,df);return [...x.querySelectorAll('tr')].map(r=>[...r.querySelectorAll('td')].map(t=>t.textContent)).filter(r=>r.length);},
 clear(i,df,win=true,quiet=false){let gear=[];const prevGain=gain,prevRandom=Math.random,prevIntro=showIntro;gain=it=>gear.push({level:it.ilvl,rarity:it.r,set:it.set||''});Math.random=()=>.99;showIntro=()=>{};run={d:i,df};try{endRun(win,quiet);return {gear,up:{...S.up},gold:S.gold,first:!fcLeft(DUNG[i],df),locked:!!nmLocked(DUNG[i])};}finally{gain=prevGain;Math.random=prevRandom;showIntro=prevIntro;}},
 vault(level,key){this.fixture(level);S.vault={w:ksWeek()-1,b:key};let gear=[];const old=gain,g=ILX;gain=it=>gear.push(it.ilvl);try{ksVault();ksVault();return {gear,cores:S.up.core,restored:ILX===g,claimed:S.vault.b===0,preview:ksVaultIL(level,key)};}finally{gain=old;}},
 run(){
  const out={};this.fixture(100);const d=DUNG[0];let r=this.rows(d,0);out.normalTable=r.some(x=>x[0]==='Upgrade Stones'&&x[1]==='2')&&r.some(x=>x[0].startsWith('Rare or better')&&x[2]==='40%')&&r.some(x=>x[0].startsWith('First clear:'));
  let n=this.clear(0,0);out.normal=n.up.hone===2&&n.up.core===0&&n.up.ksh===0&&n.first&&n.gear.length===2;
  let rep=this.clear(0,0);out.repeat=rep.up.hone===4&&rep.gear.length===1;
  this.fixture();let h=this.clear(0,1);out.heroic=h.up.hone===4&&h.up.core===1&&h.up.ksh===0;
  this.fixture();let m=this.clear(0,2);out.mythic=m.up.hone===6&&m.up.core===2&&m.up.ksh===1&&m.gear.some(x=>x.rarity===4);
  this.fixture();out.failed=this.clear(0,2,false).up.hone===0;this.fixture();out.quiet=this.clear(0,2,true,true).up.hone===0;
  this.fixture();S.offer={[d.id]:{b:.25,set:1}};r=this.rows(d,2);out.offer=r.some(x=>x[0].startsWith('Rare or better')&&x[2]==='65%')&&r.some(x=>x[0].startsWith('Bonus Legendary roll')&&x[2]==='17.5%')&&r.some(x=>x[2].includes('100% (offered Catalyst)'));
  const offered=this.clear(0,2);out.offeringConsumed=!S.offer[d.id]&&offered.gear.some(x=>x.set===d.id);
  this.fixture(100);const raid=DUNG.findIndex(x=>x.id==='crown'),dr=DUNG[raid];r=this.rows(dr,NM);out.raidTable=r.some(x=>x[0].includes('Epic or better, item level 105')&&x[2]==='50%')&&r.some(x=>x[0].includes('tier set piece, item level 114'))&&r.some(x=>x[0].includes('First clear: Legendary gear, item level 106'));
  const mythicRaid=this.clear(raid,NM);out.raidFirst=mythicRaid.gear.some(x=>x.level===106&&x.rarity>=4)&&mythicRaid.locked;const repeatRaid=this.clear(raid,NM);out.raidLock=repeatRaid.gear.length===0&&repeatRaid.up.ksh-mythicRaid.up.ksh===3&&this.rows(dr,NM).length===2;
  this.fixture(100);out.capCard=dungLootIL(DUNG[4],2)===100&&dungCard(DUNG[4],4).includes('loot item level');
  const max=this.vault(100,15),early=this.vault(20,1),mid=this.vault(65,10);out.vaultMax=max.gear[0]===106&&max.gear.length===1&&max.cores===18&&max.restored&&max.claimed&&max.preview===106;out.vaultEarly=early.gear[0]===23&&early.cores===4&&early.preview===23;out.vaultMid=mid.gear[0]===73&&mid.cores===13&&mid.preview===73;
  out.progression=[20,50,95,100,130].every(l=>Array.from({length:15},(_,i)=>i+1).every(k=>ksVaultIL(l,k)>=ksLootIL(l,l,k,true)&&ksVaultIL(l,k)<=106&&(k===1||ksVaultIL(l,k)>=ksVaultIL(l,k-1))));
  return out;
 }
};
`;
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});let errors=[];page.on('pageerror',e=>errors.push(String(e)));
await page.route('**/*',r=>r.request().url()==='http://mythoria.local/'?r.fulfill({contentType:'text/html',body:source.replace(marker,hook+'\n'+marker)}):r.abort());
await page.goto('http://mythoria.local/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__lootTest);
const result=await page.evaluate(()=>__lootTest.run());console.log(JSON.stringify({result,errors},null,2));
for(const [k,v] of Object.entries(result))assert.equal(v,true,k);assert.deepEqual(errors,[]);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});