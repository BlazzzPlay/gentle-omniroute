import assert from 'node:assert/strict';
import {test} from 'node:test';
import {makeProvider} from '../extensions/provider.js';
import {connection} from '../extensions/connection.js';

function fixture(endpoint = connection()) {
  let writeFailure = false;
  const cache = new Map(), calls = [], screens = [], transports = [];
  let rows=[], offline=false, httpStatus=200, input='fixture-only-key';
  let choice=0, address;
  const prompts=[];
  const ui={
    select:async(_,options)=>{prompts.push(options); return options[choice];},
    input:async()=>{prompts.push('url'); return address;},
    custom:factory=>new Promise(resolve=>{
    prompts.push('key');
    const dialog=factory({requestRender(){}},null,null,resolve);
    dialog.handleInput(`\x1b[200~${input}\x1b[201~`); screens.push(dialog.render(100));
    dialog.handleInput(input?'\r':'\x1b'); dialog.dispose();
  })};
  const omni=makeProvider(endpoint, {native:{claude:[],codex:[]},getUI:()=>ui,
    read:k=>cache.get(k),save:(k,v)=>{if(writeFailure)throw Error('unwritable'); cache.set(k,v);},
    transport:api=>({streamSimple:(...args)=>transports.push([api,...args])}),
    request:async(url,opts)=>{calls.push({url,...opts}); if(offline) throw Error('offline');
      return new Response(JSON.stringify({data:rows}),{status:httpStatus});},
  });
  const provider=omni.provider, signal=new AbortController().signal;
  return {provider,calls,screens,cache,transports,status:omni.status,
    prompts, login:(key,index=0,url)=>{input=key; choice=index; address=url; return provider.auth.apiKey.login({signal});},
    rows:r=>{rows=r;}, offline:()=>{offline=true;}, denied:code=>{httpStatus=code;},
    refresh:(credential,allowNetwork=true)=>provider.refreshModels({credential,allowNetwork,signal,publish:async p=>{p.update();return true;}}),
    ids:()=>provider.getModels().map(m=>m.id), failWrites:()=>{writeFailure=true;},
  };
}

test('custom login restores the endpoint for discovery and both transports after restart',async()=>{
  const h=fixture(), url='https://router.example/proxy/v1';
  const credential=await h.login('fixture-only-key',1,url+'/');
  assert.deepEqual(h.prompts,[['Local (http://localhost:20128/v1)','Custom URL'],'url','key']);
  assert.equal(h.screens[0][0],`OmniRoute: ${url}`);
  const restarted=fixture();
  const {auth,env}=await restarted.provider.auth.apiKey.resolve({credential});
  restarted.rows([{id:'cc/claude-x'},{id:'codex/x'}]);
  await restarted.refresh({type:'api_key',key:auth.apiKey,env});
  assert.deepEqual(restarted.calls.map(c=>c.url),[url+'/models']);
  const models=restarted.provider.getModels();
  for(const model of models) restarted.provider.streamSimple(model,{},{...auth,env});
  assert.deepEqual(restarted.transports.map(([,m])=>m.baseUrl),['https://router.example/proxy',url]);
  const local=await restarted.login('different-key');
  await restarted.refresh(local);
  assert.throws(()=>restarted.provider.streamSimple(models[0],{},{apiKey:local.key,env:local.env}),/login changed/);
  assert.equal(restarted.transports.length,2);
});

test('cancelled or insecure destinations never open the key prompt',async()=>{
  const h=fixture();
  await assert.rejects(h.login('unused',-1),/cancelled/);
  await assert.rejects(h.login('unused',1),/cancelled/);
  await assert.rejects(h.login('unused',1,'http://router.example/v1'),/HTTPS/);
  assert.deepEqual(h.screens,[]); assert.deepEqual(h.calls,[]);
});

test('legacy credentials retain the configured endpoint',async()=>{
  const h=fixture(connection('https://configured.example/v1'));
  await h.refresh({type:'api_key',key:'fixture-only-key'});
  assert.equal(h.calls[0].url,'https://configured.example/v1/models');
});

test('native login masks pasted keys, supports cancellation and keeps independent cache scopes', async()=>{

  const h=fixture(), credential=await h.login('fixture-only-key');
  assert.equal(credential.key,'fixture-only-key'); assert.ok(!JSON.stringify(h.screens).includes(credential.key));
  assert.deepEqual((await h.provider.auth.apiKey.resolve({credential})).auth,{apiKey:credential.key});
  assert.notDeepEqual((await h.login('other-fixture')).env,credential.env);
  await assert.rejects(h.login(''),/cancelled/);
});

