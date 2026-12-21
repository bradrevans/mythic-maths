const ENVELOPE_V1_PREFIX = 'mm:enc:v1:';
const ENVELOPE_V2_PREFIX = 'mm:enc:v2:';
const SALT_KEY = 'mythic_maths_device_salt_v1';

// App-level key material combined with per-browser device salt.
const APP_SECRET_PARTS = ['mythic', 'maths', 'sanctuary', '2026', 'guard'];

function getAppSecret(): string {
  return APP_SECRET_PARTS.join(':');
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function randomBytes(length: number): Uint8Array {
  const out = new Uint8Array(length);
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(out);
    return out;
  }
  for (let i = 0; i < length; i++) {
    out[i] = Math.floor(Math.random() * 256);
  }
  return out;
}

function getOrCreateDeviceSalt(storage: Storage): string {
  let salt = storage.getItem(SALT_KEY);
  if (!salt) {
    salt = bytesToBase64(randomBytes(16));
    storage.setItem(SALT_KEY, salt);
  }
  return salt;
}

function getSubtleCrypto(): SubtleCrypto | null {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle) {
    return globalThis.crypto.subtle;
  }
  return null;
}

async function deriveAesKey(subtle: SubtleCrypto, salt: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await subtle.importKey(
    'raw',
    enc.encode(getAppSecret()),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: enc.encode(salt),
      iterations: 10000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

// Pure-JS keyed stream + integrity tag fallback for non-HTTPS LAN origins
// where Web Crypto SubtleCrypto is unavailable.
function fnv1a32(bytes: Uint8Array, seed = 0x811c9dc5): number {
  let h = seed >>> 0;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function deriveStreamByte(keyBytes: Uint8Array, nonce: Uint8Array, index: number): number {
  let x = (0x9e3779b9 ^ index) >>> 0;
  x = Math.imul(x ^ keyBytes[index % keyBytes.length], 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ nonce[index % nonce.length], 0xc2b2ae35) >>> 0;
  x ^= x >>> 16;
  return x & 0xff;
}

function computeFallbackMac(keyBytes: Uint8Array, nonce: Uint8Array, cipher: Uint8Array): string {
  const combined = new Uint8Array(keyBytes.length + nonce.length + cipher.length);
  combined.set(keyBytes, 0);
  combined.set(nonce, keyBytes.length);
  combined.set(cipher, keyBytes.length + nonce.length);
  const h1 = fnv1a32(combined, 0x811c9dc5);
  const h2 = fnv1a32(combined, 0x9e3779b9);
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export function isEncryptedEnvelope(raw: string): boolean {
  return raw.startsWith(ENVELOPE_V1_PREFIX) || raw.startsWith(ENVELOPE_V2_PREFIX);
}

export async function encryptStorageText(plaintext: string, storage: Storage): Promise<string> {
  const salt = getOrCreateDeviceSalt(storage);
  const enc = new TextEncoder();
  const plainBytes = enc.encode(plaintext);
  const subtle = getSubtleCrypto();

  if (subtle) {
    try {
      const key = await deriveAesKey(subtle, salt);
      const iv = randomBytes(12);
      const ivCopy = new Uint8Array(iv);
      const plainCopy = new Uint8Array(plainBytes);
      const cipherBuf = await subtle.encrypt({ name: 'AES-GCM', iv: ivCopy }, key, plainCopy);
      return `${ENVELOPE_V1_PREFIX}${bytesToBase64(iv)}:${bytesToBase64(new Uint8Array(cipherBuf))}`;
    } catch {
      // Fall through to pure-JS cipher if subtle fails in restricted contexts
    }
  }

  const keyBytes = enc.encode(`${getAppSecret()}:${salt}`);
  const nonce = randomBytes(12);
  const cipher = new Uint8Array(plainBytes.length);
  for (let i = 0; i < plainBytes.length; i++) {
    cipher[i] = plainBytes[i] ^ deriveStreamByte(keyBytes, nonce, i);
  }
  const mac = computeFallbackMac(keyBytes, nonce, cipher);
  return `${ENVELOPE_V2_PREFIX}${bytesToBase64(nonce)}:${bytesToBase64(cipher)}:${mac}`;
}

export async function decryptStorageText(
  raw: string,
  storage: Storage
): Promise<{ text: string; wasPlaintext: boolean } | null> {
  if (!isEncryptedEnvelope(raw)) {
    return { text: raw, wasPlaintext: true };
  }

  const salt = storage.getItem(SALT_KEY);
  if (!salt) return null;

  const dec = new TextDecoder();
  const enc = new TextEncoder();

  if (raw.startsWith(ENVELOPE_V1_PREFIX)) {
    const subtle = getSubtleCrypto();
    if (!subtle) return null;
    try {
      const payload = raw.slice(ENVELOPE_V1_PREFIX.length);
      const sep = payload.indexOf(':');
      if (sep <= 0) return null;
      const iv = new Uint8Array(base64ToBytes(payload.slice(0, sep)));
      const cipher = new Uint8Array(base64ToBytes(payload.slice(sep + 1)));
      const key = await deriveAesKey(subtle, salt);
      const plainBuf = await subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
      return { text: dec.decode(plainBuf), wasPlaintext: false };
    } catch {
      return null;
    }
  }

  if (raw.startsWith(ENVELOPE_V2_PREFIX)) {
    try {
      const parts = raw.slice(ENVELOPE_V2_PREFIX.length).split(':');
      if (parts.length !== 3) return null;
      const nonce = base64ToBytes(parts[0]);
      const cipher = base64ToBytes(parts[1]);
      const mac = parts[2];
      const keyBytes = enc.encode(`${getAppSecret()}:${salt}`);
      if (computeFallbackMac(keyBytes, nonce, cipher) !== mac) {
        return null;
      }
      const plain = new Uint8Array(cipher.length);
      for (let i = 0; i < cipher.length; i++) {
        plain[i] = cipher[i] ^ deriveStreamByte(keyBytes, nonce, i);
      }
      return { text: dec.decode(plain), wasPlaintext: false };
    } catch {
      return null;
    }
  }

  return null;
}
