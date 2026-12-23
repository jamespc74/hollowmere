// Local leaderboard regression. The browser is isolated from the production realm.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const source=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const marker='/* ---------- boot ---------- */';
const hook=`
window.__lbTest={
 fixture(){
  S=DEF();S.name='Test Hero';S.cls='warrior';S.lvl=25;S.race='human';SLOTS=[S,null,null,null];SLOT=0;entered=false;PT=null;run=null;GR=null;
  Object.assign(T,{buff:{dmg:0,crit:0},bt:{dmg:0,crit:0}});
  for(const sl of SLK) S.gear[sl]=makeItem(25,2,sl);
  MP.uid='test';MP.db={};MP.pver={};MP.praw={};MP.lbt={};MP.lbLoaded={};SC.sig='';SC.err='';SC.t=0;SC.nextAt=0;SC.failures=0;SC.busy=false;MP.busy=false;MP.scoreUid='test';
  return S;
 },
 buffs(){
  this.fixture();const a=sheetDps(),normal=stats().dmg;
  S.elixir=600;S.elixirG=600;S.fb={k:'skew',u:Date.now()+60000};S.meal={p:.2,t:600,n:'Meal'};T.bt.dmg=100;T.buff.dmg=.5;T.bt.crit=100;T.buff.crit=.2;
  PFX={dmg:.5,hp:0,crit:.2,list:[],n:2};PFXt=Date.now();
  const b=sheetDps(),buffed=stats().dmg;return {a,b,normal,buffed};
 },
 boards(){
  this.fixture();
  const mk=(n,sd,dp,extra={})=>({n,c:'warrior',l:100,sd,dp,r:0,kb:0,fl:1,fb:0,pr:4,...extra});
  const sheet={a:mk('Sheet Champion',9000,100),b:mk('Burst Champion',1000,10000),'test-0':mk('Test Hero',500,80)};
  MP.pver={};MP.lbt.sheet=sheet;MP.lbt.dmg={a:sheet.a,b:sheet.b,'test-0':sheet['test-0']};MP.lbLoaded={sheet:true,dmg:true};
  LBT='dmg';LBDM='sheet'; const h=lbHTML();LBDM='best';const d=lbHTML();
  delete MP.lbt.dmg['test-0'];S.dpsBest=999999;const pending=lbHTML();
  LBT='ks';MP.lbt.ks={valid:mk('Valid Key',1,1,{r:1280,kb:15}),bad:mk('Invalid Key',1,1,{r:3200,kb:15})};const k=lbHTML();
  LBT='fish';MP.lbt.fish={a:mk('Same Angler',1,1,{fl:50,fb:20}),b:mk('Same Angler',1,1,{fl:49,fb:90})};const f=lbHTML();
  return {sheetOrder:h.indexOf('Sheet Champion')<h.indexOf('Burst Champion'),burstOrder:d.indexOf('Burst Champion')<d.indexOf('Sheet Champion'),pending:pending.includes('Check pending')&&!pending.includes('class="me"'),keyBound:k.includes('Valid Key')&&!k.includes('Invalid Key'),fishNoMix:f.includes('Biggest 20 kg')&&!f.includes('Biggest 90 kg'),ascendedCatch:lbOk(mk('Ascended Catch',0,0,{fl:50,fb:115.3}),'fish')&&!lbOk(mk('Impossible Catch',0,0,{fl:50,fb:116.1}),'fish')};
 },
 async parsers(){
  this.fixture();const v={lt:1000,c:[{n:'Old Save',c:'warrior',l:130,dv:3,dp:80,sd:99999,kb:5}],lvh:{0:{dp:80,r:0,fl:100001,pr:4}}};const o={};lbVer('test',v,o);const old=o['test-0'];
  const l={};lbChecked('sheet','test',{lt:1000,c:v.c,lsd:100,lsdi:0},l);
  const q=[],db={collection(){return {orderBy(key){q.push(key);return {limit(){return {get:async()=>({docs:[]})}}}}}}}; const prev=PAGE;PAGE='adv';entered=true;await lbLoad(db,'sheet');const idle=q.length===0;PAGE='lb';MP.lbNext={};await lbLoad(db,'sheet');await lbLoad(db,'sheet');await lbLoad(db,'dmg');await lbLoad(db,'ks');await lbLoad(db,'fish');await lbLoad(db,'prof');PAGE=prev;entered=false;
  return {ascended:old.l===130,noUncheckedSheet:old.sd===0,legacyOnly:l['test-0'].sd===100&&l['test-0'].dp===0,correctQueries:idle&&q.join(',')==='lsd,ldp,lr,lfl,lpr'};
 },
 dps(){
  this.fixture();dpsReset();GCLK=29;DPSL.push([0,3000]);dpsBestTrack();const early=S.dpsBest||0;GCLK=30;dpsBestTrack();const best=S.dpsBest;dpsReset();S=DEF();GCLK=30;dpsBestTrack();const next=S.dpsBest||0;return {early,best,next};
 },
 async reports(){
  this.fixture();const a=lbSig();SLOTS[1]=DEF();SLOTS[1].name='Second Hero';const b=lbSig();
  MP.scoreSig=b;SC.t=0;FBAUTH={currentUser:{uid:'test',getIdToken:async()=> 'fake'}};let calls=0;
  const orig=window.fetch;window.fetch=async()=>{calls++;return {ok:calls>1,status:calls===1?503:200,json:async()=>({heroes:{},rejected:[]})}};
  try{await scReport();const first=SC.err;await scReport();const cooldown=calls===1;SC.nextAt=0;await scReport();const second=SC.err;await scReport();return {slotChanges:a!==b,retry:cooldown&&calls===2&&first.includes('temporarily unavailable')&&!second&&SC.sig===b};}
  finally{window.fetch=orig;}
 }
};
`;
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
await page.route('**/*',r=>r.request().url()==='http://mythoria.local/'?r.fulfill({contentType:'text/html',body:source.replace(marker,hook+'\n'+marker)}):r.abort());
await page.goto('http://mythoria.local/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__lbTest);
const result=await page.evaluate(async()=>({buffs:__lbTest.buffs(),boards:__lbTest.boards(),parsers:await __lbTest.parsers(),dps:__lbTest.dps(),reports:await __lbTest.reports()}));
console.log(JSON.stringify({result,errors},null,2));
assert.equal(result.buffs.a,result.buffs.b,'Hero DPS not influenced by temporary buffs');
assert.ok(result.buffs.buffed>result.buffs.normal,'Combat retains buffs');
for(const group of ['boards','parsers','reports']) for(const [k,v] of Object.entries(result[group])) assert.equal(v,true,k);
assert.deepEqual(result.dps,{early:0,best:100,next:0});assert.deepEqual(errors,[]);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});