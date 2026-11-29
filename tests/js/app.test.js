import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml } from '../../public/js/app.js';

test('untrusted text is escaped before inserting into markup', () => {
  assert.equal(escapeHtml('<img src="x" onerror=\'alert(1)\'>&'),
    '&lt;img src=&quot;x&quot; onerror=&#39;alert(1)&#39;&gt;&amp;');
  assert.equal(escapeHtml('Tế bào biểu bì hành'), 'Tế bào biểu bì hành');
});
