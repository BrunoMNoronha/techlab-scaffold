import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, linkSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { board, local } from '../qa/model.ts';
import { scan } from './scan.ts';

function digest(data:Buffer) {
  return createHash('sha256').update(data).digest('hex');
}

export function release(root:string, pack=false) {
  const dir = local(root);
  const lock = join(dir,'lock');
  mkdirSync(lock);
  try {
    const app = join(root,'app');
    const git = (...args:string[]) => execFileSync('git',['--no-replace-objects',...args],
      {cwd:app,stdio:'pipe',maxBuffer:64*1024*1024});
    if (!existsSync(app)) throw Error('Execute pnpm activate e entregue a aplicação antes de verificar.');
    if (!lstatSync(app).isDirectory() || !existsSync(join(app,'.git')) ||
        realpathSync(git('rev-parse','--show-toplevel').toString().trim()) !== realpathSync(app))
      throw Error('Repositório app/ inválido');
    if (!git('rev-list','--all','--max-count=1').length) throw Error('Aplicação sem commits');
    const head = git('rev-parse','--verify','HEAD').toString().trim();
    function validate() {
      if (git('status','--porcelain','--untracked-files=all').length) throw Error('Árvore de app/ suja');
      if (git('rev-parse','HEAD').toString().trim()!==head) throw Error('HEAD alterado');
      const {rows} = board(root);
      if (!rows.length) throw Error('Escopo pendente');
      const pending = rows.filter(r => r.phase!=='Aceita' || r.head!==head);
      if (pending.length) throw Error('Aceite pendente: '+pending.map(r=>r.id).join(', '));
      if (!rows.some(r => r.steps.every(s=>s.last?.head===head && s.last.result==='passou')))
        throw Error('HEAD sem aceite direto. Faça nova entrega e testes.');
      const state = JSON.parse(readFileSync(join(dir,'state.json'),'utf8'));
      if (state.active.length) throw Error('Há reservas ativas');
    }
    validate();
    const files = new Map<string,string>();
    const stage = join(lock,'app');
    const tree = new TextDecoder('utf-8',{fatal:true}).decode(git('ls-tree','-rz',head));
    for (const entry of tree.split('\0').filter(Boolean)) {
      const [meta,path,...extra] = entry.split('\t');
      const [mode,type,oid] = meta.split(' ');
      if (extra.length || !path || /[\\:\x00-\x1f]/.test(path) || path.split('/').some(x=>!x || x==='.' || x==='..'))
        throw Error('Caminho inválido na entrega');
      if (type!=='blob' || !['100644','100755'].includes(mode)) throw Error('Link ou submódulo: '+path);
      if (Number(git('cat-file','-s',oid))>64*1024*1024) throw Error('Arquivo acima de 64 MiB: '+path);
      const data = git('cat-file','blob',oid);
      scan(path,data);
      if (path==='README.md' && !data.toString().trim()) throw Error('README.md vazio');
      files.set(path,digest(data));
      if (pack) {
        const dest = join(stage,path);
        mkdirSync(dirname(dest),{recursive:true});
        writeFileSync(dest,data,{flag:'wx',mode:mode==='100755'?0o755:0o644});
      }
    }
    if (!files.has('README.md')) throw Error('Inclua README.md em app/');
    const summary = {commit:head,files:files.size};
    if (!pack) { validate(); return summary; }
    const archive = join(lock,'app.tar.gz');
    const output = join(dir,'app-'+head+'.tar.gz');
    const extracted = join(lock,'isolado');
    mkdirSync(extracted);
    const env = {...process.env};
    delete env.TAR_OPTIONS;
    const tar = (...args:string[]) => execFileSync('tar',args,{env,stdio:'pipe'});
    tar('-czf',archive,'-C',stage,'.');
    tar('-xzf',archive,'-C',extracted);
    for (const path of readdirSync(extracted,{recursive:true,encoding:'utf8'})) {
      const dest = join(extracted,path);
      const stat = lstatSync(dest);
      if (stat.isDirectory()) continue;
      const name = path.replaceAll('\\','/');
      if (!stat.isFile() || files.get(name)!==digest(readFileSync(dest))) throw Error('Conteúdo divergente');
      files.delete(name);
    }
    if (files.size) throw Error('Pacote incompleto');
    const sha256 = digest(readFileSync(archive));
    validate();
    if (existsSync(output)) throw Error('Pacote já existe. Nenhum arquivo substituído.');
    linkSync(archive,output);
    return {...summary,output,sha256};
  } finally { rmSync(lock,{recursive:true,force:true}); }
}
