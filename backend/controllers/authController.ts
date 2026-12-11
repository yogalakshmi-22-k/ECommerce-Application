import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { execute, query, withTransaction } from '../config/db.ts';
import { signToken, type AuthRequest } from '../middleware/auth.ts';
import { isNonEmptyString, isValidEmail } from '../utils/validation.ts';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password: string;
  role: 'user' | 'admin';
  created_at: string;
}

function timingSafeCompare(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export async function register(req: Request, res: Response): Promise<void> {
  try {
    const { name, email, password } = req.body as Record<string, unknown>;

    if (!isNonEmptyString(name, 120)) {
      res.status(400).json({ error: 'Please provide a valid full name (1–120 characters).' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await query<{ id: number }>(
      'SELECT id FROM users WHERE email = ?',
      [normalizedEmail]
    );
    if (existing.length > 0) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const result = await execute(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name.trim(), normalizedEmail, hashedPassword, 'user']
    );

    const userPayload = {
      id: result.insertId,
      name: name.trim(),
      email: normalizedEmail,
      role: 'user' as const,
    };

    const token = signToken(userPayload);
    res.status(201).json({
      token,
      user: userPayload,
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Failed to create account. Please try again.' });
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body as Record<string, unknown>;

    if (!isValidEmail(email) || typeof password !== 'string' || password.length === 0) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const rows = await query<UserRow>(
      'SELECT id, name, email, password, role, created_at FROM users WHERE email = ?',
      [normalizedEmail]
    );

    if (rows.length === 0) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const userPayload = {
      id: Number(user.id),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    const token = signToken(userPayload);
    res.json({
      token,
      user: {
        ...userPayload,
        created_at: user.created_at,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Authentication failed. Please try again.' });
  }
}

export async function getProfile(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const rows = await query<Omit<UserRow, 'password'>>(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (rows.length === 0) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }

    res.json({ user: rows[0] });
  } catch (err) {
    console.error('Profile error:', err);
    res.status(500).json({ error: 'Failed to load profile.' });
  }
}

export async function getAdminBootstrapStatus(_req: Request, res: Response): Promise<void> {
  try {
    const admins = await query<{ cnt: number }>(
      "SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin'"
    );
    const hasAdmin = Number(admins[0]?.cnt || 0) > 0;
    const passcodeConfigured = Boolean(
      process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim() !== ''
    );
    res.json({ hasAdmin, passcodeConfigured });
  } catch (err) {
    console.error('Bootstrap status error:', err);
    res.status(500).json({ error: 'Failed to check admin setup status.' });
  }
}

export async function bootstrapAdmin(req: Request, res: Response): Promise<void> {
  try {
    const { name, email, password, passcode } = req.body as Record<string, unknown>;
    const configuredPasscode = process.env.ADMIN_PASSCODE?.trim() || '';

    if (!isNonEmptyString(name, 120)) {
      res.status(400).json({ error: 'Please provide a valid admin name.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Admin password must be between 8 and 128 characters.' });
      return;
    }

    if (configuredPasscode) {
      if (typeof passcode !== 'string' || !timingSafeCompare(passcode, configuredPasscode)) {
        res.status(403).json({ error: 'Invalid admin setup passcode.' });
        return;
      }
    }

    const normalizedEmail = email.trim().toLowerCase();
    const hashedPassword = await bcrypt.hash(password, 12);

    const adminUser = await withTransaction(async (tx) => {
      if (!configuredPasscode) {
        const admins = await tx.query<{ cnt: number }>(
          "SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin'"
        );
        if (Number(admins[0]?.cnt || 0) > 0) {
          throw new Error('ADMIN_ALREADY_CLAIMED');
        }
      }

      const existing = await tx.query<{ id: number }>(
        'SELECT id FROM users WHERE email = ?',
        [normalizedEmail]
      );

      if (existing.length > 0) {
        await tx.execute(
          'UPDATE users SET name = ?, password = ?, role = ? WHERE id = ?',
          [name.trim(), hashedPassword, 'admin', existing[0].id]
        );
        return {
          id: Number(existing[0].id),
          name: name.trim(),
          email: normalizedEmail,
          role: 'admin' as const,
        };
      }

      const resInsert = await tx.execute(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        [name.trim(), normalizedEmail, hashedPassword, 'admin']
      );
      return {
        id: resInsert.insertId,
        name: name.trim(),
        email: normalizedEmail,
        role: 'admin' as const,
      };
    });

    const token = signToken(adminUser);
    res.status(201).json({ token, user: adminUser });
  } catch (err) {
    if (err instanceof Error && err.message === 'ADMIN_ALREADY_CLAIMED') {
      res.status(403).json({
        error: 'An administrator account already exists. Please sign in with your admin credentials.',
      });
      return;
    }
    console.error('Bootstrap admin error:', err);
    res.status(500).json({ error: 'Failed to configure administrator account.' });
  }
}
