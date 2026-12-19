/* ---------- Trends: where the money went, day by day, patterns and the payday recap ---------- */
let trP='this'; // 'this' | 'last' pay period
function periods(){const k=today(),P=ML.periodFor(k,S.settings.payRule),L=ML.periodFor(ML.dayAdd(P.start,-1),S.settings.payRule);return {P,L}}
const fromFor=P=>S.first&&S.first.date>=P.start&&S.first.date<=P.end?S.first.date:P.start;
function rTrends(){const {P,L}=periods(),start=ML.startDay(S),hasLast=start&&start<=L.end,sel=trP==='last'&&hasLast?L:P,oth=sel===P?L:null;
  const out=[];
  if(hasLast)out.push(`<div class="seg" role="group" aria-label="Pay period"><button class="${sel===P?'on':''}" data-trp="this" aria-pressed="${sel===P}">This month</button><button class="${sel===L?'on':''}" data-trp="last" aria-pressed="${sel===L}">Last month</button></div>`);
  out.push(catCard(sel,oth&&hasLast?oth:null),dailyCard(sel));
  out.push(spendList(sel));
  const pats=ML.patterns(S,today());
  out.push(`<div class="card"><h2>Patterns</h2>${pats.length?`<ul class="plist">${pats.map(t=>`<li class="pattern">${icon.bolt}<span>${esc(t)}</span></li>`).join('')}</ul>`:`<p class="muted">After about three weeks of logging, plain-English patterns show up here, like which days you spend most.</p>`}</div>`);
  if(hasLast)out.push(`<div class="card"><h2>Last month's recap</h2><p class="muted">${fmtDayShort(fromFor(L))} to ${fmtDayShort(L.end)}</p><button class="btn" data-act="openRecap">See recap</button></div>`);
  return out.join('')}
function catCard(P,O){const end=P.end<today()?P.end:today(),rows=ML.byCategory(S,{...P,end}),other=O?Object.fromEntries(ML.byCategory(S,O).map(x=>[x.cat,x.amount])):{};
  if(!rows.length)return `<div class="card"><h2>Where it went</h2><p class="muted">Nothing logged in this pay period yet. Log a spend on Today and it shows up here by category.</p></div>`;
  const max=Math.max(...rows.map(r=>r.amount),...Object.values(other));
  return `<div class="card"><h2>Where it went</h2><ul class="cats">${rows.map(r=>{const c=catOf(r.cat),o=other[r.cat];
    return `<li><div class="ct"><span>${esc(c[2])} ${esc(c[1])}</span><span>${money(r.amount)}</span></div><div class="cb" aria-hidden="true"><i style="width:${r.amount/max*100}%"></i>${o?`<u style="left:calc(${o/max*100}% - 1.5px)"></u>`:''}</div>${O?`<small>${o?`Last month ${money(o)}`:'Nothing last month'}</small>`:''}</li>`}).join('')}</ul>
    ${O?'<p class="legend"><span><i style="background:var(--mute)"></i>Last month</span></p>':''}</div>`}
function dailyCard(P){const from=fromFor(P),end=P.end<today()?P.end:today(),days=[];
  for(let k=from;k<=end;k=ML.dayAdd(k,1)){const d=ML.dayInfo(S,k);days.push({k,spent:d.spent,allow:d.allow})}
  if(!days.length||!days.some(d=>d.spent))return '';
  const W=320,H=150,pl=34,pb=18,n=days.length,bw=Math.max(2,(W-pl)/n-2),max=Math.max(...days.map(d=>Math.max(d.spent,d.allow)),100);
  const x=i=>pl+i*(W-pl)/n,y=v=>H-pb-(v/max)*(H-pb-8);
  const ticks=[0,max/2,max].map(v=>`<line class="gl" x1="${pl}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text class="yl" x="${pl-4}" y="${y(v)+3}" text-anchor="end">${money(v,{whole:true})}</text>`).join('');
  const bars=days.map((d,i)=>d.spent?`<rect class="bx ${d.spent>d.allow?'over':''}" x="${x(i)+1}" y="${y(d.spent)}" width="${bw}" height="${Math.max(0,H-pb-y(d.spent))}" rx="2"><title>${fmtDayShort(d.k)}: spent ${money(d.spent)} of ${money(d.allow)}</title></rect>`:'').join('');
  const line=`<path class="al" d="${days.map((d,i)=>`${i?'L':'M'}${x(i)+1+bw/2},${y(d.allow)}`).join('')}"/>`;
  const labels=[0,n-1].filter((v,i,a)=>a.indexOf(v)===i).map(i=>`<text class="xl" x="${x(i)+1+bw/2}" y="${H-4}" text-anchor="${i?'end':'start'}">${fmtDayShort(days[i].k)}</text>`).join('');
  const within=days.filter(d=>d.spent<=d.allow).length;
  return `<div class="card"><h2>Day by day</h2><p class="muted">${within} of ${n} days within your daily amount.</p>
    <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Daily spending compared with your daily amount, ${within} of ${n} days within it">${ticks}${bars}${line}${labels}</svg>
    <p class="legend"><span><i style="background:var(--hot)"></i>Spent</span><span><i style="background:var(--warm)"></i>Over that day</span><span><i style="border-top:2px dashed var(--ink);height:0;border-radius:0"></i>Daily amount</span></p>
    <details><summary class="link sm">Show as a table</summary><table class="tbl"><thead><tr><th>Day</th><th>Spent</th><th>Daily amount</th></tr></thead><tbody>${days.map(d=>`<tr><td>${fmtDayShort(d.k)}</td><td>${money(d.spent)}</td><td>${money(d.allow)}</td></tr>`).join('')}</tbody></table></details></div>`}

