import test from 'node:test';
import assert from 'node:assert/strict';
import {dnaArt} from '../../public/js/views/genetics-view.js';

test('DNA drawing shows antiparallel strands and two A-T / three G-C hydrogen bonds',()=>{
  const data={template:['A','T','G','C','C','A'],pairs:[null,null,null,null,null,null]};
  assert.equal((dnaArt(data).match(/data-bonds="0"/g)||[]).length,6);
  data.pairs=['T','A','C','G','G','T'];
  const art=dnaArt(data);
  assert.equal((art.match(/data-bonds="2"/g)||[]).length,3);
  assert.equal((art.match(/data-bonds="3"/g)||[]).length,3);
  assert.match(art,/5′/);assert.match(art,/3′/);
});
