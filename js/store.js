/* ---------- saved data ----------
   Everything lives on this phone in localStorage under pulse-money.v1. Pulse (pulse.v1) and Pulse Rest (pulse-rest.v1)
   share this site; never touch their keys. migrate() checks every field, because a backup file can come from anyone. */
const KEY='pulse-money.v1';
const CURRENCIES=ML.CURRENCIES.map(c=>c[0]);
function fresh(){return {v:1,demo:false,onboarded:false,
  settings:{pay:0,payRule:{type:'date',day:25},savePlan:0,saveGoal:null,currency:'GBP',theme:'system',haptics:true,cats:ML.DEFAULT_CATS.map(c=>[...c])},
  first:null,bills:[],spends:[],income:[],goals:[],allow:{},lb:{},confirmed:{},badges:[],lastBackup:null,backupNag:null,supportShown:null,recapSeen:null,savedPeriods:[]}}
const DAYK=/^\d{4}-\d\d-\d\d$/,SAFEID=/^[\w-]{1,40}$/;
const okP=(n,max=100000000)=>Number.isInteger(n)&&n>=0&&n<=max;
const str=(x,n)=>typeof x==='string'?x.slice(0,n):'';
function migrate(o){const n=fresh();o=o&&typeof o==='object'&&!Array.isArray(o)?o:{};
  const out={...n,...o,settings:{...n.settings,...(o.settings&&typeof o.settings==='object'?o.settings:{})}},g=out.settings;
  if(!okP(g.pay))g.pay=0;if(!okP(g.savePlan))g.savePlan=0;
  const r=g.payRule;g.payRule=r&&r.type==='last'?{type:'last'}:r&&r.type==='date'&&Number.isInteger(r.day)&&r.day>=1&&r.day<=31?{type:'date',day:r.day}:{type:'date',day:25};
  if(!CURRENCIES.includes(g.currency))g.currency='GBP';if(!['system','light','dark'].includes(g.theme))g.theme='system';g.haptics=g.haptics!==false;
  g.cats=Array.isArray(g.cats)?g.cats.filter(c=>Array.isArray(c)&&SAFEID.test(c[0])&&typeof c[1]==='string'&&typeof c[2]==='string').map(c=>[c[0],c[1].slice(0,24),c[2].slice(0,8)]).slice(0,20):n.settings.cats;
  if(!g.cats.length)g.cats=n.settings.cats;
  const id=x=>SAFEID.test(x)?x:uid();
  out.first=o.first&&DAYK.test(o.first.date)&&Number.isInteger(o.first.balance)&&Math.abs(o.first.balance)<=100000000?{date:o.first.date,balance:o.first.balance}:null;
  out.bills=(Array.isArray(o.bills)?o.bills:[]).filter(b=>b&&okP(b.amount)&&Number.isInteger(b.day)&&b.day>=1&&b.day<=31).map(b=>({id:id(b.id),name:str(b.name,40)||'Bill',amount:b.amount,day:b.day}));
  out.spends=(Array.isArray(o.spends)?o.spends:[]).filter(x=>x&&okP(x.amount)&&x.amount>0&&DAYK.test(x.day)).map(x=>({id:id(x.id),t:isNaN(new Date(x.t))?x.day+'T12:00:00.000Z':new Date(x.t).toISOString(),day:x.day,amount:x.amount,cat:SAFEID.test(x.cat)?x.cat:'other',note:str(x.note,80)}));
  out.income=(Array.isArray(o.income)?o.income:[]).filter(x=>x&&okP(x.amount)&&x.amount>0&&DAYK.test(x.day)).map(x=>({id:id(x.id),day:x.day,amount:x.amount,note:str(x.note,60)}));
  out.goals=(Array.isArray(o.goals)?o.goals:[]).filter(x=>x&&typeof x==='object').map(x=>({id:id(x.id),name:str(x.name,40)||'Goal',target:okP(x.target)?x.target:0,date:DAYK.test(x.date)?x.date:null,emoji:str(x.emoji,8)||'🎯',
    moves:(Array.isArray(x.moves)?x.moves:[]).filter(m=>m&&Number.isInteger(m.amount)&&Math.abs(m.amount)<=100000000&&DAYK.test(m.day)).map(m=>({id:id(m.id),day:m.day,amount:m.amount,auto:!!m.auto}))}));
  if(g.saveGoal&&!out.goals.some(x=>x.id===g.saveGoal))g.saveGoal=null;
  const dict=(d,ok)=>Object.fromEntries(Object.entries(d&&typeof d==='object'&&!Array.isArray(d)?d:{}).filter(([k,v])=>DAYK.test(k)&&ok(v)));
  out.allow=dict(o.allow,v=>okP(v));out.lb=dict(o.lb,v=>Number.isInteger(v)&&Math.abs(v)<=1000000000);out.confirmed=dict(o.confirmed,v=>v===true);
  out.badges=Array.isArray(o.badges)?o.badges.filter(b=>ML.BADGES.some(x=>x.id===b)):[];
  ['lastBackup','backupNag','supportShown','recapSeen'].forEach(k=>{if(out[k]!=null&&!DAYK.test(out[k]))out[k]=null});
  out.savedPeriods=Array.isArray(o.savedPeriods)?o.savedPeriods.filter(k=>DAYK.test(k)):[];
  out.demo=!!out.demo;out.onboarded=!!out.onboarded;out.v=1;return out}
