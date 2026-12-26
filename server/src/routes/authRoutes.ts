import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { authenticateUser, registerStudentUser, verifyToken } from '../services/authService.js';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(4, 'Password must be at least 4 characters.'),
});

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(60),
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(100),
});

function extractBearerToken(authHeader?: string): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token || null;
}

export function createAuthRoutes(): Router {
  const router = Router();

  router.get('/demo-info', (_req, res) => {
    res.json({
      evaluatorEmail: env.EVALUATOR_EMAIL,
      note: 'Dedicated test account for hackathon marking only. Never enter personal passwords.',
    });
  });

  router.post('/login', (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        issues: parsed.error.issues,
      });
      return;
    }

    const result = authenticateUser(parsed.data.email, parsed.data.password);
    if (!result) {
      res.status(401).json({
        error: 'Invalid email or password.',
      });
      return;
    }

    res.json({
      token: result.token,
      user: result.user,
    });
  });

  router.post('/register', (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        issues: parsed.error.issues,
      });
      return;
    }

    const result = registerStudentUser(parsed.data.name, parsed.data.email, parsed.data.password);
    if (!result.ok) {
      res.status(409).json({ error: result.error });
      return;
    }

    res.status(201).json({
      token: result.token,
      user: result.user,
    });
  });

  router.get('/me', (req, res) => {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const user = verifyToken(token);
    if (!user) {
      res.status(401).json({ error: 'Session expired or invalid token.' });
      return;
    }
    res.json({ user });
  });

  router.post('/logout', (_req, res) => {
    res.json({ ok: true });
  });

  return router;
}
