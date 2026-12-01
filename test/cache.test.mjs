import assert from 'node:assert/strict';
import fs from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import vm from 'node:vm';

// Exercise the private disk cache against a disposable profile, not the host's.
test('cache writes private files and refuses a group-writable distant ancestor',async()=>{
  const scratch=fs.mkdtempSync(join(process.env.OMNI_DISCOVERY_FIXTURES || homedir(),'.omni-fixture-'));
  try {
    const parent=join(scratch,'parent'),home=join(parent,'agent');
    fs.mkdirSync(parent,{mode:0o770});fs.chmodSync(parent,0o770);fs.mkdirSync(home,{mode:0o700});
    const module=new vm.SourceTextModule(fs.readFileSync(new URL('../extensions/cache.js',import.meta.url),'utf8'),{context:vm.createContext({Buffer,process})});
    await module.link(async name=>{
      const exports=name==='@earendil-works/pi-coding-agent'?{getAgentDir:()=>home}:await import(name);
      return new vm.SyntheticModule(Object.keys(exports),function(){for(const k of Object.keys(exports))this.setExport(k,exports[k]);},{context:module.context});
    });
    await module.evaluate();const {readCache,saveCache}=module.namespace;
    const path=join(home,'catalog.json'),entry={catalog:[{id:'codex/fixture'}]};
    saveCache(path,entry);assert.equal(JSON.stringify(readCache(path)),JSON.stringify(entry));assert.equal(fs.statSync(path).mode&0o777,0o600);
    fs.chmodSync(scratch,0o770);assert.equal(readCache(path),undefined);assert.throws(()=>saveCache(path,{}));assert.deepEqual(JSON.parse(fs.readFileSync(path)),entry);
  } finally {fs.rmSync(scratch,{recursive:true,force:true});}
});
