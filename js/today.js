/* ---------- Today: the safe-to-spend ring, spends, bills coming up and goals ----------
   Everything shown comes from ML.dayInfo, so the ring, the breakdown sheet and the streak always agree. */
const HELP=[['MoneyHelper','https://www.moneyhelper.org.uk/','free, impartial money guidance backed by the government'],
  ['StepChange','https://www.stepchange.org/','free debt advice'],['Citizens Advice','https://www.citizensadvice.org.uk/debt-and-money/','help with debt and money problems']];
// Outside the UK, the family module offers local services for the phone's country (or the chosen currency).
const helpRows=()=>(typeof FAM!=='undefined'&&FAM.moneyHelp(cur()))||HELP;
const helpList=()=>{const rows=helpRows();return rows.length?`<ul class="plain helplinks">${rows.map(([n,u,d])=>`<li><a href="${u}" target="_blank" rel="noopener">${n}</a>: ${d}</li>`).join('')}</ul>`:'<p class="muted">Look for a free, non-profit debt advice service where you live. They can help you make a plan.</p>'};
const fmtShort=k=>parseKey(k).toLocaleDateString('en-GB',{weekday:'short',day:'numeric'});
const clockOf=iso=>{const d=new Date(iso);return pad(d.getHours())+':'+pad(d.getMinutes())};
const R=88,CIRC=2*Math.PI*R;
function ringSvg(frac,cls='fg'){return `<svg viewBox="0 0 200 200" aria-hidden="true"><circle class="tr" cx="100" cy="100" r="${R}"/><circle class="${cls}" cx="100" cy="100" r="${R}" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC*(1-Math.max(0,Math.min(1,frac)))}"/></svg>`}

function rToday(){const k=today(),d=ML.dayInfo(S,k),P=d.period,out=[];
  if(d.overPeriod&&S.supportShown!==P.start)out.push(supportCard(d));
  if(P.start===k&&!S.demo)out.push(recapCard());
  out.push(ringCard(d));
  out.push(`<div class="acts"><button class="btn" data-act="spend">${icon.plus} Spend</button><button class="btn alt" data-act="income">Add income</button></div>`);
  out.push(todayList(k));
  out.push(billsCard(k));
  out.push(goalsStrip(d));
  if(typeof FAM!=='undefined'&&!S.demo){out.unshift(FAM.homeScreenBanner('Pulse Money'));out.push(FAM.strip('pulse-money'),FAM.insightsCard('pulse-money'))}
  return out.join('')}

function ringCard(d){const k=today(),toPay=ML.dayDiff(d.period.next,k);let line='';
  if(d.overPeriod)line=`<p class="overline">You're ${money(-d.periodLeft)} over for this pay period. It resets on payday, ${fmtShort(d.period.next)}.</p>`;
  else if(d.over)line=`<p class="overline">${money(d.over)} over today. Tomorrow's amount adjusts, no harm done.</p>`;
  return `<div class="card ringcard"><h2>Safe to spend today</h2>
    <div class="ring">${ringSvg(d.allow?d.left/d.allow:0)}<div class="in"><span class="amt" id="leftAmt">${money(d.left)}</span><span class="of">of ${money(d.allow)}</span></div></div>
    <div class="ringmeta"><span>${toPay===1?'Payday tomorrow':`${toPay} days to payday`}</span>${d.partial?'<span>First part-month</span>':''}</div>
    ${line}<button class="link sm" data-act="why">How is this worked out?</button></div>`}

function todayList(k){const sp=S.spends.filter(x=>x.day===k).sort((a,b)=>a.t<b.t?1:-1),inc=S.income.filter(x=>x.day===k);
  const rows=[...inc.map(x=>`<li><button class="rowb" data-income="${x.id}"><span class="em" aria-hidden="true">💷</span><span class="tx"><b>${esc(x.note||'Extra income')}</b><small>Income</small></span><span class="am in">+${money(x.amount)}</span></button></li>`),
    ...sp.map(x=>{const c=catOf(x.cat);return `<li><button class="rowb" data-spend="${x.id}"><span class="em" aria-hidden="true">${esc(c[2])}</span><span class="tx"><b>${esc(c[1])}</b>${x.note?`<small>${esc(x.note)}</small>`:`<small>${clockOf(x.t)}</small>`}</span><span class="am">${money(x.amount)}</span></button></li>`})];
  let foot='';if(!sp.length)foot=S.confirmed[k]?`<p class="muted center">No-spend day ✓</p>`:`<button class="btn ghost wide" data-act="noSpend">I spent nothing today</button>`;
  return `<div class="card"><h2>Spent today</h2>${rows.length?`<ul class="rows">${rows.join('')}</ul>`:(S.confirmed[k]?'':'<p class="muted">Nothing logged yet today. Had a no-spend day? Mark it below.</p>')}${foot}</div>`}

