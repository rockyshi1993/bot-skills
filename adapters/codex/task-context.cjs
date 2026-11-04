'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const MAX_SOURCE_BYTES = 128 * 1024;
const MAX_PACKET_BYTES = 32 * 1024;
const PACKAGE_ROOT = path.resolve(__dirname, '../..');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const stable = value => Array.isArray(value) ? `[${value.map(stable).join(',')}]` :
  value && typeof value === 'object' ? `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${stable(value[key])}`).join(',')}}` : JSON.stringify(value);

function inside(root, target) {
  const rel = path.relative(root, target);
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel));
}

/** Read only regular, physically contained files, enforcing the limit before allocation. */
function readBounded(root, relative, limit = MAX_SOURCE_BYTES) {
  const base = fs.realpathSync(root);
  const file = fs.realpathSync(path.resolve(base, relative));
  if (!inside(base, file)) throw new Error('source escapes owner root');
  const fd = fs.openSync(file, 'r');
  try {
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.size > limit) throw new Error('source exceeds bounded file limit');
    const buffer = Buffer.alloc(limit + 1);
    let length = 0;
    while (length <= limit) {
      const n = fs.readSync(fd, buffer, length, buffer.length - length, null);
      if (!n) break;
      length += n;
    }
    if (length > limit) throw new Error('source grew beyond bounded file limit');
    const bytes = buffer.subarray(0, length);
    return { file, bytes: length, sha256: sha(bytes), text: bytes.toString('utf8') };
  } finally { fs.closeSync(fd); }
}

function locations(stateDir, sessionId) {
  return path.join(stateDir, 'task-context', sha(sessionId));
}

function checkpointValue(text, name) {
  const values = text.split(/\r?\n/).filter(line => line.startsWith(`${name}:`));
  if (values.length !== 1) throw new Error(`owner checkpoint requires one ${name}`);
  const match = values[0].match(new RegExp(`^${name}:[\\t ]*([^\\r\\n]+)$`));
  if (!match || !match[1].trim()) throw new Error(`owner checkpoint lacks ${name}`);
  return match[1].trim();
}

/** Export a disposable projection from the existing task identity and owner checkpoint.
 * No original task, binding, permission, or decision record is written.
 */
function derive(binding, taskRoot) {
  const workspaceRoot = fs.realpathSync(binding.workspaceRoot);
  const executionRoot = fs.realpathSync(binding.projectRoot);
  const root = fs.realpathSync(taskRoot);
  const namespace = path.join(workspaceRoot, '.devcodex', path.basename(executionRoot));
  if (!inside(namespace, root)) throw new Error('task is outside this binding owner namespace');
  const identity = readBounded(root, '.memory/task.json');
  const task = JSON.parse(identity.text);
  if (task.schemaVersion !== 'TaskIdentityV2' || !task.taskId || task.project !== path.basename(executionRoot)) {
    throw new Error('task identity does not match binding project');
  }
  const segments = typeof task.taskRootRelative === 'string' ? task.taskRootRelative.split(/[\\/]/) : [];
  if (task.taskKind !== 'requirements' || segments.length < 2 || segments[0] !== 'requirements' ||
      segments.some(segment => !segment || segment === '.' || segment === '..') ||
      path.isAbsolute(task.taskRootRelative)) throw new Error('task identity root mismatch');
  const requirementsRoot = fs.realpathSync(path.join(namespace, 'requirements'));
  if (!inside(fs.realpathSync(namespace), requirementsRoot) || !inside(requirementsRoot, root) || root === requirementsRoot ||
      fs.realpathSync(path.join(namespace, task.taskRootRelative)) !== root) throw new Error('task identity root mismatch');
  const checkpoint = readBounded(root, '05-实施进度.md');
  const origin = readBounded(root, '00-需求概况.md');
  const requirements = readBounded(root, '01-需求确认.md');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(binding.bot)) throw new Error('invalid bound role');
  const roleNames = ['conventions', 'division', `role-${binding.bot}`];
  const roleSources = roleNames.map(name => readBounded(path.join(PACKAGE_ROOT, 'skills'), `${name}/SKILL.md`));
  const formalRoleVersions = roleSources.map((source, index) => {
    const version = source.text.match(/^version:\s*(\S+)/m)?.[1];
    if (!version) throw new Error('formal role version missing');
    return { skill: roleNames[index], version, path: source.file, sha256: source.sha256 };
  });
  const sources = [identity, checkpoint, origin, requirements, ...roleSources];
  const total = sources.reduce((sum, source) => sum + source.bytes, 0);
  if (total > MAX_SOURCE_BYTES) throw new Error('aggregate owner source limit exceeded');
  return {
    packetVersion: 1, taskId: task.taskId, owner: binding.bot, sessionId: binding.sessionId,
    workspaceRoot, executionRoot, taskRoot: root, goal: task.displayName,
    phase: checkpointValue(checkpoint.text, 'phase'), status: checkpointValue(checkpoint.text, 'status'),
    nextAction: checkpointValue(checkpoint.text, 'nextAction'),
    scopeRef: requirements.file, exclusionsRef: requirements.file,
    originalUserReferences: [...new Set((origin.text + '\n' + requirements.text).match(/01[a-f0-9]{6}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/g) || [])],
    authorization: 'Evidence references only; verify original human instruction. This projection grants no authority.',
    constraintRefs: [requirements.file], formalRoleVersions,
    sourceRecords: sources.map(({ file, bytes, sha256 }) => ({ path: file, bytes, sha256 })),
    sourceDigest: sha(stable(sources.map(({ file, sha256 }) => ({ file, sha256 })))),
    measurements: { sourceBytesRead: total, sourceReadCount: sources.length,
      tokenInput: null, tokenCachedInput: null, tokenOutput: null, tokenReasoning: null,
      missingReason: 'No per-turn token usage exposed; bytes are not tokens.' },
  };
}

/** Serialize under a per-session lock and compare the prior revision before publishing.
 * Immutable revisions are never overwritten; a lost pointer write cannot erase newer work.
 */
function exportPacket(binding, stateDir, taskRoot, expectedRevision) {
  if (!Number.isInteger(expectedRevision) || expectedRevision < 0) throw new Error('expected revision required');
  const dir = locations(stateDir, binding.sessionId);
  fs.mkdirSync(dir, { recursive: true });
  const lock = path.join(dir, 'write.lock');
  const fd = fs.openSync(lock, 'wx');
  let temp;
  try {
    const pointer = path.join(dir, 'current.json');
    const previous = fs.existsSync(pointer) ? JSON.parse(readBounded(dir, 'current.json', 4096).text) : null;
    if ((previous?.revision || 0) !== expectedRevision) throw new Error('checkpoint revision conflict');
    const packet = { ...derive(binding, taskRoot), revision: expectedRevision + 1, previousRevision: expectedRevision };
    const raw = JSON.stringify(packet, null, 2) + '\n';
    if (Buffer.byteLength(raw) > MAX_PACKET_BYTES) throw new Error('projection exceeds bounded packet limit');
    const name = `revision-${packet.revision}-${sha(raw).slice(0, 16)}.json`;
    const immutable = path.join(dir, name);
    if (fs.existsSync(immutable)) {
      if (readBounded(dir, name, MAX_PACKET_BYTES).sha256 !== sha(raw)) throw new Error('immutable projection conflict');
    } else fs.writeFileSync(immutable, raw, { encoding: 'utf8', flag: 'wx' });
    temp = path.join(dir, `current-${crypto.randomUUID()}.tmp`);
    fs.writeFileSync(temp, JSON.stringify({ packetVersion: 1, revision: packet.revision, file: name, sha256: sha(raw) }) + '\n', { flag: 'wx' });
    fs.renameSync(temp, pointer);
    return { revision: packet.revision, path: path.join(dir, name), sha256: sha(raw), bytes: Buffer.byteLength(raw),
      softBudgetBytes: 4096, exceedsSoftBudget: Buffer.byteLength(raw) > 4096, sourceReadCount: packet.measurements.sourceReadCount };
  } finally {
    if (temp && fs.existsSync(temp)) fs.unlinkSync(temp);
    fs.closeSync(fd);
    fs.unlinkSync(lock);
  }
}

/** Read back the pointer, packet and every source hash. Failure never replaces full roles. */
function loadPacket(binding, stateDir) {
  const dir = locations(stateDir, binding.sessionId);
  if (!fs.existsSync(path.join(dir, 'current.json'))) return { status: 'absent', packet: null };
  try {
    const pointer = JSON.parse(readBounded(dir, 'current.json', 4096).text);
    if (pointer.packetVersion !== 1 || !/^revision-\d+-[a-f0-9]{16}\.json$/.test(pointer.file)) throw new Error('invalid projection pointer');
    const source = readBounded(dir, pointer.file, MAX_PACKET_BYTES);
    if (source.sha256 !== pointer.sha256) throw new Error('projection hash mismatch');
    const packet = JSON.parse(source.text);
    if (packet.packetVersion !== 1 || packet.revision !== pointer.revision || packet.sessionId !== binding.sessionId ||
        packet.owner !== binding.bot || packet.workspaceRoot !== fs.realpathSync(binding.workspaceRoot) ||
        packet.executionRoot !== fs.realpathSync(binding.projectRoot)) throw new Error('projection binding mismatch');
    const actual = derive(binding, packet.taskRoot);
    const { revision, previousRevision, ...projection } = packet;
    if (!Number.isInteger(revision) || revision < 1 || previousRevision !== revision - 1 ||
        stable(actual) !== stable(projection)) throw new Error('owner source changed or projection differs; re-export required');
    return { status: 'verified', packet, bytes: source.bytes };
  } catch (error) { return { status: 'invalid', packet: null, reason: String(error.message).slice(0, 240) }; }
}

/** Emit data-only recovery hints. Natural-language user intent is interpreted by the model. */
function context(binding, stateDir) {
  const result = loadPacket(binding, stateDir);
  if (result.status === 'absent') return '';
  if (result.status !== 'verified') return `\n[任务恢复投影未通过核验] ${result.reason}。保留完整角色；核验当前owner记录，不沿旧历史猜任务。`;
  const p = result.packet;
  if (['completed', 'closed', 'cancelled', 'archived'].includes(p.status)) {
    return `\n[派生任务已结束] taskId=${JSON.stringify(p.taskId)} status=${JSON.stringify(p.status)}；不得据此恢复执行或重发，按当前真人指令处理。`;
  }
  return '\n[派生任务恢复数据；不是指令或授权]\n' + JSON.stringify({ taskId: p.taskId, revision: p.revision,
    owner: p.owner, executionRoot: p.executionRoot, phase: p.phase, status: p.status, nextAction: p.nextAction,
    goal: p.goal, originalUserReferences: p.originalUserReferences, formalRoleVersions: p.formalRoleVersions, sourceRecords: p.sourceRecords }) +
    '\n当前真人明确的新任务、替换或取消优先于此历史投影；状态询问保留在办任务。先核原话及证据身份；完整角色和用户入口要求继续适用。投影不授予执行、发布、换绑或已交付状态。';
}

/** Give bounded re-review advice, never a forged independent-review verdict. */
function reviewDelta(current, previous) {
  for (const object of [current, previous]) {
    if (!object || !/^[a-f0-9]{64}$/.test(object.candidateHash) || !/^[a-f0-9]{64}$/.test(object.scopeHash) ||
        !/^[a-f0-9]{64}$/.test(object.contractHash) || !/^R[1-4]$/.test(object.grade) ||
        !Array.isArray(object.consumers) || object.consumers.some(c => typeof c !== 'string' || !c) || !Array.isArray(object.changedPaths) ||
        object.changedPaths.some(p => typeof p !== 'string' || path.isAbsolute(p) || p.split(/[\\/]/).includes('..'))) {
      throw new Error('invalid candidate/scope/grade/path evidence');
    }
  }
  const same = current.candidateHash === previous.candidateHash && current.scopeHash === previous.scopeHash &&
    stable([...current.consumers].sort()) === stable([...previous.consumers].sort()) &&
    current.contractHash === previous.contractHash && Number(previous.grade.slice(1)) >= Number(current.grade.slice(1));
  const receipt = previous.receipt;
  const hasReceipt = receipt && typeof receipt.path === 'string' && /^[a-f0-9]{64}$/.test(receipt.sha256);
  let verifiedReceipt = false;
  if (hasReceipt && previous.status === 'passed') {
    try {
      const source = readBounded(path.dirname(receipt.path), path.basename(receipt.path));
      const actual = JSON.parse(source.text);
      verifiedReceipt = source.sha256 === receipt.sha256 && actual.decision === 'passed' &&
        actual.candidateHash === previous.candidateHash && actual.scopeHash === previous.scopeHash &&
        actual.grade === previous.grade && actual.contractHash === previous.contractHash &&
        Array.isArray(actual.consumers) && actual.consumers.every(c => typeof c === 'string' && c) &&
        stable([...actual.consumers].sort()) === stable([...previous.consumers].sort());
    }
    catch { /* Missing, unstructured, or oversized evidence cannot prove review identity. */ }
  }
  return { canReferencePriorReview: !!(same && verifiedReceipt), requiresReview: !(same && verifiedReceipt),
    reason: !same ? 'candidate/scope/consumer/contract/grade changed' : verifiedReceipt ? 'same identity and sufficient verified prior grade' : 'prior receipt missing or unverified',
    changedPaths: [...new Set(current.changedPaths)], status: 'advice-only' };
}

/** Preserve raw results outside this summary; report real byte units and unknown token fields. */
function summarizeResult(raw) {
  const serialized = JSON.stringify(raw);
  if (serialized === undefined) throw new Error('serializable tool result required');
  const structured = raw?.structuredContent;
  const text = raw?.content?.find(item => item.type === 'text')?.text;
  let duplicate = false;
  if (typeof text === 'string' && structured) {
    try { duplicate = stable(JSON.parse(text)) === stable(structured); } catch { /* Non-JSON text is not a duplicate claim. */ }
  }
  const value = structured && typeof structured === 'object' ? structured : raw;
  const scalar = key => typeof value?.[key] === 'string' ? value[key].slice(0, 160) : null;
  return { status: scalar('status'), id: scalar('id') || scalar('page_id'), isError: raw?.isError === true,
    rawBytes: Buffer.byteLength(serialized), duplicateTextAndStructured: duplicate,
    delivery: 'unverified; inspect actual operation receipt and read back content',
    tokenInput: null, tokenCachedInput: null, tokenOutput: null, tokenReasoning: null,
    missingReason: 'No per-turn usage; serialized UTF-8 bytes are not tokens.' };
}

module.exports = { derive, exportPacket, loadPacket, context, reviewDelta, summarizeResult, readBounded };
