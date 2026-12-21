// Today: two-tap logging, refused amounts, delete + undo, no-spend days, leftover to a goal, overspent period.
const test=require('node:test'),assert=require('node:assert/strict');
const {serve,open,load}=require('./helpers');
async function withPage(o,fn){const r=await open(o);try{await fn(r)}finally{await r.browser.close()}}
let srv,base;
test.before(async()=>{srv=await serve(0);base='http://127.0.0.1:'+srv.address().port});
test.after(()=>srv.close());
// Paid on the 1st; 19 Dec 2026 leaves 13 days. £1300 to spend -> £100 a day.
const st=(o={})=>({v:1,onboarded:true,settings:{pay:130000,payRule:{type:'date',day:1},savePlan:0},first:{date:'2026-12-19',balance:130000},bills:[],spends:[],goals:[],...o});
const left=page=>page.evaluate(()=>ML.dayInfo(S,dkey()).left);

test('two taps log a spend and the ring drops',()=>withPage({now:'2026-12-19T10:00'},async({page,errors})=>{
  await load(page,base,st());
  assert.equal(await page.locator('#leftAmt').innerText(),'£100.00');
  await page.click('[data-act=spend]');
  for(const k of ['4','.','5'])await page.click(`[data-pad="${k}"]`);
  await page.click('#sheet [data-cat=groceries]');await page.waitForTimeout(200);
  assert.equal(await left(page),10000-450);
  assert.equal(await page.locator('#leftAmt').innerText(),'£95.50');
  assert.equal(await page.locator('#sheet.on').count(),0);
  assert.deepEqual(errors,[]);
}));

test('bad amounts are refused and nothing is saved',()=>withPage({now:'2026-12-19T10:00'},async({page})=>{
  await load(page,base,st());
  for(const bad of ['-3','abc','0','1000001','4.567']){
    await page.click('[data-act=spend]');await page.fill('#amt',bad);await page.click('#sheet [data-cat=fun]');
    assert.match(await page.locator('#amtHint').innerText(),/amount/i,bad);
    await page.click('[data-act=sheetX]');await page.waitForTimeout(150);
  }
  for(const [ok,p] of [['4,50',450],['£4',400]]){await page.click('[data-act=spend]');await page.fill('#amt',ok);await page.click('#sheet [data-cat=fun]');await page.waitForTimeout(150);
    assert.equal(await page.evaluate(()=>S.spends.at(-1).amount),p)}
  assert.equal(await page.evaluate(()=>S.spends.length),2);
}));

test('delete then undo brings a spend back',()=>withPage({now:'2026-12-19T10:00'},async({page})=>{
  await load(page,base,st({spends:[{id:'a',t:'2026-12-19T09:00:00Z',day:'2026-12-19',amount:1200,cat:'eating',note:'lunch'}]}));
  await page.click('[data-spend=a]');await page.click('[data-act=delSpend]');await page.waitForTimeout(150);
  assert.equal(await page.evaluate(()=>S.spends.length),0);
  await page.click('#toastU');await page.waitForTimeout(150);
  assert.equal(await page.evaluate(()=>S.spends.length),1);
  assert.match(await page.locator('#v-today').innerText(),/lunch/);
}));

test('no-spend tap counts today for the streak',()=>withPage({now:'2026-12-19T10:00'},async({page})=>{
  await load(page,base,st());
  await page.click('[data-act=noSpend]');await page.waitForTimeout(200);
  assert.equal(await page.evaluate(()=>ML.streak(S,dkey()).todayDone),true);
  assert.equal(await page.locator('#streakN').innerText(),'1');
  assert.match(await page.locator('#v-today').innerText(),/No-spend day/);
}));

test('evening leftover goes into a goal without any "over" message',()=>withPage({now:'2026-12-19T19:00'},async({page})=>{
  await load(page,base,st({goals:[{id:'g',name:'Holiday',target:50000,emoji:'🏖️',moves:[]}]}));
  await page.click('[data-act=leftover]');await page.waitForTimeout(200);
  assert.equal(await page.evaluate(()=>ML.goalBalance(S.goals[0])),10000);
  assert.equal(await page.locator('#leftAmt').innerText(),'£0.00');
  assert.doesNotMatch(await page.locator('#v-today').innerText(),/over/i);
}));

test('overspending the period shows calm help once, never in red',()=>withPage({now:'2026-12-19T10:00'},async({page})=>{
  await load(page,base,st({spends:[{id:'b',t:'2026-12-19T09:00:00Z',day:'2026-12-19',amount:140000,cat:'shopping',note:''}]}));
  // the day that tips it over: over today; next day the period is over
  assert.match(await page.locator('#v-today').innerText(),/over/i);
  await page.evaluate(()=>{S.spends[0].day='2026-12-18';S.first.date='2026-12-18';S.allow={};save();render()});
  const txt=await page.locator('#v-today').innerText();
  assert.match(txt,/running over/);assert.match(txt,/MoneyHelper/);assert.match(txt,/StepChange/);assert.match(txt,/Citizens Advice/);
  const danger=await page.evaluate(()=>{const t=document.createElement('i');t.style.color='var(--danger)';document.body.appendChild(t);const d=getComputedStyle(t).color;t.remove();return [...document.querySelectorAll('#v-today *')].some(el=>{const c=getComputedStyle(el);return [c.color,c.backgroundColor,c.borderColor].includes(d)})});
  assert.equal(danger,false);
  await page.click('[data-act=dismissSupport]');
  assert.doesNotMatch(await page.locator('#v-today').innerText(),/running over/);
  await page.reload();await page.waitForTimeout(300);
  assert.doesNotMatch(await page.locator('#v-today').innerText(),/running over/);
}));

test('the breakdown explains the number',()=>withPage({now:'2026-12-19T10:00'},async({page})=>{
  await load(page,base,st());
  await page.click('[data-act=why]');
  const t=await page.locator('#sheet').innerText();
  assert.match(t,/You told us you had/);assert.match(t,/£1,300\.00/);assert.match(t,/£100\.00/);
}));

test('a quick double tap on a category saves one spend, and Undo removes it',()=>withPage({now:'2026-12-19T10:00'},async({page})=>{
  await load(page,base,{v:1,onboarded:true,demo:false,settings:{pay:200000,payRule:{type:'date',day:1},savePlan:0},bills:[],spends:[],goals:[],allow:{},confirmed:{}});
  await page.click('[data-act=spend]');for(const k of ['4','.','5'])await page.click(`[data-pad="${k}"]`);
  await page.locator('#sheet [data-cat]').first().dblclick();await page.waitForTimeout(300);
  assert.equal(await page.evaluate(()=>S.spends.length),1,'double tap saves once');
  assert.equal(await page.evaluate(()=>S.spends[0].amount),450);
  await page.click('#toastU');await page.waitForTimeout(150);
  assert.equal(await page.evaluate(()=>S.spends.length),0,'undo removes the spend');
  assert.match(await page.locator('#toastT').innerText(),/Spend removed/);
}));
