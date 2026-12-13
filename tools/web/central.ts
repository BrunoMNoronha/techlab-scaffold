import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { APP_README, APP_GITIGNORE } from '../activate/activate.ts';
import { execute, type State } from '../implement/execute.ts';
import { board, record, local } from '../qa/model.ts';
import { review } from '../review/review.ts';
import { scan } from '../release/scan.ts';

function hash(text:string) {
  return createHash('sha256').update(text).digest('hex');
}
function textFile(path:string) {
  const stat=lstatSync(path,{throwIfNoEntry:false});
  if (!stat) return null;
  if (!stat.isFile() || stat.size>250000) throw Error('Use um arquivo de texto regular de até 250 KB.');
  return new TextDecoder('utf-8',{fatal:true}).decode(readFileSync(path));
}
function put(path:string, original:string|null, text:string) {
  if (Buffer.byteLength(text)>250000 || text.includes('\0')) throw Error('Texto inválido ou maior que 250 KB.');
  mkdirSync(dirname(path),{recursive:true});
  if (original===null) return writeFileSync(path,text,{flag:'wx'});
  const temp=path+'.'+randomUUID();
  writeFileSync(temp,text,{flag:'wx',mode:lstatSync(path).mode & 0o777});
  try {
    if (textFile(path)!==original) throw Error('Arquivo alterado. Atualize a central.');
    renameSync(temp,path);
  } finally {rmSync(temp,{force:true});}
}
export function source(app:string,path:string) {
  if (typeof path!=='string' || !/^(?:[a-zA-Z0-9_][\w-]*\/)*[\w][\w.-]*\.(?:html|js|jsx|ts|tsx|css|md|mjs|json)$/.test(path))
    throw Error('Use um caminho relativo de código ou documentação dentro de app/.');
  let dir=app;
  for (const part of path.split('/').slice(0,-1)) {
    dir=join(dir,part);
    const stat=lstatSync(dir,{throwIfNoEntry:false});
    if (stat && (!stat.isDirectory() || existsSync(join(dir,'.git')))) throw Error('Diretório inválido');
  }
  const file=join(app,path);
  const text=textFile(file);
  scan(path,Buffer.from(text??''));
  return {file,text};
}

type Request = { action:string; id:string; actor:string; version:string; confirm?:boolean;
  path:string; text:string; original:string|null; step:number; result:string; note:string; sha:string };
export function central(root:string, id:string) {
  if (typeof id!=='string' || !/^F-\d{3,}$/.test(id)) throw Error('ID inválido');
  const row=board(root).rows.find(r=>r.id===id);
  if (!row) throw Error('Funcionalidade ausente');
  const dir=join(root,'design');
  const stat=lstatSync(dir,{throwIfNoEntry:false});
  if (stat && !stat.isDirectory()) throw Error('Diretório de design inválido');
  const visual=textFile(join(dir,id+'.md'));
  const state:State=JSON.parse(textFile(join(local(root),'state.json'))??'{"active":[],"deliveries":[]}');
  const active=state.active.find(a=>a.id===id);
  const revision=row.hash?review(root,id):null;
  const version=hash(JSON.stringify([row,visual,active,revision?.accepted]));
  return {row,visual,revision,version,active,reservations:state.active};
}

export function act(root:string,b:Request) {
  const {row,visual,version,active,revision}=central(root,b.id);
  if (b.version!==version) throw Error('Estado alterado. Atualize a central e revise novamente.');
  const {id,actor,action}=b;
  if (typeof actor!=='string' || !actor.trim() || /[\r\n]/.test(actor)) throw Error('Informe o responsável.');
  if (['approve','commit','release','deliver','accept'].includes(action) && b.confirm!==true)
    throw Error('Confirmação explícita obrigatória.');
  switch(action) {
    case 'design':
      if (!b.text.trim()) throw Error('Registre a conclusão visual.');
      put(join(root,'design',id+'.md'),visual,b.text);
      return 'Design salvo';
    case 'approve':
      if (!revision || revision.hash!==b.sha) throw Error('Confira a revisão atual.');
      review(root,id,{name:actor,hash:b.sha});
      return 'Especificação aprovada';
    case 'reserve': return execute(root,id,actor);
    case 'release': return execute(root,id,actor,'--release');
    case 'deliver': return execute(root,id,actor,'--deliver',b.sha);
    case 'test':
      if (!Number.isInteger(b.step) || b.step<1) throw Error('Informe um critério.');
      record(root,id,row.token,actor,b.step,b.result,b.note);
      return 'Resultado registrado';
    case 'accept':
      record(root,id,row.token,actor,0,'aceita','Confirmação explícita na central web');
      return 'Aceite funcional registrado';
    case 'open':
    case 'commit':
      if (!active || active.owner!==actor) throw Error('Somente o titular pode editar.');
      return execute(root,id,actor,'reserve','',head=>{
        const app=join(root,'app');
        const {file,text}=source(app,b.path);
        if (action==='open') return JSON.stringify({text});
        if (b.original!==text || head!==row.head) throw Error('Arquivo ou commit alterado. Reabra o editor.');
        if (!b.text.trim() || b.text===text) throw Error('Informe uma alteração.');
        scan(b.path,Buffer.from(b.text));
        const git=(...args:string[])=>execFileSync('git',args,{cwd:app,encoding:'utf8',stdio:'pipe'}).trim();
        const names=[b.path];
        if (!head) {
          for(const [name,template] of [['README.md',APP_README],['.gitignore',APP_GITIGNORE]]) {
            if (b.path!==name && textFile(join(app,name))===template) names.push(name);
          }
        }
        if (git('status','--porcelain','--untracked-files=all').split('\n').some(line=>
          line && !(line.startsWith('?? ') && names.includes(line.slice(3)))))
          throw Error('Há mudanças externas em app/. Revise-as antes de criar o commit.');
        try { git('var','GIT_AUTHOR_IDENT'); git('var','GIT_COMMITTER_IDENT'); }
        catch { throw Error('Configure a identidade do Git em app/ antes de criar o commit.'); }
        put(file,text,b.text);
        try {
          git('add','--',...names);
          git('commit','--only','-m',id+' · '+b.path,'--',...names);
          return 'Commit local '+git('rev-parse','HEAD');
        } catch { throw Error('Arquivo salvo em app/. Confira o estado do Git antes de continuar.'); }
      });
    default: throw Error('Ação desconhecida.');
  }
}
