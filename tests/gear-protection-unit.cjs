const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const between=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i,a);return html.slice(i,j);};
const line=a=>{const i=html.indexOf(a);assert(i>=0,a);return html.slice(i,html.indexOf('\n',i));};
const code=[
 between('const RAR=[','const SL='),
 line('const sellVal='),
 line('const score='),
 line('const coresIn='),
 line('function effScore('),
 line('const better='),
 line('const canWear='),
 line('const ARMT='),
 line('const itP0='),
 between('const SOC={','const CORECAP='),
 line('const coresOf='),
 between('function socket(arg)','let SOCP=null;'),
 between('function socMove(from,to)','const coreDps='),
 between('function gain(it,quiet)','/* auto-clean:'),
 between('function ajMode()','/* kill bounty')
].join('\n');
let c;
function reset(){c=vm.createContext({console,S:{lvl:100,cls:'warrior',gear:{},bag:[],bank:[],gold:100000,cores:{},autoEquip:false,autoJ:'off',ajR:1},BAGMAX:18,bkCap:()=>15,bagPush:it=>c.S.bag.push(it),toast:()=>{},log:()=>{},itemLink:it=>it.name,fmt:n=>String(n),alertOnce:()=>{},dirty:false,verdict:it=>{const cur=c.S.gear[it.slot];return {k:cur===it?'eq':!cur||it.power>cur.power?'up':'dn'};},eqTierTwin:(it,cur)=>it.t===cur.t?null:({...it,power:it.p0,vit:it.v0}),gearCompare:it=>({kind:it.power>c.S.gear[it.slot].p0?'up':'dn'}),window:{confirm:()=>false},save:()=>{},openItemRefresh:()=>{},SOCP:null,IM:null,Q:false,RL:null,KSMY:0,tkItem:()=>{},rlItem:()=>{},gbFix:()=>{},tierFix:()=>{},annDrop:()=>{},salvFee:()=>0,salvYield:()=>({hone:1}),esc:s=>s});
vm.runInContext(code,c);
vm.runInContext("S.gear.head={id:'equipped',slot:'head',power:500,vit:500,p0:100,v0:100,ilvl:100,r:4,t:4};",c);}
const run=s=>vm.runInContext(s,c);
const i=(id,props={})=>({id,name:id,slot:'head',power:10,vit:10,p0:10,v0:10,r:0,ilvl:10,t:0,...props});
const bag=(protectedOnly=false)=>{c.S.bag=Array.from({length:18},(_,j)=>i('bag'+j,protectedOnly?{t:1}:{}));c.S.bank=Array.from({length:15},(_,j)=>i('bank'+j));};
const owned=id=>c.S.bag.concat(c.S.bank,Object.values(c.S.gear)).some(x=>x.id===id);
let n=0;
function check(name,fn){reset();fn();n++;console.log('PASS',name);}
check('full bank: upgraded locked cheap gear never evicted',()=>{bag();c.S.bag[0]=i('protected',{t:4,lock:true,ilvl:1});c.incoming=i('new',{r:5});run('stash(incoming)');assert(owned('protected'));assert(owned('new'));assert.equal(c.S.bag.length,18);assert.equal(c.S.bank.length,15);});
check('full bank: all protected, incoming valuable held above bank limit',()=>{bag(true);c.incoming=i('new',{r:4});run('stash(incoming)');assert(owned('new'));assert.equal(c.S.bag.length,18);assert.equal(c.S.bank.length,16);assert.equal(c.S.gold,100000);});
check('full bank: low-value incoming sold instead of protected pieces',()=>{bag(true);c.incoming=i('new');run('stash(incoming)');assert(!owned('new'));assert.equal(c.S.gold,100006);assert.equal(c.S.bank.length,15);assert.equal(c.S.ajn.sold,1);});
check('full bank: never sells banked items',()=>{bag();const ids=c.S.bank.map(x=>x.id);c.incoming=i('new',{r:5});run('stash(incoming)');assert.deepEqual(c.S.bank.map(x=>x.id),ids);});
check('normal capacity paths are unchanged',()=>{c.incoming=i('normal');run('stash(incoming)');assert(owned('normal'));c.S.bag=Array.from({length:18},(_,j)=>i('bag'+j));c.incoming=i('banked');run('stash(incoming)');assert.equal(c.S.bank[0].id,'banked');});
check('overflow preserves items with possible same-tier upgrades',()=>{c.incoming=i('new',{power:101,vit:100,p0:101,v0:100,r:2});assert(run('ajKeep(incoming)'));});
check('auto-clean protects exceptional gear including breakthrough and sockets',()=>{c.S.autoJ='sell';c.S.ajR=4;for(const props of [{bt:1},{xs:1},{so:['ember']},{t:1},{lock:true},{set:'set'},{ra:1},{wb:0},{ach:1},{my:1},{szn:'season'},{x:{dmg:.03}}]){c.incoming=i('special',props);assert(run('ajKeep(incoming)'));assert.equal(run('ajTake(incoming)'),false);}c.incoming=i('junk');assert(run('ajTake(incoming)'));});
check('socket transfer conserves every core on smaller gear',()=>{c.from={slot:'head',xs:2,so:['ember','viper','storm']};c.to={slot:'head',so:[]};run('socMove(from,to)');assert.deepEqual(Array.from(c.to.so),['ember']);assert.equal(c.from.so.length,0);assert.equal(c.S.cores.viper,1);assert.equal(c.S.cores.storm,1);run('socMove(from,to)');assert.equal(c.S.cores.viper,1);});
check('sparse socket arrays transfer actual cores not blank entries',()=>{c.from={slot:'head',xs:2,so:['','viper','storm']};c.to={slot:'head',so:[]};run('socMove(from,to)');assert.deepEqual(Array.from(c.to.so),['viper']);assert.equal(c.S.cores.storm,1);});
check('already socketed destination keeps existing source and destination',()=>{c.from={slot:'head',xs:2,so:['ember','viper','storm']};c.to={slot:'head',so:['aegis']};run('socMove(from,to)');assert.equal(c.from.so.length,3);assert.equal(c.to.so[0],'aegis');assert.equal(Object.keys(c.S.cores).length,0);});
check('socket replacement returns old core once; same-core call is no-op',()=>{c.IM=i('swap',{so:['ember'],ilvl:10});c.S.cores={viper:2};run("socket('0:viper')");assert.equal(c.IM.so[0],'viper');assert.equal(c.S.cores.ember,1);assert.equal(c.S.cores.viper,1);assert.equal(c.S.gold,99600);run("socket('0:viper')");assert.equal(c.S.cores.ember,1);assert.equal(c.S.cores.viper,1);assert.equal(c.S.gold,99600);});
check('insufficient gold does not alter cores or equipment',()=>{c.IM=i('swap',{so:['ember'],ilvl:10});c.S.cores={viper:1};c.S.gold=0;run("socket('0:viper')");assert.equal(c.IM.so[0],'ember');assert.equal(c.S.cores.viper,1);assert.equal(c.S.cores.ember,undefined);});
check('auto-equip with full bag preserves transferred and returned cores',()=>{bag(true);c.S.autoEquip=true;c.S.gear.head=i('old',{power:500,vit:500,t:4,xs:2,so:['ember','viper','storm']});c.incoming=i('new',{r:4,power:1500,vit:1500,p0:1500,v0:1500});run('gain(incoming,true)');assert.equal(c.S.gear.head.id,'new');assert(owned('old'));assert.equal(c.S.gear.head.so[0],'ember');assert.equal(c.S.cores.viper,1);assert.equal(c.S.cores.storm,1);});
check('explicit valuable disposal confirms; ordinary junk does not',()=>{c.incoming=i('valuable',{r:4});assert.equal(run("confirmGearDisposal([incoming],'Sell')"),false);c.window.confirm=()=>true;assert(run("confirmGearDisposal([incoming],'Sell')"));c.window.confirm=()=>{throw Error('junk prompted')};c.incoming=i('junk');assert(run("confirmGearDisposal([incoming],'Sell')"));});
for(const snippet of ["socMove(cur,it); S.bag.push(cur);", "socMove(cur,it); S.gear[it.slot]=it; S.bag.splice(+g,1);", "g==='nu'?!overflowKeep(it)", "if(it.r<=1&&!overflowKeep(it))", "S.bag.filter(it=>!overflowKeep(it))", "Protected loot overflow:"])assert(html.includes(snippet),snippet);
assert(Number(html.match(/MYTHORIA_BUILD=(\d+)/)[1])>=288);console.log(n+' gear protection scenarios passed; all entry point checks passed.');
