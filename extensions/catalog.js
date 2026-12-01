const ID = /^cc\/claude-[a-z0-9][a-z0-9-]{0,100}$/;
const LIMIT = 1024 * 1024;

const positive = n => Number.isSafeInteger(n) && n > 0 && n <= 10000000;
const fallback = () => ({
  api:'anthropic-messages', reasoning:false, input:['text'],
  contextWindow:4096, maxTokens:1024,
  cost:{input:0,output:0,cacheRead:0,cacheWrite:0}});

// The authenticated router catalog supplies IDs; prefix validation still
// keeps Claude routing separate. Unknown native IDs use conservative metadata.

// Never promote a bare model to an authorized router ID. Native metadata is an
// exact suffix lookup only, and is never itself a source of visible model IDs.
function claudeCatalog(payload, native = []) {
  if (!payload || !Array.isArray(payload.data) || payload.data.length > 10000)
    throw new Error('invalid-catalog');
  const models = new Map();
  const provenance = {};
  for (const row of payload.data) {
    if (!row || typeof row.id !== 'string' || !ID.test(row.id) || models.has(row.id)) continue;
    const model = {...fallback(), id:row.id, name:row.id};
    const proof = {id:'router', reasoning:'conservative-fallback'};
    const canonical = native.find(m => m.id === row.id.slice(3));
    if (canonical) {
      for (const key of ['contextWindow','maxTokens']) {
        if (positive(canonical[key])) { model[key] = canonical[key]; proof[key] = 'native-exact-id'; }
      }
      if (Array.isArray(canonical.input)) {
        model.input = canonical.input.filter(x => ['text','image'].includes(x));
        proof.input = 'native-exact-id';
      }
      model.reasoning = canonical.reasoning === true;
      proof.reasoning = 'native-exact-id';
      if (canonical.thinkingLevelMap) {
        model.thinkingLevelMap = structuredClone(canonical.thinkingLevelMap);
        proof.thinkingLevelMap = 'native-exact-id';
      }
      if (canonical.reasoning === true && canonical.compat?.forceAdaptiveThinking === true) {
        model.compat = {forceAdaptiveThinking:true}; proof.compat = 'native-exact-id';
      }
    }
    // Only explicit canonical API fields are accepted; do not infer from names.
    for (const key of ['contextWindow','maxTokens']) {
      if (positive(row[key])) { model[key] = row[key]; proof[key] = `router.${key}`; }
    }
    if (typeof row.reasoning === 'boolean') {
      model.reasoning = row.reasoning; proof.reasoning = 'router.reasoning';
    }
    for (const [target, source] of [['contextWindow','context_length'],['maxTokens','max_output_tokens']]) {
      if (positive(row[source])) { model[target] = row[source]; proof[target] = `router.${source}`; }
    }
    if (Array.isArray(row.input_modalities)) {
      model.input = ['text','image'].filter(x => row.input_modalities.includes(x));
      if (!model.input.length) model.input = ['text'];
      proof.input = 'router.input_modalities';
    }
    if (typeof row.capabilities?.reasoning === 'boolean') {
      model.reasoning = row.capabilities.reasoning; proof.reasoning = 'router.capabilities.reasoning';
    }
    const tiers = row.capabilities?.effort_tiers;
    if (model.reasoning && Array.isArray(tiers)) {
      const allowed = ['low','medium','high','xhigh','max'];
      proof.effortTiers = tiers.filter(x => allowed.includes(x));
      // Router tiers narrow canonical support; they never establish adaptive
      // transport on unknown IDs. Unsupported UI levels must be explicit null.
      if (model.compat?.forceAdaptiveThinking) {
        model.thinkingLevelMap = Object.fromEntries(['off','minimal',...allowed].map(level => {
          const map = canonical?.thinkingLevelMap;
          const value = map && Object.hasOwn(map,level) ? map[level] :
            (['low','medium','high'].includes(level) ? level : null);
          return [level, tiers.includes(value) ? value : null];
        }));
        proof.thinkingLevelMap = 'router.capabilities.effort_tiers intersect native-exact-id';
      }
    }
    if (model.reasoning && !model.compat?.forceAdaptiveThinking) {
      proof.reasoningTransport = 'unsupported-native-id';
      model.reasoning = false; // Router capability is known, native transport is not.
    }
    if (!model.reasoning) { delete model.thinkingLevelMap; delete model.compat; }
    models.set(row.id, model); provenance[row.id] = proof;
  }
  if (!models.size) return {models:[],catalog:[]};
  const catalog = [...models.keys()].map(id => {
    const row = payload.data.find(r => r?.id === id);
    const clean = {id};
    for (const key of ['contextWindow','maxTokens','context_length','max_output_tokens'])
      if (positive(row[key])) clean[key] = row[key];
    if (typeof row.reasoning === 'boolean') clean.reasoning = row.reasoning;
    if (Array.isArray(row.input_modalities)) clean.input_modalities =
      ['text','image'].filter(x => row.input_modalities.includes(x));
    if (row.capabilities) {
      clean.capabilities = {};
      if (typeof row.capabilities.reasoning === 'boolean') clean.capabilities.reasoning = row.capabilities.reasoning;
      if (Array.isArray(row.capabilities.effort_tiers)) clean.capabilities.effort_tiers =
        ['low','medium','high','xhigh','max'].filter(x => row.capabilities.effort_tiers.includes(x));
    }
    return clean;
  });
  return {models:[...models.values()].sort((a,b)=>a.id.localeCompare(b.id)), provenance, catalog};
}


