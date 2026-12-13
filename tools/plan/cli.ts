import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fields, plan, save, sections } from './project.ts';

async function main() {
  const args = process.argv.slice(2).filter(a => a !== '--');
  if (args.length === 1 && args[0] === '--export') {
    console.log(plan(process.cwd()));
    return;
  }
  if (args.length) throw Error('Uso: pnpm plan [--export]');
  const file = 'PROJECT.md';
  let text = readFileSync(file,'utf8');
  const questions = sections(text);
  const input = createInterface({ input: process.stdin, output: process.stdout, crlfDelay: Infinity });
  const lines = input[Symbol.asyncIterator]();
  try {
    console.log('Enter mantém a resposta. Cada alteração é salva em PROJECT.md.');
    for (const [index, q] of questions.entries()) {
      process.stdout.write('\n' + (index+1) + '/' + fields.length + ' · ' + q.name + '\n' + q.value + '\n> ');
      const line = await lines.next();
      if (line.done) return;
      text = save(file,text,q.name,line.value);
    }
    console.log('\nRevise docs/specs/F-*.md e execute pnpm plan --export.');
  } finally { input.close(); }
}

main().catch(e => { console.error(e.message); process.exitCode = 1; });
