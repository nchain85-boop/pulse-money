/* ---------- onboarding ----------
   Seven short steps: welcome, take-home pay, payday, bills, money right now, optional saving, and the result.
   "Money right now" sets up the first, partial pay period, so someone starting mid-month gets a true number. */
const PROMISE='Private by design. Your logs are stored only on this phone.';
const QUICK_BILLS=['Rent or mortgage','Council tax','Energy','Water','Phone','Broadband','Subscriptions','Travel pass'];
const ob={};const OB_STEPS=7;
function openOb(){Object.assign(ob,{step:0,pay:null,rule:{type:'date',day:25},bills:[],balance:null,balTouched:false,savePlan:0,goalName:'Savings',hint:''});showLayer($('#ob'));rOb()}
function closeOb(){hideLayer($('#ob'))}
const penceIn=v=>v==null?'':(v/100).toFixed(2).replace(/\.00$/,'');
// A throwaway state built from the answers so far, so the engine does all the maths.
function obState(){const s=fresh();Object.assign(s.settings,{pay:ob.pay||0,payRule:ob.rule,savePlan:ob.savePlan});s.bills=ob.bills.filter(b=>b.amount>0);
  s.first={date:today(),balance:ob.balance??0};return s}
function obBillsLeft(){const s=obState(),P=ML.periodFor(today(),ob.rule);return ML.billsDue(s.bills,ML.dayAdd(today(),1),P.end).reduce((t,x)=>t+x.bill.amount,0)}
function obGuess(){const P=ML.periodFor(today(),ob.rule);return Math.round((ob.pay||0)*ML.dayDiff(P.next,today())/P.days/100)*100}
const fmtPayday=k=>parseKey(k).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
function obTop(){return `<div class="topb"><button class="back" data-obback aria-label="Back" ${ob.step?'':'hidden'}>${icon.arrow}</button><div class="bar" role="progressbar" aria-label="Setup progress" aria-valuemin="0" aria-valuemax="${OB_STEPS}" aria-valuenow="${ob.step+1}"><i style="width:${(ob.step+1)/OB_STEPS*100}%"></i></div></div>`}
const moneyField=(id,v,label)=>`<label>${label}<input class="money-in" id="${id}" inputmode="decimal" autocomplete="off" value="${penceIn(v)}" placeholder="0.00"></label>`;
function rOb(){const w=$('#obw');let body='',foot=`<button class="btn wide" data-obnext>Next</button>`;const cs=money(0).replace(/[\d.,\s]/g,'');
  if(ob.step===0){
    body=`<div class="hello step"><div class="brand"><div class="logo" aria-hidden="true">${icon.coin}</div><div><b class="bname">Pulse Money</b><span>Safe to spend today</span></div></div>
      <h2>Spend without the worry.</h2><p class="lead">Tell us your pay and bills once. Every day you'll see what you can safely spend and still be fine until payday.</p>
      <ul class="ticks"><li>${icon.check}${PROMISE}</li><li>${icon.check}No bank login, no account, no ads</li><li>${icon.check}Two taps to log a spend</li></ul></div>`;
    foot=`<button class="btn wide" data-obnext>Get started</button><button class="link obskip" data-act="lookAround">Look around first with sample data</button>`;
  }else if(ob.step===1){
    body=`<div class="step"><h2>What's your take-home pay each month?</h2><p class="lead">What actually lands in your account, after tax.</p>
      <div class="obq"><label>Currency<select class="field" id="obCur">${ML.CURRENCIES.map(([k,l])=>`<option value="${k}" ${S.settings.currency===k?'selected':''}>${esc(l)} (${k})</option>`).join('')}</select></label>${moneyField('obPay',ob.pay,`Monthly pay (${cs})`)}</div>`;
  }else if(ob.step===2){const r=ob.rule;
    body=`<div class="step"><h2>When are you paid?</h2><p class="lead">If payday falls on a weekend, we count it as the Friday before.</p>
      <div class="chips" role="group" aria-label="Payday type"><button class="chip ${r.type==='date'?'on':''}" data-rule="date" aria-pressed="${r.type==='date'}">On a date</button><button class="chip ${r.type==='last'?'on':''}" data-rule="last" aria-pressed="${r.type==='last'}">Last working day</button></div>
      ${r.type==='date'?`<div class="obq"><label>Day of the month<select class="field" id="obDay">${Array.from({length:31},(_,i)=>`<option ${r.day===i+1?'selected':''}>${i+1}</option>`).join('')}</select></label></div>`:''}
      <p class="muted">Next payday: <b>${fmtPayday(ML.periodFor(today(),r).next)}</b></p></div>`;
  }else if(ob.step===3){
    body=`<div class="step"><h2>What bills come out every month?</h2><p class="lead">Rent, council tax, phone, subscriptions. You can add more later.</p>
      <div class="chips wrapchips" role="group" aria-label="Add a common bill">${QUICK_BILLS.map(n=>`<button class="chip" data-qbill="${esc(n)}">+ ${esc(n)}</button>`).join('')}<button class="chip" data-qbill="">+ Other</button></div>
      <div id="obBills" style="margin-top:14px">${ob.bills.map((b,i)=>`<div class="billrow"><input aria-label="Bill name" data-bf="name" data-i="${i}" value="${esc(b.name)}"><input aria-label="${esc(b.name||'Bill')} amount" inputmode="decimal" data-bf="amount" data-i="${i}" value="${penceIn(b.amount)}" placeholder="0.00"><input aria-label="${esc(b.name||'Bill')} day of month" inputmode="numeric" data-bf="day" data-i="${i}" value="${b.day}"><button class="x" data-delbill="${i}" aria-label="Remove ${esc(b.name||'bill')}">${icon.x}</button></div>`).join('')}</div>
      ${ob.bills.length?'<p class="muted" style="font-size:13px">Name, amount, and the day of the month it goes out.</p>':''}</div>`;
    foot=`<button class="btn wide" data-obnext>${ob.bills.length?'Next':'Skip for now'}</button>`;
  }else if(ob.step===4){if(!ob.balTouched)ob.balance=obGuess();const P=ML.periodFor(today(),ob.rule),left=obBillsLeft();
    body=`<div class="step"><h2>How much money do you have right now, to last until payday?</h2><p class="lead">Check your banking app. We'll take off bills still to come before ${fmtPayday(P.next)}.</p>
      <div class="obq">${moneyField('obBal',ob.balance,`Money right now (${cs})`)}</div>
      <p class="muted" id="obBalNote">${balNote(left,P)}</p></div>`;
  }else if(ob.step===5){
    body=`<div class="step"><h2>Want to save a set amount each month?</h2><p class="lead">We'll put it aside on payday so it never feels like spending money. Leave it at 0 to skip.</p>
      <div class="obq">${moneyField('obSave',ob.savePlan,`Each month (${cs})`)}<label>Saving for<input class="field" id="obGoal" maxlength="40" value="${esc(ob.goalName)}"></label></div></div>`;
  }else{const s=obState(),d=ML.dayInfo(s,today()),P=d.period;
    body=`<div class="step"><h2>You can spend about</h2><p class="result">${money(d.allow)} a day</p><p class="lead">until payday on ${fmtPayday(P.next)}.</p>
      <ul class="breakdown"><li><span>Money right now</span><b>${money(ob.balance??0)}</b></li><li><span>Bills still to come</span><b>− ${money(obBillsLeft())}</b></li>
      <li class="tot"><span>To spend over ${d.daysLeft} day${d.daysLeft===1?'':'s'}</span><b>${money(d.pot)}</b></li></ul>
      <p class="muted">From payday on, it's your pay${ob.bills.length?' minus bills':''}${ob.savePlan?' and saving':''}, spread across the month. Spend less one day and the next day's amount grows.</p>${typeof FAM!=='undefined'?FAM.alsoTry('pulse-money'):''}</div>`;
    foot=`<button class="btn wide" data-obdone>Start using Pulse Money</button>`;
  }
  w.innerHTML=obTop()+body+`<p class="hint" role="alert" id="obHint">${esc(ob.hint)}</p><div class="foot">${foot}</div>`;ob.hint='';focusLayer($('#ob'));
}
function balNote(left,P){const s=(ob.balance??0)-left;return `${left?`Bills still to come: ${money(left)}. `:''}So about <b>${money(Math.max(0,s))}</b> to spend until ${fmtPayday(P.next)}.`}
// Reads the current step's fields. Returns false (with a hint) when something needs fixing.
function obRead(){
  if(ob.step===1){const p=amt($('#obPay').value);if(p==null){ob.hint='Enter your monthly pay, like 1850 or 1850.50';return false}ob.pay=p}
  if(ob.step===2&&ob.rule.type==='date'&&$('#obDay'))ob.rule={type:'date',day:+$('#obDay').value};
  if(ob.step===3){const bad=ob.bills.find(b=>!(b.amount>0)||!(b.day>=1&&b.day<=31));if(bad){ob.hint=`Check ${bad.name||'the bill'}: it needs an amount and a day from 1 to 31`;return false}}
  if(ob.step===4){const v=$('#obBal').value.trim();const p=v===''?0:amt(v,{zero:true});if(p==null){ob.hint='Enter how much you have, like 420 or 420.50';return false}ob.balance=p}
  if(ob.step===5){const v=$('#obSave').value.trim();const p=v===''?0:amt(v,{zero:true});if(p==null){ob.hint='Enter an amount, or 0 to skip';return false}ob.savePlan=p;ob.goalName=$('#obGoal').value.trim()||'Savings'}
  return true}
