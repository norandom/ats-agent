// Discovery probe only: the real CLI connects to a synthetic loopback server.
// No desktop, candidate input, control key or document file is accessed.
const assert = require('node:assert/strict');
const net = require('node:net');
const { spawn, spawnSync } = require('node:child_process');

async function main() {
  const cli = process.env.WORDCRAFT_CLI;
  assert(cli, 'Set WORDCRAFT_CLI to the installed CLI executable.');
  const version = spawnSync(cli, ['--version'], { encoding: 'utf8', windowsHide: true });
  assert.equal(version.status, 0, 'CLI version lookup failed');
  const observed = [];
  const sockets = new Set();
  const server = net.createServer(socket => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    socket.on('error', () => {});
    let buffer = '';
    socket.on('data', data => {
      buffer += data;
      let newline;
      while ((newline = buffer.indexOf('\n')) >= 0) {
        const message = JSON.parse(buffer.slice(0, newline));
        buffer = buffer.slice(newline + 1);
        // Record only protocol intent, never the authentication field.
        observed.push({ id: message.id, method: message.method, params: message.params });
        if (observed.length === 1) {
          // Model a processed request whose reply was lost.
          socket.destroy();
          return;
        }
        socket.write(JSON.stringify({ id: message.id, ok: true, result: {} }) + '\n');
      }
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const child = spawn(cli, ['mcp', '--connect', `127.0.0.1:${server.address().port}`], {
    windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env, WORDCRAFT_CONTROL_KEY: 'synthetic-probe-key-not-a-credential' }
  });
  let buffer = '', nextId = 0;
  const pending = new Map();
  child.stderr.resume();
  child.stdout.on('data', data => {
    buffer += data;
    let newline;
    while ((newline = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, newline); buffer = buffer.slice(newline + 1);
      if (!line.trim()) continue;
      const message = JSON.parse(line);
      const waiter = pending.get(message.id);
      if (waiter) { pending.delete(message.id); waiter(message); }
    }
  });
  const rpc = (method, params) => new Promise(resolve => {
    const id = ++nextId; pending.set(id, resolve);
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
  const timeout = setTimeout(() => {
    child.kill(); for (const socket of sockets) socket.destroy(); server.close();
    console.error('Probe timed out; no result established.'); process.exitCode = 1;
  }, 15000);
  try {
    const init = await rpc('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'synthetic-replay-probe', version: '1' } });
    assert(!init.error);
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
    const catalog = await rpc('tools/list', {});
    assert(catalog.result.tools.some(tool => tool.name === 'new_document'));
    const result = await rpc('tools/call', { name: 'new_document', arguments: {} });
    assert.equal(observed.length, 2, 'Expected two deliveries for the installed replay behavior; inspect new behavior before changing this assertion.');
    assert.deepEqual(observed[0], observed[1], 'Replayed intent differs');
    assert.equal(observed[0].method, 'engine.execute');
    assert.equal(observed[0].params.command, 'file.new');
    assert(!result.error && result.result && !result.result.isError, 'Caller did not receive a successful tool result');
    console.log(JSON.stringify({ version: version.stdout.trim(), scenario: 'lost reply after synthetic processing', deliveries: observed.length, identical_request: true, request: observed[0], caller_reported_error: Boolean(result.error || result.result?.isError), scope: 'installed MCP bridge with synthetic endpoint; no live desktop acceptance' }, null, 2));
  } finally {
    clearTimeout(timeout); child.kill();
    for (const socket of sockets) socket.destroy();
    server.close();
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
