// Exact-source unit tests, no production requests. Run: node tests/leaderboards-unit.cjs
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
for(const x of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)) new vm.Script(x[1]);
const take=(start,end)=>{const a=html.indexOf(start),b=html.indexOf(end,a);assert.ok(a>=0&&b>a,start);return html.slice(a,b)};
const original=process.env.BASELINE?fs.readFileSync(process.env.BASELINE,'utf8'):null;
const setup=`
const ACAP=130,CAP=100,KS_MAX=15,DUNG=new Array(8),NSLOT=4,FT=[['Legendary',0,0,0,25]],ZONES=new Array(8),DEVOK=false,CLS={warrior:{n:'Warrior',dmg:1,hp:1,crit:.1}};
let S={name:'Test Hero',lvl:25,cls:'warrior',race:'human',gear:{a:{power:200,vit:40}},legacy:0,elixir:0,elixirG:0,dpsBest:0,fishSk:{l:1}},SLOT=0,SLOTS=[S,null,null,null],T={bt:{dmg:0,crit:0},buff:{dmg:0,crit:0}},boost=0;
const MP={uid:'test',db:{},pver:{},praw:{}},window={MYTHORIA_SCORES:'https://invalid.local'};
const gateRef=()=>({dps:10000}),pnum=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)?Math.max(a,Math.min(b,v)):a,esc=String,fmt=String,titleOf=()=>'',ksRating=c=>c?.r||0,ksBest=c=>c?.kb||0,profTotal=c=>c?.pr||4;
const subRankM=()=>1,fbx=k=>boost*(k==='crit'?.05:.1),raMul=()=>1,zrDmg=()=>1+boost*.2,styleMul=()=>({d:1,h:1}),subM=()=>0,mealP=()=>boost*.15,petB=()=>0,mastery=()=>0,elxMul=()=>1+boost*.15,glv=()=>0,gR=()=>0,wbtM=()=>0,partyFx=()=>({dmg:boost*.3,hp:0,crit:boost*.1}),zoneEl=()=>boost?'shadow':'nature',hzf=()=>1,wx=()=>({critp:boost*.1});
let entered=true; const document={hidden:false},navigator={onLine:true}; const RETIRED=[],specParse=()=>null,pname=String,isCls=c=>c==='warrior',lkOk=()=>null,gearParse=()=>null,pstr=(v,n)=>String(v||'').slice(0,n),rlHit=()=>{}; let dirty=false,PAGE='lb';
`;
const src=setup+take('function stats(unbuffed=false)','const score=')+take('const LBX=','function hrsHTML')+take("let LBDM='sheet'","/* timed Mythic+ key")+take('const DPSL=[]','/* combat food:')+take('function plParse','/* live leaderboards:')+take("const LBF=","function mpDb(){")+`
const results={};
const a=sheetDps(),normal=stats().dmg;boost=1;S.elixir=500;T.bt.dmg=T.bt.crit=100;T.buff.dmg=.4;T.buff.crit=.2;results.unbuffed=sheetDps()===a;results.combatBuffs=stats().dmg>normal;
const mk=(n,sd,dp,x={})=>({n,c:'warrior',l:100,sd,dp,r:0,kb:0,fl:1,fb:0,pr:4,...x});
const rows={a:mk('Sheet Champion',9000,100),b:mk('Burst Champion',1000,10000),'test-0':mk('Test Hero',500,80)};
MP.lbt.sheet=rows;MP.lbt.dmg={...rows};MP.lbLoaded={sheet:true,dmg:true};LBT='dmg';LBDM='sheet';const h=lbHTML();LBDM='best';const d=lbHTML();
results.sheetOrder=h.indexOf('Sheet Champion')<h.indexOf('Burst Champion');results.burstOrder=d.indexOf('Burst Champion')<d.indexOf('Sheet Champion');
delete MP.lbt.dmg['test-0'];S.dpsBest=999999;const pending=lbHTML();results.pending=pending.includes('Check pending')&&!pending.includes('class="me"');
LBT='ks';MP.lbt.ks={valid:mk('Valid Key',1,1,{r:1280,kb:15}),bad:mk('Invalid Key',1,1,{r:3200,kb:15})};const k=lbHTML();results.keyBound=k.includes('Valid Key')&&!k.includes('Invalid Key');
LBT='fish';MP.lbt.fish={a:mk('Same Angler',1,1,{fl:50,fb:20}),b:mk('Same Angler',1,1,{fl:49,fb:90})};const f=lbHTML();results.fishNoMix=f.includes('Biggest 20 kg')&&!f.includes('Biggest 90 kg');
const v={lt:1000,c:[{n:'Old Save',c:'warrior',l:130,dv:3,dp:80,sd:99999,kb:5}],lvh:{0:{dp:80,r:0,fl:100001,pr:4}}};let o={};lbVer('test',v,o);results.ascended=o['test-0'].l===130;results.noUncheckedSheet=o['test-0'].sd===0;
o={};lbChecked('sheet','test',{lt:1000,c:v.c,lsd:100,lsdi:0},o);results.legacyOnly=o['test-0'].sd===100&&o['test-0'].dp===0;
results.fishAscended=lbOk(mk('Ascended Catch',0,0,{fl:50,fb:115.3}),'fish')&&!lbOk(mk('Impossible Catch',0,0,{fl:50,fb:116.1}),'fish');

S.dpsBest=0;dpsReset();GCLK=29;DPSL.push([0,3000]);dpsBestTrack();results.noEarlyBurst=S.dpsBest===0;GCLK=30;dpsBestTrack();results.fixedWindow=S.dpsBest===100;dpsReset();S.dpsBest=0;GCLK=30;dpsBestTrack();results.noCrossHero=S.dpsBest===0;
const sig=lbSig();SLOTS[1]={...S,name:'Second Hero'};results.slotChanges=sig!==lbSig();
(async()=>{const q=[],db={collection:()=>({orderBy:key=>({limit:()=>({get:async()=>{q.push(key);return {docs:[]}}})})})};PAGE='adv';await lbLoad(db,'sheet');const idle=q.length===0;PAGE='lb';await lbLoad(db,'sheet');await lbLoad(db,'sheet');await lbLoad(db,'dmg');await lbLoad(db,'ks');await lbLoad(db,'fish');await lbLoad(db,'prof');results.queries=idle&&q.join(',')==='lsd,ldp,lr,lfl,lpr';MP.scoreSig=lbSig();MP.scoreUid=MP.uid;SC.t=0;FBAUTH={currentUser:{uid:'test',getIdToken:async()=> 'fake'}};
let calls=0;fetch=async()=>{calls++;return{ok:calls>1,status:calls===1?503:200,json:async()=>({heroes:{},rejected:[]})}};
await scReport();const first=SC.err;await scReport();const cooldown=calls===1;SC.nextAt=0;await scReport();await scReport();results.retries=cooldown&&calls===2&&first.includes('temporarily unavailable')&&!SC.err&&SC.sig===MP.scoreSig;return results;})()
`;
(async()=>{const result=await vm.runInNewContext(src,{fetch:null,console,AbortController,setTimeout,clearTimeout});console.log(JSON.stringify(result,null,2));for(const [k,v] of Object.entries(result))assert.equal(v,true,k);})().catch(e=>{console.error(e);process.exitCode=1});