let S;
// All Pulse apps share one web address, so they share the phone's storage allowance. If saving fails, say so once
// rather than losing changes without a word. Once there is real data, ask the browser not to clear it when space runs low.
let saveWarned=false,persistAsked=false;
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){if(!saveWarned&&typeof toast==='function'){saveWarned=true;toast("Your phone couldn't save that. Free up some space, then save a backup.")}}
  if(!persistAsked&&!S.demo&&navigator.storage?.persist){persistAsked=true;navigator.storage.persist().catch(()=>{})}
  famPublish()}
// Share today's headline and daily totals (amounts only, no notes) with the other Pulse apps on this phone. Sample data is never shared.
function famPublish(){if(typeof FAM==='undefined'||!S)return;try{if(S.demo||!S.onboarded){FAM.forget('pulse-money');return}
  const k=today(),d=ML.dayInfo(S,k),days={},cut=FAM.addDays(k,-120);let from=S.first?.date||null;
  S.spends.forEach(x=>{if(x.day<cut)return;(days[x.day]??={spent:0}).spent+=x.amount;if(!from||x.day<from)from=x.day});
  Object.entries(S.allow||{}).forEach(([day,a])=>{if(day<cut||day>k)return;const e=days[day]??={spent:0};e.under=e.spent<=a?1:0});
  FAM.publish('pulse-money',{line:d.over?`${money(d.over)} over today, tomorrow adjusts`:`${money(d.left)} left to spend today`,from,days})}catch(e){}}
const today=()=>dkey();
const cur=()=>S.settings.currency;
const money=(p,o)=>ML.fmt(p,cur(),o);
// Typed amount -> pence in the chosen currency (yen rounds to whole yen); o.zero allows 0. And pence -> edit-box text.
const amt=(v,o={})=>ML.parseAmount(v,{decimals:ML.minor(cur()),...o});
const amtIn=p=>ML.toInput(p,cur());
const catOf=id=>S.settings.cats.find(c=>c[0]===id)||['other','Other','✨'];

/* Sample data: six weeks ending today, paid on the last working day, so every screen has something to show.
   A small seeded random keeps it the same on every load. */