function obFinish(){const theme=S.settings.theme,currency=S.settings.currency;S=fresh();Object.assign(S.settings,{theme,currency});
  Object.assign(S.settings,{pay:ob.pay,payRule:ob.rule,savePlan:ob.savePlan});S.bills=ob.bills.map(b=>({id:uid(),name:b.name||'Bill',amount:b.amount,day:b.day}));
  if(ob.savePlan>0){const g={id:uid(),name:ob.goalName,target:0,date:null,emoji:'🐷',moves:[]};S.goals.push(g);S.settings.saveGoal=g.id}
  S.first={date:today(),balance:ob.balance??0};S.onboarded=true;save();closeOb();go('today');toast("All set. Here's today's amount.")}
$('#ob').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-obnext')){if(obRead())ob.step=Math.min(ob.step+1,OB_STEPS-1);rOb();return}
  if(b.hasAttribute('data-obback')){ob.step=Math.max(0,ob.step-1);rOb();return}
  if(b.dataset.rule){obRead();ob.rule=b.dataset.rule==='last'?{type:'last'}:{type:'date',day:ob.rule.day||25};rOb();return}
  if(b.dataset.qbill!=null){ob.bills.push({name:b.dataset.qbill,amount:null,day:1});rOb();const ins=$$('#obBills [data-bf=amount]');ins.at(-1)?.focus();return}
  if(b.dataset.delbill!=null){ob.bills.splice(+b.dataset.delbill,1);rOb();return}
  if(b.hasAttribute('data-obdone'))obFinish();
});
$('#ob').addEventListener('input',e=>{const t=e.target;
  if(t.dataset.bf){const bl=ob.bills[+t.dataset.i];if(t.dataset.bf==='name')bl.name=t.value.slice(0,40);else if(t.dataset.bf==='amount')bl.amount=amt(t.value);else bl.day=parseInt(t.value,10)||0}
  if(t.id==='obBal'){ob.balTouched=true;const p=amt(t.value,{zero:true});if(p!=null){ob.balance=p;$('#obBalNote').innerHTML=balNote(obBillsLeft(),ML.periodFor(today(),ob.rule))}}
  if(t.id==='obDay'){ob.rule={type:'date',day:+t.value};rOb()}});
$('#ob').addEventListener('change',e=>{if(e.target.id==='obCur'){S.settings.currency=e.target.value;const v=$('#obPay').value;rOb();$('#obPay').value=v;return}if(e.target.id==='obDay'){ob.rule={type:'date',day:+e.target.value};rOb()}});
$('#ob').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();$('#ob [data-obnext],#ob [data-obdone]')?.click()}});
// Open setup on the first real start (sample data waits for Start fresh).
// First visit: the same welcome as every Pulse app, with set-up first and sample data one tap away.
function boot(){if(!S.onboarded&&(!S.demo||!S.welcomed))openOb()}
ACTIONS.lookAround=()=>{S.welcomed=true;save();closeOb();render()};
