import { getAgentDir } from '@earendil-works/pi-coding-agent';
import { readSync, lstatSync, fstatSync, openSync, writeFileSync, closeSync, renameSync, unlinkSync, constants as F } from 'node:fs';
import { join, dirname, basename, resolve } from 'node:path';
import { randomBytes } from 'node:crypto';

const HOME = resolve(getAgentDir());
const LIMIT = 1024 * 1024;
const same = (a,b) => a.dev === b.dev && a.ino === b.ino;
const privateFile = s => s.isFile() && s.uid === process.getuid() &&
  (s.mode & 0o777) === 0o600 && s.nlink === 1 && s.size <= LIMIT;

// Linux descriptor-anchored traversal: every component is opened relative to
// the previous directory fd, never through an unchecked pathname ancestor.
function cacheParent(path) {
  if (resolve(path) !== path) throw new Error('invalid-cache-path');
  const held = [];
  try {
    let fd = openSync('/',F.O_RDONLY | F.O_DIRECTORY | F.O_NOFOLLOW);
    held.push(fd);
    let current = '/';
    for (const part of dirname(path).split('/').filter(Boolean)) {
      const anchor = `/proc/self/fd/${fd}/${part}`;
      const before = lstatSync(anchor);
      const next = openSync(anchor,F.O_RDONLY | F.O_DIRECTORY | F.O_NOFOLLOW);
      held.push(next);
      const stat = fstatSync(next);
      if (!same(before,stat) || !stat.isDirectory() ||
          ![0,process.getuid()].includes(stat.uid) || (stat.mode & 0o002) ||
          ((stat.mode & 0o020) && !(stat.uid === process.getuid() &&
            stat.gid === process.getgid() &&
            dirname(HOME) === join(current,part))))
        throw new Error('unsafe-cache-parent');
      fd = next; current = join(current,part);
    }
    const parent = fstatSync(fd);
    if (parent.uid !== process.getuid() || (parent.mode & 0o777) !== 0o700)
      throw new Error('unsafe-cache-parent');
    const check = () => {
      // Recheck absolute identities before/after IO. This is not a lock against
      // a malicious same-UID process renaming an ancestor immediately afterward.
      let current = '/';
      for (let i=1;i<held.length;i++) {
        current = join(current,dirname(path).split('/').filter(Boolean)[i-1]);
        const stat = lstatSync(current);
        if (stat.isSymbolicLink() || !same(stat,fstatSync(held[i])))
          throw new Error('changed-cache-parent');
      }
    };
    check();
    return {leaf:`/proc/self/fd/${fd}/${basename(path)}`,check,
      close:()=>held.reverse().forEach(closeSync)};
  } catch (error) { held.reverse().forEach(closeSync); throw error; }
}

export function readCache(path) {
  let parent, fd;
  try {
    parent = cacheParent(path);
    const before = lstatSync(parent.leaf);
    if (!privateFile(before)) return;
    fd = openSync(parent.leaf,F.O_RDONLY | F.O_NOFOLLOW | F.O_NONBLOCK);
    const stat = fstatSync(fd);
    if (!privateFile(stat) || !same(before,stat)) return;
    const buffer = Buffer.alloc(LIMIT+1);
    let size = 0, count;
    while (size < buffer.length && (count = readSync(fd,buffer,size,buffer.length-size,null))) size += count;
    if (size > LIMIT) return;
    const data = buffer.subarray(0,size).toString('utf8');
    const after = fstatSync(fd);
    parent.check();
    if (data.length > LIMIT || !same(after,lstatSync(parent.leaf)) ||
        !privateFile(after) || stat.size !== after.size || stat.mtimeMs !== after.mtimeMs ||
        stat.ctimeMs !== after.ctimeMs) return;
    return JSON.parse(data);
  } catch { return; }
  finally { if (fd !== undefined) closeSync(fd); parent?.close(); }
}

export function saveCache(path, entry) {
  const data = JSON.stringify(entry);
  if (Buffer.byteLength(data) > LIMIT) throw Error('cache-too-large');
  let parent, fd, temp, owned;
  try {
    parent = cacheParent(path);
    const target = () => {
      try {
        const stat = lstatSync(parent.leaf);
        if (!privateFile(stat)) throw new Error('unsafe-cache-target');
        return stat;
      } catch (e) { if (e.code === 'ENOENT') return; throw e; }
    };
    const before = target();
    temp = `${parent.leaf}.${process.pid}.${randomBytes(8).toString('hex')}.tmp`;
    fd = openSync(temp,F.O_WRONLY | F.O_CREAT | F.O_EXCL | F.O_NOFOLLOW,0o600);
    owned = fstatSync(fd);
    writeFileSync(fd,data);
    if (!privateFile(fstatSync(fd)) || !same(owned,lstatSync(temp))) throw new Error('changed-cache-temp');
    parent.check();
    const after = target();
    if (!!before !== !!after || (before && !same(before,after))) throw new Error('changed-cache-target');
    renameSync(temp,parent.leaf); temp = undefined;
    parent.check();
  } finally {
    if (fd !== undefined) closeSync(fd);
    if (temp && owned) {
      try { if (same(owned,lstatSync(temp))) unlinkSync(temp); } catch {}
    }
    parent?.close();
  }
}
