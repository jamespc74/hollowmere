// Key mechanics regression; isolated local browser, no production reads or writes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const marker='/* ---------- boot ---------- */';
const hook=`
window.__keyTest=()=>{
 Q=true;S=DEF();S.name='Fixture';S.cls='warrior';S.lvl=50;S.race='human';RL=null;entered=false;T.dots=[];T.bt={dmg:0,crit:0,def:0};
 const m={hp:1000,max:1000,ashMax:200,ash:80,ashT:5.9};
 ksShellTick(m,.2);const partial=m.ash===130&&m.ashT===0;
 m.ash=0;for(let n=0;n<150;n++)ksShellTick(m,.1);const staysBroken=m.ash===0;
 m.ash=190;m.ashT=5.9;ksShellTick(m,.2);const capped=m.ash===200;
 m.ash=0;m.ashT=0;T.target=m;run={key:5,i:0,mobs:[{...m,ash:200}],t:20,deaths:0};die();const deathPreserves=run.mobs[0].ash===0&&run.deaths===1&&run.t===35;
 const starter=ksClassAdj(20,'rogue'),mid=ksClassAdj(35,'rogue'),late=ksClassAdj(100,'rogue'),war=ksClassAdj(100,'warrior'),mage=ksClassAdj(35,'mage'),priest=ksClassAdj(100,'priest');
 return {partial,staysBroken,capped,deathPreserves,starterNeutral:starter.hp===1&&starter.dm===1,midEase:mid.hp<1&&mid.dm<1&&mage.hp<1&&mage.dm<1,lateParity:late.hp>1&&war.hp<1&&priest.hp===1};
};
`;
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{const p=await b.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));await p.route('**/*',r=>r.request().url()==='http://mythoria.local/'?r.fulfill({contentType:'text/html',body:html.replace(marker,hook+'\n'+marker)}):r.abort());await p.goto('http://mythoria.local/',{waitUntil:'domcontentloaded'});const out=await p.evaluate(()=>__keyTest());console.log(JSON.stringify({out,errors}));for(const [k,v] of Object.entries(out))assert.equal(v,true,k);assert.deepEqual(errors,[]);}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});