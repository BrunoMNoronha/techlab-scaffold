import {scan} from '../release/scan.ts';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,lstatSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const sha=(data:Buffer)=>createHash('sha256').update(data).digest('hex');
// Apenas revisões exatas dos exemplos fictícios e do controle de versão do QA.
const reviewed:Record<string,string>={
  "tools/activate/activate.test.ts": "b64fc94f72b1d1c55b6ea146fb5ead6f9dbf407d38c52bd929de2902effb3f46",
  "tools/agents/runner.test.ts": "a8ee7b710692c47249ab1106a4e7c3e3e09c7fd2c8f2f913d94917283b76a543",
  "tools/qa/model.ts": "b9b7f93575495cbf6aa40c29a0c784770d226e8e6c5e34b0bc6df5b63fbfeebb",
  "tools/release/release.test.ts": "20135f71db4b61a9fc4c2b196d235e30b50f7c6e451b94c05fb69a7494c77b0c",
  "tools/web/central.test.ts": "25cbf644904069479408bb2ad6cd05e64f25d7a890ff7f93dc53cd4829e9776e"
};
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
    const content=blob(p);
    if(sha(content)!==reviewed[p])scan(p,content);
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