function billsCard(k){const due=ML.billsDue(S.bills,k,ML.dayAdd(k,6));if(!due.length)return '';
  return `<div class="card"><h2>Bills coming up</h2><ul class="rows">${due.map(({bill,due})=>`<li><div class="rowb"><span class="em" aria-hidden="true">🧾</span><span class="tx"><b>${esc(bill.name)}</b><small>${due===k?'Today':fmtShort(due)}</small></span><span class="am">${money(bill.amount)}</span></div></li>`).join('')}</ul>
    <p class="muted">Already set aside, so they don't come out of today's amount.</p></div>`}

function goalsStrip(d){if(!S.goals.length)return '';const h=new Date().getHours();
  const left=d.left>0&&h>=18&&!d.overPeriod?`<button class="btn alt wide leftover" data-act="leftover">${icon.pot} Put today's ${money(d.left)} in a goal</button>`:'';
  return `<div class="card"><h2>Goals</h2><div class="strip">${S.goals.slice(0,3).map(g=>{const b=ML.goalBalance(g);return `<div><div class="ct" style="display:flex;justify-content:space-between;font-weight:600"><span>${esc(g.emoji)} ${esc(g.name)}</span><span>${money(b,{whole:true})}${g.target?` / ${money(g.target,{whole:true})}`:''}</span></div>${g.target?`<div class="bar" aria-hidden="true"><i style="width:${Math.min(100,b/g.target*100)}%"></i></div>`:''}</div>`}).join('')}</div>${left?`<div style="margin-top:12px">${left}</div>`:''}</div>`}

function supportCard(d){return `<div class="card calm support" role="region" aria-label="Help with money"><h2>This pay period is running over</h2>
  <p>You've spent ${money(-d.periodLeft)} more than this period had. That happens. Your daily amount is ${money(0,{whole:true})} until payday on ${fmtShort(d.period.next)}, then everything starts fresh. If money worries are building up, free and confidential help is there:</p>
  ${helpList()}<button class="btn ghost" data-act="dismissSupport">Thanks, hide this for now</button></div>`}
function recapCard(){return `<div class="card nudge"><h2>It's payday 🎉</h2><p class="muted">A new month starts today. See how last month went.</p><button class="btn" data-act="openRecap">See your payday recap</button></div>`}

/* ---- why this number ---- */
ACTIONS.why=()=>{const k=today(),d=ML.dayInfo(S,k),P=d.period,from=d.partial?S.first.date:P.start;
  const inc=S.income.filter(x=>x.day>=from&&x.day<=P.end).reduce((t,x)=>t+x.amount,0);
  const bills=ML.billsDue(S.bills,d.partial?ML.dayAdd(S.first.date,1):P.start,P.end).reduce((t,x)=>t+x.bill.amount,0);
  const spentBefore=S.spends.filter(x=>x.day>=from&&x.day<k).reduce((t,x)=>t+x.amount,0);
  const movedBefore=S.goals.flatMap(g=>g.moves).filter(m=>!m.auto&&m.day>=from&&m.day<k).reduce((t,m)=>t+m.amount,0);
  const li=(a,b,c='')=>`<li class="${c}"><span>${a}</span><b>${b}</b></li>`;
  openSheet(`<h2>How today's amount is worked out</h2><ul class="breakdown">
    ${d.partial?li(`You told us you had (${fmtShort(S.first.date)})`,money(S.first.balance)):li('Take-home pay',money(S.settings.pay))}
    ${inc?li('Extra income','+ '+money(inc)):''}${li(d.partial?'Bills still to come':'Bills this month','− '+money(bills))}
    ${!d.partial&&S.settings.savePlan?li('Saving','− '+money(S.settings.savePlan)):''}
    ${li('Spent before today','− '+money(spentBefore))}${movedBefore?li('Moved to goals','− '+money(movedBefore)):''}
    ${li(`Left for ${d.daysLeft} day${d.daysLeft===1?'':'s'} to payday`,money(d.leftBefore),'tot')}
    ${li('Today, 1 day of that',money(d.allow),'tot')}</ul>
    <p class="muted">Today's amount is fixed for the day. Spend less and tomorrow's amount grows; spend more and it shrinks a little.</p>`)};

