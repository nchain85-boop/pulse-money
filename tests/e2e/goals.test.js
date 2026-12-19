// Goals: create, add from this period, take out back to today, reaching the target celebrates.
const test=require('node:test'),assert=require('node:assert/strict');
const {serve,open,load}=require('./helpers');
async function withPage(o,fn){const r=await open(o);try{await fn(r)}finally{await r.browser.close()}}
let srv,base;
test.before(async()=>{srv=await serve(0);base='http://127.0.0.1:'+srv.address().port});
test.after(()=>srv.close());
const st={v:1,onboarded:true,settings:{pay:130000,payRule:{type:'date',day:1}},first:{date:'2026-12-19',balance:130000},bills:[],spends:[],goals:[]};

test('create a goal, add money, take some out, reach the target',()=>withPage({now:'2026-12-19T10:00'},async({page,errors})=>{
  await load(page,base,st);await page.click('#tabs [data-tab=goals]');
  await page.click('[data-act=newGoal]');await page.fill('#gName','Bike');await page.fill('#gTarget','100');await page.click('[data-act=saveGoal]');await page.waitForTimeout(150);
  assert.match(await page.locator('#v-goals').innerText(),/Bike/);
  await page.click('[data-goal]');await page.fill('#gAmt','2000');await page.click('[data-act=goalAdd]');
  assert.match(await page.locator('#gHint').innerText(),/more than this pay period has left/);
  await page.fill('#gAmt','60');await page.click('[data-act=goalAdd]');await page.waitForTimeout(150);
  assert.equal(await page.evaluate(()=>ML.goalBalance(S.goals[0])),6000);
  await page.click('[data-goal]');await page.fill('#gAmt','10');await page.click('[data-act=goalTake]');await page.waitForTimeout(150);
  assert.equal(await page.evaluate(()=>ML.goalBalance(S.goals[0])),5000);
  // today's money: 1300 - 60 + 10 over 13 days, but today's amount was fixed this morning
  assert.equal(await page.evaluate(()=>ML.dayInfo(S,dkey()).periodLeft),130000-5000);
  await page.click('[data-goal]');await page.fill('#gAmt','50');await page.click('[data-act=goalAdd]');await page.waitForTimeout(200);
  assert.ok(await page.locator('.celebrate').count(),'celebration shown');
  assert.match(await page.locator('.celebrate').innerText(),/Goal reached/);
  await page.waitForTimeout(3500);
  assert.ok(await page.evaluate(()=>S.badges.includes('goal')));
  assert.deepEqual(errors,[]);
}));
