import type { PlaygroundSharePayload } from '../playground/types';

function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64url: string): Uint8Array<ArrayBuffer> {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const bin = atob(padded + '='.repeat(padLen));
  const buffer = new ArrayBuffer(bin.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

async function pipeStream(
  bytes: Uint8Array<ArrayBuffer>,
  transform: CompressionStream | DecompressionStream,
): Promise<Uint8Array> {
  // Read while writing: waiting for the write first can hang, because nothing drains the stream.
  const writer = transform.writable.getWriter();
  const [buffer] = await Promise.all([
    new Response(transform.readable).arrayBuffer(),
    writer.write(bytes),
    writer.close(),
  ]);
  return new Uint8Array(buffer);
}

function parsePayload(json: string): PlaygroundSharePayload | null {
  const parsed: unknown = JSON.parse(json);
  if (typeof parsed !== 'object' || parsed === null) return null;
  const obj = parsed as Record<string, unknown>;
  if (typeof obj.schema !== 'string' || typeof obj.input !== 'string') return null;
  return parsed as PlaygroundSharePayload;
}

/**
 * Encodes playground state into a compressed `#z=` URL hash using native
 * `CompressionStream('deflate-raw')`, falling back to `#s=` when unavailable.
 */
export async function encodePlaygroundState(payload: PlaygroundSharePayload): Promise<string> {
  const json = JSON.stringify(payload);
  const encoded = new TextEncoder().encode(json);

  if (typeof CompressionStream !== 'undefined') {
    try {
      const compressed = await pipeStream(encoded, new CompressionStream('deflate-raw'));
      return `#z=${bytesToBase64Url(compressed)}`;
    } catch {
      // fall through to uncompressed base64url
    }
  }
  return `#s=${bytesToBase64Url(encoded)}`;
}

/** Synchronous decoder for legacy uncompressed `#s=` links. */
export function decodeLegacyPlaygroundState(hash: string): PlaygroundSharePayload | null {
  if (!hash.startsWith('#s=')) return null;
  try {
    const encoded = hash.slice(3);
    if (!encoded) return null;
    const bytes = base64UrlToBytes(encoded);
    return parsePayload(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

/** Decodes both compressed `#z=` and legacy uncompressed `#s=` share links. */
export async function decodePlaygroundState(hash: string): Promise<PlaygroundSharePayload | null> {
  if (hash.startsWith('#s=')) {
    return decodeLegacyPlaygroundState(hash);
  }
  if (!hash.startsWith('#z=') || typeof DecompressionStream === 'undefined') {
    return null;
  }
  try {
    const encoded = hash.slice(3);
    if (!encoded) return null;
    const bytes = base64UrlToBytes(encoded);
    const decompressed = await pipeStream(bytes, new DecompressionStream('deflate-raw'));
    return parsePayload(new TextDecoder().decode(decompressed));
  } catch {
    return null;
  }
}
