// Local-only startup retry regression. All browser requests are intercepted.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const source=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const marker='/* ---------- boot ---------- */';
assert.equal(source.split(marker).length,2);
const hook=`
let attempts=0, peersAttached=0, dbAttached=0, pulls=0, fail=true, loginCount=0, fakeLoginResolve;
fbInit=async()=>{ attempts++; if(fail) throw new Error('simulated CDN failure'); return {user:{id:async()=>'isolated-test'},room:{},db:{}}; };
mpRoom=()=>{peersAttached++}; mpDb=()=>{dbAttached++}; cloudPull=async()=>{pulls++}; mpPresence=()=>{}; mpGuildRoom=()=>{}; mpPartyRoom=()=>{};
window.__reconnectTest={
 setReady(){fail=false},
 state(){return {attempts,peersAttached,dbAttached,pulls,online:!!MP.room,retryCount:MP.retryCount||0,retryAt:MP.retryAt||0,pending:!!MP.p,err:MP.fbErr,label:onlineCount()};},
 async retry(){fail=false; await mpRetry(true); return this.state();},
 async autostart(){fail=false; MP.retryAt=0; await mpRetry(); return this.state();},
 async samePromise(){const p1=mpStart(true),p2=mpStart(true);await Promise.all([p1,p2]);return p1===p2;},
 async repeatedAuth(){ const a={currentUser:null,onAuthStateChanged(fn){queueMicrotask(()=>fn(null));return()=>{}},signInAnonymously(){loginCount++;return new Promise(r=>fakeLoginResolve=r)}};
  const one=fbUser(a),two=fbUser(a);await Promise.resolve();fakeLoginResolve({user:{uid:'local'}});const x=await Promise.all([one,two]);return {count:loginCount,same:x[0].uid===x[1].uid};},
 async sdk(){let failed=false;try{await fbLoad('http://mythoria.local/mock-sdk.js')}catch(e){failed=true}const a=fbLoad('http://mythoria.local/mock-sdk.js'),b=fbLoad('http://mythoria.local/mock-sdk.js');await Promise.all([a,b]);return {failed,same:a===b,loaded:window.__mockSdk===1};}
};
`;
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 let sdkLoads=0,external=0,errors=[];
 await context.route('**/*',route=>{const url=route.request().url();if(url==='http://mythoria.local/') return route.fulfill({contentType:'text/html',body:source.replace(marker,hook+'\n'+marker)});if(url==='http://mythoria.local/mock-sdk.js'){sdkLoads++;return sdkLoads===1?route.abort():route.fulfill({contentType:'application/javascript',body:'window.__mockSdk=(window.__mockSdk||0)+1'});} external++;return route.abort();});
 const page=await context.newPage(); page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://mythoria.local/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>__reconnectTest.state().attempts===1&&!__reconnectTest.state().pending);
 const failure=await page.evaluate(()=>__reconnectTest.state());assert.equal(failure.online,false);assert.equal(failure.retryCount,1);assert.equal(failure.label,'Reconnecting…');assert.ok(failure.retryAt>Date.now());
 await page.keyboard.press('Enter');await page.getByRole('button',{name:'Account',exact:true}).click();
 await page.getByRole('button',{name:'Retry realm connection'}).waitFor({state:'visible'});
 // Allow the next automatic attempt without waiting out the production timer.
 const online=await page.evaluate(()=>__reconnectTest.autostart());assert.equal(online.online,true);assert.equal(online.attempts,2);assert.equal(online.retryCount,0);assert.equal(online.peersAttached,1);assert.equal(online.dbAttached,1);
 assert.equal(await page.evaluate(()=>__reconnectTest.samePromise()),true);
 assert.equal(await page.evaluate(()=>__reconnectTest.state().attempts),2);
 const sdk=await page.evaluate(()=>__reconnectTest.sdk());assert.deepEqual(sdk,{failed:true,same:true,loaded:true});assert.equal(sdkLoads,2);
 const auth=await page.evaluate(()=>__reconnectTest.repeatedAuth());assert.deepEqual(auth,{count:1,same:true});
 const manual=await context.newPage();manual.on('pageerror',e=>errors.push(e.message));
 await manual.goto('http://mythoria.local/',{waitUntil:'domcontentloaded'});await manual.waitForFunction(()=>__reconnectTest.state().attempts===1&&!__reconnectTest.state().pending);
 await manual.keyboard.press('Enter');await manual.getByRole('button',{name:'Account',exact:true}).click();await manual.evaluate(()=>__reconnectTest.setReady());
 await manual.getByRole('button',{name:'Retry realm connection'}).click();await manual.waitForFunction(()=>__reconnectTest.state().online);
 assert.equal(await manual.evaluate(()=>__reconnectTest.state().attempts),2);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({failure,online,sdk,auth,externalRequestsBlocked:external,errors},null,2));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
