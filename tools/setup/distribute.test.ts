import {expect,it} from 'vitest';
import {distribute} from './distribute.ts';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';

it('distribui somente a lista permitida e exige projeto vazio',()=>{
  const root=mkdtempSync(join(tmpdir(),'dist-'));
  const git=(...args:string[])=>execFileSync('git',args,{cwd:root,stdio:'pipe'});
  const commit=()=>{
    git('add','-f','.');
    git('-c','user.name=Teste','-c','user.email=teste@example.invalid','commit','-qm','Teste');
  };
  try{
    git('init','-q');
    const files=['.gitattributes','setup.cmd','setup.sh','tools/setup/platform.ts','tools/setup/update.ts','CHANGELOG.md','.gitignore','package.json','setup.mjs','PROJECT.md','pnpm-lock.yaml','tools/setup/cli.ts',
      'tools/setup/manifest.json','tools/audit/pnpm-lock.yaml','tools/web/pnpm-lock.yaml'];
    for(const path of files){
      mkdirSync(dirname(join(root,path)),{recursive:true});
      writeFileSync(join(root,path),'teste');
    }
    writeFileSync(join(root,'package.json'),'{"version":"0.1.0"}');
    writeFileSync(join(root,'tools/setup/manifest.json'),JSON.stringify({files,projectHash:createHash('sha256').update('teste').digest('hex')}));
    writeFileSync(join(root,'privado.txt'),'omitido');
    commit();
    const result=distribute(root);
    expect(JSON.parse(readFileSync(result.file.replace(/\.zip$/,'.json'),'utf8'))).toMatchObject({
      version:'0.1.0',tag:'v0.1.0',commit:result.commit,sha256:result.sha256,files:files.length
    });
    const zip=readFileSync(result.file);
    expect(zip.includes(Buffer.from('setup.mjs'))).toBe(true);
    expect(zip.includes(Buffer.from('privado.txt'))).toBe(false);
    expect(createHash('sha256').update(zip).digest('hex')).toBe(result.sha256);
    expect(()=>distribute(root)).toThrow('já existe');
    writeFileSync(join(root,'setup.mjs'),'api'+'Key=FICTICIO');
    commit();
    expect(()=>distribute(root)).toThrow('credencial');
    writeFileSync(join(root,'PROJECT.md'),'preenchido');
    expect(()=>distribute(root)).toThrow('limpa');
    commit();
    expect(()=>distribute(root)).toThrow('vazio');
  }finally{rmSync(root,{recursive:true,force:true})}
});
