// Real client inventory, save, and UI tests. Block every network request.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'), marker='/* ---------- boot ---------- */';
const hook=`
window.__gearTest=()=>{
 Q=true;S=DEF();S.name='Offline Inventory Fixture';S.cls='warrior';S.race='human';S.lvl=100;S.peakL=100;S.gold=1000000;SLOTS=[S,null,null,null];SLOT=0;entered=true;S.autoEquip=false;S.autoJ='off';
 const mk=(sl='head',r=2)=>makeItem(30,r,sl);for(const sl of SLK) S.gear[sl]=makeItem(100,4,sl);
 S.bag=Array.from({length:BAGMAX},()=>Object.assign(mk(),{lock:true}));S.bank=Array.from({length:bkCap()},()=>mk());const oldIds=S.bag.map(x=>x.id),bankIds=S.bank.map(x=>x.id);
 const incoming=makeItem(100,4,'head');stash(incoming);
 S.gear.head.so=['ember','viper','storm'];S.gear.head.xs=2;const newHead=makeItem(100,4,'head');const oldHead=S.gear.head;S.autoEquip=true;newHead.power=oldHead.power+100;newHead.p0=newHead.power;newHead.vit=oldHead.vit+100;newHead.v0=newHead.vit;gain(newHead,true);const tradeNotAuto=S.gear.head===oldHead&&S.bank.includes(newHead);openItem('bank:'+S.bank.indexOf(newHead));$('#itemBody [data-act="itequip"]').click();
 const coreInv=coresOf();const state={tradeNotAuto,preserved:oldIds.every(id=>S.bag.some(x=>x.id===id)),banked:bankIds.every(id=>S.bank.some(x=>x.id===id)),overflow:S.bank.length>bkCap(),incoming:S.bank.some(x=>x.id===incoming.id),newHead:S.gear.head===newHead,oldHead:S.bank.some(x=>x.id===oldHead.id),moved:newHead.so[0]==='ember',returned:coreInv.viper===1&&coreInv.storm===1};
 S.cores.aegis=1;IM=newHead;socket('0:aegis');state.replaced=newHead.so[0]==='aegis'&&S.cores.ember===1&&S.cores.aegis===0;
 save();const restored=JSON.parse(localStorage.getItem(SAVEKEY2)).s[0];state.persisted=restored.bank.some(x=>x.id===incoming.id)&&restored.cores.ember===1&&restored.cores.viper===1&&restored.gear.head.so[0]==='aegis';
 const page=tabHTML('bank');state.warning=page.includes('Protected loot overflow:')&&page.includes('extra item(s) kept safe');
 const original=window.confirm;let confirms=0;window.confirm=()=>{confirms++;return false;};try{state.cancel=confirmGearDisposal([incoming],'Sell')===false&&confirms===1;}finally{window.confirm=original;}
 return state;
};
`;
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{const p=await b.newPage({viewport:{width:390,height:844}}),errors=[];p.on('pageerror',e=>errors.push(String(e)));await p.route('**/*',r=>r.request().url()==='http://mythoria.local/'?r.fulfill({contentType:'text/html',body:html.replace(marker,hook+'\n'+marker)}):r.abort());await p.goto('http://mythoria.local/',{waitUntil:'domcontentloaded'});const result=await p.evaluate(()=>__gearTest());for(const [k,v] of Object.entries(result))assert.equal(v,true,k);assert.deepEqual(errors,[]);console.log(JSON.stringify(result,null,2));}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
