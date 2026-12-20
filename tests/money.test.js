// Unit tests for the money engine (js/money.js). Run with: npm test
const test=require('node:test'),assert=require('node:assert/strict');
const ML=require('../js/money.js');
const D25={type:'date',day:25};
// A state with full months: pay £2000, saving £200, one £1000 bill on the 1st, paid on the 1st.
const base=o=>({settings:{pay:200000,payRule:{type:'date',day:1},savePlan:20000,currency:'GBP'},first:null,bills:[{id:'r',name:'Rent',amount:100000,day:1,cat:'home'}],
  spends:[],income:[],goals:[],allow:{},lb:{},confirmed:{},badges:[],...o});
const sp=(day,amount,cat='groceries')=>({id:day+amount+cat,t:day+'T12:00:00.000Z',day,amount,cat,note:''});

test('parseAmount accepts common ways of typing money and refuses the rest',()=>{
  assert.equal(ML.parseAmount('4.5'),450);assert.equal(ML.parseAmount('4,50'),450);assert.equal(ML.parseAmount('£4'),400);
  assert.equal(ML.parseAmount(' 12.34 '),1234);assert.equal(ML.parseAmount('1,234.50'),123450);assert.equal(ML.parseAmount('1000000'),100000000);
  for(const bad of ['0','-3','abc','1000001','','4.567','.'])assert.equal(ML.parseAmount(bad),null,bad);
});

test('fmt shows currency',()=>{
  assert.equal(ML.fmt(2340),'£23.40');assert.equal(ML.fmt(2340,'EUR'),'€23.40');assert.equal(ML.fmt(-500),'-£5.00');
});

test('paydayIn moves weekends back and clamps short months',()=>{
  assert.equal(ML.paydayIn(2026,1,{type:'date',day:31}),'2026-02-27');
  assert.equal(ML.paydayIn(2026,10,{type:'date',day:15}),'2026-11-13');
  assert.equal(ML.paydayIn(2027,0,{type:'last'}),'2027-01-29');
  assert.equal(ML.paydayIn(2026,11,{type:'last'}),'2026-12-31');
  assert.equal(ML.paydayIn(2026,7,{type:'date',day:1}),'2026-07-31'); // 1 Aug 2026 is a Saturday
});

test('periodFor finds the pay period around a day',()=>{
  assert.deepEqual(ML.periodFor('2026-12-19',D25),{start:'2026-11-25',end:'2026-12-24',next:'2026-12-25',days:30});
  assert.equal(ML.periodFor('2027-01-02',{type:'last'}).start,'2026-12-31');
  assert.equal(ML.periodFor('2026-12-25',D25).start,'2026-12-25');
  const p=ML.periodFor('2026-07-31',{type:'date',day:1});assert.equal(p.start,'2026-07-31');assert.equal(p.next,'2026-09-01');
});

test('billsDue lists bills falling in a range, clamped to month end',()=>{
  const b=[{id:'a',amount:1,day:31},{id:'b',amount:1,day:10}];
  assert.deepEqual(ML.billsDue(b,'2026-02-01','2026-03-05').map(x=>x.bill.id+x.due),['b2026-02-10','a2026-02-28']);
});

test('daily allowance splits the period and rolls underspend forward',()=>{
  const s=base();
  const d1=ML.dayInfo(s,'2026-12-01');assert.equal(d1.daysLeft,31);assert.equal(d1.allow,Math.floor(80000/31));
  // a 30-day period: November 2026 (pay 1 Nov is a Sunday, so 30 Oct to 30 Nov)
  const nov=ML.periodFor('2026-11-10',{type:'date',day:1});assert.deepEqual([nov.start,nov.end],['2026-10-30','2026-11-30']);
  const s2=base({settings:{...base().settings,payRule:{type:'date',day:2}}});// 2 Dec 2026 Wed; period 2 Nov (Mon) .. 1 Dec = 30 days
  const p=ML.periodFor('2026-11-02',{type:'date',day:2});assert.equal(p.days,30);
  s2.bills=[{id:'r',amount:100000,day:2}];
  assert.equal(ML.dayInfo(s2,'2026-11-02').allow,2666);
  s2.spends.push(sp('2026-11-02',1000));
  assert.equal(ML.dayInfo(s2,'2026-11-02').left,1666);
  assert.equal(ML.dayInfo(s2,'2026-11-03').allow,2724);
});

