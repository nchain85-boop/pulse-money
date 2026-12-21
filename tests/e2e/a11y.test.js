// Automated accessibility checks with axe-core on each tab, setup, the main sheets and the recap, in light and dark.
const test=require('node:test'),assert=require('node:assert/strict');
const {serve,open,load}=require('./helpers');
const AXE=require.resolve('axe-core/axe.min.js');
let srv,base;
test.before(async()=>{srv=await serve(0);base='http://127.0.0.1:'+srv.address().port});
test.after(()=>srv.close());
async function withPage(o,fn){const r=await open({...o,bypassCSP:true});try{await fn(r)}finally{await r.browser.close()}}
async function axe(page,label){
  await page.addScriptTag({path:AXE});
  const r=await page.evaluate(async()=>{const res=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},resultTypes:['violations']});
    return res.violations.filter(v=>['serious','critical'].includes(v.impact)).map(v=>`${v.id}: ${v.nodes.slice(0,3).map(n=>n.target.join(' ')).join(' | ')}`)});
  assert.deepEqual(r,[],`${label}: ${r.join('\n')}`);
}
for(const dark of [false,true]){
  test(`axe: tabs and sheets${dark?' (dark)':''}`,()=>withPage({now:'2026-12-19T19:00:00',dark,reducedMotion:true},async({page,errors})=>{
    await load(page,base,'sample'); // sample data: ring, spends, bills, goals, charts, patterns
    for(const t of ['today','goals','trends','you']){await page.click(`#tabs [data-tab=${t}]`);await page.waitForTimeout(250);await axe(page,t)}
    await page.click('#tabs [data-tab=today]');await page.click('[data-act=spend]');await page.waitForTimeout(300);await axe(page,'spend sheet');
    await page.keyboard.press('Escape');await page.click('[data-act=why]');await page.waitForTimeout(300);await axe(page,'breakdown sheet');
    await page.keyboard.press('Escape');await page.click('#tabs [data-tab=goals]');await page.click('[data-goal]');await page.waitForTimeout(300);await axe(page,'goal sheet');
    await page.keyboard.press('Escape');await page.click('#tabs [data-tab=trends]');await page.click('[data-act=openRecap]');await page.waitForTimeout(400);await axe(page,'recap sheet');
    await page.keyboard.press('Escape');await page.click('#tabs [data-tab=you]');await page.click('[data-act=paySheet]');await page.waitForTimeout(300);await axe(page,'pay sheet');
    assert.deepEqual(errors,[]);
  }));
  test(`axe: setup and overspent help${dark?' (dark)':''}`,()=>withPage({now:'2026-12-19T10:00:00',dark,reducedMotion:true},async({page})=>{
    await load(page,base,{v:1,demo:false,onboarded:false});
    const fill={1:['#obPay','2000'],4:['#obBal','500']};
    for(let i=0;i<7;i++){await page.waitForTimeout(200);if(i===3)await page.click('[data-qbill="Phone"]');await axe(page,'setup step '+i);if(fill[i])await page.fill(...fill[i]);if(i===3){await page.fill('[data-bf=amount]','20')}if(i<6)await page.click('[data-obnext]')}
    await page.click('[data-obdone]');await page.waitForTimeout(300);
    await page.evaluate(()=>{S.spends.push({id:'x',t:'2026-12-19T09:00:00Z',day:'2026-12-19',amount:60000,cat:'shopping',note:''});S.first.date='2026-12-18';S.spends[0].day='2026-12-18';S.allow={};save();render()});
    assert.match(await page.locator('#v-today').innerText(),/running over/);
    await axe(page,'overspent support card');
  }));
}

// Stricter pass added after the Dec 2026 audit: best-practice rules at every impact level (including the
// "region" landmark rule) on every tab, and every icon either labelled (role="img") or hidden from screen readers.
test('axe best practice on every tab; every svg labelled or hidden',()=>withPage({now:'2026-12-19T10:00:00',reducedMotion:true},async({page})=>{
  await load(page,base,null);await page.click('[data-act=lookAround]');
  for(const t of ['today','goals','trends','you']){await page.click(`#tabs [data-tab=${t}]`);await page.waitForTimeout(250);await page.addScriptTag({path:AXE});
    const r=await page.evaluate(async()=>(await axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','best-practice'],resultTypes:['violations']})).violations.map(v=>v.impact+' '+v.id+': '+v.nodes.slice(0,2).map(n=>n.target.join(' ')).join(' | ')));
    assert.deepEqual(r,[],t);
    const bare=await page.evaluate(()=>[...document.querySelectorAll('svg')].filter(s=>s.getAttribute('role')!=='img'&&!s.closest('[aria-hidden=true]')&&s.getClientRects().length).map(s=>s.parentElement.outerHTML.slice(0,80)));
    assert.deepEqual(bare,[],t+': unlabelled svg')}
}));