// Every spend in the pay period, newest first, so an earlier day's spend can be fixed or deleted.
function spendList(P){const from=fromFor(P),list=S.spends.filter(x=>x.day>=from&&x.day<=P.end).sort((a,b)=>a.day<b.day||(a.day===b.day&&a.t<b.t)?1:-1);if(!list.length)return '';
  const shown=list.slice(0,60);let last='',html='';
  shown.forEach(x=>{const c=catOf(x.cat);if(x.day!==last){if(last)html+='</ul>';html+=`<h3 class="h3">${fmtDayShort(x.day)}</h3><ul class="rows">`;last=x.day}
    html+=`<li><button class="rowb" data-spend="${x.id}"><span class="em" aria-hidden="true">${esc(c[2])}</span><span class="tx"><b>${esc(c[1])}</b>${x.note?`<small>${esc(x.note)}</small>`:''}</span><span class="am">${money(x.amount)}</span></button></li>`});
  return `<div class="card"><h2>Spends this month</h2><p class="muted">Tap one to change or delete it.</p>${html}</ul>${list.length>60?`<p class="muted">Showing the latest 60 of ${list.length}.</p>`:''}</div>`}

/* ---- payday recap ---- */
let rshAmounts=false;
function recapData(){const {L}=periods();return {L,r:ML.recap(S,L),st:ML.streak(S,today()).cur}}
ACTIONS.openRecap=()=>{const {L,r}=recapData();if(!S.recapSeen){S.recapSeen=today();save()}rshAmounts=false;
  const pct=r.days?Math.round(r.daysOnPlan/r.days*100):0,top=r.topCat?catOf(r.topCat):null;
  openSheet(`<h2>Your month in money</h2><p class="muted">${fmtDayShort(fromFor(L))} to ${fmtDayShort(L.end)}</p>
    <div class="stats3"><div><b>${money(r.spent,{whole:true})}</b><span>spent of ${money(r.plan,{whole:true})}</span></div><div><b>${pct}%</b><span>days on plan</span></div><div><b>${money(r.saved,{whole:true})}</b><span>saved</span></div></div>
    ${top?`<p>Most went on <b>${esc(top[2])} ${esc(top[1])}</b>.</p>`:''}<p class="muted">${r.spent<=r.plan?`You finished ${money(r.plan-r.spent)} under. Lovely.`:`You went ${money(r.spent-r.plan)} over. This month is a fresh start.`}</p>
    <canvas id="shareCv" class="shareimg" width="1080" height="1350" role="img" aria-label="Share image"></canvas>
    <label class="chk"><input type="checkbox" id="shAmt"> Show amounts on the image</label>
    <button class="btn wide" data-act="shareRecap">Share</button>`,{label:'Payday recap'});drawShare();
  if(!S.demo){const got=ML.newBadges(S,today());if(got.length){S.badges.push(...got);save();got.forEach(id=>badgeFlip(ML.BADGES.find(b=>b.id===id),{icon:icon.trophy}))}}};
function drawShare(){const cv=$('#shareCv');if(!cv)return;const x=cv.getContext('2d'),{r,st}=recapData(),pct=r.days?Math.round(r.daysOnPlan/r.days*100):0;
  const g=x.createLinearGradient(0,0,1080,1350);g.addColorStop(0,'#0b6b4b');g.addColorStop(1,'#3cc48a');x.fillStyle=g;x.fillRect(0,0,1080,1350);
  x.fillStyle='#fff';x.textAlign='center';x.font='700 54px Outfit, sans-serif';x.fillText('Pulse Money',540,150);
  x.font='600 40px Inter, sans-serif';x.globalAlpha=.85;x.fillText('My month in money',540,215);x.globalAlpha=1;
  x.font='800 300px Outfit, sans-serif';x.fillText(pct+'%',540,620);x.font='600 52px Inter, sans-serif';x.fillText('of days on plan',540,700);
  x.font='800 120px Outfit, sans-serif';x.fillText(String(st),540,920);x.font='600 48px Inter, sans-serif';x.fillText(st===1?'day streak':'day streak',540,990);
  if(rshAmounts){x.font='700 48px Inter, sans-serif';x.fillText(`Spent ${money(r.spent,{whole:true})} of ${money(r.plan,{whole:true})} · saved ${money(r.saved,{whole:true})}`,540,1110)}
  x.font='500 34px Inter, sans-serif';x.globalAlpha=.85;x.fillText('Private by design. Your data never leaves your phone.',540,1260);x.globalAlpha=1}
ACTIONS.shareRecap=()=>{const cv=$('#shareCv');cv.toBlob(async b=>{const f=new File([b],'pulse-money-recap.png',{type:'image/png'});
  try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'My month in money'});return}}catch(e){if(e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='pulse-money-recap.png';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);toast('Image saved')},'image/png')};
document.addEventListener('change',e=>{if(e.target.id==='shAmt'){rshAmounts=e.target.checked;drawShare()}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-trp]');if(b){trP=b.dataset.trp;render()}});
