/* ---------- Goals: savings pots ----------
   Adding money takes it from what's left this pay period; taking it out puts it back. Automatic monthly saving
   shows here as "Payday saving". */
const EMOJIS=['🎯','🏖️','☂️','🐷','🚗','🎁','🏠','🎓','💍','🐶'];
const miniRing=(f,e)=>{const r=30,c=2*Math.PI*r;return `<div class="mini" aria-hidden="true"><svg viewBox="0 0 72 72"><circle class="tr" cx="36" cy="36" r="${r}"/><circle class="fg" cx="36" cy="36" r="${r}" stroke-dasharray="${c}" stroke-dashoffset="${c*(1-Math.max(0,Math.min(1,f)))}"/></svg><span class="e">${esc(e)}</span></div>`};
function weeklyToGo(g){if(!g.target||!g.date)return null;const left=g.target-ML.goalBalance(g),weeks=Math.max(1,Math.ceil(ML.dayDiff(g.date,today())/7));return left>0&&g.date>today()?Math.ceil(left/weeks/100)*100:null}
function rGoals(){const total=S.goals.reduce((t,g)=>t+ML.goalBalance(g),0);
  return `<div class="card"><p class="muted">Saved across your goals</p><p class="big">${money(total)}</p>${S.settings.savePlan?`<p class="muted">Plus ${money(S.settings.savePlan)} goes in automatically every payday.</p>`:''}</div>
  ${S.goals.length?`<div class="card"><div class="pots">${S.goals.map(g=>{const b=ML.goalBalance(g),w=weeklyToGo(g);
    return `<button class="pot" data-goal="${g.id}" aria-label="${esc(g.name)}: ${money(b)}${g.target?' of '+money(g.target):''}. Open">${miniRing(g.target?b/g.target:0,g.emoji)}<span><b>${esc(g.name)}</b><small>${money(b)}${g.target?` of ${money(g.target,{whole:true})}`:''}</small>${w?`<small>${money(w,{whole:true})} a week gets you there</small>`:''}${g.target&&b>=g.target?'<small>Reached 🎉</small>':''}</span></button>`}).join('')}</div></div>`
  :`<div class="card"><h2>No goals yet</h2><p class="muted">A holiday, a rainy-day fund, something you've been wanting. Give your spare money somewhere to go.</p></div>`}
  <button class="btn wide" data-act="newGoal">${icon.plus} New goal</button>`}

let gsh=null;
function goalSheet(id){const g=S.goals.find(x=>x.id===id);if(!g)return;gsh={id};const b=ML.goalBalance(g),d=ML.dayInfo(S,today()),w=weeklyToGo(g);
  const hist=[...g.moves].sort((a,c)=>a.day<c.day?1:-1).slice(0,12);
  openSheet(`<h2>${esc(g.emoji)} ${esc(g.name)}</h2><p class="big">${money(b)}</p><p class="muted">${g.target?`of ${money(g.target)}${g.date?` by ${fmtDayShort(g.date)}`:''}`:'No target set'}${w?` · ${money(w,{whole:true})} a week gets you there`:''}</p>
    ${g.target?`<div class="bar" aria-hidden="true" style="margin:10px 0"><i style="width:${Math.min(100,b/g.target*100)}%"></i></div>`:''}
    <label class="fl" for="gAmt">Amount</label><input class="money-in" id="gAmt" inputmode="decimal" placeholder="0.00" aria-describedby="gHint">
    <p class="hint" id="gHint" role="alert"></p><p class="muted">You can add up to ${money(Math.max(0,d.periodLeft))} from this pay period.</p>
    <div class="g2"><button class="btn" data-act="goalAdd">Add money</button><button class="btn alt" data-act="goalTake">Take out</button></div>
    ${hist.length?`<h3 class="h3">History</h3><ul class="rows">${hist.map(m=>`<li><div class="rowb"><span class="tx"><b>${m.auto?'Payday saving':m.amount>0?'Added':'Taken out'}</b><small>${fmtDayShort(m.day)}</small></span><span class="am ${m.amount>0?'in':''}">${m.amount>0?'+':'−'}${money(Math.abs(m.amount))}</span></div></li>`).join('')}</ul>`:''}
    <div class="g2"><button class="btn ghost" data-act="editGoal">Edit</button><button class="btn ghost" data-act="delGoal">Delete</button></div>`,{label:g.name})}
function readGoalAmt(){const a=ML.parseAmount($('#gAmt').value);if(a==null){$('#gHint').textContent='Enter an amount, like 20';return null}return a}
ACTIONS.goalAdd=()=>{const a=readGoalAmt();if(a==null)return;const g=S.goals.find(x=>x.id===gsh.id),d=ML.dayInfo(S,today());
  if(a>Math.max(0,d.periodLeft)){$('#gHint').textContent=`That's more than this pay period has left (${money(Math.max(0,d.periodLeft))})`;return}
  const was=ML.goalBalance(g),before=ML.streak(S,today()).cur;g.moves.push({id:uid(),day:today(),amount:a});closeSheet();
  if(g.target&&was<g.target&&was+a>=g.target){overlay(`<div class="bigflame">${esc(g.emoji)}</div><h2>Goal reached!</h2><p>${esc(g.name)}: ${money(g.target)} saved.</p>`,'flare');setTimeout(confetti,300)}
  afterLog(before);toast(`${money(a)} added to ${g.name}`)};
