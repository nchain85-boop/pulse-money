// Onboarding: a full run lands on Today with the engine's amount; back keeps answers; bad pay is refused.
const test=require('node:test'),assert=require('node:assert/strict');
const {serve,open,load}=require('./helpers');
async function withPage(o,fn){const r=await open(o);try{await fn(r)}finally{await r.browser.close()}}
let srv,base;
test.before(async()=>{srv=await serve(0);base='http://127.0.0.1:'+srv.address().port});
test.after(()=>srv.close());
const fresh={v:1,onboarded:false,demo:false};
const next=page=>page.click('#ob [data-obnext]');

test('full setup lands on Today with the right daily amount',()=>withPage({now:'2026-12-19T10:00'},async({page,errors})=>{
  await load(page,base,fresh);
  assert.ok(await page.locator('#ob.on').count());
  await next(page);
  await page.fill('#obPay','2000');await next(page);
  await page.selectOption('#obDay','25');await next(page);
  await page.click('[data-qbill="Phone"]');await page.fill('[data-bf=amount]','20');await page.fill('[data-bf=day]','22');await next(page);
  await page.fill('#obBal','500');
  assert.match(await page.locator('#obBalNote').innerText(),/£480\.00/);
  await next(page);await next(page);
  assert.match(await page.locator('.result').innerText(),/£80\.00 a day/); // (500-20)/6 days to 25 Dec
  await page.click('[data-obdone]');await page.waitForTimeout(300);
  const s=await page.evaluate(()=>({first:S.first,bills:S.bills.length,ob:S.onboarded}));
  assert.deepEqual(s.first,{date:'2026-12-19',balance:50000});assert.equal(s.bills,1);assert.equal(s.ob,true);
  assert.equal(await page.locator('#ob.on').count(),0);
  assert.deepEqual(errors,[]);
}));

test('back keeps answers and bad pay is refused',()=>withPage({now:'2026-12-19T10:00'},async({page})=>{
  await load(page,base,fresh);
  await next(page);
  await page.fill('#obPay','lots');await next(page);
  assert.match(await page.locator('#obHint').innerText(),/monthly pay/);
  assert.ok(await page.locator('#obPay').count());
  await page.fill('#obPay','1850.50');await next(page);
  await page.click('[data-obback]');
  assert.equal(await page.locator('#obPay').inputValue(),'1850.50');
}));
