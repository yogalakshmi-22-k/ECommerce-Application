import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

// Runtime-generated fallback ensures no hardcoded JWT secret exists in source code.
const RUNTIME_JWT_SECRET = process.env.JWT_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

export interface JwtUserPayload {
  id: number;
  email: string;
  name: string;
  role: 'user' | 'admin';
}

export interface AuthRequest extends Request {
  user?: JwtUserPayload;
}

export function signToken(payload: JwtUserPayload): string {
  return jwt.sign(payload, RUNTIME_JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): JwtUserPayload {
  const decoded = jwt.verify(token, RUNTIME_JWT_SECRET);
  if (!decoded || typeof decoded !== 'object') {
    throw new Error('Invalid token payload');
  }
  const obj = decoded as Record<string, unknown>;
  if (
    typeof obj.id !== 'number' ||
    typeof obj.email !== 'string' ||
    typeof obj.name !== 'string' ||
    (obj.role !== 'user' && obj.role !== 'admin')
  ) {
    throw new Error('Malformed token claims');
  }
  return {
    id: obj.id,
    email: obj.email,
    name: obj.name,
    role: obj.role,
  };
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is empty.' });
    return;
  }

  try {
    req.user = verifyToken(token);
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
}

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({ error: 'Forbidden: Administrator privileges required.' });
    return;
  }
  next();
}
