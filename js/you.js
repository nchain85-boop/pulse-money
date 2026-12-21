/* ---------- You: pay, bills, categories, currency, theme, badges, backup, help, about ---------- */
const FAMILY=[['Pulse Fitness','https://nchain85-boop.github.io/pulse-fitness/','workouts and meals'],['Pulse Rest','https://nchain85-boop.github.io/pulse-rest/','sleep and mood']];
const APP_ID='pulse-money';
function applyTheme(){const t=S.settings.theme,r=document.documentElement;if(t==='light'||t==='dark')r.dataset.theme=t;else delete r.dataset.theme;
  const dark=t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);document.body.dataset.mode=dark?'dark':'light'}
applyTheme();
function backupDue(){if(S.demo||S.spends.length<10)return false;if(!S.lastBackup)return true;return ML.dayDiff(today(),S.lastBackup)>=7}
const ruleText=r=>r.type==='last'?'the last working day of the month':`the ${r.day}${[,'st','nd','rd'][r.day%10>3||Math.floor(r.day/10)===1?0:r.day%10]||'th'} of each month`;

function rYou(){const t=S.settings,earned=new Set(S.badges);
  return `${backupDue()?`<div class="card nudge"><h2>Time for a backup</h2><p class="muted">Your data only lives on this phone. Save a copy now and then, in case you lose or change it.</p><button class="btn" data-act="backup">Save a backup</button></div>`:''}
  <div class="card"><h2>Pay</h2><p class="big">${money(t.pay)}</p><p class="muted">A month, paid on ${ruleText(t.payRule)}.${t.savePlan?` ${money(t.savePlan)} goes into savings every payday.`:''}</p><button class="btn ghost" data-act="paySheet">Change pay and saving</button></div>
  <div class="card"><h2>Bills</h2>${S.bills.length?`<ul class="rows">${[...S.bills].sort((a,b)=>a.day-b.day).map(b=>`<li><button class="rowb" data-bill="${b.id}"><span class="em" aria-hidden="true">🧾</span><span class="tx"><b>${esc(b.name)}</b><small>Day ${b.day}</small></span><span class="am">${money(b.amount)}</span></button></li>`).join('')}</ul>
    <p class="muted">${money(S.bills.reduce((s,b)=>s+b.amount,0))} a month in total.</p>`:'<p class="muted">No bills yet.</p>'}<button class="btn ghost" data-act="newBill">${icon.plus} Add a bill</button></div>
  <div class="card"><h2>Categories</h2><p class="muted">${t.cats.map(c=>`${esc(c[2])} ${esc(c[1])}`).join(' · ')}</p><button class="btn ghost" data-act="catSheet">Add a category</button></div>
  <div class="card"><h2>Currency</h2><label class="vh" for="curPick">Currency</label><select class="field" id="curPick">${ML.CURRENCIES.map(([k,l])=>`<option value="${k}" ${t.currency===k?'selected':''}>${esc(l)} (${k})</option>`).join('')}</select><p class="muted">Changes how amounts are shown, not the amounts.</p></div>
  <div class="card"><h2>Appearance</h2><div class="seg" style="grid-template-columns:repeat(3,1fr)" role="group" aria-label="Theme">${[['system','Auto'],['light','Light'],['dark','Dark']].map(([k,l])=>`<button data-theme-pick="${k}" aria-pressed="${t.theme===k}" class="${t.theme===k?'on':''}">${l}</button>`).join('')}</div></div>
  <div class="card"><h2>Badges</h2><div class="badges">${ML.BADGES.map(b=>{const got=earned.has(b.id);return `<div class="badge ${got?'got':''}"><span class="bi" aria-hidden="true">${got?icon.trophy:icon.lock}</span><b>${esc(b.name)}</b><small>${got?'Earned':esc(b.how)}</small></div>`}).join('')}</div></div>
  <div class="card"><h2>Backup</h2><p class="muted">${S.lastBackup?`Last saved ${fmtDayLong(S.lastBackup)}.`:'No backup saved yet.'}</p><div class="g2"><button class="btn ghost" data-act="backup">Save a backup</button><button class="btn ghost" data-act="restore">Restore</button></div><button class="link" data-act="backupText">Copy backup as text instead</button><button class="link" data-act="backupFamily">Back up all your Pulse apps in one file</button></div>
  ${remindersCard()}
  <div class="card"><h2>Help with money worries</h2><p class="muted">${helpRows()===HELP?'Free, confidential and impartial help in the UK:':'Free, confidential help:'}</p>${helpList()}</div>
  <div class="card about"><h2>About</h2><p><b>${PROMISE}</b> No bank login, no account, no tracking, no ads. Calendar reminders are added only if you choose to. <a href="${FAM.PRIVACY}">Privacy notice</a></p>
    <p>Pulse Money helps you plan day-to-day spending. It isn't financial advice.</p>
    <p class="family">${icon.heart}<span>Part of the Pulse family. Also try ${FAMILY.map(([n,u,d])=>`<a href="${u}" target="_blank" rel="noopener">${n}</a> for ${d}`).join(' and ')}.</span></p>
    <button class="link" data-act="startFresh">Erase everything and start fresh</button></div>${FAM.homeLink()}`}

