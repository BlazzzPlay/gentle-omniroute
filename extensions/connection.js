import { createHash } from 'node:crypto';

const local = 'http://localhost:20128/v1';

export function connection(value = local) {
  const url = new URL(value);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (!(url.protocol === 'https:' || (loopback && url.protocol === 'http:')) ||
      url.username || url.password || url.href.includes('?') || url.href.includes('#')) {
    throw new Error('Use HTTPS or loopback HTTP without credentials, query or fragment.');
  }
  const base = url.href.replace(/\/+$/, '');
  const scope = createHash('sha256').update(base).digest('hex');
  return { url: base, provider: base === local ? 'omniroute' : `omniroute-${scope}` };
}
