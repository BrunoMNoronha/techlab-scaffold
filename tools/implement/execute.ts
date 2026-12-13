import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { board } from '../qa/model.ts';
import { features } from '../plan/features.ts';
import { review } from '../review/review.ts';

type Reservation = { id:string; owner:string; hash:string; baseline:string; dependencies:string[] };
export type State = { active: Reservation[]; deliveries: (Reservation & { commit:string; date:string })[] };

export function execute(root:string, id:string, owner:string, action='reserve', sha='', edit?: (head:string)=>string) {
  if (!id || !owner || !/^F-\d{3,}$/.test(id) || !/^[\w.-]{1,64}$/.test(owner))
    throw Error('Informe ID e executor, por exemplo F-001 dev-1');
  if (!['reserve','--release','--deliver'].includes(action)) throw Error('Ação inválida');
  const dir = join(root,'.techlab-local');
  mkdirSync(dir,{recursive:true});
  if (!lstatSync(dir).isDirectory()) throw Error('Pasta local inválida');
  const lock = join(dir,'lock');
  try { mkdirSync(lock); } catch { throw Error('Estado ocupado ou inacessível. Tente novamente.'); }
  try {
    const file = join(dir,'state.json');
    const state:State = existsSync(file) ? JSON.parse(readFileSync(file,'utf8')) : {active:[],deliveries:[]};
    function persist() {
      const tmp = join(lock,'new.json');
      writeFileSync(tmp, JSON.stringify(state,null,2)+'\n',{flag:'wx'});
      renameSync(tmp,file);
    }
    const current = state.active.find(x => x.id === id);
    if (current && current.owner !== owner) throw Error('Reservada por '+current.owner);
    if (!current && action !== 'reserve') throw Error('Sem reserva');
    if (action === '--release') {
      state.active = state.active.filter(x => x !== current);
      persist();
      return id+' liberada';
    }
    if (!current && state.active.some(x => x.owner === owner)) throw Error('Executor já possui reserva');
    const app = join(root,'app');
    const git = (...args:string[]) => execFileSync('git',args,{cwd:app,encoding:'utf8',stdio:'pipe'}).trim();
    if (!existsSync(join(app,'.git')) || !lstatSync(app).isDirectory()
        || realpathSync(git('rev-parse','--show-toplevel')) !== realpathSync(app))
      throw Error('Execute pnpm activate para preparar app/');
    const head = git('rev-list','--all','--max-count=1') ? git('rev-parse','--verify','HEAD') : '';
    const items = features(join(root,'docs/specs'));
    const task = items.find(f => f.id === id);
    if (!task) throw Error('Funcionalidade ausente');
    const revision = review(root,id);
    if (!revision.accepted) throw Error('Aceite pendente: '+id);
    const dependencies:string[] = [];
    const phases = task.dependencias.length ? board(root).rows : [];
    const visited = new Set<string>();
    function check(dep:string) {
      if (visited.has(dep)) return;
      visited.add(dep);
      const r = review(root,dep);
      const delivery = state.deliveries.findLast(d => d.id === dep && d.hash === r.hash);
      if (!r.accepted || !delivery || !/^[a-f0-9]{40,64}$/.test(delivery.commit))
        throw Error('Dependência pendente: '+dep);
      const phase = phases.find(row => row.id===dep)?.phase;
      if (phase !== 'Aceita' && phase !== 'Em teste') throw Error('Dependência pendente: '+dep);
      git('merge-base','--is-ancestor',delivery.commit,'HEAD');
      dependencies.push(dep+' '+delivery.commit);
      items.find(f => f.id === dep)!.dependencias.forEach(check);
    }
    task.dependencias.forEach(check);
    if (current && (current.hash !== revision.hash || current.dependencies.join() !== dependencies.join()))
      throw Error('Reserva desatualizada. Libere e revise novamente.');
    if (edit) {
      if (!current || action !== 'reserve') throw Error('Reserva ativa obrigatória');
      return edit(head);
    }
    if (current && action === '--deliver') {
      if (!sha || sha !== head || sha === current.baseline || git('status','--porcelain'))
        throw Error('Informe o SHA completo de um novo HEAD com app/ limpa');
      if (current.baseline) git('merge-base','--is-ancestor',current.baseline,head);
      const changed = current.baseline
        ? git('diff','--name-only',current.baseline,head)
        : git('ls-tree','-r','--name-only',head);
      if (!changed) throw Error('Entrega sem alterações em app/');
      state.deliveries.push({...current,commit:head,date:new Date().toISOString()});
      state.active = state.active.filter(x => x !== current);
      persist();
      return id+' entregue para testes em '+head;
    }
    if (!current) {
      state.active.push({id,owner,hash:revision.hash,baseline:head,dependencies});
      persist();
    }
    return ['# '+id+' · '+task.titulo,'Executor: '+owner,'Revisão: '+revision.hash,
      'Dependências: '+(dependencies.join(', ') || 'nenhuma'),
      'Altere somente app/. Pare diante de conflitos. Registre os testes por critério e entregue o commit.',
      revision.snapshot].join('\n\n');
  } finally { rmSync(lock,{recursive:true,force:true}); }
}
