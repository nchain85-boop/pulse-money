// The Pulse family: Money shares its day with the other apps, shows theirs, insights, reminders and one backup for all.
const test=require('node:test'),assert=require('node:assert/strict');
const {serve,open,load}=require('./helpers');
async function withPage(o,fn){const r=await open(o);try{await fn(r)}finally{await r.browser.close()}}
let srv,base;
test.before(async()=>{srv=await serve(0);base='http://127.0.0.1:'+srv.address().port});
test.after(()=>srv.close());
const day=n=>{const d=new Date(2026,11,19-n,12);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const spends=[];for(let i=1;i<=16;i++)spends.push({id:'s'+i,t:day(i)+'T12:00:00Z',day:day(i),amount:i%2===0?1500:1000,cat:'fun',note:''});
const st=()=>({v:1,onboarded:true,settings:{pay:200000,payRule:{type:'date',day:1},savePlan:0},first:{date:day(16),balance:150000},bills:[],spends,goals:[],allow:{},confirmed:{}});
const restDays={};for(let i=1;i<=16;i++)restDays[day(i)]={sleep:i%2===0?330:470,mood:3};
const fam=()=>JSON.stringify({v:1,apps:{'pulse-rest':{line:'Slept 7h 50m · on schedule',days:restDays,updated:new Date('2026-12-19T08:00').toISOString()}}});

test('Today shows the other apps and a cross-app insight; Money publishes its own day',()=>withPage({now:'2026-12-19T10:00'},async({page,errors})=>{
  await load(page,base,st(),{'pulse-family.v1':fam()});
  const t=await page.locator('#v-today').innerText();
  assert.match(t,/Across Pulse/);assert.match(t,/Slept 7h 50m/);assert.match(t,/Try it for workouts and meals/);
  assert.match(t,/tended to spend about 50% more on days after a short night/);
  const mine=await page.evaluate(()=>JSON.parse(localStorage.getItem('pulse-family.v1')).apps['pulse-money']);
  assert.match(mine.line,/left to spend today|over today/);assert.equal(mine.days[day(2)].spent,1500);
  assert.deepEqual(errors,[]);
}));

test('sample data is never shared',()=>withPage({now:'2026-12-19T10:00'},async({page})=>{
  await load(page,base,'sample',{'pulse-family.v1':fam()});
  assert.equal(await page.evaluate(()=>!!JSON.parse(localStorage.getItem('pulse-family.v1')).apps['pulse-money']),false);
  assert.equal(await page.locator('#v-today .fam-card').count(),0);
}));

test('You offers reminders and restores a family backup into every app',()=>withPage({now:'2026-12-19T10:00'},async({page,errors})=>{
  await load(page,base,st());await page.click('#tabs [data-tab=you]');
  const v=page.locator('#v-you');assert.match(await v.innerText(),/Log today's spending/);
  assert.match(await v.locator('.fam-rem a').first().getAttribute('href'),/calendar\.google\.com.*RRULE/);
  const backup={app:'pulse-family',v:1,apps:{pulse:{settings:{},sessions:[]},'pulse-money':{...st(),spends:[]}}};
  await page.click('[data-act=restore]');await page.fill('#restoreTxt',JSON.stringify(backup));await page.click('[data-act=doRestore]');
  assert.match(await page.locator('#sheet').innerText(),/Pulse Fitness, Pulse Money/);
  await Promise.all([page.waitForEvent('load'),page.click('#sheet .btn:has-text("Restore all")')]);
  assert.equal(await page.evaluate(()=>S.spends.length),0);
  assert.equal(await page.evaluate(()=>localStorage.getItem('pulse.v1')),'{"settings":{},"sessions":[]}');
  assert.deepEqual(errors,[]);
}));

test('money help follows the phone\'s country',()=>withPage({now:'2026-12-19T10:00',locale:'en-AU'},async({page})=>{
  await load(page,base,st());await page.click('#tabs [data-tab=you]');
  assert.match(await page.locator('#v-you').innerText(),/National Debt Helpline/);
}));

test('opened from another Pulse app on Android, Today explains the borrowed colours and can be hidden',()=>withPage({now:'2026-12-19T10:00'},async({page,errors})=>{
  await page.addInitScript(()=>{Object.defineProperty(navigator,'userAgent',{get:()=>'Mozilla/5.0 (Linux; Android 14) Chrome/131 Mobile'});
    Object.defineProperty(document,'referrer',{get:()=>'https://nchain85-boop.github.io/pulse-fitness/#today'})});
  await load(page,base,st());
  const tip=page.locator('#v-today .fam-a2hs');
  assert.match(await tip.innerText(),/Give Pulse Money its own colour[\s\S]*opened this from Pulse Fitness[\s\S]*Add to Home screen/);
  await tip.locator('[data-famhide]').click();assert.equal(await tip.count(),0);
  await page.reload();await page.waitForTimeout(300);assert.equal(await page.locator('#v-today .fam-a2hs').count(),0);
  assert.deepEqual(errors,[]);
}));

test('no colour tip when opened directly on Android',()=>withPage({now:'2026-12-19T10:00'},async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,'userAgent',{get:()=>'Mozilla/5.0 (Linux; Android 14) Chrome/131 Mobile'}));
  await load(page,base,st());assert.equal(await page.locator('#v-today .fam-a2hs').count(),0);
}));
