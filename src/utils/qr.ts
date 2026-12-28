import type { MemberProfile, QrPassPayload, QrVerificationResult } from '../types/kora.ts';

/**
 * Deterministic demo signature (FNV-1a double-mix).
 * NOTE: In production, replace with server-side HMAC-SHA256 inside a Supabase Edge Function
 * or Cloudflare Worker secret so signing keys are never shipped to clients.
 */
const DEMO_SIGNING_DOMAIN = 'kora-sbr-demo-v1';

export function computeDemoSignature(canonical: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const input = `${DEMO_SIGNING_DOMAIN}|${canonical}`;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + ((h1 >>> 0) % 251);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `${part1}${part2}`;
}

function canonicalPayloadString(payload: Omit<QrPassPayload, 'sig'>): string {
  return `${payload.v}|${payload.tenant}|${payload.memberId}|${payload.memberCode}|${payload.nonce}|${payload.issuedAt}|${payload.expiresAt}`;
}

export function createNonce(nowMs: number, memberId: string, counter: number = 0): string {
  const raw = `${memberId}-${nowMs}-${counter}`;
  return `n_${computeDemoSignature(raw).slice(0, 10)}`;
}

export function buildMemberQrPayload(params: {
  tenantSlug: string;
  member: MemberProfile;
  nowMs?: number;
  ttlSeconds?: number;
  nonceCounter?: number;
}): QrPassPayload {
  const nowMs = params.nowMs ?? Date.now();
  const ttlSeconds = Math.max(15, params.ttlSeconds ?? 60);
  const nonce = createNonce(nowMs, params.member.id, params.nonceCounter ?? 0);
  const unsigned: Omit<QrPassPayload, 'sig'> = {
    v: 1,
    tenant: params.tenantSlug,
    memberId: params.member.id,
    memberCode: params.member.memberCode,
    nonce,
    issuedAt: nowMs,
    expiresAt: nowMs + ttlSeconds * 1000,
  };
  return {
    ...unsigned,
    sig: computeDemoSignature(canonicalPayloadString(unsigned)),
  };
}

export function serializeQrPayload(payload: QrPassPayload): string {
  return JSON.stringify(payload);
}

export function verifyQrPayload(
  rawJson: string,
  options: {
    expectedTenant: string;
    consumedNonces: readonly string[];
    nowMs?: number;
  }
): QrVerificationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { valid: false, reason: 'malformed', payload: null };
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return { valid: false, reason: 'malformed', payload: null };
  }

  const p = parsed as Partial<QrPassPayload>;
  if (
    p.v !== 1 ||
    typeof p.tenant !== 'string' ||
    typeof p.memberId !== 'string' ||
    typeof p.memberCode !== 'string' ||
    typeof p.nonce !== 'string' ||
    typeof p.issuedAt !== 'number' ||
    typeof p.expiresAt !== 'number' ||
    typeof p.sig !== 'string'
  ) {
    return { valid: false, reason: 'malformed', payload: null };
  }

  const payload = p as QrPassPayload;

  if (payload.tenant !== options.expectedTenant) {
    return { valid: false, reason: 'wrong-tenant', payload };
  }

  const expectedSig = computeDemoSignature(
    canonicalPayloadString({
      v: payload.v,
      tenant: payload.tenant,
      memberId: payload.memberId,
      memberCode: payload.memberCode,
      nonce: payload.nonce,
      issuedAt: payload.issuedAt,
      expiresAt: payload.expiresAt,
    })
  );

  if (payload.sig !== expectedSig) {
    return { valid: false, reason: 'invalid-signature', payload };
  }

  const nowMs = options.nowMs ?? Date.now();
  if (nowMs > payload.expiresAt) {
    return { valid: false, reason: 'expired', payload };
  }

  if (options.consumedNonces.includes(payload.nonce)) {
    return { valid: false, reason: 'replay-detected', payload };
  }

  return { valid: true, reason: 'ok', payload };
}
