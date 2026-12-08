import assert from 'node:assert';
import http from 'node:http';
import { test } from 'node:test';
import { createApp } from '../src/app.js';
import { readConfig } from '../src/config.js';

test('đăng nhập và phân quyền', async () => {
  let saved = null;
  const config = readConfig({ ADMIN_PASSWORD: 'a1', STAFF_PASSWORD: 's1', AUTH_SECRET: 'x' });
  const server = http.createServer(createApp(config, { read: async () => saved, write: async (v) => { saved = v; } }));
  await new Promise((r) => server.listen(0, r));
  const call = async (method, path, body, token) => {
    const res = await fetch(`http://localhost:${server.address().port}${path}`, {
      method, body: body && JSON.stringify(body), headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    return [res.status, await res.json()];
  };

  assert.equal((await call('POST', '/login', { username: 'admin', password: 's1' }))[0], 401);
  assert.equal((await call('POST', '/login', { username: 'root', password: 'a1' }))[0], 401);
  const admin = (await call('POST', '/login', { username: 'admin', password: 'a1' }))[1];
  const staff = (await call('POST', '/login', { username: 'staff', password: 's1' }))[1];
  assert.deepStrictEqual(staff.permissions.staff, { view: true, edit: false });
  assert.equal(staff.permissions.data.view, false);

  assert.equal((await call('GET', '/me', null, `${admin.token}x`))[0], 401);
  assert.equal((await call('PUT', '/permissions', { staff: {} }, staff.token))[0], 403);
  await call('PUT', '/permissions', { staff: { leave: { edit: true }, swap: { edit: true }, hack: { view: true } } }, admin.token);
  const me = (await call('GET', '/me', null, staff.token))[1].permissions;
  assert.deepStrictEqual(me.leave, { view: true, edit: true });
  assert.deepStrictEqual(me.swap, { view: false, edit: false });
  assert.equal(me.hack, undefined);
  server.close();
});