function seedDemo(){
  const n=fresh();n.demo=true;let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  Object.assign(n.settings,{pay:210000,payRule:{type:'last'},savePlan:15000,saveGoal:'g1'});
  n.bills=[['Rent',85000,1],['Council tax',14500,1],['Energy',9800,5],['Phone',1800,12],['Streaming',1099,20]].map(([name,amount,day],i)=>({id:'b'+i,name,amount,day}));
  n.goals=[{id:'g1',name:'Holiday',target:90000,date:null,emoji:'🏖️',moves:[]},{id:'g2',name:'Rainy day',target:100000,date:null,emoji:'☂️',moves:[]}];
  const t=today(),st=ML.dayAdd(t,-42);
  const picks=[['groceries',900,3500],['eating',600,2400],['transport',250,900],['fun',800,3000],['shopping',1200,4500],['health',400,1200]];
  for(let k=st;k<=t;k=ML.dayAdd(k,1)){
    const P=ML.periodFor(k,n.settings.payRule);if(k===P.start&&k!==st){n.goals[0].moves.push({id:uid(),day:k,amount:15000,auto:true});n.savedPeriods.push(k)}
    const nspend=rnd()<.15?0:1+Math.floor(rnd()*(ML.dow(k)%6===0?3:2));
    if(!nspend&&k!==t){n.confirmed[k]=true;continue}
    for(let i=0;i<nspend;i++){const [cat,lo,hi]=picks[Math.floor(rnd()*picks.length)];n.spends.push({id:uid(),t:k+'T'+pad(9+i*4)+':15:00.000Z',day:k,amount:Math.round((lo+rnd()*(hi-lo))/10)*10,cat,note:''})}
    if(rnd()<.12)n.goals[1].moves.push({id:uid(),day:k,amount:1000});
  }
  return n}
function startFresh(){const keep=S?.settings?.theme;S=fresh();if(keep)S.settings.theme=keep;save();render();if(typeof openOb==='function')openOb()}
function loadState(){let raw=null;try{raw=JSON.parse(localStorage.getItem(KEY))}catch(e){}
  if(!raw||typeof raw!=='object'){S=seedDemo();save()}else{const before=JSON.stringify(raw);S=migrate(raw);if(JSON.stringify(S)!==before)save()}}

/* Called before every render: fixes today's allowance for the day, and on a new payday moves the monthly saving
   into its goal once. */
function ensureToday(){if(!S||(!S.onboarded&&!S.demo))return;const k=today(),d=ML.dayInfo(S,k);let ch=false;
  if(S.settings.savePlan>0&&!d.partial&&!S.savedPeriods.includes(d.period.start)&&(!S.first||S.first.date<d.period.start)){
    let g=S.goals.find(x=>x.id===S.settings.saveGoal);if(!g){g={id:uid(),name:'Savings',target:0,date:null,emoji:'🐷',moves:[]};S.goals.push(g);S.settings.saveGoal=g.id}
    g.moves.push({id:uid(),day:d.period.start,amount:S.settings.savePlan,auto:true});S.savedPeriods.push(d.period.start);ch=true}
  // Days the app wasn't opened get their amounts filled in, in order, so later changes can't rewrite them.
  const last=Object.keys(S.allow).filter(x=>x<k).sort().pop();
  if(last)for(let x=ML.dayAdd(last,1),i=0;x<k&&i<400;x=ML.dayAdd(x,1),i++)if(S.allow[x]==null){const di=ML.dayInfo(S,x);S.allow[x]=di.allow;S.lb[x]=di.leftBefore;ch=true}
  if(S.allow[k]==null){const di=ML.dayInfo(S,k);S.allow[k]=di.allow;S.lb[k]=di.leftBefore;ch=true}
  if(ch)save()}
// Pay, bills, the savings plan or extra income changed: today's amount is worked out again (past days keep theirs).
function invalidateToday(){delete S.allow[today()];delete S.lb[today()];ensureToday()}
loadState();

// Sample-data banner.
function renderDemo(){$('#demo').innerHTML=S.demo&&tab==='today'?`<div class="banner" role="region" aria-label="Sample data"><span>This is sample data, so you can look around.</span><button data-act="startFresh">Start fresh</button></div>`:''}
ACTIONS.startFresh=()=>{if(S.demo||(!S.spends.length&&!S.goals.length)){startFresh();return}
  ask('This erases all your spends, bills and goals on this phone. Save a backup first if you might want them back.',startFresh,'Erase everything',{title:'Erase everything?'})};
