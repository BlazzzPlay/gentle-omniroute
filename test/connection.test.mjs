import assert from 'node:assert/strict';
import {test} from 'node:test';
import {connection} from '../extensions/connection.js';

test('default local connection and normalized per-endpoint credential scope', () => {
  const local = connection();
  assert.equal(local.url, 'http://localhost:20128/v1');
  const remote = connection('https://ROUTER.example/proxy/v1/');
  assert.equal(remote.url, 'https://router.example/proxy/v1');
  assert.equal(connection(remote.url).provider, remote.provider);
  assert.notEqual(remote.provider, local.provider);
  assert.notEqual(remote.provider, connection('https://router.example/other/v1').provider);
  for (const unsafe of ['http://router.example/v1','https://user@router.example/v1','https://router.example/v1?token=x','file:///v1']) assert.throws(() => connection(unsafe));
});
