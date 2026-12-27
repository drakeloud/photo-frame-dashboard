import test from 'node:test';
import assert from 'node:assert/strict';
import { albumHost, albumToken, pickSize } from './album.js';

test('album links', () => {
  assert.equal(albumToken('https://www.icloud.com/sharedalbum/#B0abcDEF123'), 'B0abcDEF123');
  assert.equal(albumToken(' https://www.icloud.com/sharedalbum/en-us/#B0abcDEF123;ABC-1 '), 'B0abcDEF123');
  assert.equal(albumToken('https://www.icloud.com/sharedalbum/#C1ab-cd_EF-23456789'), 'C1ab-cd_EF-23456789'); // longer links, seen Dec 2026
  for (const bad of ['https://evil.example/#B0abcDEF123', 'https://www.icloud.com/sharedalbum/', 'https://noticloud.com/#B0abcDEF123', 'x']) assert.throws(() => albumToken(bad));
  assert.equal(albumHost('B0Zxxxxxxx'), 'p35-sharedstreams.icloud.com');
  assert.equal(albumHost('C-_xxxxxxx'), 'p01-sharedstreams.icloud.com');
  assert.equal(albumHost('A5xxxxxxxx'), 'p05-sharedstreams.icloud.com');
});
test('picks a copy that fills the frame without being huge', () => {
  const d = { a: { checksum: 'a', width: '342', height: '256' }, b: { checksum: 'b', width: '2049', height: '1537' }, c: { checksum: 'c', width: '5000', height: '4000' } };
  assert.equal(pickSize(d).checksum, 'b');
  assert.equal(pickSize({ a: d.a }).checksum, 'a');
  assert.equal(pickSize({}), null);
});
