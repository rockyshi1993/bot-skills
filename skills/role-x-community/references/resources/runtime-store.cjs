// Local-disk JSON transactions. A live writer is never displaced by a timeout.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const MAX_BYTES = 16 * 1024 * 1024;
function readJson(file, fallback) {
  if (!fs.existsSync(file)) return fallback;
  if (fs.statSync(file).size > MAX_BYTES) throw new Error('STATE_TOO_LARGE');
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}
function atomicJson(file, value) {
  const body = JSON.stringify(value, null, 2) + '\n';
  if (Buffer.byteLength(body) > MAX_BYTES) throw new Error('STATE_TOO_LARGE');
  const temp = file + '.' + crypto.randomUUID() + '.tmp';
  const fd = fs.openSync(temp, 'wx');
  try { fs.writeFileSync(fd, body); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  fs.renameSync(temp, file);
}
function alive(pid) {
  try { process.kill(pid, 0); return true; } catch (e) { return e.code !== 'ESRCH'; }
}
function transact(root, fn) {
  root = fs.realpathSync(root);
  if (/[\\/]skills([\\/]|$)|[\\/]plugins[\\/]cache([\\/]|$)/i.test(root)) throw new Error('SHARED_PACKAGE_CANNOT_OWN_RUNTIME_STATE');
  const dir = path.join(root, 'data');
  fs.mkdirSync(dir, { recursive: true });
  if (fs.realpathSync(dir) !== dir || (fs.existsSync(path.join(dir, 'runtime-v2.json'))
    && fs.lstatSync(path.join(dir, 'runtime-v2.json')).isSymbolicLink())) throw new Error('RUNTIME_STATE_REDIRECTION_REFUSED');
  const lock = path.join(dir, 'runtime-v2.lock');
  const token = crypto.randomUUID();
  let fd;
  for (let n = 0; n < 3; n++) {
    try { fd = fs.openSync(lock, 'wx'); break; }
    catch (e) {
      // Windows may report a delete-pending lock name as EPERM instead of EEXIST.
      if (e.code === 'EPERM' || e.code === 'EACCES') throw new Error('WRITER_BUSY_RETRY: ' + e.code);
      if (e.code !== 'EEXIST') throw e;
      let owner;
      try { owner = readJson(lock); } catch { throw new Error('LOCK_INCOMPLETE_RETRY'); }
      if (!owner || !Number.isInteger(owner.pid) || alive(owner.pid)) throw new Error('WRITER_BUSY');
      // Only one process may reap this exact dead owner. Preserve the marker,
      // preventing two stale readers from renaming a newly acquired live lock.
      const reaper = lock + '.reap-' + owner.token;
      try { fs.writeFileSync(reaper, JSON.stringify({ pid: process.pid, owner: owner.token }), { flag: 'wx' }); }
      catch (error) { if (error.code === 'EEXIST') throw new Error('REAPER_BUSY_RETRY_OR_RECONCILE'); throw error; }
      // Recheck the exact dead owner; preserve its lock as crash evidence.
      if (readJson(lock).token !== owner.token) throw new Error('LOCK_CHANGED_RETRY');
      try { fs.renameSync(lock, lock + '.dead-' + token); }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
  }
  if (fd === undefined) throw new Error('WRITER_BUSY');
  try {
    fs.writeFileSync(fd, JSON.stringify({ pid: process.pid, token })); fs.fsyncSync(fd);
    const file = path.join(dir, 'runtime-v2.json');
    const state = readJson(file, null);
    const result = fn(state);
    if (!result || !result.state || result.state.schemaVersion !== 2) throw new Error('INVALID_STATE_COMMIT');
    if (result.unchanged === true) return result.value;
    result.state.revision = (state?.revision || 0) + 1;
    atomicJson(file, result.state);
    return result.value;
  } finally {
    fs.closeSync(fd);
    if (readJson(lock, {})?.token === token) fs.unlinkSync(lock);
  }
}
module.exports = { readJson, atomicJson, transact };
