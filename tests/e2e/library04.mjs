import assert from 'node:assert/strict';
import { openPractice } from './practice-helpers.mjs';
const { browser,page,errors,noOverflow,base }=await openPractice('onion-epidermis');
const ready=()=>page.waitForFunction(()=>document.querySelector('#app')?.getAttribute('aria-busy')==='false');
try {
  let attemptCalls=0;
  page.on('request',(request)=>{if(request.url().includes('/api/attempts'))attemptCalls++;});
  await page.goto(`${base}/#/experiments`);await ready();
  assert.equal(await page.locator('.experiment-card').count(),10);
  assert.equal(attemptCalls,0);
  for (const [grade,count] of [['6',3],['7',3],['8',2],['9',2]]) {
    await page.locator('#grade').selectOption(grade);
    assert.equal(await page.locator('.experiment-card').count(),count);
  }
  await page.getByRole('button',{name:'Xóa bộ lọc'}).click();
  await page.locator('#search').fill('nguyen phan');
  assert.equal(await page.locator('.experiment-card').count(),1);
  await page.locator('#search').fill('khongtontai');
  assert.ok(await page.getByRole('heading',{name:'Chưa tìm thấy thí nghiệm'}).isVisible());
  await page.getByRole('button',{name:'Xóa bộ lọc'}).click();
  await noOverflow();await page.screenshot({path:'test-results/library04-desktop.png',fullPage:true});
  await page.setViewportSize({width:320,height:860});await noOverflow();
  await page.screenshot({path:'test-results/library04-mobile.png',fullPage:true});
  assert.deepEqual(errors,[]);
  // UI-only status exercise; real Atlas ownership/resume is a separate gate.
  await page.route('**/api/session',route=>route.fulfill({json:{user:{id:'111111111111111111111111',username:'fixture_student',display_name:'Mẫu kiểm thử',role:'student'},csrf_token:'fixture-token'}}));
  await page.route('**/api/attempts?**',route=>{
    const id=new URL(route.request().url()).searchParams.get('experiment_id');
    const status=id==='dna-complement'?'active':id==='onion-epidermis'?'completed':null;
    return route.fulfill({json:{attempts:status?[{id:'222222222222222222222222',experiment_id:id,status}]:[],limit:1,offset:0}});
  });
  await page.reload();await ready();
  await page.getByRole('link',{name:'Tiếp tục',exact:true}).waitFor();
  assert.match(await page.getByRole('link',{name:'Tiếp tục',exact:true}).getAttribute('href'),/dna-complement\/attempt\/222/);
  assert.ok(await page.getByRole('link',{name:'Xem kết quả',exact:true}).isVisible());
  await page.locator('#grade').selectOption('9');
  assert.equal(await page.getByRole('link',{name:'Tiếp tục',exact:true}).count(),1);
  assert.deepEqual(errors,[]);
  console.log('PASS library04: ten labs/grades/search/reset/art/320/guest privacy/student status UI');
} finally {await browser.close();}