/* ---- logging a spend: amount then category ---- */
let ssh=null; // spend sheet state
function spendSheet(id){const x=id?S.spends.find(s=>s.id===id):null;ssh={id,cat:x?.cat||null,more:!!x,openDay:today()};
  const cats=S.settings.cats;
  openSheet(`<h2>${x?'Edit spend':'Log a spend'}</h2>
    <label class="vh" for="amt">Amount</label><input class="money-in padv" id="amt" inputmode="none" autocomplete="off" value="${x?amtIn(x.amount):''}" placeholder="${money(0)}" aria-describedby="amtHint">
    <p class="hint" id="amtHint" role="alert"></p>
    <div class="numpad" role="group" aria-label="Number pad">${['1','2','3','4','5','6','7','8','9','.','0','⌫'].map(n=>`<button data-pad="${n}" aria-label="${n==='⌫'?'Delete':n==='.'?'Point':n}">${n}</button>`).join('')}</div>
    <h3 class="h3">${x?'Category':'Then pick a category to save'}</h3>
    <div class="catgrid" role="group" aria-label="Category">${cats.map(c=>`<button data-cat="${c[0]}" aria-pressed="${ssh.cat===c[0]}"><span aria-hidden="true">${esc(c[2])}</span><small>${esc(c[1])}</small></button>`).join('')}</div>
    <details class="more" ${x?'open':''}><summary class="link sm">Add a note or change the date</summary>
      <label class="fl" for="spNote">Note</label><input class="field" id="spNote" maxlength="80" value="${esc(x?.note||'')}" placeholder="Where or what">
      <label class="fl" for="spDay">Date</label><input class="field" type="date" id="spDay" value="${x?.day||today()}" max="${today()}"></details>
    ${x?`<div class="g2"><button class="btn" data-act="saveSpend">Save</button><button class="btn ghost" data-act="delSpend">Delete</button></div>`:''}`,{guard:!!x,label:'Log a spend'});
  if(!x&&matchMedia('(pointer: fine)').matches)$('#amt').inputMode='decimal'}
ACTIONS.spend=()=>spendSheet();
// One save per sheet: a quick second tap on a category (while the sheet closes) is ignored, and new spends can be undone.
function saveSpend(){if(!ssh||ssh.done)return;const amount=amt($('#amt').value);
  if(amount==null){$('#amtHint').textContent=/\d/.test($('#amt').value)&&parseFloat($('#amt').value.replace(/[^\d.]/g,''))>1000000?'That amount is too big (the most is 1,000,000)':'Enter an amount first, like 4.50';$('#amt').focus();return}
  let day=$('#spDay').value||today();if(!ssh.id&&day===ssh.openDay)day=today();/* sheet left open past midnight */if(day>today()){$('#amtHint').textContent="That date hasn't happened yet";return}
  if(!ssh.cat){$('#amtHint').textContent='Pick a category';return}
  const note=$('#spNote').value.trim().slice(0,80);const before=ML.streak(S,today()).cur;
  ssh.done=true;const was=ssh.id,id=was||uid();
  if(was)Object.assign(S.spends.find(s=>s.id===was),{amount,cat:ssh.cat,note,day});
  else S.spends.push({id,t:new Date().toISOString(),day,amount,cat:ssh.cat,note});
  closeSheet();vib(12);afterLog(before);
  if(was)toast('Spend updated');else toast(`${money(amount)} logged`,()=>{const i=S.spends.findIndex(s=>s.id===id);if(i>=0){S.spends.splice(i,1);save();render();toast('Spend removed')}})}
ACTIONS.saveSpend=saveSpend;
ACTIONS.delSpend=()=>{const i=S.spends.findIndex(s=>s.id===ssh.id);if(i<0)return;const [it]=S.spends.splice(i,1);closeSheet();save();render();
  toast('Spend deleted',()=>{S.spends.splice(i,0,it);save();render()})};

/* ---- income ---- */
let ish=null;
function incomeSheet(id){const x=id?S.income.find(s=>s.id===id):null;ish={id};
  openSheet(`<h2>${x?'Edit income':'Add income'}</h2><p class="muted">Extra money this pay period: overtime, a gift, a refund. It's added to what you can spend until payday.</p>
    <label class="fl" for="incAmt">Amount</label><input class="money-in" id="incAmt" inputmode="decimal" value="${x?amtIn(x.amount):''}" placeholder="0.00">
    <label class="fl" for="incNote">What was it?</label><input class="field" id="incNote" maxlength="60" value="${esc(x?.note||'')}" placeholder="Overtime">
    <p class="hint" id="incHint" role="alert"></p>
    ${x?'<div class="g2"><button class="btn" data-act="saveIncome">Save</button><button class="btn ghost" data-act="delIncome">Delete</button></div>':'<button class="btn wide" data-act="saveIncome">Add</button>'}`,{guard:true,focus:'#incAmt'})}
