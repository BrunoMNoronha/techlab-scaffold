import {afterEach,beforeEach,expect,it} from 'vitest';
import {execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {activate} from '../activate/activate.ts';
import {parse} from './cli.ts';
import {settings,saveSettings} from './settings.ts';
import {doctor} from './doctor.ts';

let root:string;
const pm={command:'pnpm',args:[],version:'10.28.0'};
const config={name:'Kanban',agent:'codex',profile:'cli'};
const git=(...args:string[])=>execFileSync('git',args,{cwd:root,encoding:'utf8'});
beforeEach(()=>{
  root=mkdtempSync(join(tmpdir(),'setup-'));
  writeFileSync(join(root,'package.json'),JSON.stringify({packageManager:'pnpm@10.28.0',engines:{node:'>=22.18'}}));
  writeFileSync(join(root,'.gitignore'),'/app/\n/.techlab-local/\n');
  writeFileSync(join(root,'pnpm-lock.yaml'),'');
});
afterEach(()=>rmSync(root,{recursive:true,force:true}));
it('faz diagnóstico sem criar Git ou preferências e trata falta de pnpm',()=>{
  const report=doctor(root,'cli',null);
  expect(report.checks.find(x=>x.item==='pnpm')?.level).toBe('erro');
  expect(report.ready).toBe(false);
  for(const p of ['.git','.techlab-local','app'])expect(existsSync(join(root,p))).toBe(false);
});
it('distingue dependências de perfis e avisos opcionais',()=>{
  for(const name of ['vitest','typescript']){
    const path=join(root,'node_modules',name);
    mkdirSync(path,{recursive:true});
    writeFileSync(join(path,'package.json'),'{}');
  }
  expect(activate(root).ok).toBe(true);
  expect(doctor(root,'cli',pm).ready).toBe(true);
  expect(doctor(root,'web',pm).ready).toBe(false);
  expect(doctor(root,'full',pm).checks.find(x=>x.item==='Auditorias')?.level).toBe('erro');
});
it('detecta app/ em conflito sem alterar conteúdo',()=>{
  mkdirSync(join(root,'app'));
  writeFileSync(join(root,'app/exemplo'),'preservar');
  expect(doctor(root,'cli',pm).checks.find(x=>x.item==='Isolamento')?.level).toBe('erro');
  expect(readFileSync(join(root,'app/exemplo'),'utf8')).toBe('preservar');
});
it('detecta regras anuladas e estado local rastreado',()=>{
  git('init','-q');
  saveSettings(root,config,settings(root).version);
  git('add','-f','.techlab-local/settings.json');
  expect(doctor(root,'cli',pm).checks.some(c=>c.item==='Isolamento'&&c.level==='erro')).toBe(true);
});
it('salva preferências sem gravar campos extras e bloqueia revisão antiga',()=>{
  const old=settings(root);
  const extra={...config,unexpected:'descartar'};
  saveSettings(root,extra,old.version);
  expect(settings(root)).toMatchObject(config);
  expect(readFileSync(join(root,'.techlab-local/settings.json'),'utf8')).not.toContain('descartar');
  expect(()=>saveSettings(root,config,old.version)).toThrow('alteradas');
  expect(()=>saveSettings(root,{...config,agent:'inválido'},settings(root).version)).toThrow('Escolha');
});
it('interpreta opções sem usar comandos arbitrários',()=>{
  expect(parse(['--yes','--profile','web','--name','A B'])['--name']).toBe('A B');
  expect(()=>parse(['--profile'])).toThrow('incompleta');
  expect(()=>parse(['--json'])).toThrow('doctor');
  expect(()=>parse(['--exec'])).toThrow('desconhecida');
});
