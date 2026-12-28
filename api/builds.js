import { randomUUID } from 'node:crypto';
import { requireAdmin, requireSameOrigin } from '../lib/auth.js';
import { readBuilds, writeBuilds } from '../lib/build-store.js';
import { HttpError, validateBuild } from '../lib/build-validation.js';

export function buildHandler({ read = readBuilds, write = writeBuilds, authorize = requireAdmin, sameOrigin = requireSameOrigin } = {}) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      if (req.method === 'GET') return res.json(await read());
      if (!['POST', 'PUT', 'DELETE'].includes(req.method)) {
        res.setHeader('Allow', 'GET, POST, PUT, DELETE');
        throw new HttpError(405, 'Method not allowed.');
      }
      sameOrigin(req);
      await authorize(req);
      const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? null);
      if (Buffer.byteLength(raw, 'utf8') > 30000) throw new HttpError(413, 'Build is too large.');
      let body;
      try { body = JSON.parse(raw); } catch { throw new HttpError(400, 'Invalid JSON.'); }
      if (!body || typeof body !== 'object') throw new HttpError(400, 'Invalid request.');
      const current = await read();
      if (typeof body.version !== 'string' || body.version !== current.version) throw new HttpError(409, 'Builds changed in another tab. Reload before saving again.');
      const builds = [...current.builds];
      let saved;
      if (req.method === 'POST') {
        const now = new Date().toISOString();
        saved = { ...validateBuild(body.build), id: randomUUID(), createdAt: now, updatedAt: now };
        builds.push(saved);
      } else {
        const index = builds.findIndex(build => build.id === body.id);
        if (index < 0) throw new HttpError(404, 'Custom build not found.');
        if (req.method === 'DELETE') builds.splice(index, 1);
        else {
          const valid = validateBuild(body.build);
          if (valid.character !== builds[index].character) throw new HttpError(400, 'A build cannot be moved to another character.');
          saved = { ...builds[index], ...valid, updatedAt: new Date().toISOString() };
          builds[index] = saved;
        }
      }
      const version = await write(builds, current.version);
      return res.status(req.method === 'POST' ? 201 : 200).json({ builds, version, savedId: saved?.id });
    } catch (error) {
      if (!error.status) console.error('Custom-build request failed:', error.name);
      return res.status(error.status ?? 503).json({ error: error.status ? error.message : 'Custom builds are temporarily unavailable. Please try again.' });
    }
  };
}

export default buildHandler();
