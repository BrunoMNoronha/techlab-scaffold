import { writeFileSync, renameSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { board, local } from './model.ts';
import { html } from './panel.ts';

try {
  const root = process.cwd();
  const data = board(root);
  const file = join(local(root),'painel.html');
  const temp = file+'.'+randomUUID();
  writeFileSync(temp,html(data),{flag:'wx'});
  renameSync(temp,file);
  console.log(data.summary);
  for (const r of data.rows) console.log(r.id,r.title,'·',r.phase,'·',r.owner,'·',r.next);
  console.log(file);
} catch (e) {
  console.error((e as Error).message);
  process.exitCode = 1;
}
