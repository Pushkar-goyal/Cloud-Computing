import crypto from 'node:crypto';
import { env } from '../config/env.js';

export type UserRole = 'evaluator' | 'student';

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

interface StoredUser extends PublicUser {
  passwordHash: string;
  salt: string;
}

interface TokenPayload extends PublicUser {
  iat: number;
  exp: number;
}

const TOKEN_TTL_SECONDS = 60 * 60 * 24; // 24 hours

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 32).toString('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url');
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function signSegment(segment: string): string {
  return crypto.createHmac('sha256', env.AUTH_SECRET).update(segment).digest('base64url');
}

const usersByEmail = new Map<string, StoredUser>();

function ensureEvaluatorAccount(): StoredUser {
  const email = env.EVALUATOR_EMAIL.toLowerCase();
  const existing = usersByEmail.get(email);
  if (existing && safeEqualHex(existing.passwordHash, hashPassword(env.EVALUATOR_PASSWORD, existing.salt))) {
    return existing;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const evaluator: StoredUser = {
    id: 'eval-abes-2026',
    email,
    name: env.EVALUATOR_NAME,
    role: 'evaluator',
    salt,
    passwordHash: hashPassword(env.EVALUATOR_PASSWORD, salt),
  };
  usersByEmail.set(email, evaluator);
  return evaluator;
}

ensureEvaluatorAccount();

function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };
}

export function issueToken(user: PublicUser): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: TokenPayload = {
    ...user,
    iat: now,
    exp: now + TOKEN_TTL_SECONDS,
  };
  const headerB64 = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  const sig = signSegment(`${headerB64}.${payloadB64}`);
  return `${headerB64}.${payloadB64}.${sig}`;
}

export function verifyToken(token: string): PublicUser | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sig] = parts;
  const expectedSig = signSegment(`${headerB64}.${payloadB64}`);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(base64UrlDecode(payloadB64)) as Partial<TokenPayload>;
    if (
      typeof payload.id !== 'string' ||
      typeof payload.email !== 'string' ||
      typeof payload.name !== 'string' ||
      (payload.role !== 'evaluator' && payload.role !== 'student') ||
      typeof payload.exp !== 'number'
    ) {
      return null;
    }
    if (payload.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }
    return {
      id: payload.id,
      email: payload.email,
      name: payload.name,
      role: payload.role,
    };
  } catch {
    return null;
  }
}

export function authenticateUser(emailInput: string, password: string): { token: string; user: PublicUser } | null {
  ensureEvaluatorAccount();
  const email = emailInput.trim().toLowerCase();
  const user = usersByEmail.get(email);
  if (!user) return null;
  const candidateHash = hashPassword(password, user.salt);
  if (!safeEqualHex(user.passwordHash, candidateHash)) return null;
  const pub = toPublicUser(user);
  return { token: issueToken(pub), user: pub };
}

export function registerStudentUser(
  name: string,
  emailInput: string,
  password: string
): { ok: true; token: string; user: PublicUser } | { ok: false; error: string } {
  ensureEvaluatorAccount();
  const email = emailInput.trim().toLowerCase();
  if (usersByEmail.has(email)) {
    return { ok: false, error: 'An account with this email already exists.' };
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const user: StoredUser = {
    id: `stu-${crypto.randomUUID().slice(0, 8)}`,
    email,
    name: name.trim(),
    role: 'student',
    salt,
    passwordHash: hashPassword(password, salt),
  };
  usersByEmail.set(email, user);
  const pub = toPublicUser(user);
  return { ok: true, token: issueToken(pub), user: pub };
}