/* ---- pay and saving ---- */
let psh=null;
function paySheet(){const t=S.settings;psh={rule:{...t.payRule}};
  openSheet(`<h2>Pay and saving</h2><label class="fl" for="pPay">Monthly take-home pay</label><input class="money-in" id="pPay" inputmode="decimal" value="${amtIn(t.pay)}">
    <h3 class="h3">Payday</h3><div class="chips" role="group" aria-label="Payday type"><button class="chip ${psh.rule.type==='date'?'on':''}" data-prule="date" aria-pressed="${psh.rule.type==='date'}">On a date</button><button class="chip ${psh.rule.type==='last'?'on':''}" data-prule="last" aria-pressed="${psh.rule.type==='last'}">Last working day</button></div>
    <label class="fl" for="pDay">Day of the month</label><select class="field" id="pDay" ${psh.rule.type==='last'?'disabled':''}>${Array.from({length:31},(_,i)=>`<option ${psh.rule.day===i+1?'selected':''}>${i+1}</option>`).join('')}</select>
    <label class="fl" for="pSave">Save each month (0 for none)</label><input class="money-in" id="pSave" inputmode="decimal" value="${amtIn(t.savePlan)}">
    <p class="hint" id="pHint" role="alert"></p><button class="btn wide" data-act="savePay">Save</button>`,{guard:true})}
ACTIONS.paySheet=paySheet;
const zeroOk=v=>v.trim()===''?0:amt(v,{zero:true});
ACTIONS.savePay=()=>{const pay=amt($('#pPay').value),sp=zeroOk($('#pSave').value);
  if(pay==null){$('#pHint').textContent='Enter your monthly pay, like 1850';return}if(sp==null){$('#pHint').textContent='Check the saving amount';return}
  const rule=psh.rule.type==='last'?{type:'last'}:{type:'date',day:+$('#pDay').value};
  Object.assign(S.settings,{pay,payRule:rule,savePlan:sp});closeSheet();invalidateToday();render();toast('Saved. Today\'s amount is updated.')};

/* ---- bills ---- */
let bsh=null;
function billSheet(id){const b=id?S.bills.find(x=>x.id===id):null;bsh={id};
  openSheet(`<h2>${b?'Edit bill':'Add a bill'}</h2><label class="fl" for="bName">Name</label><input class="field" id="bName" maxlength="40" value="${esc(b?.name||'')}" placeholder="Phone">
    <label class="fl" for="bAmt">Amount each month</label><input class="money-in" id="bAmt" inputmode="decimal" value="${b?amtIn(b.amount):''}" placeholder="0.00">
    <label class="fl" for="bDay">Day of the month it goes out</label><select class="field" id="bDay">${Array.from({length:31},(_,i)=>`<option ${(b?.day||1)===i+1?'selected':''}>${i+1}</option>`).join('')}</select>
    <p class="hint" id="bHint" role="alert"></p>${b?'<div class="g2"><button class="btn" data-act="saveBill">Save</button><button class="btn ghost" data-act="delBill">Delete</button></div>':'<button class="btn wide" data-act="saveBill">Add bill</button>'}`,{guard:true,focus:'#bName'})}
ACTIONS.newBill=()=>billSheet();
ACTIONS.saveBill=()=>{const name=$('#bName').value.trim()||'Bill',amount=amt($('#bAmt').value),day=+$('#bDay').value;
  if(amount==null){$('#bHint').textContent='Enter the amount, like 18.50';return}
  if(bsh.id)Object.assign(S.bills.find(x=>x.id===bsh.id),{name,amount,day});else S.bills.push({id:uid(),name,amount,day});
  closeSheet();invalidateToday();render();toast('Bill saved')};