test('resolved network credential seeds offline discovery only for the original login',async()=>{
  const h=fixture(), credential=await h.login('fixture-only-key');
  const result=await h.provider.auth.apiKey.resolve({credential});
  const model='codex/gpt-6.2-astra'; h.rows([{id:model}]);
  await h.refresh({type:'api_key',key:result.auth.apiKey,env:result.env});
  await h.refresh(await h.login(credential.key),false); assert.deepEqual(h.ids(),[]);
  await h.refresh(credential,false); assert.deepEqual(h.ids(),[model]);
  assert.equal(h.calls.length,1);
});

test('one authorized catalog request discovers mixed transports without fallback IDs', async()=>{
  const h=fixture(); assert.deepEqual(h.ids(),[]);
  await h.refresh(undefined); assert.equal(h.calls.length,0);
  const cred=await h.login('fixture-only-key');
  h.rows(['cc/claude-future','codex/new','codex/new-high','cx/new','codex/../bad','foreign/model','codex/new'].map(id=>({id})));
  await h.refresh(cred); assert.deepEqual(h.ids(),['cc/claude-future','codex/new']);
  assert.equal(h.calls.length,1); assert.equal(h.calls[0].url,'http://localhost:20128/v1/models');
  assert.equal(h.calls[0].headers.Authorization,`Bearer ${cred.key}`); assert.equal(h.calls[0].redirect,'error');
  for(const model of h.provider.getModels()) {
    assert.equal(model.provider,'omniroute'); assert.equal(model.contextWindow,4096); assert.equal(model.reasoning,false);
    h.provider.streamSimple(model,{}, {sessionId:'test-session'});
  }
  assert.deepEqual(h.transports.map(([api,m])=>[api,m.baseUrl]),[['anthropic-messages','http://localhost:20128'],['openai-responses','http://localhost:20128/v1']]);
  assert.equal(h.transports[1][3].headers['x-omniroute-session'],'test-session');
  assert.ok(!JSON.stringify([...h.cache]).includes(cred.key));
});

test('network failure retains only the active login catalog',async()=>{
  const h=fixture(), a=await h.login('a'), b=await h.login('b');
  h.rows([{id:'codex/a'}]); await h.refresh(a); h.offline();
  await h.refresh(a); assert.deepEqual(h.ids(),['codex/a']); assert.match(h.status(),/cached/);
  await h.refresh({...a,key:'rotated'}); assert.deepEqual(h.ids(),[]);
  await h.refresh(b); assert.deepEqual(h.ids(),[]); await h.refresh(undefined); assert.deepEqual(h.ids(),[]);
});
test('failed empty snapshot write does not resurrect stale models in the session',async()=>{
  const h=fixture(), a=await h.login('a'); h.rows([{id:'codex/a'}]); await h.refresh(a);
  h.failWrites(); h.rows([]); await h.refresh(a); assert.match(h.status(),/write failed/);
  await h.refresh(a,false); assert.deepEqual(h.ids(),[]);
  await h.refresh(await h.login('b'),false); await h.refresh(a,false); assert.deepEqual(h.ids(),[]);
});
for(const reason of ['empty',401,403]) test(`${reason} clears the prior catalog, including offline`,async()=>{
  const h=fixture(), a=await h.login('a'); h.rows([{id:'cc/claude-a'}]); await h.refresh(a);
  if(reason==='empty') h.rows([{id:'other/model'}]); else h.denied(reason);
  await h.refresh(a); assert.deepEqual(h.ids(),[]);
  assert.equal(h.status(), reason === 'empty' ? 'OmniRoute: 0 models (live).' : 'OmniRoute: 0 models (access denied; check your API key with /login).');
  await h.refresh(a,false); assert.deepEqual(h.ids(),[]);
});

test('desktop login uses native prompts without a terminal UI', async()=>{
  const {provider}=makeProvider(connection(),{native:{}});
  const signal=new AbortController().signal;
  const replies=['Custom URL','https://router.example/v1','fixture-only-key'];
  const prompts=[];
  const credential=await provider.auth.apiKey.login({signal,prompt:async p=>{
    prompts.push(p); return replies.shift();
  }});
  assert.deepEqual(prompts.map(p=>p.type),['select','text','secret']);
  assert.deepEqual(prompts[0].options.map(o=>o.id),['Local (http://localhost:20128/v1)','Custom URL']);
  assert.equal(prompts[2].message,'OmniRoute API key for https://router.example/v1');
  assert.equal(credential.env.OMNI_LOGIN_URL,'https://router.example/v1');
  assert.equal(credential.key,'fixture-only-key');
});