ACTIONS.goalTake=()=>{const a=readGoalAmt();if(a==null)return;const g=S.goals.find(x=>x.id===gsh.id);
  if(a>ML.goalBalance(g)){$('#gHint').textContent=`There's only ${money(ML.goalBalance(g))} in this goal`;return}
  g.moves.push({id:uid(),day:today(),amount:-a});closeSheet();save();render();toast(`${money(a)} back in today's spending money`)};
function goalForm(g){const e=g?.emoji||'🎯';gsh={id:g?.id||null,emoji:e};
  openSheet(`<h2>${g?'Edit goal':'New goal'}</h2><label class="fl" for="gName">Name</label><input class="field" id="gName" maxlength="40" value="${esc(g?.name||'')}" placeholder="Holiday">
    <div class="chips" role="group" aria-label="Icon" style="margin-top:12px">${EMOJIS.map(x=>`<button class="chip ${x===e?'on':''}" data-emoji="${x}" aria-pressed="${x===e}" aria-label="Icon ${x}">${x}</button>`).join('')}</div>
    <label class="fl" for="gTarget">Target (optional)</label><input class="money-in" id="gTarget" inputmode="decimal" value="${g?.target?(g.target/100).toFixed(2):''}" placeholder="0.00">
    <label class="fl" for="gDate">By when (optional)</label><input class="field" type="date" id="gDate" value="${g?.date||''}" min="${today()}">
    <p class="hint" id="gHint" role="alert"></p><button class="btn wide" data-act="saveGoal">Save</button>`,{guard:true,focus:'#gName'})}
ACTIONS.newGoal=()=>goalForm();
ACTIONS.editGoal=()=>goalForm(S.goals.find(x=>x.id===gsh.id));
ACTIONS.saveGoal=()=>{const name=$('#gName').value.trim();if(!name){$('#gHint').textContent='Give your goal a name';return}
  const tv=$('#gTarget').value.trim(),target=tv?ML.parseAmount(tv):0;if(target==null){$('#gHint').textContent='Check the target amount';return}
  const date=$('#gDate').value||null;
  if(gsh.id)Object.assign(S.goals.find(x=>x.id===gsh.id),{name,target,date,emoji:gsh.emoji});else S.goals.push({id:uid(),name,target,date,emoji:gsh.emoji,moves:[]});
  closeSheet();save();render();toast('Goal saved')};
ACTIONS.delGoal=()=>{const g=S.goals.find(x=>x.id===gsh.id);
  ask(`Delete ${g.name}? Money you added this pay period goes back into what you can spend.`,()=>{S.goals=S.goals.filter(x=>x.id!==g.id);if(S.settings.saveGoal===g.id)S.settings.saveGoal=null;save();render();toast('Goal deleted')},'Delete',{title:'Delete this goal?'})};
document.addEventListener('click',e=>{const p=e.target.closest('[data-goal]');if(p){goalSheet(p.dataset.goal);return}
  const em=e.target.closest('#sheet [data-emoji]');if(em&&gsh){gsh.emoji=em.dataset.emoji;$$('#sheet [data-emoji]').forEach(b=>{const on=b===em;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});markDirty()}});
