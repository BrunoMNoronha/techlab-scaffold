import { createInterface } from 'node:readline';
import { board, choices, record } from './model.ts';

async function main() {
  const [id,actor] = process.argv.slice(2);
  const root = process.cwd();
  if (!actor?.trim()) throw Error('Uso: pnpm qa F-001 executor');
  let row = board(root).rows.find(x => x.id===id);
  if (!row?.ready) throw Error(row?.next ?? 'ID ausente');
  console.log(id,row.title,'· HEAD',row.head);
  const input = createInterface({input:process.stdin,output:process.stdout,crlfDelay:Infinity});
  const lines = input[Symbol.asyncIterator]();
  async function ask(prompt:string) {
    process.stdout.write(prompt+' ');
    const line = await lines.next();
    if (line.done) throw Error('Roteiro interrompido. Respostas anteriores preservadas.');
    return line.value.trim();
  }
  try {
    for (let i=0;i<row.steps.length;i++) {
      const item = row.steps[i];
      console.log('\n'+(i+1)+'/'+row.steps.length,item.expected,'·',item.last?.result ?? 'pendente');
      const answer = await ask('1 passou · 2 falhou · 3 não testado · Enter mantém >');
      if (!answer) continue;
      if (!/^[123]$/.test(answer)) throw Error('Escolha 1, 2 ou 3.');
      const note = await ask('Observação e evidência ou motivo >');
      row = record(root,id,row.token,actor,i+1,choices[Number(answer)-1],note);
      if (!row.ready) { console.log(row.next); return; }
    }
    if (row.steps.every(s => s.last?.result==='passou')) {
      if (await ask('Digite ACEITAR para confirmar o aceite funcional >') === 'ACEITAR') {
        record(root,id,row.token,actor,0,'aceita','Confirmação explícita no roteiro');
        console.log('Aceite registrado.');
        return;
      }
    }
    console.log('Aceite pendente. Retome com pnpm qa',id,actor);
  } finally { input.close(); }
}
main().catch(e => { console.error(e.message); process.exitCode=1; });
