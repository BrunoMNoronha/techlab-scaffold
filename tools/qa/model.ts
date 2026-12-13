import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { State } from '../implement/execute.ts';
import { features } from '../plan/features.ts';
import { review } from '../review/review.ts';

export const choices = ['passou','falhou','não testado'];
type Entry = { id:string; hash:string; commit:string; delivery:string; head:string; step:number;
  expected:string; result:string; note:string; actor:string; date:string };
export function local(root:string) {
  const dir = join(root,'.techlab-local');
  mkdirSync(dir,{recursive:true});
  if (!lstatSync(dir).isDirectory()) throw Error('Pasta local inválida');
  return dir;
}
function read(file:string, fallback:unknown) {
  if (!existsSync(file)) return fallback;
  if (!lstatSync(file).isFile()) throw Error('Registro inválido');
  return JSON.parse(readFileSync(file,'utf8'));
}
export function board(root:string) {
  const dir = local(root);
  const state:State = read(join(dir,'state.json'),{active:[],deliveries:[]});
  const history:Entry[] = read(join(dir,'qa.json'),[]);
  const specs = join(root,'docs/specs');
  const tasks = readdirSync(specs).some(f => /^F-.*\.md$/.test(f)) ? features(specs) : [];
  const git = (...args:string[]) => execFileSync('git',args,{cwd:join(root,'app'),encoding:'utf8',stdio:'pipe'}).trim();
  let head = '', clean = false;
  try {
    if (lstatSync(join(root,'app')).isDirectory() && existsSync(join(root,'app/.git')) && !git('rev-parse','--show-prefix')) {
      head = git('rev-parse','--verify','HEAD');
      clean = !git('status','--porcelain');
    }
  } catch { clean = false; }
  function ancestor(commit:string) {
    if (!head || !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(commit)) return false;
    try { git('merge-base','--is-ancestor',commit,head); return true; } catch { return false; }
  }
  const delivered = new Map<string,string>();
  const rows = tasks.map(task => {
    const {id,criterios} = task;
    const active = state.active.find(x => x.id === id);
    const d = state.deliveries.findLast(x => x.id === id);
    let phase = 'Planejamento', next = '', hash = '', ready = false;
    let events:Entry[] = [];
    try {
      if (!existsSync(join(root,'design',id+'.md'))) {
        phase = 'Design'; next = 'Registrar conclusão visual em design/'+id+'.md';
      } else {
        const r = review(root,id);
        hash = r.hash;
        const missing = task.dependencias.filter(dep => !delivered.has(dep));
        if (!r.accepted) { phase = 'Revisão'; next = 'pnpm review '+id; }
        else if (active) {
          phase = 'Implementação';
          next = active.hash === hash ? 'Entregar commit' : 'Liberar reserva desatualizada';
        } else if (missing.length) { phase = 'Bloqueada'; next = 'Aguardar '+missing.join(', '); }
        else if (!d || d.hash !== hash) { phase = 'A implementar'; next = 'pnpm implement '+id+' executor'; }
        else if (!ancestor(d.commit)) { phase = 'Bloqueada'; next = 'Conferir histórico de app/'; }
        else if (d.dependencies.some(x => { const [key,sha] = x.split(' '); return delivered.get(key)!==sha; })) {
          phase = 'Bloqueada'; next = 'Reentregar com dependências atuais';
        } else {
          const all = history.filter(e => e.id===id && e.hash===hash && e.commit===d.commit && e.delivery===d.date);
          const accepted = all.findLast(e => e.result==='aceita' && ancestor(e.head));
          const failed = all.findLast(e => e.result==='falhou');
          events = all.filter(e => e.head===(accepted?.head ?? failed?.head ?? head));
          if (failed) { phase = 'Correção'; next = 'Corrigir e entregar novo commit'; }
          else {
            delivered.set(id,d.commit);
            if (accepted) { phase = 'Aceita'; next = 'Concluída'; }
            else if (!clean) { phase = 'Bloqueada'; next = 'Limpar árvore de app/'; }
            else { phase = 'Em teste'; next = 'pnpm qa '+id+' executor'; ready = true; }
          }
        }
      }
    } catch (e) { next = (e as Error).message; }
    const steps = criterios.map((expected,i) => ({expected,last:events.findLast(e => e.step===i+1)}));
    const token = JSON.stringify([hash,d?.commit,d?.date,head,events.length]);
    return {id,title:task.titulo,owner:active?.owner ?? d?.owner ?? '—',phase,next,steps,ready,token,
      hash,head,commit:d?.commit ?? '',delivery:d?.date ?? ''};
  });
  const count = rows.filter(r => r.phase==='Aceita').length;
  const summary = rows.length ? count+' de '+rows.length+' aceitas · '+Math.round(100*count/rows.length)+'%' : 'Escopo pendente';
  return {rows,summary};
}

export function record(root:string,id:string,token:string,actor:string,step:number,result:string,note:string) {
  const dir = local(root);
  const lock = join(dir,'lock');
  mkdirSync(lock);
  try {
    const row = board(root).rows.find(x => x.id===id);
    if (!row?.ready || row.token!==token) throw Error('Estado alterado ou bloqueado. Reabra o roteiro.');
    if (!actor.trim() || !note.trim()) throw Error('Informe executor e evidência ou motivo');
    if (step===0) {
      if (result!=='aceita' || !row.steps.every(s => s.last?.result==='passou')) throw Error('Critérios pendentes');
    } else if (!Number.isInteger(step) || !row.steps[step-1] || !choices.includes(result)) throw Error('Resultado inválido');
    const file = join(dir,'qa.json');
    const history:Entry[] = read(file,[]);
    const {hash,commit,delivery,head} = row;
    history.push({id,hash,commit,delivery,head,actor,step,result,note,date:new Date().toISOString(),
      expected:step ? row.steps[step-1].expected : 'Aceite humano'});
    const tmp = join(lock,'qa.json');
    writeFileSync(tmp,JSON.stringify(history,null,2)+'\n',{flag:'wx'});
    renameSync(tmp,file);
  } finally { rmSync(lock,{recursive:true,force:true}); }
  return board(root).rows.find(x => x.id===id)!;
}
