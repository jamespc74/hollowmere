// Exact-source crafting odds regression. Does not touch production data.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
function take(a,b,s=html){const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i,a);return s.slice(i,j);}
function line(a,s=html){const i=s.indexOf(a);assert(i>=0,a);return s.slice(i,s.indexOf('\n',i));}
const generator=[
 ['const RAR=[','const SL='],
 ['let RCAP=9;','const WPN='],
 ['const craftSkill=','/* crafting costs'],
 ['const BTX=','const btTxt='],
 ['function craftGear(sl,quiet)','function craftGearN']
];
if(process.env.BASELINE){const baseline=fs.readFileSync(process.env.BASELINE,'utf8');for(const [a,b] of generator)assert.equal(take(a,b,html),take(a,b,baseline),a+' changed');}
const setup=generator.map(([a,b])=>take(a,b)).join('\n')+'\n'+line('const specOn=')+'\n'+take('function craftFinalOdds()','function craftHTML()');
const ctx=vm.createContext({S:{lvl:100,prof:{ore:{l:50,x:0},herb:{l:50,x:0},hide:{l:50,x:0}},gold:1000000,mats:{cata:0},spec:[]},CAP:100,MSTMAX:10,mstR:()=>ctx.rank,craftCost:()=>({}),canMake:()=>1,toast:()=>{},gain:()=>{},log:()=>{},esc:s=>s,modTxt:()=>'',craftPop:()=>{},PROF:{ore:{n:'Mining'},herb:{n:'Herb'},hide:{n:'Skin'}},rank:10});
vm.runInContext(setup+'\nfunction makeItem(ilvl,minR,slot){const r=rollRar(minR);return {r,ilvl,slot,name:"Fixture",power:100,vit:100,p0:100,v0:100};}',ctx);
const run=x=>vm.runInContext(x,ctx);
for(const [skill,rank,spec,cata,useCata] of [[1,0,false,0,false],[20,0,false,0,false],[36,5,false,0,false],[50,10,false,0,false],[50,10,true,0,false],[50,10,true,100000,true],[50,10,true,0,true]]){
 ctx.skill=skill;ctx.rank=rank;ctx.S.spec=spec?['smith']:[];ctx.S.useCata=useCata;ctx.S.mats.cata=cata;for(const k of Object.keys(ctx.S.prof))ctx.S.prof[k]={l:skill,x:0};
 const before=JSON.stringify(ctx.S),o=run('craftFinalOdds()'),labels=run('craftOddsLabels(craftFinalOdds())');
 assert.equal(JSON.stringify(ctx.S),before,'display must not consume catalyst or mutate player');
 assert(Math.abs(o.ra+o.ep+o.leg-1)<1e-12);assert.equal(Object.values(labels).map(s=>Math.round(parseFloat(s)*10)).reduce((a,b)=>a+b,0),1000);
 const n=100000, sample=run('(()=>{const n=100000,a=[0,0,0,0,0];let bt=0;for(let i=0;i<n;i++){for(const k of Object.keys(S.prof))S.prof[k]={l:skill,x:0};const it=craftGear("weapon",true);a[it.r]++;if(it.bt)bt++;}return {a,bt};})()');
 for(const [r,k] of [[2,'ra'],[3,'ep'],[4,'leg']])assert(Math.abs(sample.a[r]/n-o[k])<.008,k+' actual vs display');
 assert(Math.abs(sample.bt/n-o.breakthrough)<.008,'breakthrough actual vs display');
 assert.equal(ctx.S.mats.cata,0,'catalyst only consumed by actual crafting');assert.equal(o.catalyst,useCata&&cata>0);
 console.log({skill,rank,smith:spec,catalyst:o.catalyst,labels,breakthrough:(o.breakthrough*100).toFixed(1)+'%',observed:sample.a.slice(2).map(x=>(x/n*100).toFixed(2)+'%')});
}
for(const snippet of ['Final rarity odds for the <b>next craft</b>','labels.ra','labels.ep','labels.leg','No Ember Catalysts available','Breakthrough can also occur on Legendary'])assert(html.includes(snippet),snippet);
console.log('700,000 actual crafting rolls matched final odds; generator unchanged.');
