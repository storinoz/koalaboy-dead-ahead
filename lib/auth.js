import { betterAuth } from 'better-auth';
import { APIError } from 'better-auth/api';
import { fromNodeHeaders } from 'better-auth/node';
import { HttpError } from './build-validation.js';

export function authReady(env = process.env) {
  return Boolean(env.APP_ORIGIN && env.BETTER_AUTH_SECRET?.length >= 32 && env.VERCEL_CLIENT_ID && env.VERCEL_CLIENT_SECRET && env.ADMIN_VERCEL_USER_ID);
}

export function isAdmin(session, env = process.env) {
  return Boolean(env.ADMIN_VERCEL_USER_ID && session?.user?.vercelId === env.ADMIN_VERCEL_USER_ID);
}

export function makeAuth(env = process.env) {
  if (!authReady(env)) throw new HttpError(503, 'Administrator sign-in is not configured yet.');
  const owner = env.ADMIN_VERCEL_USER_ID;
  return betterAuth({
    appName: 'Dead Ahead by KoalaBoy',
    baseURL: env.APP_ORIGIN,
    basePath: '/api/auth',
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [env.APP_ORIGIN],
    telemetry: { enabled: false },
    socialProviders: {
      vercel: {
        clientId: env.VERCEL_CLIENT_ID,
        clientSecret: env.VERCEL_CLIENT_SECRET,
        scope: ['openid', 'profile', 'email'],
        mapProfileToUser(profile) {
          if (profile.sub !== owner) throw new APIError('FORBIDDEN', { message: 'Only the site owner can sign in.' });
          return {};
        },
      },
    },
    user: {
      additionalFields: { vercelId: { type: 'string', input: false, required: false } },
      validateUserInfo({ source }) {
        if (source.method !== 'oauth' || source.oauth?.providerId !== 'vercel' || source.oauth.profile?.sub !== owner) {
          return { error: { code: 'owner_only', message: 'Only the site owner can sign in.' } };
        }
      },
    },
    databaseHooks: {
      user: { create: { before: async user => ({ data: { ...user, vercelId: owner } }) } },
    },
    account: { storeStateStrategy: 'cookie', storeAccountCookie: false, accountLinking: { enabled: false } },
    session: {
      expiresIn: 60 * 60 * 8,
      cookieCache: { enabled: true, strategy: 'jwe', maxAge: 60 * 60 * 8, refreshCache: false },
    },
    advanced: { useSecureCookies: env.APP_ORIGIN.startsWith('https://') },
  });
}

let instance;
export function getAuth() { return instance ??= makeAuth(); }

export async function requireAdmin(req) {
  const session = await getAuth().api.getSession({ headers: fromNodeHeaders(req.headers) });
  if (!isAdmin(session)) throw new HttpError(403, 'Administrator access required.');
  return session;
}

export function requireSameOrigin(req) {
  if (!process.env.APP_ORIGIN || req.headers.origin !== new URL(process.env.APP_ORIGIN).origin) {
    throw new HttpError(403, 'This request must come from the site.');
  }
  if (!String(req.headers['content-type'] ?? '').toLowerCase().startsWith('application/json')) {
    throw new HttpError(415, 'Use application/json.');
  }
}
