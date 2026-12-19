// Fixes from the final review: skipped-day snapshots, earlier spends editable, sheet open past midnight, escaped category emoji.
const test=require('node:test'),assert=require('node:assert/strict');
const {serve,open,load}=require('./helpers');
async function withPage(o,fn){const r=await open(o);try{await fn(r)}finally{await r.browser.close()}}
let srv,base;
test.before(async()=>{srv=await serve(0);base='http://127.0.0.1:'+srv.address().port});
test.after(()=>srv.close());
const st=o=>({v:1,onboarded:true,settings:{pay:200000,payRule:{type:'date',day:1}},first:{date:'2026-12-10',balance:150000},bills:[],spends:[],goals:[],...o});

test('days the app was not opened get fixed amounts that later changes do not rewrite',()=>withPage({now:'2026-12-19T10:00'},async({page})=>{
  await load(page,base,st({allow:{'2026-12-15':6000},lb:{'2026-12-15':100000}}));
  const r=await page.evaluate(()=>({k:Object.keys(S.allow).sort(),a17:S.allow['2026-12-17'],l17:S.lb['2026-12-17']}));
  assert.deepEqual(r.k,['2026-12-15','2026-12-16','2026-12-17','2026-12-18','2026-12-19']);
  await page.evaluate(()=>{S.settings.pay=1;S.bills.push({id:'x',name:'X',amount:140000,day:25});invalidateToday()});
  assert.equal(await page.evaluate(()=>S.allow['2026-12-17']),r.a17);
}));

test('a spend from an earlier day can be found, edited and deleted',()=>withPage({now:'2026-12-19T10:00'},async({page})=>{
  await load(page,base,st({spends:[{id:'old',t:'2026-12-17T10:00:00Z',day:'2026-12-17',amount:9999,cat:'fun',note:'typo'}]}));
  await page.click('#tabs [data-tab=trends]');
  assert.match(await page.locator('#v-trends').innerText(),/Spends this month[\s\S]*typo/);
  await page.click('[data-spend=old]');await page.click('[data-act=delSpend]');await page.waitForTimeout(150);
  assert.equal(await page.evaluate(()=>S.spends.length),0);
}));

test('a spend sheet left open past midnight saves to the new day',()=>withPage({now:'2026-12-19T10:00'},async({page})=>{
  await load(page,base,st());
  await page.click('[data-act=spend]');await page.fill('#amt','3');
  await page.evaluate(()=>{ssh.openDay='2026-12-18';$('#spDay').value='2026-12-18'});// as if opened yesterday
  await page.click('#sheet [data-cat=fun]');await page.waitForTimeout(150);
  assert.equal(await page.evaluate(()=>S.spends[0].day),'2026-12-19');
}));

test('category emoji from a backup is shown as text, never as markup',()=>withPage({now:'2026-12-19T10:00'},async({page,errors})=>{
  await load(page,base,st({settings:{pay:200000,payRule:{type:'date',day:1},cats:[['fun','Fun','<b>x'],['other','Other','<!--']]},
    spends:[{id:'a',t:'2026-12-19T09:00:00Z',day:'2026-12-19',amount:500,cat:'fun',note:''}]}));
  for(const t of ['today','trends','you']){await page.click(`#tabs [data-tab=${t}]`);await page.waitForTimeout(150);
    assert.equal(await page.locator('#v-'+t+' b:text-is("x")').count(),0,t);}
  assert.ok(await page.locator('[data-act=restore]').count(),'Restore still reachable');
  assert.deepEqual(errors,[]);
}));