ACTIONS.delBill=()=>{const i=S.bills.findIndex(x=>x.id===bsh.id),[it]=S.bills.splice(i,1);closeSheet();invalidateToday();render();toast('Bill deleted',()=>{S.bills.splice(i,0,it);invalidateToday();render()})};

/* ---- categories ---- */
ACTIONS.catSheet=()=>openSheet(`<h2>Add a category</h2><label class="fl" for="cName">Name</label><input class="field" id="cName" maxlength="24" placeholder="Kids">
  <label class="fl" for="cEmoji">Emoji</label><input class="field" id="cEmoji" maxlength="4" placeholder="🧸"><p class="hint" id="cHint" role="alert"></p><button class="btn wide" data-act="saveCat">Add</button>`,{guard:true,focus:'#cName'});
ACTIONS.saveCat=()=>{const n=$('#cName').value.trim(),e=$('#cEmoji').value.trim()||'🏷️';if(!n){$('#cHint').textContent='Give it a name';return}
  if(S.settings.cats.length>=20){$('#cHint').textContent='That\'s the most categories you can have';return}
  S.settings.cats.push(['c'+uid(),n.slice(0,24),[...e].slice(0,2).join('')]);closeSheet();save();render();toast('Category added')};

/* ---- backup and restore ---- */
// Backups: a sheet explains what the file holds and offers an optional passphrase before saving.
ACTIONS.backup=()=>openSheet(`<h2>Save a backup</h2><p class="muted">One file with your pay, bills, spends, goals and settings from Pulse Money.</p><p class="muted fam-note">${FAM.BACKUP_NOTE}</p>${FAM.passFields()}<button class="btn wide" data-act="backupGo">Save the file</button>`,{label:'Save a backup'});
ACTIONS.backupGo=async()=>{const p=FAM.readPass();if(p===null)return;const name=`pulse-money-backup-${today()}`;
  try{if(p)FAM.download(await FAM.lock(kitBackupText(APP_ID,S),p,APP_ID),name+'-locked.json');else kitBackup(APP_ID,S,name+'.json');S.lastBackup=today();closeSheet();afterLog();toast(p?'Locked backup saved to your Downloads':'Backup saved to your Downloads')}catch(e){toast('Saving files is blocked here')}};
ACTIONS.backupText=()=>{S.lastBackup=today();save();const txt=kitBackupText(APP_ID,S);
  openSheet(`<h2>Backup as text</h2><p class="muted">Copy this and keep it somewhere safe, like a note or an email to yourself. Paste it into Restore to bring everything back.</p><textarea class="field" id="backupOut" rows="6" readonly>${esc(txt)}</textarea><button class="btn wide" data-act="copyBackup" style="margin-top:12px">Copy</button>`);render()};
ACTIONS.copyBackup=async()=>{const el=$('#backupOut');try{await navigator.clipboard.writeText(el.value);toast('Copied')}catch(e){el.focus();el.select();toast('Select all and copy')}};
ACTIONS.restore=()=>openSheet(`<h2>Restore a backup</h2><p class="muted">Choose a Pulse Money backup file, or paste its text.</p>
  <input type="file" id="restoreFile" accept="application/json,.json" aria-label="Backup file"><label class="fl" for="restoreTxt">Or paste the text</label><textarea class="field" id="restoreTxt" rows="4"></textarea>
  <p class="hint" id="rHint" role="alert"></p><button class="btn wide" data-act="doRestore" style="margin-top:12px">Restore</button>`);
ACTIONS.doRestore=()=>restoreText($('#restoreTxt').value);
const APP_NAMES={pulse:'Pulse Fitness','pulse-fitness':'Pulse Fitness','pulse-rest':'Pulse Rest (sleep and mood)'};
function restoreText(txt){let f=null;try{f=JSON.parse(txt)}catch(e){}if(FAM.isLocked(f)){FAM.askPass(f,restoreText);return {ok:true,locked:true}}if(FAM.isFamily(f))return restoreFamily(f);
  let o;try{o=kitReadBackup(txt,APP_ID)}catch(e){
    const msg=e.message==='wrong-app'?`This backup is from ${APP_NAMES[e.app]||'a different app'}. Restore it there instead.`:"That doesn't look like a Pulse Money backup.";
    const h=$('#rHint');if(h)h.textContent=msg;toast(msg);return {ok:false}}
  ask('Restore this backup? It replaces everything currently stored in Pulse Money on this phone.',()=>{const prev=JSON.stringify(S);
    S=migrate(o);S.demo=false;S.onboarded=true;save();applyTheme();render();toast('Backup restored',()=>{S=JSON.parse(prev);save();applyTheme();render()})},'Restore',{safe:true,title:'Restore backup?'});
  return {ok:true}}
