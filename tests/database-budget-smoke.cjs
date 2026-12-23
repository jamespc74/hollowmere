// Local only: quote/read budget, independent board caches, and retry cadence.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),marker='/* ---------- boot ---------- */';
const hook=`window.__budgetTest=async()=>{
 const clock0=Date.now, realFetch=window.fetch; let now=Date.now(), queries=[], fail=false, posts=0, calls=[], result={}; Date.now=()=>now;
 try{
  S=DEF();S.name='Budget Fixture';S.cls='warrior';S.race='human';S.lvl=30;SLOTS=[S,null,null,null];SLOT=0;entered=true;Q=true;MP.uid='local';MP.lbt={};MP.lbLoaded={};MP.lbNext={};MP.lbTimes={};MP.lbErr={};MP.lbPending={};MP.pver={};MP.praw={};localStorage.removeItem(LB_CACHE_KEY);
  const doc={id:'peer',data:()=>({lt:now,c:[{n:'Verified Hero',c:'mage',l:50,sd:999999,dv:3}],lvh:{0:{dp:100,sd:200,r:20,fl:100001,pr:4}}})};
  const db={collection:()=>({orderBy:key=>({limit:n=>({get:opts=>{queries.push({key,n,opts});return fail?Promise.reject(Error('local quota')):Promise.resolve({docs:[doc]});}})})})};MP.db=db;
  PAGE='adv';await lbLoad(db,'sheet');result.noIdleReads=queries.length===0;
  PAGE='lb';await Promise.all([lbLoad(db,'sheet'),lbLoad(db,'sheet'),lbLoad(db,'sheet')]);result.oneQuery=queries.length===1&&queries[0].key==='lsd'&&queries[0].opts.source==='server';result.onlyVerified=MP.lbt.sheet['peer-0'].sd===200;
  await lbLoad(db,'sheet');now+=179000;await lbLoad(db,'sheet');result.cacheTTL=queries.length===1;await lbLoad(db,'dmg');result.independent=queries.length===2&&queries[1].key==='ldp';
  now+=2000;fail=true;await lbLoad(db,'sheet');result.preservedOnFailure=MP.lbt.sheet['peer-0'].sd===200&&!!MP.lbErr.sheet;for(let i=0;i<20;i++)await lbLoad(db,'sheet');result.noFailureStorm=queries.length===3;
  MP.lbLoaded={};MP.lbt={};lbRestore('sheet');result.cachedAfterReload=MP.lbt.sheet['peer-0'].sd===200;now+=300001;fail=false;await lbLoad(db,'sheet');result.recovered=queries.length===4&&MP.lbErr.sheet==='';
  PAGE='adv';now+=300001;await lbLoad(db,'sheet');result.closedNoReads=queries.length===4;
  FBAUTH={currentUser:{uid:'local',getIdToken:async()=> 'not-a-real-token'}};MP.scoreUid='local';MP.scoreSig='one';MP.busy=false;SC.sig='';SC.nextAt=0;SC.failures=0;SC.busy=false;
  window.fetch=async()=>{posts++;const status=posts===1||posts===2?502:200;return {ok:status===200,status,json:async()=>posts===3?{ok:true,skipped:'too soon'}:{ok:true,heroes:{},rejected:[]}}};
  await scReport();const t1=SC.nextAt-now;for(let i=0;i<100;i++)await scReport();result.firstBackoff=posts===1&&t1===300000;now+=t1+1;await scReport();const t2=SC.nextAt-now;result.secondBackoff=posts===2&&t2===600000;
  now+=t2+1;await scReport();result.skippedNotVerified=posts===3&&SC.sig!=='one'&&!SC.old;now+=300001;await scReport();result.verifiedRecovery=posts===4&&SC.sig==='one'&&SC.failures===0;
  MP.scoreSig='two';for(let i=0;i<100;i++)await scReport();result.normalCooldown=posts===4;now+=300001;await scReport();result.laterUpdate=posts===5&&SC.sig==='two';
  const timer=window.setTimeout;let onNext,onError,listenCount=0,handled=0;window.setTimeout=(f,ms)=>{calls.push({f,ms});return 1};try{mpListenShared(db,'test',()=>({onSnapshot(opts,next,err){listenCount++;onNext=next;onError=err;result.meta=opts.includeMetadataChanges;}}),()=>handled++);onNext({metadata:{fromCache:true},docs:[]});onNext({metadata:{fromCache:false},docs:[],docChanges:()=>[{}]});onNext({metadata:{fromCache:false},docs:[],docChanges:()=>[]});result.onlyServerChanges=handled===1;onError();onError();result.retryOnce=calls.length===1&&calls[0].ms===300000;calls[0].f();result.listenerRecovers=listenCount===2;}finally{window.setTimeout=timer;}
  MP.fb=true;MP.pt=299;MP.writeNextAt=0;MP.writeFails=0;const early=!mpRosterDue();MP.pt=300;result.fiveMinutePublish=early&&mpRosterDue();mpRosterBackoff();MP.pt=999;result.rosterBackoff=!mpRosterDue()&&MP.writeNextAt-now===300000;now+=300001;result.rosterRetry=mpRosterDue();mpRosterBackoff();result.rosterSecondBackoff=MP.writeNextAt-now===600000&&!mpRosterDue();return {result,reads:queries.length,scorePosts:posts};
 }finally{Date.now=clock0;window.fetch=realFetch;}
};`;
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{const p=await b.newPage(),errors=[];p.on('pageerror',e=>{errors.push(String(e));console.error(String(e));});await p.route('**/*',r=>r.request().url()==='http://mythoria.local/'?r.fulfill({contentType:'text/html',body:html.replace(marker,hook+'\n'+marker)}):r.abort());await p.goto('http://mythoria.local/',{waitUntil:'domcontentloaded'});const x=await p.evaluate(()=>__budgetTest());for(const [k,v] of Object.entries(x.result))assert.equal(v,true,k);assert.deepEqual(errors,[]);console.log(JSON.stringify({...x,errors},null,2));}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
