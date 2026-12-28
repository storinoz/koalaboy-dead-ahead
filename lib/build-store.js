import { get, put } from '@vercel/blob';
import { HttpError } from './build-validation.js';

const pathname = () => process.env.VERCEL_ENV === 'preview' ? 'preview/custom-builds.json' : 'production/custom-builds.json';

export function storageReady() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || (process.env.BLOB_STORE_ID && process.env.VERCEL_OIDC_TOKEN));
}

export async function readBuilds() {
  if (!storageReady()) throw new HttpError(503, 'Custom builds are temporarily unavailable.');
  const result = await get(pathname(), { access: 'private', useCache: false });
  if (!result) return { builds: [], version: 'new' };
  const document = await new Response(result.stream).json();
  if (document.schema !== 1 || !Array.isArray(document.builds)) throw new Error('Invalid custom-build store');
  return { builds: document.builds, version: result.blob.etag };
}

export async function writeBuilds(builds, version) {
  if (!storageReady()) throw new HttpError(503, 'Custom builds are temporarily unavailable.');
  if (builds.length > 1000) throw new HttpError(400, 'The custom-build limit has been reached.');
  try {
    const result = await put(pathname(), JSON.stringify({ schema: 1, builds }), {
      access: 'private', addRandomSuffix: false, contentType: 'application/json',
      ...(version === 'new' ? { allowOverwrite: false } : { ifMatch: version }),
    });
    return result.etag;
  } catch (error) {
    if (error.name === 'BlobPreconditionFailedError' || /already exists/i.test(error.message)) {
      throw new HttpError(409, 'Builds changed in another tab. Reload before saving again.');
    }
    throw error;
  }
}
