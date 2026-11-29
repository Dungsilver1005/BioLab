import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.BIOLAB_PLAYWRIGHT_MODULE?pathToFileURL(process.env.BIOLAB_PLAYWRIGHT_MODULE).href:'playwright');
const browser=await chromium.launch({headless:true,...(process.env.BIOLAB_BROWSER_PATH?{executablePath:process.env.BIOLAB_BROWSER_PATH}:{channel:'chrome'})});
const page=await browser.newPage({viewport:{width:1440,height:1050},reducedMotion:'reduce'});
const base=process.env.BIOLAB_BASE_URL||'http://127.0.0.1:5035';
const slugs=['protist-observation','cell-comparison','stem-water-transport','starch-digestion','lung-ventilation','mitosis-model','dna-complement'];
const errors=[];page.on('pageerror',error=>errors.push(error.message));
const ready=()=>page.waitForFunction(()=>document.querySelector('#app')?.getAttribute('aria-busy')==='false');
const labReady=()=>page.waitForFunction(()=>document.querySelector('.sim-workbench')?.getAttribute('aria-busy')==='false');
const snapshot=(id)=>page.evaluate(async id=>(await fetch('/api/attempts/'+id)).json(),id);
const click=async selector=>{await page.locator(selector).click();await labReady();};
const ids=[];
async function send(action) {
  const p=action.params;
  if(action.type==='use_tool') {await click(`[data-tool="${p.tool}"]`);await click(`[data-target="${p.target}"]`);}
  else if(action.type==='set_objective')await click(`[data-objective="${p.x}"]`);
  else if(action.type==='focus')await click(`[data-focus="${p.mode}"]`);
  else if(action.type==='observe')await click('[data-observe]');
  else if(action.type==='set_temperature')await click(`[data-temperature="${p.value}"]`);
  else if(action.type==='set_seal')await click(`[data-seal="${p.sealed}"]`);
  else if(action.type==='move_diaphragm')await click(`[data-direction="${p.direction}"]`);
  else if(action.type==='finish'&&await page.locator('[data-finish]').count())await click('[data-finish]');
  else await click(`[data-action="${action.type}"]`);
}
try {
  if(process.argv.includes('--resume-only')) {
    const username=process.env.BIOLAB_E2E_STUDENT||JSON.parse(await readFile('.cache/p04-persistence-account.json','utf8')).username;
    await page.goto(base+'/#/login');await ready();
    await page.getByLabel('Tên đăng nhập',{exact:true}).fill(username);
    await page.getByLabel('Mật khẩu',{exact:true}).fill('fixture-browser-password');
    await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();await page.waitForURL('**/#/student');await ready();
    const stored=await page.evaluate(async()=>(await fetch('/api/attempts?limit=100')).json());
    for(const slug of slugs) {
      const completed=stored.attempts.find(attempt=>attempt.experiment_id===slug&&attempt.status==='completed');assert.ok(completed,slug);
      await page.goto(`${base}/#/lab/${slug}/attempt/${completed.id}`);await labReady();
      assert.match(await page.locator('.sim-feedback').innerText(),/hoàn thành/i);
      assert.match(await page.locator('.lab-primary').innerText(),/Điểm quy trình từ máy chủ/);
      assert.equal(await page.locator('.sim-workbench button:enabled').count(),0);
      assert.deepEqual(await snapshot(completed.id),completed);
      console.log(`PASS completed feedback/resume ${slug}`);
      if(slug==='dna-complement')await page.screenshot({path:'test-results/dna-complement-persisted-resume.png',fullPage:true});
    }
    assert.deepEqual(errors,[]);
  } else {
  const username='p04_browser_'+Date.now().toString(36);
  await page.goto(base+'/#/register');await ready();
  await page.getByLabel('Tên đăng nhập',{exact:true}).fill(username);
  await page.getByLabel('Tên hiển thị',{exact:true}).fill('Mẫu Phase4');
  await page.getByLabel('Mật khẩu',{exact:true}).fill('fixture-browser-password');
  await page.getByRole('button',{name:'Tạo tài khoản học sinh'}).click();await page.waitForURL('**/#/student');await ready();
  const user=await page.evaluate(async()=>(await fetch('/api/session')).json());
  await writeFile('.cache/p04-persistence-account.json',JSON.stringify({id:user.user.id,username}), 'utf8');
  for(const slug of slugs) {
    const cases=JSON.parse(await readFile(new URL(`../fixtures/simulation/${slug}.json`,import.meta.url),'utf8'));
    await page.goto(base+'/#/lab/'+slug);await labReady();
    const id=new URL(page.url()).hash.split('/attempt/')[1];assert.match(id,/^[0-9a-f]{24}$/);ids.push(id);
    let rejected=0,seq=0;
    for(const [i,entry] of cases[0].actions.entries()) {
      if(entry.expected_error)continue;
      await send(entry.action);seq++;if(!entry.expected.accepted)rejected++;
      const result=await snapshot(id);
      assert.deepEqual(result.state,entry.expected.state,`${slug} UI action ${i}`);
      assert.equal(result.last_seq,seq);assert.equal(result.rejected_count,rejected);
      if(i%7===0) {await page.reload();await labReady();assert.deepEqual(await snapshot(id),result);}
      if(result.status==='completed')break;
    }
    const completed=await snapshot(id);
    assert.equal(completed.score,Math.max(0,100-5*rejected));
    await page.reload();await labReady();assert.deepEqual(await snapshot(id),completed);
    assert.match(await page.locator('.sim-feedback').innerText(),/hoàn thành/i);
    assert.ok(await page.locator('.sim-workbench button:enabled').count()===0);
    await page.getByRole('button',{name:'Tạo lượt thực hành mới',exact:true}).click();
    await page.waitForFunction(oldId=>location.hash.includes('/attempt/')&&!location.hash.endsWith(oldId),id);await labReady();
    const freshId=new URL(page.url()).hash.split('/attempt/')[1];assert.notEqual(freshId,id);
    assert.equal((await snapshot(freshId)).last_seq,0);assert.deepEqual(await snapshot(id),completed);
    await page.goto(base+'/#/student');await ready();
    await page.locator('#history-filter').selectOption(slug);
    await page.locator('[data-history-message]').filter({hasText:'2 lượt'}).waitFor();
    await page.locator(`[href="#/lab/${slug}/attempt/${id}"]`).waitFor();
    assert.equal(await page.locator(`[href="#/lab/${slug}/attempt/${freshId}"]`).count(),1);
    await page.locator(`[href="#/lab/${slug}/attempt/${id}"]`).click();await labReady();
    assert.deepEqual(await snapshot(id),completed);
    await page.setViewportSize({width:320,height:860});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.screenshot({path:`test-results/${slug}-persisted-mobile.png`,fullPage:true});
    await page.setViewportSize({width:1440,height:1050});
    console.log(`PASS persisted ${slug}: UI/server parity/score/reload/resume/history/reset/read-only/320`);
  }
  await page.goto(base+'/#/experiments');await ready();
  await page.waitForFunction(()=>document.querySelectorAll('.card-footer a').length===7);
  assert.equal(await page.getByRole('link',{name:'Tiếp tục',exact:true}).count(),7);
  await page.getByRole('button',{name:'Đăng xuất',exact:true}).click();await page.waitForURL('**/#/login');await ready();
  const other='p04_other_'+Date.now().toString(36);
  await page.goto(base+'/#/register');await ready();
  await page.getByLabel('Tên đăng nhập',{exact:true}).fill(other);
  await page.getByLabel('Tên hiển thị',{exact:true}).fill('Mẫu khác');
  await page.getByLabel('Mật khẩu',{exact:true}).fill('fixture-browser-password');
  await page.getByRole('button',{name:'Tạo tài khoản học sinh'}).click();await page.waitForURL('**/#/student');await ready();
  const otherUser=await page.evaluate(async()=>(await fetch('/api/session')).json());
  await writeFile('.cache/p04-persistence-other.json',JSON.stringify({id:otherUser.user.id,username:other}), 'utf8');
  for(let i=0;i<slugs.length;i++)assert.equal(await page.evaluate(async id=>(await fetch('/api/attempts/'+id)).status,ids[i]),404);
  assert.deepEqual(errors,[]);
  console.log('PASS all seven persisted library statuses and switched-account owner404');
  }
} finally {await browser.close();}
