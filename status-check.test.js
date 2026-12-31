const assert = require('node:assert');
const dns = require('node:dns');
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const { after, before, test } = require('node:test');

const SERVICE = 'service';
const PAGE = path.join('/app', process.env.USER_DATA_DIR || 'user-data', 'conf.yml');
const SILENT = '/too-late';
const CLOSED = '/no-answer';
const STATUS_PAGE = ['/api/status-page/heartbeat/stack', '/api/status-page/stack'];

const { lookup } = dns;
dns.lookup = (host, ...rest) => lookup(host === SERVICE ? '127.0.0.1' : host, ...rest);

const check = require('/app/services/endpoints/status-check');
const forward = require('/app/services/endpoints/cors-proxy');

const asked = [];
const sockets = new Set();
const server = net.createServer((socket) => {
  sockets.add(socket);
  socket.on('error', () => undefined);
  socket.once('data', (request) => {
    const at = request.toString().split(' ')[1];
    asked.push(at);
    if (at === SILENT) {
      return;
    }
    if (at !== CLOSED) {
      const status = STATUS_PAGE.includes(at) ? '200' : at.slice(1);
      const location = status.startsWith('3') ? 'Location: /404\r\n' : '';
      socket.write(`HTTP/1.1 ${status} Answered\r\n${location}Connection: close\r\nContent-Length: 0\r\n\r\n`);
    }
    socket.end();
  });
});

const UP = [200, 302, 399, 401, 403];
const DOWN = [199, 400, 402, 404, 500];
let port;

const answered = (at) => new Promise((said) => {
  const url = encodeURIComponent(`http://${SERVICE}:${port}${at}`);
  check(`?&url=${url}&acceptCodes=404,500`, (result) => said(JSON.parse(result)));
});

const forwarded = (at) => new Promise((said) => {
  const headers = { 'Target-URL': `http://${SERVICE}:${port}${at}` };
  const answer = {
    status(code) { this.code = code; return this; },
    send(body) { said({ status: this.code, body }); },
  };
  forward({ method: 'GET', header: (name) => headers[name] }, answer);
});

before(async () => {
  await new Promise((listening) => server.listen(0, '127.0.0.1', listening));
  port = server.address().port;
  const items = [...UP, ...DOWN].map((status) => `/${status}`).concat(SILENT, CLOSED)
    .map((at) => ({ title: at, url: `http://${SERVICE}:${port}${at}`, statusCheck: true }));
  const widgets = [{
    type: 'uptime-kuma-status-page',
    options: { host: `http://${SERVICE}:${port}`, slug: 'stack' },
  }];
  fs.mkdirSync(path.dirname(PAGE), { recursive: true });
  fs.writeFileSync(PAGE, JSON.stringify({ sections: [{ name: 'Checked', items, widgets }] }));
});

after(() => {
  sockets.forEach((socket) => socket.destroy());
  server.close();
});

UP.forEach((status) => {
  test(`a first answer of ${status} is up`, async () => {
    const result = await answered(`/${status}`);
    assert.strictEqual(result.successStatus, true, JSON.stringify(result));
    assert.strictEqual(result.statusCode, status);
  });
});

DOWN.forEach((status) => {
  test(`a first answer of ${status} is down`, async () => {
    const result = await answered(`/${status}`);
    assert.strictEqual(result.successStatus, false, JSON.stringify(result));
  });
});

test('no answer is down', async () => {
  assert.strictEqual((await answered(CLOSED)).successStatus, false);
});

test('an answer that does not come in time is down', async () => {
  const result = await answered(SILENT);
  assert.strictEqual(result.successStatus, false);
  assert.match(result.message, /ECONNABORTED/);
});

test('a redirect is not followed', async () => {
  asked.length = 0;
  await answered('/302');
  assert.deepStrictEqual(asked, ['/302']);
});

test('an address the page does not name is not asked', async () => {
  asked.length = 0;
  assert.strictEqual((await answered('/201')).successStatus, false);
  assert.deepStrictEqual(asked, []);
});

STATUS_PAGE.forEach((at) => {
  test(`${at} of the status page the page names is asked`, async () => {
    asked.length = 0;
    assert.strictEqual((await forwarded(at)).status, 200);
    assert.deepStrictEqual(asked, [at]);
  });
});

['/api/status-page/another', '/200'].forEach((at) => {
  test(`${at}, no address of a status page the page names, is not asked`, async () => {
    asked.length = 0;
    assert.strictEqual((await forwarded(at)).status, 403);
    assert.deepStrictEqual(asked, []);
  });
});
