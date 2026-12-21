// You: changing pay updates today but not past days; wrong backups refused; backups round-trip; currency.
const test=require('node:test'),assert=require('node:assert/strict');
const {serve,open,load}=require('./helpers');
async function withPage(o,fn){const r=await open(o);try{await fn(r)}finally{await r.browser.close()}}
let srv,base;
test.before(async()=>{srv=await serve(0);base='http://127.0.0.1:'+srv.address().port});
test.after(()=>srv.close());
const st=()=>({v:1,onboarded:true,settings:{pay:200000,payRule:{type:'date',day:1},savePlan:0},first:null,bills:[],
  spends:[{id:'a',t:'2026-12-18T10:00:00Z',day:'2026-12-18',amount:1000,cat:'fun',note:''}],goals:[],allow:{'2026-12-18':6000},confirmed:{}});

test('changing pay updates today, keeps yesterday',()=>withPage({now:'2026-12-19T10:00'},async({page,errors})=>{
  await load(page,base,st());await page.click('#tabs [data-tab=you]');
  const before=await page.evaluate(()=>S.allow[dkey()]);
  await page.click('[data-act=paySheet]');await page.fill('#pPay','2600');await page.click('[data-act=savePay]');await page.waitForTimeout(150);
  const after=await page.evaluate(()=>({t:S.allow[dkey()],y:S.allow['2026-12-18'],st:ML.streak(S,'2026-12-18').cur}));
  assert.ok(after.t>before,'today went up');assert.equal(after.y,6000);
  assert.equal(after.st,1);
  await page.click('[data-act=newBill]');await page.fill('#bName','Gym');await page.fill('#bAmt','30');await page.click('[data-act=saveBill]');await page.waitForTimeout(150);
  assert.ok(await page.evaluate(()=>S.allow[dkey()])<after.t,'bill lowers today');
  assert.deepEqual(errors,[]);
}));

test('backups from other apps or junk are refused and nothing changes',()=>withPage({now:'2026-12-19T10:00'},async({page})=>{
  await load(page,base,st());await page.click('#tabs [data-tab=you]');
  const snap=await page.evaluate(()=>JSON.stringify(S));
  for(const [txt,re] of [['{"app":"pulse-rest","v":1,"entries":[]}',/Pulse Rest/],['{"v":2,"sessions":[],"food":{}}',/Pulse Fitness/],['hello',/doesn't look like/]]){
    await page.click('[data-act=restore]');await page.fill('#restoreTxt',txt);await page.click('[data-act=doRestore]');
    assert.match(await page.locator('#rHint').innerText(),re);await page.click('[data-act=sheetX]');await page.waitForTimeout(120);
  }
  assert.equal(await page.evaluate(()=>JSON.stringify(S)),snap);
}));

test('a backup round-trips and currency switches to euro',()=>withPage({now:'2026-12-19T10:00'},async({page})=>{
  await load(page,base,st());await page.click('#tabs [data-tab=you]');
  await page.click('[data-act=backupText]');const txt=await page.locator('#backupOut').inputValue();await page.click('[data-act=sheetX]');
  const before=await page.evaluate(()=>JSON.stringify(S));
  await page.evaluate(()=>{S.spends=[];save()});
  await page.click('[data-act=restore]');await page.fill('#restoreTxt',txt);await page.click('[data-act=doRestore]');await page.click('#askYes');await page.waitForTimeout(150);
  assert.equal(await page.evaluate(()=>JSON.stringify(S)),before);
  await page.selectOption('#curPick','EUR');await page.waitForTimeout(100);
  // Amounts aren't converted, so switching asks first and shows what will happen; Keep leaves everything as it was.
  assert.match(await page.locator('#sheet').innerText(),/doesn't convert amounts[\s\S]*£2,000\.00 would show as €2,000\.00/);
  await page.click('#sheet [data-act=close]');await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>S.settings.currency),'GBP');assert.equal(await page.inputValue('#curPick'),'GBP');
  await page.selectOption('#curPick','EUR');await page.click('#askYes');await page.waitForTimeout(100);assert.match(await page.locator('#v-you').innerText(),/€2,000\.00/);
}));

test('currency can be yuan (RMB), picked in setup or in You',()=>withPage({now:'2026-12-19T10:00'},async({page})=>{
  await load(page,base,{v:1,onboarded:false,demo:false});
  await page.click('#ob [data-obnext]');await page.selectOption('#obCur','CNY');
  assert.match(await page.locator('#ob').innerText(),/Monthly pay \(¥\)/);
  await page.fill('#obPay','8000');await page.click('#ob [data-obnext]');
  assert.equal(await page.evaluate(()=>S.settings.currency),'CNY');
  await load(page,base,st());await page.click('#tabs [data-tab=you]');await page.selectOption('#curPick','JPY');await page.click('#askYes');await page.waitForTimeout(100);
  assert.match(await page.locator('#v-you').innerText(),/¥2,000(?!\.)/);
}));