test('first part-month uses the balance given at setup minus bills still due',()=>{
  const s=base({settings:{...base().settings,payRule:D25},first:{date:'2026-12-19',balance:50000},bills:[{id:'p',amount:2000,day:22},{id:'q',amount:999,day:19}]});
  s.spends.push(sp('2026-12-18',5000));// before setup: already reflected in the balance
  const d=ML.dayInfo(s,'2026-12-19');
  assert.equal(ML.periodPot(s,d.period),48000);assert.equal(d.daysLeft,6);assert.equal(d.allow,8000);
  // next full period uses pay, bills, plan
  const n=ML.dayInfo(s,'2026-12-25');assert.equal(ML.periodPot(s,n.period),200000-2000-999-20000);
});

test('late spends from an earlier period and snapshots keep today steady',()=>{
  const s=base();const before=ML.dayInfo(s,'2026-12-10');
  s.spends.push(sp('2026-11-20',9999));
  assert.deepEqual(ML.dayInfo(s,'2026-12-10'),before);
  s.allow['2026-12-10']=1234;assert.equal(ML.dayInfo(s,'2026-12-10').allow,1234);
});

test('extra income raises the pot; goal moves count, automatic savings do not count twice',()=>{
  const s=base();const a=ML.dayInfo(s,'2026-12-05').allow;
  s.income.push({id:'i',day:'2026-12-02',amount:2700,note:'gift'});
  assert.equal(ML.dayInfo(s,'2026-12-05').allow,Math.floor((80000+2700)/27));
  s.income=[];
  s.goals.push({id:'g',name:'Holiday',target:90000,moves:[{id:'m1',day:'2026-12-01',amount:20000,auto:true}]});
  assert.equal(ML.dayInfo(s,'2026-12-05').allow,a);
  s.goals[0].moves.push({id:'m2',day:'2026-12-03',amount:2600});
  assert.equal(ML.dayInfo(s,'2026-12-05').allow,Math.floor((80000-2600)/27));
  assert.equal(ML.goalBalance(s.goals[0]),22600);
});

test('overspending the period pauses the streak instead of breaking it',()=>{
  const s=base();
  ['2026-12-01','2026-12-02','2026-12-03'].forEach(k=>s.confirmed[k]=true);
  s.spends.push(sp('2026-12-04',90000));// blows the whole period
  const d=ML.dayInfo(s,'2026-12-05');assert.equal(d.overPeriod,true);assert.equal(d.allow,0);assert.equal(d.left,0);
  ['2026-12-05','2026-12-06'].forEach(k=>s.spends.push(sp(k,300)));
  const r=ML.streak(s,'2026-12-06');assert.equal(r.paused,true);
  assert.equal(r.cur,3);// 1-3 Dec counted; 4 Dec over (freeze), 5-6 paused
  assert.equal(r.freezeUsed,true);
});

test('streak counts logged days within the allowance',()=>{
  const s=base();
  for(let i=1;i<=5;i++){s.spends.push(sp('2026-12-0'+i,500))}
  let r=ML.streak(s,'2026-12-05');assert.equal(r.cur,5);assert.equal(r.todayDone,true);
  r=ML.streak(s,'2026-12-06');assert.equal(r.cur,5);assert.equal(r.todayDone,false);// today not done yet doesn't break it
  // 7 Dec nothing logged, 8 Dec logged: freeze bridges it (same Mon–Sun week? 7 Dec is Mon, so new week)
  s.confirmed['2026-12-06']=true;s.confirmed['2026-12-08']=true;
  r=ML.streak(s,'2026-12-08');assert.equal(r.cur,7);assert.equal(r.freezeUsed,true);
  // a second gap in the same week breaks it
  s.confirmed['2026-12-10']=true;
  r=ML.streak(s,'2026-12-10');assert.equal(r.cur,2);// 10th, freeze on 9th, 8th, then 7th has no freeze left
});

test('byCategory, recap and badges',()=>{
  const s=base();s.spends.push(sp('2026-12-02',3000,'fun'),sp('2026-12-03',1000,'groceries'),sp('2026-12-04',2500,'groceries'));
  const p=ML.periodFor('2026-12-10',s.settings.payRule);
  assert.deepEqual(ML.byCategory(s,p),[{cat:'groceries',amount:3500},{cat:'fun',amount:3000}]);
  const r=ML.recap(s,p);assert.equal(r.spent,6500);assert.equal(r.topCat,'groceries');assert.equal(r.plan,80000);assert.equal(r.days,31);
  assert.deepEqual(ML.newBadges({...s,confirmed:{'2026-12-05':true}},'2026-12-05'),['nospend']);
});

