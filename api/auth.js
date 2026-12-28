import { toNodeHandler } from 'better-auth/node';
import { getAuth } from '../lib/auth.js';

const allowed = new Map([
  ['/sign-in/social', 'POST'], ['/callback/vercel', 'GET'], ['/get-session', 'GET'],
  ['/sign-out', 'POST'], ['/error', 'GET'], ['/ok', 'GET'],
]);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const url = new URL(req.url, 'https://local.invalid');
  const path = url.pathname.startsWith('/api/auth/') ? url.pathname.slice('/api/auth'.length) : `/${url.searchParams.get('path') ?? ''}`;
  if (allowed.get(path) !== req.method) return res.status(404).json({ error: 'Not found.' });
  url.pathname = `/api/auth${path}`;
  url.searchParams.delete('path');
  req.url = url.pathname + url.search;
  try {
    return await toNodeHandler(getAuth())(req, res);
  } catch (error) {
    console.error('Authentication request failed:', error.status ?? error.name);
    return res.status(error.status ?? 500).json({ error: error.status === 503 ? error.message : 'Sign-in could not be completed.' });
  }
}
