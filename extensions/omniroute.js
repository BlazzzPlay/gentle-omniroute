import {join} from 'node:path';
import {getAgentDir} from '@earendil-works/pi-coding-agent';
import {getBuiltinModels} from '@earendil-works/pi-ai/providers/all';
import {getApiProvider} from '@earendil-works/pi-ai/compat';
import {readCache,saveCache} from './cache.js';
import {connection} from './connection.js';
import {makeProvider} from './provider.js';

export function createOmniRoute(getUI) {
  const endpoint = connection(process.env.OMNIROUTE_BASE_URL);
  const path = scope => join(getAgentDir(), `${endpoint.provider}-${scope}-models.json`);
  const omni = makeProvider(endpoint, {
    native:{claude:getBuiltinModels('anthropic'),codex:getBuiltinModels('openai-codex')},
    transport:getApiProvider, getUI,
    read:scope=>readCache(path(scope)), save:(scope,entry)=>saveCache(path(scope),entry),
  });
  return omni;
}

export default function(pi) {
  let ui;
  const omni = createOmniRoute(()=>ui);
  pi.registerProvider(omni.provider);
  pi.on('session_start', (_event,ctx)=>{ ui = ctx.hasUI ? ctx.ui : undefined; });
  const command = {description:'OmniRoute catalog: status | refresh', handler:async(args,ctx)=>{
    if (args.trim()==='refresh') await ctx.modelRegistry.refresh({allowNetwork:true,force:true,providers:[omni.provider.id]});
    ctx.ui.notify(omni.status(),'info');
  }};
  for (const name of ['omni-models','omni-claude','omni-codex']) pi.registerCommand(name,command);
}
