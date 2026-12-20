/* ---------- money engine ----------
   Pure functions for Pulse Money: pay periods, the daily "safe to spend" amount, streaks, recaps and patterns.
   No DOM and no saved-data access, so it runs in Node for the unit tests (tests/money.test.js).
   Money is always whole pence. Days are 'YYYY-MM-DD' keys in local time, never Date objects with times. */
var ML=(function(){
  const pad=n=>String(n).padStart(2,'0');
  const key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const parse=k=>{const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d,12)};
  const dayAdd=(k,n)=>{const d=parse(k);d.setDate(d.getDate()+n);return key(d)};
  const dayDiff=(a,b)=>Math.round((parse(a)-parse(b))/864e5); // a - b in days
  const dow=k=>parse(k).getDay();
  const dim=(y,m0)=>new Date(y,m0+1,0).getDate();
  const sum=(a,f=x=>x.amount)=>a.reduce((t,x)=>t+f(x),0);

  const DEFAULT_CATS=[['groceries','Groceries','🛒'],['eating','Eating out','🍽️'],['transport','Transport','🚌'],['shopping','Shopping','🛍️'],
    ['fun','Fun','🎉'],['health','Health','💊'],['home','Home','🏠'],['other','Other','✨']];

  // "4.5", "4,50", "£4", "₹ 1,234.50", "Rs.99", "12 USD" -> pence. A currency sign or code may sit before or after the number;
  // any other letter, zero (unless o.zero), negative or over 1,000,000 -> null. o.decimals 0 (yen) rounds to whole units.
  function parseAmount(str,o={}){const m=String(str??'').trim().match(/^([^\d\s.,-]{1,4}\.?)?\s*([\d][\d.,\s]*|[.,]\d+)\s*([^\d\s.,-]{1,4})?$/);if(!m)return null;
    let s=m[2].replace(/\s/g,'');
    if(s.includes(',')&&s.includes('.'))s=s.replace(/,/g,'');else if(/^\d+,\d{1,2}$/.test(s))s=s.replace(',','.');else s=s.replace(/,(?=\d{3}(\D|$))/g,'');
    if(!/^\d*(\.\d{0,2})?$/.test(s)||!/\d/.test(s))return null;let p=Math.round(parseFloat(s)*100);if(o.decimals===0)p=Math.round(p/100)*100;
    return (p>0||(o.zero&&p===0))&&p<=100000000?p:null}
  // Display only: amounts are stored the same whatever the currency. Currencies without minor units (yen) show none.
  const CURRENCIES=[['GBP','£ Pound sterling'],['EUR','€ Euro'],['USD','$ US dollar'],['CNY','¥ Chinese yuan (RMB)'],['JPY','¥ Japanese yen'],['INR','₹ Indian rupee'],
    ['CAD','$ Canadian dollar'],['AUD','$ Australian dollar'],['NZD','$ New Zealand dollar'],['HKD','$ Hong Kong dollar'],['SGD','$ Singapore dollar'],['CHF','Swiss franc'],
    ['ZAR','R South African rand'],['NGN','₦ Nigerian naira'],['PLN','zł Polish złoty'],['AED','UAE dirham']];
  // Formatters are cached; 'narrowSymbol' (A$ -> $) isn't known to Safari before 14.1, so fall back to 'symbol'.
  const NF={};
  function nf(currency,whole){const k=currency+(whole?'w':'');if(NF[k])return NF[k];const f={style:'currency',currency};if(whole){f.minimumFractionDigits=0;f.maximumFractionDigits=0}
    try{NF[k]=new Intl.NumberFormat('en-GB',{...f,currencyDisplay:'narrowSymbol'})}catch(e){NF[k]=new Intl.NumberFormat('en-GB',f)}return NF[k]}
  function fmt(p,currency='GBP',o={}){return nf(currency,o.whole).format(o.whole?Math.round(p/100):p/100)}
  // Digits after the point the currency uses: 2 for most, 0 for yen.
  const minor=currency=>nf(currency).resolvedOptions().maximumFractionDigits;
  // Pence -> text for an edit box, in the currency's own digits ("1200", "4.50").
  const toInput=(p,currency='GBP')=>p==null?'':(p/100).toFixed(minor(currency));

  // Payday in a month: a set date (clamped to the month's end) or the last working day; weekends move back to Friday.
  function paydayIn(y,m0,rule){let d=rule&&rule.type==='last'?dim(y,m0):Math.min(Math.max(1,(rule&&rule.day)||1),dim(y,m0));
    let k=y+'-'+pad(m0+1)+'-'+pad(d);while(dow(k)===0||dow(k)===6)k=dayAdd(k,-1);return k}
  function periodFor(k,rule){const d=parse(k),c=[];for(let i=-2;i<=2;i++){const x=new Date(d.getFullYear(),d.getMonth()+i,1,12);c.push(paydayIn(x.getFullYear(),x.getMonth(),rule))}
    c.sort();const start=c.filter(x=>x<=k).pop(),next=c.find(x=>x>k);return {start,end:dayAdd(next,-1),next,days:dayDiff(next,start)}}

  function billsDue(bills,from,to){const out=[];if(!bills||from>to)return out;const a=parse(from),b=parse(to);
    for(let x=new Date(a.getFullYear(),a.getMonth(),1,12);x<=b;x.setMonth(x.getMonth()+1)){const y=x.getFullYear(),m=x.getMonth();
      bills.forEach(bill=>{const due=y+'-'+pad(m+1)+'-'+pad(Math.min(bill.day,dim(y,m)));if(due>=from&&due<=to)out.push({bill,due})})}
    return out.sort((p,q)=>p.due<q.due?-1:p.due>q.due?1:0)}

  const goalBalance=g=>sum(g.moves||[]);
  // The first pay period after setup is "partial": it starts from the balance given in onboarding.
  const isPartial=(s,P)=>!!(s.first&&s.first.date>=P.start&&s.first.date<=P.end);
  const fromOf=(s,P)=>isPartial(s,P)?s.first.date:P.start;
  const inRange=(k,a,b)=>k>=a&&k<=b;
  function periodPot(s,P){const inc=from=>sum((s.income||[]).filter(i=>inRange(i.day,from,P.end)));
    if(isPartial(s,P))return s.first.balance+inc(s.first.date)-sum(billsDue(s.bills,dayAdd(s.first.date,1),P.end),x=>x.bill.amount);
    // Once payday's saving has been moved, the amount actually moved counts (so changing the plan or deleting the goal later
    // stays honest); before that, the planned amount is set aside.
    const saved=(s.savedPeriods||[]).includes(P.start)?sum((s.goals||[]).flatMap(g=>g.moves||[]).filter(m=>m.auto&&inRange(m.day,P.start,P.end))):(s.settings.savePlan||0);
    return (s.settings.pay||0)+inc(P.start)-sum(billsDue(s.bills,P.start,P.end),x=>x.bill.amount)-saved}
  const spendsIn=(s,a,b)=>(s.spends||[]).filter(x=>inRange(x.day,a,b));
  const movesIn=(s,a,b,auto=false)=>(s.goals||[]).flatMap(g=>g.moves||[]).filter(m=>!!m.auto===auto&&inRange(m.day,a,b));
  function leftBefore(s,k,P=periodFor(k,s.settings.payRule)){const from=fromOf(s,P),y=dayAdd(k,-1);
    return periodPot(s,P)-sum(spendsIn(s,from,y))-sum(movesIn(s,from,y))}
  function dayInfo(s,k){const P=periodFor(k,s.settings.payRule),daysLeft=dayDiff(P.next,k),lb=leftBefore(s,k,P);
    const spent=sum(spendsIn(s,k,k)),moved=sum(movesIn(s,k,k)),snap=s.allow&&s.allow[k];
    const allow=snap!=null?snap:Math.floor(Math.max(0,lb)/daysLeft);
    return {allow,spent,moved,left:Math.max(0,allow-spent-moved),over:Math.max(0,spent+moved-allow),daysLeft,period:P,
      leftBefore:lb,periodLeft:lb-spent-moved,overPeriod:lb-spent-moved<0,pot:periodPot(s,P),partial:isPartial(s,P)}}

  // First day the app was really in use: setup day, else the earliest logged day.
  function startDay(s){if(s.first&&s.first.date)return s.first.date;const ks=[...(s.spends||[]).map(x=>x.day),...Object.keys(s.confirmed||{})].sort();return ks[0]||null}
  const logged=(s,k)=>!!(s.confirmed&&s.confirmed[k])||(s.spends||[]).some(x=>x.day===k);
  // Past days use the money-left snapshot taken that day, so later changes to pay or bills don't rewrite them.
function dayStatus(s,k){const d=dayInfo(s,k),lb=s.lb&&s.lb[k]!=null?s.lb[k]:d.leftBefore;if(lb<0)return 'paused';return logged(s,k)&&d.spent+d.moved<=d.allow?'ok':'fail'}
  const weekOf=k=>dayAdd(k,-((dow(k)+6)%7)); // Monday of k's week
  // Days within the allowance, counted back from today. Days when the period was already overspent are skipped
  // (paused). One freeze per Monday–Sunday week covers a single failed or missed day between two counted days.
  function streak(s,today){const start=startDay(s);let cur=0,freezeUsed=false,todayDone=false;const used={};
    const paused=start&&today>=start?dayStatus(s,today)==='paused':false;if(!start||today<start)return {cur,todayDone,freezeUsed,paused};
    for(let k=today,i=0;k>=start&&i<800;k=dayAdd(k,-1),i++){const st=dayStatus(s,k);
      if(st==='ok'){cur++;if(k===today)todayDone=true;continue}
      if(st==='paused'||k===today)continue;
      const prev=dayAdd(k,-1),w=weekOf(k);
      if(!used[w]&&prev>=start&&dayStatus(s,prev)!=='fail'){used[w]=true;freezeUsed=true;continue}
      break}
    return {cur,todayDone,freezeUsed,paused}}

  function byCategory(s,P){const m={};spendsIn(s,fromOf(s,P),P.end).forEach(x=>m[x.cat]=(m[x.cat]||0)+x.amount);
    return Object.entries(m).map(([cat,amount])=>({cat,amount})).sort((a,b)=>b.amount-a.amount)}
  function recap(s,P){const from=fromOf(s,P),cats=byCategory(s,P);let on=0,days=0;
    for(let k=from;k<=P.end;k=dayAdd(k,1)){days++;if(dayStatus(s,k)==='ok')on++}
    return {spent:sum(spendsIn(s,from,P.end)),plan:periodPot(s,P),topCat:cats[0]?cats[0].cat:null,
      saved:sum(movesIn(s,from,P.end))+sum(movesIn(s,from,P.end,true)),daysOnPlan:on,days}}

  const catName=(s,id)=>{const c=(s.settings.cats||DEFAULT_CATS).find(c=>c[0]===id);return c?c[1]:id};
  // Plain-language observations, only once there are three weeks of data.
  function patterns(s,today){const start=startDay(s);if(!start||dayDiff(today,start)<21)return [];const out=[],cur=s.settings.currency||'GBP';
    const P=periodFor(today,s.settings.payRule),prev=periodFor(dayAdd(P.start,-1),s.settings.payRule);
    const a=Object.fromEntries(byCategory(s,{...P,end:today}).map(x=>[x.cat,x.amount])),b=Object.fromEntries(byCategory(s,prev).map(x=>[x.cat,x.amount]));
    let best=null;new Set([...Object.keys(a),...Object.keys(b)]).forEach(c=>{const d=(a[c]||0)-(b[c]||0);if(Math.abs(d)>=2000&&(!best||Math.abs(d)>Math.abs(best[1])))best=[c,d]});
    if(best&&prev.start>=start)out.push(`${catName(s,best[0])} is ${best[1]>0?'up':'down'} ${fmt(Math.abs(best[1]),cur,{whole:true})} on last month`);
    let we=0,wd=0,nwe=0,nwd=0;for(let k=dayAdd(today,-27);k<=today;k=dayAdd(k,1)){if(k<start)continue;const t=sum(spendsIn(s,k,k)),w=dow(k)===0||dow(k)===6;w?(we+=t,nwe++):(wd+=t,nwd++)}
    if(nwe&&nwd&&we/nwe>1.3*(wd/nwd))out.push('Weekends are your biggest spending days');
    let ns=0;for(let k=fromOf(s,P);k<=today;k=dayAdd(k,1))if(s.confirmed&&s.confirmed[k]&&!spendsIn(s,k,k).length)ns++;
    if(ns>=3)out.push(`You've had ${ns} no-spend days this period`);
    return out}

  const BADGES=[{id:'week',name:'First week on plan',how:'7 days in a row within your daily amount'},{id:'month30',name:'30 days on plan',how:'30 days in a row within your daily amount'},
    {id:'nospend',name:'No-spend day',how:'A whole day with nothing spent'},{id:'goal',name:'Goal reached',how:'Fill a savings goal'},
    {id:'log10',name:'Getting the habit',how:'Log 10 spends'},{id:'recap',name:'Payday recap',how:'See your first payday recap'},{id:'backup',name:'Safe and sound',how:'Save your first backup'}];
  function newBadges(s,today){const st=streak(s,today).cur,have=new Set(s.badges||[]),got=[];
    const t={week:st>=7,month30:st>=30,nospend:Object.keys(s.confirmed||{}).some(k=>s.confirmed[k]&&!spendsIn(s,k,k).length),
      goal:(s.goals||[]).some(g=>g.target>0&&goalBalance(g)>=g.target),log10:(s.spends||[]).length>=10,recap:!!s.recapSeen,backup:!!s.lastBackup};
    BADGES.forEach(b=>{if(t[b.id]&&!have.has(b.id))got.push(b.id)});return got}

  return {CURRENCIES,DEFAULT_CATS,parseAmount,fmt,minor,toInput,paydayIn,periodFor,billsDue,periodPot,leftBefore,dayInfo,streak,dayStatus,startDay,byCategory,recap,patterns,
    BADGES,newBadges,goalBalance,catName,dayAdd,dayDiff,dow,key,parse}
})();
if(typeof module!=='undefined')module.exports=ML;
