import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml } from '../../js/logic/escape.js';

test('escapeHtml mengubah tag menjadi teks', () => {
  assert.equal(escapeHtml('<script>'), '&lt;script&gt;');
});

test('escapeHtml meng-escape lima karakter khusus', () => {
  assert.equal(escapeHtml(`&<>"'`), '&amp;&lt;&gt;&quot;&#39;');
});

test('escapeHtml membiarkan teks biasa', () => {
  assert.equal(escapeHtml('Inception 2010'), 'Inception 2010');
});
