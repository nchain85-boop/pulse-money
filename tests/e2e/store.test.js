// Saved data: sample data on first run, junk data survives, monthly saving applied once.
const test=require('node:test'),assert=require('node:assert/strict');
const {serve,open,load}=require('./helpers');
async function withPage(o,fn){const r=await open(o);try{await fn(r)}finally{await r.browser.close()}}
let srv,base;
test.before(async()=>{srv=await serve(0);base='http://127.0.0.1:'+srv.address().port});
test.after(()=>srv.close());

test('first run: welcome first, then sample data one tap away',()=>withPage({now:'2026-12-19T10:00'},async({page,errors})=>{
  await load(page,base,null);
  assert.ok(await page.locator('#ob').evaluate(el=>el.classList.contains('on')),'welcome opens first, like every Pulse app');
  await page.click('[data-act=lookAround]');await page.waitForTimeout(200);
  assert.match(await page.locator('#demo').innerText(),/Set up my budget/);
  assert.match(await page.locator('#demo').innerText(),/sample data/i);
  assert.ok(await page.evaluate(()=>S.demo&&S.spends.length>20&&S.goals.length===2));
  assert.deepEqual(errors,[]);
}));

test('junk saved data loads and keeps valid spends',()=>withPage({now:'2026-12-19T10:00'},async({page,errors})=>{
  await load(page,base,{v:1,onboarded:true,settings:{pay:'lots',payRule:{type:'date',day:99},currency:'XXX'},bills:'no',
    spends:[{id:'a',day:'2026-12-19',amount:450,cat:'groceries'},{id:'<b>',day:'bad',amount:5},{day:'2026-12-18',amount:-4},null],goals:[{name:'<img src=x>',moves:[{day:'2026-12-01',amount:'x'}]}],allow:{'2026-12-01':'x'}});
  const s=await page.evaluate(()=>S);
  assert.equal(s.spends.length,1);assert.equal(s.settings.pay,0);assert.deepEqual(s.settings.payRule,{type:'date',day:25});assert.equal(s.settings.currency,'GBP');
  assert.equal(s.goals[0].moves.length,0);assert.equal(await page.locator('img').count(),0);
  assert.deepEqual(errors,[]);
}));

test('ensureToday applies the monthly saving once and snapshots today',()=>withPage({now:'2026-12-19T10:00'},async({page})=>{
  await load(page,base,{v:1,onboarded:true,settings:{pay:200000,payRule:{type:'date',day:1},savePlan:20000},first:{date:'2026-11-10',balance:30000},bills:[],spends:[],goals:[]});
  const r=await page.evaluate(()=>{ensureToday();ensureToday();render();return {moves:S.goals.flatMap(g=>g.moves).length,snap:S.allow[dkey()],goal:S.goals[0]?.name}});
  assert.equal(r.moves,1);assert.equal(r.goal,'Savings');assert.equal(r.snap,Math.floor((200000-20000)/13));
}));
