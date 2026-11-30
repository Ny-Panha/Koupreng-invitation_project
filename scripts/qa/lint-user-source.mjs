// Full Frontend User source lint with bounded memory on Windows workstations.
import { readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';

const workspace = fileURLToPath(new URL('../../', import.meta.url));
const frontend = path.join(workspace, 'apps/frontend-user');
const list = directory => readdirSync(directory, {withFileTypes:true}).flatMap(entry => entry.isDirectory()
  ? list(path.join(directory, entry.name)) : /\.[cm]?[jt]sx?$/.test(entry.name) ? [path.join(directory,entry.name)] : []);
const files = list(path.join(frontend, 'src')).sort();
const results = [];
for (let index = 0; index < files.length; index += 70) {
  const batch = files.slice(index, index + 70).map(file => path.relative(frontend, file));
  const args = ['--max-old-space-size=1536','node_modules/eslint/bin/eslint.js',...batch];
  const start = Date.now();
  const result = spawnSync(process.execPath,args,{cwd:frontend,encoding:'utf8',maxBuffer:4*1024*1024});
  results.push({batch:results.length+1,files:batch,exitCode:result.status ?? 1,seconds:(Date.now()-start)/1000,output:(result.stdout || '')+(result.stderr || ''),error:result.error?.message});
  console.log(`Batch ${results.length}: ${batch.length} files, exit ${result.status}`);
}
const output = path.resolve(workspace, process.argv[2] || 'output/modernization-v43/eslint-final.json');
mkdirSync(path.dirname(output),{recursive:true});
writeFileSync(output,JSON.stringify({command:'node scripts/qa/lint-user-source.mjs',files:files.length,results},null,2));
process.exitCode = results.some(row => row.exitCode !== 0) ? 1 : 0;
