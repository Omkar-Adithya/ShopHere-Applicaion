import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../config/db.js';
import { repository, type UserRecord } from '../services/repository.js';

export interface AuthPayload {
  userId: string;
  role: 'customer' | 'admin';
}

export interface AuthenticatedRequest extends Request {
  user?: UserRecord;
  authSource?: 'bearer' | 'cookie';
}

export const SESSION_COOKIE_NAME = 'shophere_session';

export function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });
}

export function verifyToken(token: string): AuthPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as AuthPayload;
    if (!decoded?.userId) return null;
    return decoded;
  } catch {
    return null;
  }
}

function parseCookieHeader(header: string | undefined): Record<string, string> {
  if (!header) return {};
  const cookies: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    cookies[key] = val;
  }
  return cookies;
}

export function setAuthCookie(req: Request, res: Response, token: string): void {
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol;
  const isHttps = proto === 'https' || req.secure;

  if (isHttps) {
    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      partitioned: true,
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    } as Record<string, unknown>);
  } else {
    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });
  }
}

export function clearAuthCookie(req: Request, res: Response): void {
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol;
  const isHttps = proto === 'https' || req.secure;
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    path: '/',
  });
}

function extractRequestToken(req: Request): { token: string | null; source: 'bearer' | 'cookie' | null } {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return { token: bearer, source: 'bearer' };
  }
  const cookies = parseCookieHeader(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    return { token: cookieToken, source: 'cookie' };
  }
  return { token: null, source: null };
}

function isSameOriginMutation(req: Request): boolean {
  const xRequestedWith = req.headers['x-requested-with'];
  if (xRequestedWith === 'ShopHere') return true;

  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
  if (!origin || !host) return false;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

export async function extractOptionalAuthUser(req: Request): Promise<UserRecord | null> {
  const { token } = extractRequestToken(req);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload) return null;
  return repository.findUserById(payload.userId);
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const { token, source } = extractRequestToken(req);
  if (!token || !source) {
    res.status(401).json({ message: 'Authentication required. Please sign in.' });
    return;
  }

  // CSRF check for cookie-authenticated state-changing requests
  const mutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase());
  if (source === 'cookie' && mutating && !isSameOriginMutation(req)) {
    res.status(403).json({ message: 'Invalid request origin for session cookie.' });
    return;
  }

  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ message: 'Session expired or invalid. Please sign in again.' });
    return;
  }

  const user = await repository.findUserById(payload.userId);
  if (!user) {
    res.status(401).json({ message: 'Account not found. Please sign in again.' });
    return;
  }

  req.user = user;
  req.authSource = source;
  next();
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication required.' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({ message: 'Administrator access required.' });
    return;
  }
  next();
}

export function constantTimeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
