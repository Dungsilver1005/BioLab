import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderCards,renderCatalog,filterExperiments,loadPracticeProgress,experimentArt } from '../../public/js/catalog.js';
const records=JSON.parse(await readFile(new URL('../../data/experiments.json',import.meta.url),'utf8')).experiments;
const content=JSON.parse(await readFile(new URL('../../data/experiment_content.json',import.meta.url),'utf8'));

test('ten cards include all grades, distinct art, topics, duration and practice link',()=>{
  const rich=records.map((record)=>({...record,...content[record.id]}));
  const markup=renderCatalog(rich);
  assert.equal((markup.match(/class="experiment-card"/g)||[]).length,10);
  assert.equal(new Set(records.map((r)=>experimentArt(r.id))).size,10);
  for (const [grade,count] of [[6,3],[7,3],[8,2],[9,2]]) {
    assert.equal(filterExperiments(rich,'',grade).length,count);
    assert.match(markup,new RegExp(`option value="${grade}"`));
  }
  assert.match(markup,/Bắt đầu thực hành/);assert.match(markup,/Khoảng 15 phút/);
  assert.match(markup,/DNA và nguyên tắc bổ sung/);
});

test('guest avoids history calls; student statuses query latest per lab, preserve errors and escape content',async()=>{
  let calls=0;
  assert.deepEqual(await loadPracticeProgress(records,{fetchAttempts:()=>{calls++;}}),{});
  assert.equal(calls,0);
  const id='abcdef012345abcdef012345';
  const progress=await loadPracticeProgress(records,{student:true,fetchAttempts:async({experimentId,limit})=>{
    calls++;assert.equal(limit,1);
    if (experimentId==='cell-comparison')throw new Error('offline');
    return {attempts:experimentId==='dna-complement'?[{id,experiment_id:experimentId,status:'active'}]:[]};
  }});
  assert.equal(calls,10);assert.equal(progress['cell-comparison'].unavailable,true);
  assert.match(renderCards(records,progress),new RegExp(`#/lab/dna-complement/attempt/${id}`));
  assert.match(renderCards(records,progress),/Chưa tải được lịch sử/);
  const evil=renderCards([{...records[0],topic:'<img onerror=x>',difficulty:'<script>',duration_minutes:'" onclick=x'}]);
  assert.doesNotMatch(evil,/<img|<script|href="[^"]*onclick=/);
});
