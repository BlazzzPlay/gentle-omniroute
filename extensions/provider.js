import {createHmac, randomUUID} from 'node:crypto';
import {connection} from './connection.js';
import {catalog, sessionOptions} from './catalog.js';

// Pi's login dialog currently renders text and secret prompts identically.
export function maskedKey(ui, endpoint, signal) {
  signal.throwIfAborted();
  return ui.custom((tui, _theme, _bindings, done) => {
    let key = '', finished = false;
    const finish = value => {
      if (finished) return;
      finished = true; key = ''; signal.removeEventListener('abort', cancel); done(value);
    };
    const cancel = () => finish(undefined);
    signal.addEventListener('abort', cancel, {once:true});
    if (signal.aborted) cancel();
    return {
      render:width => [`OmniRoute: ${endpoint}`.slice(0,width), 'Paste API key (hidden). Enter: save; Esc: cancel.'.slice(0,width), key ? '********'.slice(0,width) : ''],
      invalidate(){}, dispose(){ key = ''; signal.removeEventListener('abort', cancel); },
      handleInput(data) {
        if (data === '\r' || data === '\n') { if (key) finish(key); }
        else if (data === '\x1b' || data === '\x03') cancel();
        else if (data === '\x7f' || data === '\b') key = key.slice(0,-1);
        else {
          const input = data.replace(/^\x1b\[200~/,'').replace(/\x1b\[201~$/,'').trim();
          if (/^[!-~]+$/.test(input)) key += input;
        }
        tui.requestRender();
      },
    };
  });
}

async function fetchRows(url, key, signal, request) {
  const response = await request(`${url}/models`, {method:'GET', redirect:'error', signal,
    headers:{Authorization:`Bearer ${key}`}});
  if (!response.ok) {
    await response.body?.cancel();
    if (response.status === 401 || response.status === 403) return {denied:true, payload:{data:[]}};
    throw Error('catalog-unavailable');
  }
  const limit = 1024 * 1024;
  if (Number(response.headers.get('content-length')) > limit) { await response.body?.cancel(); throw Error('catalog-too-large'); }
  const reader = response.body.getReader(), chunks = []; let size = 0;
  try {
    while (true) {
      const {done,value} = await reader.read(); if (done) break;
      if ((size += value.byteLength) > limit) throw Error('catalog-too-large');
      chunks.push(Buffer.from(value));
    }
  } finally { await reader.cancel().catch(()=>{}); }
  return {denied:false, payload:JSON.parse(Buffer.concat(chunks).toString('utf8'))};
}

export function makeProvider({url, provider:id}, {native, transport, getUI, read, save, request=fetch}) {
  let models = [], status = 'not refreshed';
  const unsaved = new Map();
  const parse = payload => catalog(payload, native.claude, native.codex);
  const destination = credential => connection(credential.env?.OMNI_LOGIN_URL ?? url).url;
  function route(model, activeUrl) {
    const claude = model.api === 'anthropic-messages';
    return {...model, provider:id, baseUrl:claude ? activeUrl.replace(/\/v1$/, '') : activeUrl};
  }
  function stream(method, model, context, options = {}) {
    const target = route(model, destination(options));
    if (model.baseUrl !== target.baseUrl) {
      throw Error('OmniRoute login changed. Refresh the model catalog.');
    }
    const send = options.fetch ?? fetch;
    const guarded = {...options, fetch:(input, init)=>send(input,{...init,redirect:'error'})};
    return transport(model.api)[method](target,context,
      model.api === 'openai-responses' ? sessionOptions(guarded) : guarded);
  }
  const apiKey = {
    name:'OmniRoute API key',
    async login({signal, prompt}) {
      const ui = getUI?.(); if (!ui && !prompt) throw Error('Interactive Pi session required');
      signal.throwIfAborted();
      const local = connection().url;
      const choices = [`Local (${local})`, 'Custom URL'];
      if (url !== local) choices.push(`Configured (${url})`);
      const choice = ui
        ? await ui.select('OmniRoute connection', choices, {signal})
        : await prompt({type:'select', message:'OmniRoute connection', signal,
            options:choices.map(label=>({id:label,label}))});
      if (!choices.includes(choice)) throw Error('Login cancelled');
      let selected = choice === choices[0] ? local : url;
      if (choice === 'Custom URL') {
        const input = ui
          ? await ui.input('OmniRoute API base URL', 'https://router.example/v1', {signal})
          : await prompt({type:'text',message:'OmniRoute API base URL',signal});
        if (!input?.trim()) throw Error('Login cancelled');
        selected = connection(input.trim()).url;
      }
      signal.throwIfAborted();
      const key = ui ? await maskedKey(ui,selected,signal)
        : (await prompt({type:'secret',message:`OmniRoute API key for ${selected}`,signal}))?.trim();
      signal.throwIfAborted();
      if (!key) throw Error('Login cancelled');
      return {type:'api_key', key, env:{OMNI_CATALOG_SCOPE:randomUUID(),OMNI_LOGIN_URL:selected}};
    },
    async resolve({credential}) {
      return credential?.key ? {auth:{apiKey:credential.key},env:{OMNI_CATALOG_SCOPE:credential.env?.OMNI_CATALOG_SCOPE,OMNI_LOGIN_URL:destination(credential)},source:'OmniRoute login'} : undefined;
    },
  };
  return {provider:{id, name:'OmniRoute', baseUrl:url, auth:{apiKey}, getModels:()=>models,
    async refreshModels({credential,allowNetwork,signal,publish}) {
      const endpoint = credential?.key ? destination(credential) : url;
      const scope = credential?.env?.OMNI_CATALOG_SCOPE;
      const cacheable = typeof scope === 'string' && /^[a-f0-9-]{36}$/.test(scope);
      let next = [], state = 'login required', cache, cacheId;
      if (credential?.type === 'api_key' && credential.key) {
        state = 'unavailable';
        if (cacheable) {
          cacheId = createHmac('sha256',credential.key).update(`${connection(endpoint).provider}:${scope}`).digest('hex');
          try { const cached = unsaved.get(cacheId) ?? read(cacheId); if (cached) { next = parse({data:cached.catalog}).models; state = 'cached'; } } catch {}
        }
        if (allowNetwork) {
          try {
            const {payload, denied} = await fetchRows(endpoint,credential.key,AbortSignal.any([signal,AbortSignal.timeout(4000)]),request);
            const parsed = parse(payload); next = parsed.models; state = denied ? 'access denied; check your API key with /login' : 'live'; cache = {catalog:parsed.catalog};
          } catch { signal.throwIfAborted(); }
        }
      }
      signal.throwIfAborted();
      await publish({update:()=>{
        models = next.map(model=>route(model,endpoint)); status = state;
        if (cache && cacheId) {
          try { save(cacheId,cache); unsaved.delete(cacheId); }
          catch { unsaved.set(cacheId,cache); status = `${state}; cache write failed`; }
        }
      }});
    },
    stream:(...args)=>stream('stream',...args),
    streamSimple:(...args)=>stream('streamSimple',...args),
  }, status:()=>`OmniRoute: ${models.length} models (${status}).`};
}
