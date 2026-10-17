import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';

const STATE_TTL_MS = 10 * 60 * 1000;

/** Chiffre un jeton. Le résultat n'est pas le secret en clair. */
export function sealToken(plain: string, key: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, data]).toString('base64url');
}

/** Déchiffre un jeton posé par `sealToken`. Échoue si la clé ou le message a changé. */
export function openToken(sealed: string, key: Buffer): string {
  const raw = Buffer.from(sealed, 'base64url');
  const iv = raw.subarray(0, 12);
  const tag = raw.subarray(12, 28);
  const data = raw.subarray(28);
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString(
    'utf8',
  );
}

/** Lie le retour Google à ce User, pendant dix minutes. */
export function signBoiteState(
  userId: string,
  key: Buffer,
  now = Date.now(),
): string {
  const exp = now + STATE_TTL_MS;
  const body = `${userId}.${exp}`;
  const mac = createHmac('sha256', key).update(body).digest('base64url');
  return Buffer.from(`${body}.${mac}`).toString('base64url');
}

/** `null` si la signature, l'échéance ou l'identité ne collent pas. */
export function readBoiteState(
  state: string,
  key: Buffer,
  now = Date.now(),
): string | null {
  let decoded: string;
  try {
    decoded = Buffer.from(state, 'base64url').toString('utf8');
  } catch {
    return null;
  }
  const parts = decoded.split('.');
  if (parts.length !== 3) return null;
  const [userId, expRaw, mac] = parts;
  if (!userId || !expRaw || !mac) return null;
  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp < now) return null;
  const expected = createHmac('sha256', key)
    .update(`${userId}.${expRaw}`)
    .digest('base64url');
  const left = Buffer.from(mac);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) {
    return null;
  }
  return userId;
}
