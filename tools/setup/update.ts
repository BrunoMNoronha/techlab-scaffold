import {execFileSync} from 'node:child_process';
import {lstatSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {local} from '../qa/model.ts';
import {settings} from './settings.ts';

const origin='https://github.com/BrunoMNoronha/techlab-scaffold.git';
const m12='4df04103cd0a798212581435d7b1dd9d209f696d';
const stable=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
function compare(a:string,b:string){
  const x=a.split('.').map(BigInt),y=b.split('.').map(BigInt);
  for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i]?1:-1;
  return 0;
}
export function latest(current:string,versions:string[]){
  if(!stable.test(current))throw Error('Versão local inválida.');
  return versions.filter(v=>stable.test(v)&&v.split('.')[0]===current.split('.')[0])
    .reduce((best,v)=>compare(v,best)>0?v:best,current);
}
function managed(path:string){
  return ['package.json','pnpm-lock.yaml','setup.mjs','setup.sh','setup.cmd','tsconfig.json','vitest.config.ts'].includes(path)||
    /^tools\/(?:[\w-]+\/)+[\w-]+(?:\.[\w-]+)+$/.test(path)&&!path.endsWith('.md')&&!/(node_modules|dist)\//.test(path);
}
function read(root:string,path:string){
  let file=root;
  for(const part of path.split('/')){
    file=join(file,part);
    const s=lstatSync(file,{throwIfNoEntry:false});
    if(!s)return null;
    if(file===join(root,path)?!s.isFile():!s.isDirectory())throw Error('Caminho inválido: '+path);
  }
  return readFileSync(file);
}
function put(root:string,path:string,data:Buffer){
  mkdirSync(dirname(join(root,path)),{recursive:true});
  writeFileSync(join(root,path),data,{flag:'wx'});
}
function same(a:Buffer|null,b:Buffer|null){
  return a===null?b===null:b!==null&&a.toString().replaceAll('\r\n','\n')===b.toString().replaceAll('\r\n','\n');
}
function install(root:string){
  execFileSync(process.execPath,['setup.mjs','--yes'],{cwd:root,stdio:'inherit'});
}
export function update(root:string,apply=false,url=origin,setup=install){
  const pkg=JSON.parse(read(root,'package.json')?.toString()||'{}');
  if(pkg.name!=='techlab-scaffold'||typeof pkg.version!=='string')throw Error('Raiz inválida.');
  const current:string=pkg.version;
  const dir=mkdtempSync(join(tmpdir(),'techlab-update-'));
  const git=(...args:string[])=>execFileSync('git',args,{cwd:dir,stdio:'pipe',timeout:90000,
    env:{...process.env,GIT_TERMINAL_PROMPT:'0'},maxBuffer:16*1024*1024});
  try{
    git('init','--bare','-q');
    const tags=new Map<string,string>();
    for(const line of git('ls-remote','--refs','--tags',url,'v*').toString().split('\n')){
      const match=/^([0-9a-f]{40})\s+refs\/tags\/v(.+)$/.exec(line);
      if(match)tags.set(match[2],match[1]);
    }
    const version=latest(current,[...tags.keys()]);
    if(version===current)return {current,version,applied:false,changes:[]};
    const base=current==='0.1.0'&&url===origin?m12:tags.get(current);
    if(!base)throw Error('Base instalada sem tag oficial. Aguarde a publicação.');
    const target=tags.get(version)!;
    git('fetch','--quiet','--no-tags','--depth=1',url,base,target);
    function snapshot(ref:string,expected:string){
      const blob=(p:string)=>{
        const data=git('show',ref+'^{commit}:'+p);
        return p==='setup.cmd'?Buffer.from(data.toString().replace(/\r?\n/g,'\r\n')):data;
      };
      const info=JSON.parse(blob('package.json').toString());
      if(info.name!==pkg.name||info.version!==expected)throw Error('Tag e pacote divergentes.');
      const files:string[]=JSON.parse(blob('tools/setup/manifest.json').toString()).files;
      if(!['package.json','setup.mjs','tools/setup/manifest.json'].every(p=>files.includes(p)))throw Error('Manifesto incompleto.');
      return new Map(files.filter(managed).map(p=>[p,blob(p)]));
    }
    const old=snapshot(base,current),next=snapshot(target,version);
    const changes:Array<{path:string,before:Buffer|null,after:Buffer|null}>=[];
    for(const path of new Set([...old.keys(),...next.keys()])){
      const a=old.get(path)??null,b=next.get(path)??null;
      if(same(a,b))continue;
      const before=read(root,path);
      if(same(before,b))continue;
      if(!same(before,a))throw Error('Conflito local: '+path);
      changes.push({path,before,after:b});
    }
    const report={current,version,target,changes:changes.map(x=>x.path),applied:apply};
    if(!apply)return report;
    settings(root);
    if(!lstatSync(join(root,'app'),{throwIfNoEntry:false})?.isDirectory()||
       !lstatSync(join(root,'app','.git'),{throwIfNoEntry:false})?.isDirectory()||
       !lstatSync(join(root,'.git'),{throwIfNoEntry:false})?.isDirectory())
      throw Error('Ative o projeto antes de atualizar.');
    const state=local(root),lock=join(state,'update.lock');
    writeFileSync(lock,version,{flag:'wx'});
    try{
      const backup=mkdtempSync(join(state,'backup-'+current+'-'));
      for(const c of changes)if(c.before)put(backup,c.path,c.before);
      put(backup,'restore.json',Buffer.from(JSON.stringify({current,version,target,added:changes.filter(c=>!c.before).map(c=>c.path)},null,2)));
      const done:typeof changes=[];
      try{
        for(const c of changes){
          if(!same(read(root,c.path),c.before))throw Error('Mudança concorrente em '+c.path);
          if(c.before)rmSync(join(root,c.path));
          done.push(c);
          if(c.after)put(root,c.path,c.after);
        }
        setup(root);
        return {...report,backup};
      }catch{
        const pending=[];
        for(const c of done.reverse()){
          try{
            const value=read(root,c.path);
            if(value&&!same(value,c.after))throw Error();
            if(value)rmSync(join(root,c.path));
            if(c.before)put(root,c.path,c.before);
          }catch{pending.push(c.path)}
        }
        throw Error((pending.length?'Restauração manual: '+pending.join(', '):'Fontes restauradas. Repita node setup.mjs --yes.')+' Backup: '+backup);
      }
    }finally{rmSync(lock,{force:true})}
  }finally{rmSync(dir,{recursive:true,force:true})}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const args=process.argv.slice(2);
    if(args.length>1||args.some(a=>!['--check','--apply'].includes(a)))throw Error('Use --check ou --apply.');
    console.log(JSON.stringify(update(resolve(process.cwd()),args[0]==='--apply'),null,2));
  }catch(e){
    console.error(e instanceof Error&&!('code' in e)&&!('status' in e)?e.message:'Verifique o acesso ao GitHub, permissões e o bloqueio de atualização local.');
    process.exitCode=1;
  }
}