test('patterns wait for three weeks of data',()=>{
  const s=base();s.spends.push(sp('2026-12-02',3000));
  assert.deepEqual(ML.patterns(s,'2026-12-10'),[]);
});

test('final: changing bills later does not wipe past streak days (snapshots)',()=>{
  const s=base();
  for(let i=1;i<=5;i++){const k='2026-12-0'+i;s.confirmed[k]=true;s.allow[k]=ML.dayInfo(s,k).allow;s.lb[k]=ML.dayInfo(s,k).leftBefore}
  assert.equal(ML.streak(s,'2026-12-05').cur,5);
  s.bills.push({id:'big',amount:90000,day:20});
  assert.equal(ML.streak(s,'2026-12-05').cur,5);
});

test('final: savings actually moved this period are what come off the pot',()=>{
  const s=base({savedPeriods:['2026-12-01']});s.goals.push({id:'g',name:'Savings',target:0,moves:[{id:'a',day:'2026-12-01',amount:20000,auto:true}]});
  const P=ML.periodFor('2026-12-05',s.settings.payRule),pot=ML.periodPot(s,P);assert.equal(pot,80000);
  s.settings.savePlan=0;assert.equal(ML.periodPot(s,P),80000);// plan changed after payday: saving already made still counts once
  s.goals=[];assert.equal(ML.periodPot(s,P),100000);// goal deleted: money goes back
  const N=ML.periodFor('2027-01-05',s.settings.payRule);s.settings.savePlan=5000;assert.equal(ML.periodPot(s,N),200000-100000-5000);// not yet moved: plan
});

test('final: a trailing point from the number pad is fine',()=>{assert.equal(ML.parseAmount('4.'),400)});

test('more currencies: yuan, yen and others format and parse',()=>{
  assert.ok(ML.CURRENCIES.some(c=>c[0]==='CNY'&&/RMB/.test(c[1])));
  assert.equal(ML.fmt(2340,'CNY'),'¥23.40');assert.equal(ML.fmt(120000,'JPY'),'¥1,200');assert.equal(ML.fmt(2340,'USD'),'$23.40');
  assert.equal(ML.parseAmount('¥120'),12000);assert.equal(ML.parseAmount('₹99.5'),9950);assert.equal(ML.parseAmount('-3'),null);
});

test('review fixes: typos are refused, currency signs and codes either side are fine',()=>{
  for(const bad of ['1e3','12abc34','1w5','£1£2','4..5'])assert.equal(ML.parseAmount(bad),null,bad);
  assert.equal(ML.parseAmount('Rs.99'),9900);assert.equal(ML.parseAmount('12 USD'),1200);assert.equal(ML.parseAmount('50zł'),5000);
  assert.equal(ML.parseAmount('R 1 234,50'),123450);assert.equal(ML.parseAmount('.5'),50);
});
test('review fixes: zero allowed only when asked, in any currency',()=>{
  assert.equal(ML.parseAmount('₹0'),null);assert.equal(ML.parseAmount('₹0',{zero:true}),0);assert.equal(ML.parseAmount('¥0.00',{zero:true}),0);
  assert.equal(ML.parseAmount('-0',{zero:true}),null);
});
test('review fixes: yen rounds to whole yen and edit boxes use the currency digits',()=>{
  assert.equal(ML.minor('JPY'),0);assert.equal(ML.minor('GBP'),2);
  assert.equal(ML.parseAmount('0.4',{decimals:0}),null);assert.equal(ML.parseAmount('1200.6',{decimals:0}),120100);
  assert.equal(ML.toInput(120000,'JPY'),'1200');assert.equal(ML.toInput(450,'GBP'),'4.50');
});
test('review fixes: formatting survives a browser without narrowSymbol',()=>{
  const Real=Intl.NumberFormat;
  Intl.NumberFormat=function(l,o){if(o&&o.currencyDisplay==='narrowSymbol')throw new RangeError('x');return new Real(l,o)};
  try{delete require.cache[require.resolve('../js/money.js')];const M=require('../js/money.js');assert.equal(M.fmt(1234,'AUD'),'A$12.34')}
  finally{Intl.NumberFormat=Real}
});
