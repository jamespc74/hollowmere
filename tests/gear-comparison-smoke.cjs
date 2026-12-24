// Real-game gear preview regression; no production requests or player saves.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),marker='/* ---------- boot ---------- */';
const hook=`
window.__compareTest={
 fixture(cls='warrior'){
  Q=true;S=DEF();S.name='Local Preview Fixture';S.cls=cls;S.race='human';S.lvl=100;S.peakL=100;S.gold=1000000;S.autoEquip=true;S.autoJ='sell';S.ajR=4;SLOTS=[S,null,null,null];SLOT=0;entered=true;PT=null;run=null;
  for(const sl of SLK) S.gear[sl]=makeItem(100,4,sl);S.hp=stats().hp;
  return S;
 },
 clone(slot,props={}){const old=S.gear[slot];return Object.assign({},old,{id:uid++,so:[],x:undefined,set:undefined,sd:undefined},props);},
 checks(){
 const out={};for(const cls of PLAYCLS){this.fixture(cls);const old=S.gear.head;const eq=this.clone('head'),higher=this.clone('head',{power:old.power+100,vit:old.vit+100});
  const weak=this.clone('head',{power:old.power-100,vit:old.vit-100}),trade=this.clone('head',{power:old.power+100,vit:Math.max(0,old.vit-100)});
  out[cls+'Same']=gearCompare(eq).kind==='eq2';out[cls+'Better']=verdict(higher).k==='up';out[cls+'Weaker']=verdict(weak).k==='dn';out[cls+'Trade']=verdict(trade).k==='trade';
 }
 this.fixture();const old=S.gear.head;const strong=this.clone('head',{power:old.power-10,vit:old.vit-10,x:{dmg:.2,hp:.2}});out.modifiers=verdict(strong).k==='up';
 S.gear.chest=Object.assign(makeSetItem('crown','chest',100,0),{power:S.gear.chest.power,vit:S.gear.chest.vit});
 const set=this.clone('head',{set:'crown',sd:0,x:{crit:.01,dr:.01}});let q=gearCompare(set);out.setGain=q.after.sets.crown.active.includes(2)&&q.kind==='up'&&gearCmpHTML(q.before,q.after,'Preview').includes('activates 2-piece bonus');
 S.gear.head=set;const replacement=this.clone('head');q=gearCompare(replacement);out.setLoss=q.before.sets.crown.active.includes(2)&&!q.after.sets.crown.active.includes(2)&&gearCmpHTML(q.before,q.after,'Preview').includes('loses 2-piece bonus');
 this.fixture();const worn=S.gear.head;worn.xs=2;worn.so=['ember','viper','aegis'];const smaller=this.clone('head',{xs:0});const snapshot=JSON.stringify(S),cache=GMC;const predicted=gearCompare(smaller);out.previewNoMutation=JSON.stringify(S)===snapshot&&GMC===cache;
 out.projectedCores=predicted.after.cores.ember===1&&predicted.after.cores.viper===0&&predicted.after.cores.aegis===0&&predicted.kind==='dn';
 socMove(worn,smaller);S.gear.head=smaller;const real=gearPreview();out.actualMatch=Math.abs(real.dps-predicted.after.dps)<1e-8&&real.cores.aegis===predicted.after.cores.aegis&&S.cores.viper===1&&S.cores.aegis===1;
 this.fixture();const a=S.gear.head;const trade=this.clone('head',{power:a.power+200,vit:a.vit-200,p0:a.power+200,v0:a.vit-200});out.tradeProtected=ajKeep(trade);gain(trade,true);out.noAutoTrade=S.gear.head===a&&S.bag.some(x=>x===trade);
 const good=this.clone('head',{power:a.power+100,vit:a.vit+100,p0:a.power+100,v0:a.vit+100});gain(good,true);out.autoUpgrade=S.gear.head===good;
 const now=S.gear.head, two=this.clone('head',{power:now.power+100,vit:now.vit+100,p0:now.power+100,v0:now.vit+100});S.bank.push(two);equipBest();out.equipBest=S.gear.head===two;
 this.fixture();const eq=S.gear.head;const sameId=Object.assign({},eq,{x:{dmg:.1}});const before=gearPreview();const pv=gearPreview('head',sameId);out.sameIdModifier=pv.dps>before.dps&&S.gear.head===eq;
 const oldSheet=sheetDps();gearPreview('head',sameId);out.leaderboardUnchanged=sheetDps()===oldSheet;
 const t=this.clone('head',{x:{gold:.05}});out.goldTrade=gearCompare(t).kind==='up';
 return out;
 },
 ui(){this.fixture();const cur=S.gear.head;cur.t=3;cur.p0=Math.round(cur.power/1.6);cur.v0=Math.round(cur.vit/1.6);
 const candidate=this.clone('head',{t:0,power:cur.power+100,vit:cur.vit-200,p0:cur.power+100,v0:cur.vit-200});S.bag=[candidate];$('#login').classList.remove('on');setPage('bag');renderAll();IMT='cmp';openItem('bag:0');return {trade:$('#itemBody').textContent.includes('Trade-off'),est:$('#itemBody').textContent.includes('Est. DPS'),hp:$('#itemBody').textContent.includes('Eff. HP'),disclaimer:$('#itemBody').textContent.includes('Not your leaderboard score.'),tier:!!$('#itemBody [data-imt="eqt"]')};}
};
`;
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const [width,height] of [[320,568],[390,844],[1280,800]]){const p=await b.newPage({viewport:{width,height},isMobile:width<600,hasTouch:width<600}),errors=[];p.on('pageerror',e=>errors.push(String(e)));await p.route('**/*',r=>r.request().url()==='http://mythoria.local/'?r.fulfill({contentType:'text/html',body:html.replace(marker,hook+'\n'+marker)}):r.abort());await p.goto('http://mythoria.local/',{waitUntil:'domcontentloaded'});if(width===320){const data=await p.evaluate(()=>__compareTest.checks());console.log(data);for(const [k,v] of Object.entries(data))assert.equal(v,true,k);}
 const ui=await p.evaluate(()=>__compareTest.ui());for(const [k,v] of Object.entries(ui))assert.equal(v,true,k);await p.locator('#itemBody [data-imt="eqt"]').click();assert(await p.locator('#itemBody').innerText().then(t=>t.toLowerCase().includes('if upgraded to +3')),'same-tier preview');assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width,'viewport overflow');const cmp=await p.locator('#itemBody .gearcmp').evaluate(e=>({w:e.clientWidth,sw:e.scrollWidth}));assert(cmp.sw<=cmp.w+1,'comparison card overflow');assert.deepEqual(errors,[]);console.log(width+'x'+height+' comparison UI PASS');await p.close();}
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
