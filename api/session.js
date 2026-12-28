import { fromNodeHeaders } from 'better-auth/node';
import { authReady, getAuth, isAdmin } from '../lib/auth.js';
import { storageReady } from '../lib/build-store.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });
  if (!authReady()) return res.json({ admin: false, configured: false, storage: storageReady() });
  try {
    const session = await getAuth().api.getSession({ headers: fromNodeHeaders(req.headers) });
    return res.json({ admin: isAdmin(session), configured: true, storage: storageReady() });
  } catch {
    return res.status(503).json({ error: 'Sign-in is temporarily unavailable.' });
  }
}
