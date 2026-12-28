import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { characterEntries, customBuildToDisplay, SLOT_ORDER } from '../shared/catalog.js';
import { validateBuild, HttpError } from '../lib/build-validation.js';
import { authReady, isAdmin, makeAuth, requireSameOrigin } from '../lib/auth.js';
import { buildHandler } from '../api/builds.js';

const load = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const characters = load('personagens').characters;
const units = load('unit-assets');
const teams = load('team-assets');
const sample = () => ({
  character: 'Chopper', name: 'Frontline survivor', set: 'Military',
  items: Object.fromEntries(SLOT_ORDER.map(slot => [slot, { primary: ({cup:'HP',watch:'Preparation Time',knife:'Melee Damage',book:'HP %'})[slot], secondary: ['Cost ↓','HP','Agility'] }])),
  observation: 'Deploy behind the frontline.\nKeep support nearby.', criterion: 'Prioritize survivability.',
});

test('unfiltered roster has the original 52 units; skin search keeps the main appearance', () => {
  const entries = characterEntries(characters, units, teams);
  assert.equal(entries.length, 52);
  assert.deepEqual(entries.map(entry => entry.name), characters.map(c => c.name));
  const rural = characterEntries(characters, units, teams, '', 'rural chopper');
  assert.equal(rural.length, 1);
  assert.equal(rural[0].name, 'Chopper');
  assert.match(rural[0].image, /\/chopper\.png$/);
});

test('every team shows only its matching skin names and images without a search query', () => {
  for (const team of Object.keys(teams.teams)) {
    const entries = characterEntries(characters, units, teams, team);
    for (const entry of entries) {
      const character = characters[entry.characterIndex];
      const skin = units[character.name].skins[entry.skinIndex];
      assert.equal(entry.name, skin.name);
      assert.equal(entry.image, skin.image);
      assert.equal(teams.units[character.name][skin.name], team);
    }
  }
  const rural = characterEntries(characters, units, teams, 'rednecks').find(e => e.name === 'Rural Chopper');
  assert.ok(rural);
  assert.match(rural.image, /rural-chopper\.png$/);
  assert.equal(characters[rural.characterIndex].name, 'Chopper');
  assert.equal(characterEntries(characters, units, teams, 'military', 'rural chopper').length, 0);
  assert.equal(characterEntries(characters, units, teams, 'rednecks', 'chopper')[0].name, 'Rural Chopper');
});

test('custom build validation preserves all four slots and secondary priority order', () => {
  const valid = validateBuild(sample());
  assert.deepEqual(valid.items.cup.secondary, ['Cost ↓','HP','Agility']);
  const display = customBuildToDisplay({...valid,id:'test'});
  assert.equal(display.label, 'Frontline survivor');
  assert.equal(display.items.cup.secondary, 'Cost ↓ > HP > Agility');
  assert.equal(display.id, 'test');
  assert.equal(display.custom, true);
  assert.deepEqual(characters.map(c => c.builds.length), Array(52).fill(3));
});

test('reject unknown characters, sets, invalid primaries, duplicate priorities and oversized text', () => {
  for (const change of [
    b => b.character='Unknown', b => b.set='Unknown', b => b.name=' ', b => b.criterion='x'.repeat(4001),
    b => delete b.items.book, b => b.items.cup.primary='Ranged Damage',
    b => b.items.cup.secondary=['HP','HP'], b => b.items.knife.secondary=['Forged attribute'],
  ]) {
    const body=sample(); change(body); assert.throws(()=>validateBuild(body), error => error.status===400);
  }
});

test('administrator authorization requires the trusted Vercel identity and fails closed', () => {
  assert.equal(authReady({}), false);
  assert.equal(isAdmin(null,{ADMIN_VERCEL_USER_ID:'owner'}),false);
  assert.equal(isAdmin({user:{vercelId:'stranger'}},{ADMIN_VERCEL_USER_ID:'owner'}),false);
  assert.equal(isAdmin({user:{vercelId:'owner'}},{}),false);
  assert.equal(isAdmin({user:{vercelId:'owner'}},{ADMIN_VERCEL_USER_ID:'owner'}),true);
  const auth=makeAuth({APP_ORIGIN:'http://localhost:3000',BETTER_AUTH_SECRET:'a-very-long-testing-secret-with-entropy-123456789',VERCEL_CLIENT_ID:'test',VERCEL_CLIENT_SECRET:'test',ADMIN_VERCEL_USER_ID:'owner'});
  assert.throws(()=>auth.options.socialProviders.vercel.mapProfileToUser({sub:'stranger'}));
  assert.deepEqual(auth.options.socialProviders.vercel.mapProfileToUser({sub:'owner'}),{});
  assert.ok(auth.options.user.validateUserInfo({source:{method:'oauth',oauth:{providerId:'vercel',profile:{sub:'stranger'}}}}).error);
  assert.equal(auth.options.user.validateUserInfo({source:{method:'oauth',oauth:{providerId:'vercel',profile:{sub:'owner'}}}}),undefined);
  assert.equal(auth.options.user.additionalFields.vercelId.input,false);
});

