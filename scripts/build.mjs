import fs from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const output = path.join(root, 'dist');
await fs.mkdir(output, { recursive: true });
// Explicit allowlist: server source, credentials, and research are never public.
for (const entry of ['index.html', 'styles.css', 'app.js', 'admin.js', 'favicon.svg', 'assets', 'data', 'downloads', 'shared']) {
  await fs.cp(path.join(root, entry), path.join(output, entry), { recursive: true });
}
console.log('Public site built in dist/. Server functions remain in api/.');
