// App shell: loads clean and fully local, four tabs, offline, a service worker that leaves the other Pulse apps alone, kit 1.0.0.
const test=require('node:test'),assert=require('node:assert/strict');
const {serve,open,load}=require('./helpers');
async function withPage(o,fn){const r=await open(o);try{await fn(r)}finally{await r.browser.close()}}
let srv,base;
test.before(async()=>{srv=await serve(0);base='http://127.0.0.1:'+srv.address().port});
test.after(()=>srv.close());
const ready=page=>page.evaluate(async()=>{const reg=await navigator.serviceWorker.register('sw.js');const w=reg.installing||reg.waiting||reg.active;
  if(w.state!=='activated')await new Promise(res=>w.addEventListener('statechange',()=>{if(w.state==='activated')res()}));return caches.keys()});

test('loads with no errors and no outside requests',()=>withPage({},async({page,errors,requests})=>{
  await load(page,base,'sample');
  assert.deepEqual(errors,[]);
  assert.deepEqual(requests.filter(u=>!u.startsWith(base)),[]);
}));

test('four tabs switch views',()=>withPage({},async({page})=>{
  await load(page,base,'sample');
  for(const [tab,title] of [['goals','Goals'],['trends','Trends'],['you','You'],['today','Today']]){
    await page.click(`#tabs [data-tab=${tab}]`);await page.waitForTimeout(150);
    assert.ok(await page.locator('#v-'+tab).evaluate(el=>el.classList.contains('on')));
    assert.equal(await page.locator('#title').innerText(),title);
  }
}));

test('works offline after first visit',()=>withPage({},async({page,ctx})=>{
  await load(page,base,'sample');
  await ready(page);
  await ctx.setOffline(true);
  await page.reload();await page.waitForTimeout(300);
  assert.equal(await page.locator('#title').innerText(),'Today');
  assert.equal(await page.locator('#tabs button').count(),4);
}));

test('only clears its own caches',()=>withPage({},async({page})=>{
  await page.goto(base+'/icons/icon-192.png');
  await page.evaluate(async()=>{await caches.open('pulse-v6');await caches.open('pulse-rest-1');await caches.open('pulse-money-0')});
  await page.goto(base+'/index.html');
  const keys=await ready(page);
  assert.ok(keys.includes('pulse-v6')&&keys.includes('pulse-rest-1'),'other apps kept: '+keys);
  assert.ok(!keys.includes('pulse-money-0'),'old Money cache removed: '+keys);
}));

test('kit version is 1.0.0 and reads backups by app',()=>withPage({},async({page})=>{
  await load(page,base,'sample');
  const r=await page.evaluate(()=>{const t=x=>{try{return kitReadBackup(x,'pulse-money')}catch(e){return e.message+':'+(e.app||'')}};
    return [KIT_VERSION,t('{"app":"pulse-rest","v":1}'),t('{"sessions":[]}'),t('nope'),JSON.stringify(t(kitBackupText('pulse-money',{v:1})))]});
  assert.deepEqual(r,['1.0.0','wrong-app:pulse-rest','wrong-app:pulse','bad-file:','{"v":1}']);
}));

test('link preview tags point at a small absolute image',async()=>{
  const fs=require('fs'),path=require('path');const html=fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8');
  const img=html.match(/property="og:image" content="([^"]+)"/)[1];
  assert.equal(img,'https://nchain85-boop.github.io/pulse-money/icons/og-image.jpg');
  assert.ok(fs.statSync(path.join(__dirname,'../../icons/og-image.jpg')).size<300*1024);
  assert.match(html,/name="twitter:card" content="summary_large_image"/);
});