// Currency is a label: amounts are not converted, so ask first when there is anything to relabel.
function setCurrency(c){S.settings.currency=c;save();render();toast('Currency changed')}
document.addEventListener('change',e=>{if(e.target.id==='curPick'){const c=e.target.value,old=S.settings.currency;
    if(S.settings.pay||S.spends.length||S.bills.length){e.target.value=old;const eg=S.settings.pay||4450;
      ask(`Pulse Money doesn't convert amounts. Everything you've entered keeps its number and only the symbol changes, so ${ML.fmt(eg,old)} would show as ${ML.fmt(eg,c)}. Change the currency anyway?`,()=>setCurrency(c),'Change currency',{safe:true,title:'Amounts won\'t be converted',no:'Keep '+old});return}
    setCurrency(c);return}if(e.target.id==='restoreFile'){const f=e.target.files?.[0];if(!f)return;const r=new FileReader();r.onload=()=>restoreText(r.result);r.readAsText(f);e.target.value=''}});

document.addEventListener('click',e=>{
  const th=e.target.closest('[data-theme-pick]');if(th){S.settings.theme=th.dataset.themePick;save();applyTheme();render();return}
  const bl=e.target.closest('[data-bill]');if(bl){billSheet(bl.dataset.bill);return}
  const pr=e.target.closest('[data-prule]');if(pr&&psh){psh.rule=pr.dataset.prule==='last'?{type:'last'}:{type:'date',day:+$('#pDay').value||25};
    $$('#sheet [data-prule]').forEach(b=>{const on=b===pr;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});$('#pDay').disabled=psh.rule.type==='last';markDirty()}
});
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',applyTheme);

/* ---- Pulse family: one backup for every app, and calendar reminders ---- */
ACTIONS.backupFamily=()=>openSheet(`<h2>Back up every Pulse app</h2><p class="muted">One file with everything stored on this phone by ${FAM.ORDER.filter(a=>localStorage.getItem(FAM.APPS[a].store)).map(a=>FAM.APPS[a].name).join(', ')||'your Pulse apps'}.</p><p class="muted fam-note">${FAM.BACKUP_NOTE}</p>${FAM.passFields()}<button class="btn wide" data-act="backupFamilyGo">Save the file</button>`,{label:'Back up every Pulse app'});
ACTIONS.backupFamilyGo=async()=>{const p=FAM.readPass();if(p===null)return;try{const n=await FAM.backupAllFile(p);S.lastBackup=today();save();closeSheet();render();toast(`${p?'Locked backup':'Backup'} of ${n} Pulse app${n===1?'':'s'} saved to your Downloads`)}catch(e){toast('Saving files is blocked here')}};
function restoreFamily(f){const names=FAM.summary(f);if(!names.length){toast('That backup is empty');return {ok:false}}
  ask(`This family backup has ${names.join(', ')}. Restoring replaces what each of those apps has stored on this phone.`,()=>{FAM.restoreAll(f);location.reload()},'Restore all',{safe:true,title:'Restore every app?'});return {ok:true}}
function moneyReminders(){const r=S.settings.payRule,list=[{label:"Log today's spending",when:'Every evening at 8pm',title:'Pulse Money: log today',details:"A few seconds to log today's spending keeps your daily amount right.",time:'20:00',url:location.href.split('#')[0],file:'pulse-money-evening'}];
  if(r.type==='date')list.push({label:'Payday recap',when:`On the ${ruleText(r).replace(/^the | of each month$/g,'')} each month, 9am`,title:'Pulse Money: payday',details:"It's payday. See how last month went and start fresh.",time:'09:00',monthDay:r.day,url:location.href.split('#')[0],file:'pulse-money-payday'});
  return list}
function remindersCard(){if(S.demo)return '';const list=moneyReminders();FAM.bindReminders(list);return `<div class="card"><h2>Reminders</h2>${FAM.remindersHTML(list)}</div>`}
