import {invocation} from './platform.ts';
import {spawnSync} from 'node:child_process';
import {accessSync,constants,existsSync,lstatSync,readFileSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
import {satisfiesMinimum,MIN_GIT_VERSION} from '../activate/activate.ts';
import {providers,environment,type Provider} from '../agents/providers.ts';
import {profiles,settings} from './settings.ts';

function probe(cwd:string,bin:string,args:string[]){
  const call=invocation(bin,args);
  const r=spawnSync(call.command,call.args,{cwd,encoding:'utf8',stdio:['ignore','pipe','ignore'],timeout:8000,
    env:{...process.env,COREPACK_ENABLE_NETWORK:'0',GIT_OPTIONAL_LOCKS:'0'}});
  return r.status===0?r.stdout.trim():null;
}
export function manager(root:string){
  const installed=probe(root,'pnpm',['--version']);
  if(installed)return {command:'pnpm',args:[] as string[],version:installed};
  const version=probe(root,'corepack',['pnpm','--version']);
  return version?{command:'corepack',args:['pnpm'],version}:null;
}
type Check={item:string;level:'ok'|'aviso'|'pendente'|'erro';detail:string};
export function doctor(root:string,profile=settings(root).profile,pm=manager(root)){
  if(!profiles.includes(profile))throw Error('Perfil inválido.');
  const checks:Check[]=[];
  const add=(item:string,level:Check['level'],detail:string)=>checks.push({item,level,detail});
  const required=(item:string,ok:boolean,detail:string,help:string)=>add(item,ok?'ok':'erro',ok?detail:help);
  const pkg=JSON.parse(readFileSync(join(root,'package.json'),'utf8'));
  required('Node.js',satisfiesMinimum(process.versions.node,pkg.engines.node),process.versions.node,'Instale Node.js 24.');
  const expected=pkg.packageManager.split('@')[1];
  const actual=pm?.version.match(/^\d+\.\d+\.\d+$/)?.[0];
  if(!actual||!satisfiesMinimum(actual,'>=10'))add('pnpm','erro','Disponibilize pnpm '+expected+' no PATH ou pelo Corepack local.');
  else add('pnpm',actual===expected?'ok':'aviso',actual+(actual===expected?'':' · versão declarada '+expected));
  const version=probe(root,'git',['--version'])?.match(/\d+\.\d+(?:\.\d+)?/)?.[0];
  required('Git',!!version&&satisfiesMinimum(version,'>='+MIN_GIT_VERSION),version??'','Instale Git 2.28 ou posterior.');
  try{accessSync(root,constants.W_OK);add('Pasta','ok','Gravação permitida')}
  catch{add('Pasta','erro','Escolha uma cópia com acesso de escrita.')}
  const ignores=existsSync(join(root,'.gitignore'))?readFileSync(join(root,'.gitignore'),'utf8').split(/\r?\n/):[];
  required('Exclusões Git',ignores.includes('/app/')&&ignores.includes('/.techlab-local/'),'Aplicação e estado local separados.','Restaure /app/ e /.techlab-local/ no .gitignore.');
  const app=join(root,'app');
  const own=(cwd:string)=>{
    const top=probe(cwd,'git',['rev-parse','--show-toplevel']);
    return !!top&&realpathSync(top)===realpathSync(cwd);
  };
  const hasRepo=existsSync(join(root,'.git'));
  const hasApp=lstatSync(app,{throwIfNoEntry:false});
  if(hasRepo&&(!own(root)||probe(root,'git',['ls-files','--','app','.techlab-local'])!==''||
    ['app/','.techlab-local/'].some(p=>probe(root,'git',['check-ignore','-q','--',p])!=='')))
    add('Isolamento','erro','Revise o Git da raiz, as exclusões e o índice.');
  else if(hasApp&&(!hasRepo||!hasApp.isDirectory()||!existsSync(join(app,'.git'))||!own(app)))
    add('Isolamento','erro','Conflito em app/. Preserve o conteúdo e confira os dois repositórios.');
  else if(!hasApp)add('Isolamento','pendente','A ativação criará os repositórios necessários.');
  else add('Isolamento','ok','Dois repositórios independentes.');
  const identity=!!probe(hasApp?.isDirectory()?app:root,'git',['var','GIT_AUTHOR_IDENT'])&&!!probe(hasApp?.isDirectory()?app:root,'git',['var','GIT_COMMITTER_IDENT']);
  add('Identidade Git',identity?'ok':'aviso',identity?'Disponível.':'Configure user.name e user.email em app/ antes de criar commits.');
  const tar=probe(root,'tar',['--version']);
  add('tar',tar?'ok':'aviso',tar?'Disponível.':'Necessário para empacotar a aplicação no M7.');
  for(const [folder,label,packages] of [
    ['','Ferramentas',['vitest','typescript']],
    ['tools/web','Interface web',['vite','react','react-dom']],
    ['tools/audit','Auditorias',['playwright-core','@sparticuz/chromium']]
  ] as const){
    if(folder==='tools/web'&&profile==='cli'||folder==='tools/audit'&&profile!=='full')continue;
    const path=join(root,folder);
    if(!['package.json','pnpm-lock.yaml'].every(f=>lstatSync(join(path,f),{throwIfNoEntry:false})?.isFile()))
      add(label,'erro','Restaure o manifesto e o lockfile em '+(folder||'raiz')+'.');
    else if(packages.some(name=>!existsSync(join(path,'node_modules',name,'package.json'))))
      add(label,'pendente','Execute node setup.mjs --yes para instalar.');
    else add(label,'ok','Dependências presentes.');
  }
  for(const key of Object.keys(providers) as Provider[]){
    const found=!!environment(root,key);
    add(providers[key].label,found?'ok':'aviso',found?'CLI detectada. Login não verificado.':'Opcional. Instale e autentique a CLI para usá-la.');
  }
  return {profile,checks,ready:checks.every(x=>x.level==='ok'||x.level==='aviso')};
}
