// Trends: friendly empty states, categories from sample data, share image hides amounts unless asked.
const test=require('node:test'),assert=require('node:assert/strict');
const {serve,open,load}=require('./helpers');
async function withPage(o,fn){const r=await open(o);try{await fn(r)}finally{await r.browser.close()}}
let srv,base;
test.before(async()=>{srv=await serve(0);base='http://127.0.0.1:'+srv.address().port});
test.after(()=>srv.close());
const st=o=>({v:1,onboarded:true,settings:{pay:130000,payRule:{type:'date',day:1}},first:{date:'2026-12-19',balance:130000},bills:[],spends:[],goals:[],...o});

test('empty states with no data and with one day',()=>withPage({now:'2026-12-19T10:00'},async({page,errors})=>{
  await load(page,base,st());await page.click('#tabs [data-tab=trends]');
  let t=await page.locator('#v-trends').innerText();assert.match(t,/Nothing logged in this pay period yet/);assert.match(t,/three weeks/);
  await page.evaluate(()=>{S.spends.push({id:'a',t:new Date().toISOString(),day:dkey(),amount:500,cat:'fun',note:''});save();render()});
  t=await page.locator('#v-trends').innerText();assert.match(t,/Fun/);assert.match(t,/1 of 1 days/);
  assert.deepEqual(errors,[]);
}));

test('sample data shows categories, last month and patterns',()=>withPage({now:'2026-12-19T10:00'},async({page,errors})=>{
  await load(page,base,'sample');await page.click('#tabs [data-tab=trends]');
  const t=await page.locator('#v-trends').innerText();
  assert.match(t,/Where it went/);assert.match(t,/Last month/);assert.ok(await page.locator('.chart rect').count()>5);
  await page.click('[data-trp=last]');assert.match(await page.locator('#v-trends').innerText(),/Where it went/);
  assert.deepEqual(errors,[]);
}));

test('share image shows no amounts unless ticked',()=>withPage({now:'2026-12-19T10:00'},async({page})=>{
  await load(page,base,'sample');
  await page.evaluate(()=>{window.__txt=[];const f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(s,...a){window.__txt.push(String(s));return f.call(this,s,...a)}});
  await page.click('#tabs [data-tab=trends]');await page.click('[data-act=openRecap]');
  let txt=await page.evaluate(()=>window.__txt.join('|'));assert.match(txt,/days on plan/);assert.doesNotMatch(txt,/£/);
  await page.evaluate(()=>window.__txt=[]);await page.check('#shAmt');
  txt=await page.evaluate(()=>window.__txt.join('|'));assert.match(txt,/£/);
}));