ACTIONS.income=()=>incomeSheet();
ACTIONS.saveIncome=()=>{const amount=amt($('#incAmt').value);if(amount==null){$('#incHint').textContent='Enter an amount, like 50';return}
  const note=$('#incNote').value.trim();if(ish.id)Object.assign(S.income.find(x=>x.id===ish.id),{amount,note});else S.income.push({id:uid(),day:today(),amount,note});
  closeSheet();invalidateToday();save();render();toast('Income added')};
ACTIONS.delIncome=()=>{const i=S.income.findIndex(x=>x.id===ish.id);const [it]=S.income.splice(i,1);closeSheet();invalidateToday();render();
  toast('Income deleted',()=>{S.income.splice(i,0,it);invalidateToday();render()})};

/* ---- no-spend day, leftover, support ---- */
ACTIONS.noSpend=a=>{const before=ML.streak(S,today()).cur;S.confirmed[today()]=true;burst(...centerOf(a));vib(15);afterLog(before);toast('Nice. A no-spend day.')};
ACTIONS.leftover=()=>{const d=ML.dayInfo(S,today());if(d.left<=0)return;
  if(S.goals.length===1){moveToGoal(S.goals[0].id,d.left);return}
  openSheet(`<h2>Put ${money(d.left)} in a goal</h2><div class="pots">${S.goals.map(g=>`<button class="btn alt wide" data-leftgoal="${g.id}">${esc(g.emoji)} ${esc(g.name)}</button>`).join('')}</div>`)};
function moveToGoal(id,amount){const g=S.goals.find(x=>x.id===id);if(!g)return;const before=ML.streak(S,today()).cur;g.moves.push({id:uid(),day:today(),amount});
  closeSheet();afterLog(before);toast(`${money(amount)} moved to ${g.name}`)}
ACTIONS.dismissSupport=()=>{S.supportShown=ML.dayInfo(S,today()).period.start;save();render()};

/* ---- after any change: save, badges, streak moments ---- */
function afterLog(before){save();const now=ML.streak(S,today()).cur;
  if(before!=null&&now>before&&(now===7||now===30))streakFlare(now,{icon:icon.flame,title:`${now} days on plan`,line:now>=30?'A whole month within your daily amount.':'A full week within your daily amount.'});
  if(!S.demo){const got=ML.newBadges(S,today());if(got.length){S.badges.push(...got);save();got.forEach(id=>badgeFlip(ML.BADGES.find(b=>b.id===id),{icon:icon.trophy}))}}
  render()}

/* ---- taps inside sheets and lists ---- */
document.addEventListener('click',e=>{
  const p=e.target.closest('[data-pad]');if(p){const el=$('#amt'),v=el.value,k=p.dataset.pad;
    el.value=k==='⌫'?v.slice(0,-1):k==='.'?(v.includes('.')?v:(v||'0')+'.'):(/\.\d\d$/.test(v)?v:v+k);$('#amtHint').textContent='';vib(5);markDirty();return}
  const c=e.target.closest('#sheet [data-cat]');if(c&&ssh&&!ssh.done){ssh.cat=c.dataset.cat;$$('#sheet [data-cat]').forEach(b=>b.setAttribute('aria-pressed',String(b===c)));if(!ssh.id)saveSpend();else markDirty();return}
  const s=e.target.closest('[data-spend]');if(s){spendSheet(s.dataset.spend);return}
  const i=e.target.closest('[data-income]');if(i){incomeSheet(i.dataset.income);return}
  const lg=e.target.closest('[data-leftgoal]');if(lg){moveToGoal(lg.dataset.leftgoal,ML.dayInfo(S,today()).left);return}
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='amt'){e.preventDefault();if(ssh?.id)saveSpend();else $('#amtHint').textContent='Now pick a category to save'}});
function renderHeader(){const r=ML.streak(S,today());$('#streakN').textContent=r.cur;$('#flame').setAttribute('aria-label',`${r.cur} days on plan`);
  const h=new Date().getHours();const subs={goals:'Put leftover money to work.',trends:'Where your money went.',you:'Pay, bills and settings.'};
  $('#sub').textContent=subs[tab]||(h<12?'Good morning.':h<18?'Good afternoon.':'Good evening.')}
