import test from 'node:test';
import assert from 'node:assert/strict';
import { posterSrc } from '../../js/logic/poster.js';

test('posterSrc memakai poster_url bila ada', () => {
  assert.equal(posterSrc({ poster_url: 'http://x/y.jpg' }), 'http://x/y.jpg');
});

test('posterSrc memakai gambar bawaan bila poster_url null', () => {
  assert.equal(posterSrc({ poster_url: null }), 'img/no-poster.svg');
  assert.equal(posterSrc({}), 'img/no-poster.svg');
});

test('posterSrc memakai gambar bawaan bila poster_url hanya spasi', () => {
  assert.equal(posterSrc({ poster_url: '   ' }), 'img/no-poster.svg');
});
