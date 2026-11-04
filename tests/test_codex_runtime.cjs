'use strict';
// 可选真实运行时探针：显式传入桌面实际使用的 CLI，避免把另一版本当成宿主。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const readline = require('node:readline');
const { Adapter } = require('../adapters/codex/binding.cjs');
const ROOT = path.resolve(__dirname, '..');
const cli = process.env.BOT_SKILLS_CODEX_CLI;

test('target Codex runtime discovers both hooks in the generated distribution', {
  skip: cli ? false : 'set BOT_SKILLS_CODEX_CLI to the actual desktop CLI executable',
  timeout: 30000,
}, async () => {
  assert.ok(path.isAbsolute(cli), 'runtime executable must be an explicit absolute path');
  fs.mkdirSync(path.join(ROOT, '.scratch'), { recursive: true });
  const temp = fs.mkdtempSync(path.join(ROOT, '.scratch/codex-runtime-'));
  const home = path.join(temp, 'isolated-home'); fs.mkdirSync(home);
  const packaged = new Adapter().package(path.join(temp, 'marketplace'));
  const child = spawn(cli, ['app-server', '--enable', 'plugins', '--listen', 'stdio://'], {
    cwd: ROOT, env: { ...process.env, CODEX_HOME: home }, stdio: ['pipe', 'pipe', 'pipe'],
  });
  const pending = new Map(); let sequence = 0; let stderr = '';
  child.stderr.on('data', chunk => { stderr = (stderr + chunk.toString()).slice(-6000); });
  child.stdin.on('error', () => {});
  const lines = readline.createInterface({ input: child.stdout });
  lines.on('line', line => {
    let reply; try { reply = JSON.parse(line); } catch { return; }
    const handler = pending.get(reply.id);
    if (handler) { pending.delete(reply.id); handler.resolve(reply); }
  });
  child.on('error', error => { for (const handler of pending.values()) handler.reject(error); pending.clear(); });
  function call(method, params) {
    return new Promise((resolve, reject) => {
      const id = ++sequence;
      const timer = setTimeout(() => { pending.delete(id); reject(new Error(`${method} timeout: ${stderr}`)); }, 10000);
      pending.set(id, { resolve: reply => { clearTimeout(timer); resolve(reply); }, reject: error => { clearTimeout(timer); reject(error); } });
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });
  }
  try {
    const init = await call('initialize', { clientInfo: { name: 'bot_skills_runtime_test', version: '1.0.0' }, capabilities: { experimentalApi: true } });
    assert.equal(init.error, undefined, JSON.stringify(init.error));
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'initialized', params: {} }) + '\n');
    const result = await call('plugin/read', { marketplacePath: path.join(packaged.marketplaceRoot, '.agents/plugins/marketplace.json'), pluginName: 'bot-skills' });
    assert.equal(result.error, undefined, JSON.stringify(result.error));
    assert.deepEqual(result.result.plugin.hooks.map(hook => hook.eventName).sort(), ['sessionStart', 'userPromptSubmit'], stderr);
  } finally {
    child.stdin.end();
    if (child.exitCode === null && child.signalCode === null) {
      await new Promise(resolve => { const timer = setTimeout(() => { child.kill(); resolve(); }, 1500); child.once('exit', () => { clearTimeout(timer); resolve(); }); });
    }
    if (child.exitCode === null && child.signalCode === null) {
      await new Promise(resolve => { const timer = setTimeout(resolve, 1500); child.once('exit', () => { clearTimeout(timer); resolve(); }); });
    }
    lines.close();
    for (const handler of pending.values()) handler.reject(new Error('runtime test closed'));
    pending.clear();
    assert.ok(child.exitCode !== null || child.signalCode !== null, 'AI-started app-server must stop');
    // 仅清理由本测试创建并确认在 .scratch 内的临时目录。
    assert.equal(path.dirname(temp), path.join(ROOT, '.scratch'));
    fs.rmSync(temp, { recursive: true, force: true });
  }
});