const CODEX_ID=/^codex\/[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/;
function codexCatalog(payload,native=[]) {
 if(!Array.isArray(payload?.data)||payload.data.length>10000) throw Error('invalid-catalog');
 const models=new Map(),catalog=[];
 const ids=new Set(payload.data.map(row=>row?.id).filter(id=>typeof id==='string'));
 for(const row of payload.data) {
  if(typeof row?.id!=='string'||!CODEX_ID.test(row.id)||!row.id.startsWith('codex/')||models.has(row.id)) continue;
  // Keep the base model when the router also lists reasoning-effort aliases.
  const base=row.id.replace(/-(?:minimal|low|medium|high|xhigh|max)$/,'');
  if(base!==row.id&&ids.has(base)) continue;
  const canonical=native.find(m=>m.id===row.id.slice(row.id.indexOf('/')+1));
  const m={id:row.id,name:row.id,api:'openai-responses',reasoning:false,input:['text'],contextWindow:4096,maxTokens:1024,cost:{input:0,output:0,cacheRead:0,cacheWrite:0}};
  if(canonical) for(const k of ['reasoning','input','contextWindow','maxTokens','thinkingLevelMap']) if(canonical[k]!==undefined) m[k]=structuredClone(canonical[k]);
  const clean={id:row.id};
  for(const [target,source] of [['contextWindow','contextWindow'],['contextWindow','context_length'],['maxTokens','maxTokens'],['maxTokens','max_output_tokens']]) if(positive(row[source])) {m[target]=row[source];clean[source]=row[source];}
  if(typeof row.reasoning==='boolean') {m.reasoning=row.reasoning;clean.reasoning=row.reasoning;}
  if(!m.reasoning) delete m.thinkingLevelMap;
  models.set(row.id,m);catalog.push(clean);
 }
 if(!models.size) return {models:[],catalog:[]};
 return {models:[...models.values()].sort((a,b)=>a.id.localeCompare(b.id)),catalog,provenance:'router-literal-ids; native-exact-suffix metadata; conservative limits when unknown'};
}

export function catalog(payload, claude, codex) {
  const a = claudeCatalog(payload, claude), b = codexCatalog(payload, codex);
  return {models:[...a.models,...b.models], catalog:[...a.catalog,...b.catalog]};
}
export function sessionOptions(options={}) {
 const headers={...options.headers};
 if(typeof options.sessionId==='string'&&/^[A-Za-z0-9._:-]{1,200}$/.test(options.sessionId)&&!Object.keys(headers).some(k=>k.toLowerCase()==='x-omniroute-session')) headers['x-omniroute-session']=options.sessionId;
 return {...options,headers};
}
