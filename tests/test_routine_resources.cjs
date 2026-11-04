'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Adapter } = require('../adapters/codex/binding.cjs');
const root = path.resolve(__dirname, '..');
const skills = path.join(root, 'skills');

function inventory(directory, prefix = '') {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    if (entry.name === '__pycache__' || entry.name.endsWith('.pyc')) return [];
    const relative = path.join(prefix, entry.name);
    return entry.isDirectory() ? inventory(path.join(directory, entry.name), relative) : [relative];
  });
}

test('the actual package preserves every resource and catalog dependency', t => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'routine-package-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const packed = new Adapter().package(path.join(temp, 'marketplace'));
  const installed = path.join(packed.pluginRoot, 'skills');
  const files = inventory(skills);
  assert.deepEqual(inventory(installed).sort(), files.slice().sort());
  for (const file of files) assert.deepEqual(fs.readFileSync(path.join(installed, file)), fs.readFileSync(path.join(skills, file)), file);
  const catalog = JSON.parse(fs.readFileSync(path.join(installed, 'conventions/references/task-catalog.json')));
  const keys = new Set();
  for (const task of catalog.tasks) {
    assert.equal(keys.has(task.taskKey), false, task.taskKey);
    keys.add(task.taskKey);
    assert.ok(task.taskKey.startsWith(task.owner + '.'));
    const role = fs.readFileSync(path.join(installed, 'role-' + task.owner, 'SKILL.md'), 'utf8');
    assert.ok(role.includes(path.basename(task.resource)), task.taskKey + ' role entrypoint');
    for (const relative of [task.resource, ...task.dependencies]) {
      const resolved = path.resolve(installed, relative);
      assert.ok(resolved.startsWith(installed + path.sep), 'dependency escape');
      assert.ok(fs.statSync(resolved).isFile(), relative);
    }
  }
  for (const file of files.filter(f => f.endsWith('.md'))) {
    const text = fs.readFileSync(path.join(installed, file), 'utf8');
    for (const match of text.matchAll(/\]\(([^)]+)\)/g)) {
      const relative = match[1].split('#')[0];
      if (!relative || /^[a-z]+:|^<|^\//i.test(relative)) continue;
      assert.ok(fs.existsSync(path.resolve(installed, path.dirname(file), relative)), file + ' -> ' + relative);
    }
  }
});

test('installed state helpers write only to an explicit private target', t => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'routine-isolation-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const packed = new Adapter().package(path.join(temp, 'marketplace'));
  const installed = path.join(packed.pluginRoot, 'skills');
  const before = inventory(installed).map(f => [f, fs.readFileSync(path.join(installed, f)).toString('hex')]);
  const wechat = require(path.join(installed, 'role-wechat-mp/references/scripts/routine-state.cjs'));
  const file = path.join(temp, 'private', 'wechat.json');
  const input = { taskKey: 'daily-prepare', periodKey: 'fixture', plannedAt: '2026-11-04T08:30:00+08:00' };
  assert.equal(wechat.change(file, 'claim', input).acquired, true);
  assert.throws(() => wechat.change('relative.json', 'claim', input), /ABSOLUTE/);
  assert.throws(() => wechat.change(path.join(installed, 'bad.json'), 'claim', input), /SHARED/);
  const promotion = require(path.join(installed, 'role-oss-promotion/references/routines/routine-state.cjs'));
  promotion.update(path.join(temp, 'private', 'promotion.json'), () => ({ fixture: true }));
  assert.throws(() => promotion.update(path.join(installed, 'bad.json'), () => ({})), /SHARED/);
  const alias = path.join(temp, 'private-junction');
  fs.symlinkSync(packed.pluginRoot, alias, process.platform === 'win32' ? 'junction' : 'dir');
  assert.throws(() => wechat.change(path.join(alias, 'state.json'), 'claim', input), /SHARED/);
  assert.throws(() => promotion.update(path.join(alias, 'state.json'), () => ({})), /SHARED/);
  const shared = require(path.join(installed, 'conventions/references/scripts/run-state.cjs'));
  assert.throws(() => shared.change(path.join(alias, 'private'), { action: 'claim', taskKey: 'self-evolution.evolution-weekly', slotKey: 'fixture', sourceVersion: 'fixture', plannedAt: new Date().toISOString() }), /INSIDE_SOURCE/);
  assert.deepEqual(inventory(installed).map(f => [f, fs.readFileSync(path.join(installed, f)).toString('hex')]), before);
});