test('Vercel OAuth round trip creates an encrypted owner session and rejects tampering', async () => {
  const env={APP_ORIGIN:'http://localhost:3000',BETTER_AUTH_SECRET:'test-only-secret-1234567890-abcdefghijklmnop',VERCEL_CLIENT_ID:'test',VERCEL_CLIENT_SECRET:'test',ADMIN_VERCEL_USER_ID:'owner'};
  const auth=makeAuth(env);
  const cookieJar=new Map();
  function cookies(response) {
    for(const cookie of response.headers.getSetCookie()) {
      const pair=cookie.split(';')[0];const split=pair.indexOf('=');
      cookieJar.set(pair.slice(0,split),pair.slice(split+1));
    }
    return [...cookieJar].map(([k,v])=>`${k}=${v}`).join('; ');
  }
  const start=await auth.handler(new Request('http://localhost:3000/api/auth/sign-in/social',{
    method:'POST',headers:{'content-type':'application/json',origin:env.APP_ORIGIN},body:JSON.stringify({provider:'vercel',callbackURL:env.APP_ORIGIN+'/'})
  }));
  const authorize=new URL((await start.json()).url);
  assert.equal(authorize.searchParams.get('code_challenge_method'),'S256');
  const stateCookie=cookies(start);
  const originalFetch=globalThis.fetch;
  globalThis.fetch=async (url,options) => {
    if(String(url)==='https://api.vercel.com/login/oauth/token') {
      assert.match(String(options.body),/code_verifier=/);
      return Response.json({access_token:'test-provider-access',token_type:'Bearer',expires_in:3600});
    }
    if(String(url)==='https://api.vercel.com/login/oauth/userinfo') return Response.json({sub:'owner',email:'owner@example.test',email_verified:true,name:'Owner'});
    throw new Error('Unexpected network request in authentication test');
  };
  try {
    const callback=await auth.handler(new Request(`http://localhost:3000/api/auth/callback/vercel?code=test&state=${authorize.searchParams.get('state')}`,{headers:{cookie:stateCookie}}));
    assert.equal(callback.status,302);
    assert.equal(callback.headers.get('location'),env.APP_ORIGIN+'/');
    const sessionCookie=cookies(callback);
    // A new auth instance models a cold serverless process with no prior session state.
    const verifier=makeAuth(env);
    const session=await verifier.api.getSession({headers:new Headers({cookie:sessionCookie})});
    assert.equal(session.user.vercelId,'owner');
    assert.equal(isAdmin(session,env),true);
    const altered=[...cookieJar].filter(([k])=>k.includes('session_data')).map(([k])=>`${k}=tampered`).join('; ');
    const invalid=await verifier.api.getSession({headers:new Headers({cookie:altered})});
    assert.equal(isAdmin(invalid,env),false);
  } finally {globalThis.fetch=originalFetch;}
});

function response() {
  return { statusCode:200, headers:{}, setHeader(k,v){this.headers[k]=v;}, status(code){this.statusCode=code;return this;}, json(body){this.body=body;return this;} };
}

test('public reads work; unauthenticated and cross-origin writes cannot touch storage', async () => {
  let writes=0,reads=0;
  const handler=buildHandler({read:async()=>{reads++;return {builds:[],version:'new'};},write:async()=>{writes++;},authorize:async()=>{throw new HttpError(403,'No access');}});
  const get=response(); await handler({method:'GET',headers:{}},get); assert.equal(get.statusCode,200); assert.deepEqual(get.body.builds,[]);
  for(const method of ['POST','PUT','DELETE']) {
    const res=response(); await handler({method,headers:{origin:'https://evil.example','content-type':'application/json'},body:{}},res); assert.equal(res.statusCode,403);
  }
  assert.equal(reads,1);assert.equal(writes,0);
});

test('admin create, update and delete persist ordered attributes and reject stale versions', async () => {
  let state={builds:[],version:'new'},count=0;
  const handler=buildHandler({read:async()=>structuredClone(state),write:async(builds,version)=>{assert.equal(version,state.version);state={builds,version:`v${++count}`};return state.version;},authorize:async()=>{},sameOrigin:()=>{}});
  async function call(method,body){const res=response();await handler({method,headers:{},body},res);return res;}
  const created=await call('POST',{build:sample(),version:'new'});assert.equal(created.statusCode,201);
  const id=created.body.savedId;assert.ok(id);assert.equal(state.builds.length,1);
  const stale=await call('PUT',{id,version:'new',build:sample()});assert.equal(stale.statusCode,409);
  const edited=sample();edited.name='Second name';edited.items.cup.secondary.reverse();
  const updated=await call('PUT',{id,version:'v1',build:edited});assert.equal(updated.statusCode,200);assert.equal(state.builds[0].id,id);assert.equal(state.builds[0].name,'Second name');assert.deepEqual(state.builds[0].items.cup.secondary,['Agility','HP','Cost ↓']);
  const missing=await call('DELETE',{id:'original-build',version:'v2'});assert.equal(missing.statusCode,404);
  const deleted=await call('DELETE',{id,version:'v2'});assert.equal(deleted.statusCode,200);assert.equal(state.builds.length,0);
});

test('origin protection rejects missing origins and non-JSON requests', () => {
  const previous=process.env.APP_ORIGIN;process.env.APP_ORIGIN='https://guide.example';
  try {
    assert.throws(()=>requireSameOrigin({headers:{}}),e=>e.status===403);
    assert.throws(()=>requireSameOrigin({headers:{origin:'https://guide.example','content-type':'text/plain'}}),e=>e.status===415);
    assert.doesNotThrow(()=>requireSameOrigin({headers:{origin:'https://guide.example','content-type':'application/json'}}));
  } finally { if(previous===undefined)delete process.env.APP_ORIGIN;else process.env.APP_ORIGIN=previous; }
});
