import {cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';

// Generate in isolation: the Shell generator rewrites every runtime module.
const root = realpathSync(process.argv[2]);
const pkg = JSON.parse(readFileSync(join(root,'package.json'),'utf8'));
if (pkg.name !== 'gentle-pi' || pkg.version !== '5.4.0') throw Error('Expected gentle-pi 5.4.0');
const catalog = 'lib/provider-configs.ts';
const runtime = 'runtime/provider-configs.mjs';
const plugin = 'lib/gentle-omniroute';
const entry = 'extensions/omniroute-provider.ts';
const source = readFileSync(join(root,catalog),'utf8');
const original = 'return [createNanProviderConfig()];';
if (!source.includes(original) || [plugin,entry].some(path=>existsSync(join(root,path)))) {
  throw Error('Expected an unmodified provider catalog without OmniRoute');
}
const generator = 'scripts/build-runtime-modules.mjs';
const run = (cwd,mode) => execFileSync(process.execPath,[generator,mode],{cwd,stdio:'inherit'});
run(root,'--check');
const stage = mkdtempSync(join(root,'.omniroute-'));
const installed = [];
try {
  for (const path of ['lib','extensions',generator]) cpSync(join(root,path),join(stage,path),{recursive:true});
  cpSync(new URL('../extensions/',import.meta.url),join(stage,plugin),{recursive:true});
  writeFileSync(join(stage,entry),'export {default} from "../lib/gentle-omniroute/omniroute.js";\n',{flag:'wx'});
  const registration = `const providers = [createNanProviderConfig()];
\ttry { providers.push(createOmniRoute().provider); } catch { /* Invalid URL: keep NaN available. */ }
\treturn providers;`;
  writeFileSync(join(stage,catalog),'import { createOmniRoute } from "../lib/gentle-omniroute/omniroute.js";\n'+source.replace(original,registration));
  run(stage,'--write');
  mkdirSync(join(stage,'original'));
  for (const path of [plugin,entry,catalog,runtime]) {
    const target = join(root,path);
    const backup = join(stage,'original',path);
    if (path === catalog || path === runtime) cpSync(target,backup);
    renameSync(join(stage,path),target);
    installed.push({target,backup});
  }
  run(root,'--check');
} catch (error) {
  for (const {target,backup} of installed.reverse()) {
    if (existsSync(backup)) renameSync(backup,target);
    else rmSync(target,{recursive:true});
  }
  throw error;
} finally {
  rmSync(stage,{recursive:true,force:true});
}
