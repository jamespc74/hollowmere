// Real client connection lifecycle against an in-memory Firebase RTDB simulation.
// All requests are blocked except the test page; no production heroes, chat or scores.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const source=fs.readFileSync(process.env.GAME_HTML||path.join(__dirname,'../index.html'),'utf8'),marker='/* ---------- boot ---------- */';
assert.equal(source.split(marker).length,2);
const hook=`
let connected=false, armCount=0, removeCount=0, writes=[], listeners=new Map(), failPresence=false, peerData={}, now=Date.now(), clock=0;
let armFails=0, retryCalls=0, sent=[], serial=0;
const fakeSnap=v=>({val:()=>v,forEach:()=>{}});
function fire(k,v){ for(const fn of [...(listeners.get(k)||[])]) fn(fakeSnap(v)); }
function ref(k){return {child(s){return ref(k+'/'+s)},on(e,fn){ const id=k+':'+e; if(!listeners.has(id)) listeners.set(id,new Set()); listeners.get(id).add(fn); if(e==='value')queueMicrotask(()=>fn(fakeSnap(k==='.info/connected'?connected:k==='.info/serverTimeOffset'?0:k==='rooms/main/pr'?peerData:{}))); },off(e,fn){listeners.get(k+':'+e)?.delete(fn)},once(e,fn){const s=fakeSnap(k==='.info/serverTimeOffset'?0:{});if(fn)fn(s);return Promise.resolve(s)},orderByChild(){return this},startAt(){return this},endAt(){return this},limitToFirst(){return this},onDisconnect(){return {remove(){armCount++;if(armFails>0){armFails--;return Promise.reject(Error('local registration failed'));}return Promise.resolve()},cancel(){return Promise.resolve()}}},update(d){if(failPresence&&Object.keys(d).includes('d/n')){failPresence=false;return Promise.reject(Error('local presence write failed'))}writes.push({k,d:JSON.parse(JSON.stringify(d))});return Promise.resolve()},remove(){removeCount++;return Promise.resolve()},push(){return ref(k+'/'+(++serial))},set(d){sent.push({k,d});return Promise.resolve()}};}
const fakeDb={settings(){}};const fakeRt={ref,goOnline(){retryCalls++}};const fakeAuth={currentUser:{uid:'localfake'},setPersistence:async()=>{}};const fakeApp={auth:()=>fakeAuth,firestore:()=>fakeDb,database:()=>fakeRt};
fbLoad=async()=>{};window.firebase={apps:[fakeApp],app:()=>fakeApp,auth:{Auth:{Persistence:{LOCAL:'LOCAL'}}},database:{ServerValue:{TIMESTAMP:{'.sv':'timestamp'}}}};
mpDb=()=>{};cloudPull=async()=>{};cloudPush=async()=>{};acctPush=async()=>{};anInit=async()=>{};
const conn=v=>{connected=v;fire('.info/connected:value',v)};
const peer=(n,c='mage',slot=0)=>({u:'peer'+n,d:{u:'peer'+n,s:slot,n,c,l:35,ac:1,at:Math.floor(Date.now()/60000),pt:'abc123',pj:Date.now()-3000,z:0,hp:100}});
window.__realmTest={
 state(){return {ready:mpReady(),label:onlineCount(),armCount,removeCount,retryCalls,writes:writes.length,last:writes.at(-1),party:PT&&PT.id,room:!!MP.room,peerCount:MP.peers.length,pr:!!MP.pr,gr:!!MP.gr,sent:sent.length,connected:MP.connected}},
 async fixture(){Q=true;S=DEF();S.name='Local fixture';S.cls='warrior';S.race='human';S.lvl=35;S.hp=stats().hp;SLOTS=[S,null,null,null];SLOT=0;entered=true;S.guild='abc123';PT={id:'abc123',j:Date.now(),r:{}};S.pt=PT;await mpStart();return this.state()},
 connect(v){conn(v)}, peers(n){peerData={};for(let i=0;i<n;i++)peerData['p'+i]=peer('P'+i);fire('rooms/main/pr:value',peerData)},
 members(){return partyMembers('abc123').map(x=>({n:x.n,off:!!x.off}));},
 failNext(){failPresence=true;MP.lastP='';mpPresence(true)},retryPresence(){mpPresence(true)},
 failArm(){armFails=1},
 bfcache(){window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))},
 async manualRetry(){await mpRetry(true)},
 draft(){lastSay=0;return chDo('g','local test draft')},
 async joinFailure(){const p=MP.pr; if(p)p.leave();MP.pr=null;MP.prId='';const parent=MP.room, old=parent.join;let tries=0;parent.join=async(...args)=>{tries++;if(tries===1)throw Error('simulated join failure');return old.apply(parent,args);};await mpPartyRoom();const first=!!MP.pr;await mpPartyRoom();const throttled=tries===1;MP.prRetryAt=0;await mpPartyRoom();parent.join=old;return {first,throttled,recovered:!!MP.pr,tries}},
 async race(){const parent=MP.room,old=parent.join;let resolves=[],left=0;parent.join=()=>new Promise(resolve=>resolves.push(resolve));MP.pr=null;MP.prId='';const orig=PT;const one=mpPartyRoom();PT={id:'def456',j:Date.now(),r:{}};const two=mpPartyRoom();PT=orig;const three=mpPartyRoom();const make=()=>({on(){},leave(){left++}});const a=make(),b=make(),c=make();resolves[2](c);await three;resolves[0](a);resolves[1](b);await Promise.all([one,two]);const correct=MP.pr===c;MP.pr=null;MP.prId='';parent.join=old;await mpPartyRoom();return {correct,left}},
 async groups(){const oldNow=Date.now,oldFinish=grpFinish,oldStatus=grStatus,oldRoom=MP.room,oldConn=MP.connected;let tick=1000000,finish=[],beats=0;Date.now=()=>tick;grpFinish=(win,why)=>{finish.push({win,why});GR.over=true};grStatus=()=>{beats++};MP.room={join:async()=>({on(){},leave(){}})};MP.connected=false;
 const make=(lead,live=true)=>({isLead:lead,over:false,gid:'run123',room:{},m:[{cid:cid(),merc:false},{cid:'other',merc:!live}],lastSt:tick,hb:0,tick:0,pend:0});
 try{GR=make(true,false);const solo=grpNetworkPause(.1)===false;GR=make(true,true);const savedRun=GR,mode=S.mode;S.mode='group';const awayKeepsGroup=offline(50)===null&&GR===savedRun&&S.mode==='group';S.mode=mode;const leaderPaused=grpNetworkPause(.1);tick+=25000;const after25=grpNetworkPause(.1)&&!GR.over;MP.connected=true;const leaderResumed=grpNetworkPause(.1)===false;
 GR=make(false,true);tick+=16000;const followerGrace=grpNetworkPause(1)&&!GR.over&&beats>0;GR.lastSt=tick;const followerResumed=grpNetworkPause(.1)===false;
 MP.connected=false;GR=make(false,true);grpNetworkPause(.1);tick+=45000;MP.connected=true;const followerWaitsForFresh=grpNetworkPause(.1)&&!GR.over;GR.lastSt=tick;const recovery=grpNetworkPause(.1)===false;
 GR=make(false,true);tick+=61000;const leaderTimeout=grpNetworkPause(.1)&&GR.over&&finish.length===1;MP.connected=false;GR=make(true,true);grpNetworkPause(.1);tick+=61000;const localTimeout=grpNetworkPause(.1)&&GR.over&&finish.length===2;
 return {solo,awayKeepsGroup,leaderPaused,after25,leaderResumed,followerGrace,followerResumed,followerWaitsForFresh,recovery,leaderTimeout,localTimeout};}finally{Date.now=oldNow;grpFinish=oldFinish;grStatus=oldStatus;MP.room=oldRoom;MP.connected=oldConn;GR=null;}}
};
`;
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const errors=[];p.on('pageerror',e=>errors.push(String(e)));await p.route('**/*',r=>r.request().url()==='http://mythoria.local/'?r.fulfill({contentType:'text/html',body:source.replace(marker,hook+'\n'+marker)}):r.abort());
 await p.goto('http://mythoria.local/',{waitUntil:'domcontentloaded'});const first=await p.evaluate(()=>__realmTest.fixture());assert.equal(first.ready,false,'initializes without claiming online');assert(!first.label.includes('online'));
 const waitReady=async()=>p.waitForFunction(()=>__realmTest.state().ready&&__realmTest.state().last?.d['d/n']==='Local fixture');
 await p.evaluate(()=>__realmTest.connect(true));await waitReady();let state=await p.evaluate(()=>__realmTest.state());assert.equal(state.armCount,1);assert.equal(state.last.d['d/pt'],'abc123');assert.equal(state.label,'1 online');
 await p.evaluate(()=>__realmTest.peers(3));await p.waitForFunction(()=>__realmTest.state().peerCount===4);assert.equal((await p.evaluate(()=>__realmTest.members())).length,4);
 for(let i=0;i<12;i++){await p.evaluate(()=>__realmTest.connect(false));let down=await p.evaluate(()=>__realmTest.state());assert.equal(down.ready,false);assert.equal(down.label,'Reconnecting…');assert.equal(down.peerCount,0);assert.equal(down.party,'abc123');assert.equal((await p.evaluate(()=>__realmTest.members())).filter(x=>x.off).length,3);assert.equal(await p.evaluate(()=>__realmTest.draft()),false,'offline draft not sent');assert.equal((await p.evaluate(()=>__realmTest.state())).sent,down.sent);await p.evaluate(()=>__realmTest.connect(true));await waitReady();await p.waitForFunction(()=>__realmTest.state().peerCount===4);}
 state=await p.evaluate(()=>__realmTest.state());assert.equal(state.armCount,13);const prev=state.removeCount;await p.evaluate(()=>__realmTest.bfcache());await p.waitForFunction(()=>__realmTest.state().ready);assert.equal((await p.evaluate(()=>__realmTest.state())).removeCount,prev,'BFCache does not destroy room');
 await p.evaluate(()=>__realmTest.failNext());await p.waitForTimeout(100);state=await p.evaluate(()=>__realmTest.state());await p.evaluate(()=>__realmTest.retryPresence());await p.waitForFunction(n=>__realmTest.state().writes>n,state.writes);
 const retry=await p.evaluate(()=>__realmTest.joinFailure());assert.deepEqual(retry,{first:false,throttled:true,recovered:true,tries:2});const race=await p.evaluate(()=>__realmTest.race());assert.deepEqual(race,{correct:true,left:2});
 await p.evaluate(()=>{__realmTest.connect(false);__realmTest.failArm();__realmTest.connect(true)});assert.equal((await p.evaluate(()=>__realmTest.state())).ready,false);await p.evaluate(()=>__realmTest.manualRetry());assert.equal((await p.evaluate(()=>__realmTest.state())).retryCalls,1);await waitReady();
 const group=await p.evaluate(()=>__realmTest.groups());for(const [k,v] of Object.entries(group)) assert.equal(v,true,'group '+k);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({reconnectCycles:12,partyMembers:4,bfcache:true,registrationRetry:true,presenceRetry:true,joinRetry:retry,joinRace:race,group,errors},null,2));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
