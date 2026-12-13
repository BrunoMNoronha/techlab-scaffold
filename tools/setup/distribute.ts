import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,lstatSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const sha=(data:Buffer)=>createHash('sha256').update(data).digest('hex');
export function distribute(root:string){
  const git=(...args:string[])=>execFileSync('git',args,{cwd:root,stdio:'pipe',maxBuffer:32*1024*1024});
  const commit=git('rev-parse','--verify','HEAD').toString().trim();
  if(git('rev-parse','--show-prefix').toString().trim()||git('status','--porcelain','--untracked-files=no').length)
    throw Error('Use a raiz de uma revisão limpa do scaffold.');
  const blob=(name:string)=>git('show',commit+':'+name);
  const manifest=JSON.parse(blob('tools/setup/manifest.json').toString()) as {files:string[];projectHash:string};
  if(sha(blob('PROJECT.md'))!==manifest.projectHash)throw Error('PROJECT.md não corresponde ao modelo vazio.');
  const paths=manifest.files;
  if(new Set(paths).size!==paths.length||!['.gitattributes','setup.cmd','setup.sh','tools/setup/platform.ts','tools/setup/update.ts','CHANGELOG.md','PROJECT.md','setup.mjs','tools/setup/manifest.json','tools/setup/cli.ts','tools/web/pnpm-lock.yaml',
      'tools/audit/pnpm-lock.yaml','pnpm-lock.yaml','package.json','.gitignore'].every(x=>paths.includes(x)))
    throw Error('Manifesto incompleto.');
  const regular=new Set(git('ls-tree','-rz',commit).toString().split('\0').filter(x=>/^100(644|755) blob /.test(x)).map(x=>x.split('\t')[1]));
  for(const p of paths){
    if(!regular.has(p) || !(['.gitignore','.gitattributes','setup.cmd','setup.sh'].includes(p)||/^(?:(?:tools|docs|design)\/)?[a-zA-Z0-9_][\w./-]*\.(ts|js|mjs|jsx|css|html|md|json|yaml)$/.test(p))
      || /^(app|upload)\/|(^|\/)(dist|node_modules|\.\.?|F-\d+[^/]*)(\/|$)|(^|\/)\./.test(p)&&!['.gitignore','.gitattributes'].includes(p))
      throw Error('Entrada inadequada no manifesto: '+p);
  }
  const pkg=JSON.parse(blob('package.json').toString());
  if(!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(pkg.version))throw Error('Versão inválida.');
  const name='techlab-scaffold-'+pkg.version+'-'+commit.slice(0,12);
  const zip=git('archive','--format=zip','--prefix='+name+'/',commit,'--',...paths);
  const out=join(root,'dist');
  mkdirSync(out,{recursive:true});
  if(!lstatSync(out).isDirectory())throw Error('Destino inválido.');
  const file=join(out,name+'.zip');
  const metadata=join(out,name+'.json');
  if(existsSync(metadata)||existsSync(file)||existsSync(file+'.sha256'))throw Error('Arquivo de distribuição já existe.');
  const digest=sha(zip);
  writeFileSync(file,zip,{flag:'wx'});
  writeFileSync(file+'.sha256',digest+'  '+name+'.zip\n',{flag:'wx'});
  writeFileSync(metadata,JSON.stringify({version:pkg.version,tag:"v"+pkg.version,commit,archive:name+".zip",sha256:digest,files:paths.length},null,2)+"\n",{flag:"wx"});
  return {file,commit,sha256:digest,files:paths.length};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{console.log(JSON.stringify(distribute(process.cwd()),null,2))}
  catch(e){console.error(e instanceof Error&&!('code' in e)?e.message:'Confira o Git, o manifesto e o destino.');process.exitCode=1}
}
