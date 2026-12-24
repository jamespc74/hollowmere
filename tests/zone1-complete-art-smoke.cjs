const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync(process.env.GAME_HTML||path.join(__dirname,'../index.html'),'utf8'),marker='/* ---------- boot ---------- */',out=process.env.PREVIEW_DIR;
const world=['Gnarled Boar','Vale Wolf','Mossmaw Toad','Thistle Imp','Mossback Troll','Briarclaw Lynx','Old Thistletusk'];
const cellars=['Crypt Rat','Restless Guard','Bone Acolyte','Warden Morrow'];
const hook=[
"window.__completeArt={",
"init(){Q=true;GFX='high';gfxApply();localStorage.setItem('mythoria.tips','0');S=DEF();S.name='Preview Warrior';S.cls='warrior';S.race='human';S.lvl=18;S.zone=0;S.mode='zone';S.autoWB=false;S.autoEquip=false;S.autoZone=false;S.zp=99;S.zbp=99;SLOTS=[S,null,null,null];SLOT=0;entered=true;PT=null;run=null;GR=null;for(const sl of SLK)S.gear[sl]=makeItem(S.lvl,2,sl);S.hp=stats().hp;$('#login').classList.remove('on');stReset();setPage('adv');renderAbar();renderAll();Q=true;},",
"state(expected,bg){const stage=$('#stage'),m=$('#stMonIn image'),back=$('#stBg .z1bg');return {stage:stage.className,monster:!!m&&m.getAttribute('href')===Z1ART[expected],background:!!back&&back.getAttribute('src')===Z1ART[bg],oldBg:!!$('#stBg svg'),sprite:m?.getAttribute('href')||'',bg:back?.getAttribute('src')||''};},",
"zone(name,z,elite=false,boss=false){GR=null;run=null;S.zone=z;S.mode='zone';setPage('adv');const mob=mkMob(name,boss?20:18,{boss,gate:boss});mob.elite=elite||boss;T.target=mob;T.respawn=0;mob.hp=Math.round(mob.max*.78);Q=false;updateBars();syncStage();$('#stTod').style.background='none';$('#stWx').innerHTML='';Q=true;return this.state(name,'background');},",
"zoneSameTarget(z){const before=T.target;S.zone=z;Q=false;syncStage();Q=true;return {same:before===T.target,...this.state(before.name,'background')};},",
"cellar(name,mode='dungeon',df=0){GR=null;S.zone=0;S.mode='dungeon';setPage('adv');const m=mkMob(name,18,{boss:name==='Warden Morrow'});m.elite=m.boss;T.target=m;T.respawn=0;run={d:0,df,i:0,mobs:[m],mates:[],allies:[],t:0,af:[]};if(mode==='key'){run.key=true;}else if(mode==='tower'){run.tw=1;}Q=false;updateBars();syncStage();$('#stTod').style.background='none';$('#stWx').innerHTML='';Q=true;return this.state(name,'cellarBackground');},",
"groupInit(){run=null;S.mode='group';S.zone='0';GR={k:'0:0',i:0,raid:false,mobs:['Crypt Rat','Restless Guard','Bone Acolyte','Warden Morrow'].map((n,i)=>({n,name:n,hp:100,max:100,boss:i===3,lvl:15})),mi:0,m:[],tick:0,paused:true};PAGE='grp';$('#grStage')._k='';grStageRender();Q=true;},",
"groupAt(i,adv=false){GR.mi=i;const m=GR.mobs[i];if(adv){PAGE='adv';Q=false;syncStage();Q=true;return this.state(m.name,'cellarBackground');}PAGE='grp';grStageRender();const a=$('#grStage');return {name:m.n,image:a.querySelector('svg image')?.getAttribute('href')===Z1ART[m.n],bg:a.querySelector('img.grPaintBg')?.src===Z1ART.cellarBackground,firstSvg:!!a.querySelector('svg image'),key:a._k,boss:a.classList.contains('boss')};},",
"showGroup(){PAGE='grp';setPage('grp');grStageRender();Q=true;},",
"otherGroup(){GR.k='1:0';GR.i=1;GR.mobs=[{n:'Glass Weaver',name:'Glass Weaver',hp:100,max:100,boss:false,lvl:35}];GR.mi=0;PAGE='grp';grStageRender();return {old:!$('#grStage .grPaintBg')&&!$('#grStage svg image')};},",
"worldBoss(bi){GR=null;run=null;S.mode='zone';S.zone=0;Object.assign(WB,{on:true,bi,name:WBOSS[bi][0],zone:WBOSS[bi][1],zi:bi===1?0:1,slot:1,hp:500,max:1000,joined:false,allies:{},sh:false});PAGE='wb';setPage('wb');wbArenaTick(true);Q=true;return {bi,name:$('#wbANm').textContent,monster:$('#wbMon .wbsvg image')?.getAttribute('href')===Z1ART['The Hollow Colossus'],bg:$('#wbArena .wbbg image')?.getAttribute('href')===Z1ART.background,legacy:!$('#wbMon .wbsvg image')};},",
"resetBoss(){WB.on=false;WBAk='';PAGE='adv';GR=null;run=null;S.mode='zone';setPage('adv');Q=true;},",
"};"
].join('\n');
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const [width,height] of [[390,844],[320,568],[1280,800]]){
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:width===390?2:1,isMobile:width<600,hasTouch:width<600});const errors=[];p.on('pageerror',e=>errors.push(String(e)));await p.addInitScript(()=>Object.defineProperty(navigator,'onLine',{get:()=>false}));await p.route('**/*',r=>r.request().url()==='http://mythoria.local/'?r.fulfill({contentType:'text/html',body:html.replace(marker,hook+'\n'+marker)}):r.abort());await p.goto('http://mythoria.local/',{waitUntil:'domcontentloaded'});await p.evaluate(()=>__completeArt.init());
 const snap=async(n)=>{if(out&&width===390){fs.mkdirSync(out,{recursive:true});await p.waitForTimeout(720);await p.screenshot({path:path.join(out,n+'.png')});}};
 for(const z of [0,'0'])for(const n of world)for(const elite of [false,true]){let d=await p.evaluate(([n,z,e])=>__completeArt.zone(n,z,e,n==='Old Thistletusk'),[n,z,elite]);assert(d.stage.includes('zpaint1')&&d.monster&&d.background&&!d.oldBg,'painted '+n+' '+typeof z+' elite='+elite);}
 const d=await p.evaluate(()=>__completeArt.zoneSameTarget(0));assert(d.same&&d.monster&&d.background&&d.stage.includes('zpaint1'),'cache-safe same target string to numeric');
 await snap('vale-string-zone');
 for(const n of cellars){const d=await p.evaluate(n=>__completeArt.cellar(n,'dungeon'),n);assert(d.stage.includes('zpaintCellars')&&d.monster&&d.background&&!d.oldBg,'solo cellar '+n);await snap(n.toLowerCase().replaceAll(' ','-'));}
 const key=await p.evaluate(()=>__completeArt.cellar('Crypt Rat','key',0));assert(key.monster&&key.background,'Cellars key encounter painted');
 const tower=await p.evaluate(()=>__completeArt.cellar('Crypt Rat','tower'));assert(!tower.stage.includes('zpaintCellars')&&!tower.background,'Tower does not inherit cellar arena');
 await p.evaluate(()=>__completeArt.groupInit());
 const keys=[];for(let i=0;i<4;i++){const d=await p.evaluate(i=>__completeArt.groupAt(i),i);assert(d.image&&d.bg&&d.firstSvg&&d.boss===(i===3),'real group stage '+d.name);keys.push(d.key);}
 assert.equal(new Set(keys).size,4,'painted mob key varies by name');
 const ga=await p.evaluate(()=>__completeArt.groupAt(0,true));assert(ga.monster&&ga.background&&ga.stage.includes('zpaintCellars'),'group Adventure fallback');
 const og=await p.evaluate(()=>__completeArt.otherGroup());assert(og.old,'other dungeon unchanged');
 const wb=await p.evaluate(()=>__completeArt.worldBoss(1));assert(wb.monster&&wb.bg&&wb.name==='The Hollow Colossus','Colossus dedicated arena');await snap('hollow-colossus');
 const other=await p.evaluate(()=>__completeArt.worldBoss(2));assert(other.legacy&&!other.bg,'other world bosses unchanged');
 const wbb=await p.evaluate(()=>__completeArt.worldBoss(1));assert(wbb.monster&&wbb.bg,'world boss cache transition back');
 await p.evaluate(()=>__completeArt.resetBoss());const z=await p.evaluate(()=>__completeArt.zone('Gnarled Boar',0));assert(z.monster&&z.background&&z.stage.includes('zpaint1'),'return to Vale after world boss');
 assert.deepEqual(errors,[],width+' page errors');console.log(width+'x'+height+' all Vale, solo/key/group Cellars and Colossus art checks passed'); await p.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
