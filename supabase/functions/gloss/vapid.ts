// Proves to Apple, Google and Mozilla that a reminder comes from this server.
// The reminder itself is empty (sw.js holds the words), so nothing about your library is sent.

const ALGORITHM = { name: 'ECDSA', namedCurve: 'P-256' };
const HALF_A_DAY = 12 * 60 * 60;

export interface PushKeys {
  public_key: string;
  private_key: JsonWebKey;
}

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
const encode = (value: unknown) => toBase64Url(new TextEncoder().encode(JSON.stringify(value)));

export async function createKeys(): Promise<PushKeys> {
  const pair = await crypto.subtle.generateKey(ALGORITHM, true, ['sign', 'verify']);
  const publicBytes = await crypto.subtle.exportKey('raw', pair.publicKey);
  return {
    public_key: toBase64Url(new Uint8Array(publicBytes)),
    private_key: await crypto.subtle.exportKey('jwk', pair.privateKey),
  };
}

export async function authorization(endpoint: string, contact: string, keys: PushKeys) {
  const claims = {
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + HALF_A_DAY,
    sub: contact,
  };
  const content = `${encode({ typ: 'JWT', alg: 'ES256' })}.${encode(claims)}`;
  const key = await crypto.subtle.importKey('jwk', keys.private_key, ALGORITHM, false, ['sign']);
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    new TextEncoder().encode(content),
  );
  return `vapid t=${content}.${toBase64Url(new Uint8Array(signature))}, k=${keys.public_key}`;
}
