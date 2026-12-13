import { createServer } from 'node:http';
import { createHash, randomUUID } from 'node:crypto';
import { basename, join } from 'node:path';
import { lstatSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { plan, sections } from '../plan/project.ts';
import { features, order, type Feature } from '../plan/features.ts';
import { design } from '../design/design.ts';
import { settings,saveSettings } from '../setup/settings.ts';
import { doctor } from '../setup/doctor.ts';
import { runner } from '../agents/runner.ts';
import { act, central } from './central.ts';
import { board } from '../qa/model.ts';

function read(path:string) {
  if (!lstatSync(path).isFile()) throw Error('Arquivo inválido');
  return readFileSync(path,'utf8');
}
function snapshot(root:string) {
  const dir = join(root,'docs/specs');
  for (const d of [join(root,'docs'),dir]) if (!lstatSync(d).isDirectory()) throw Error('Diretório inválido');
  const text = read(join(root,'PROJECT.md'));
  const files = readdirSync(dir).filter(n=>/^F-.*\.md$/.test(n)).sort();
  const hash = createHash('sha256').update(text);
  for (const name of files) hash.update(JSON.stringify([name,read(join(dir,name))]));
  return {text,dir,revision:hash.digest('hex'),items:files.length?features(dir):[]};
}
function data(root:string) {
  const {text,revision,items} = snapshot(root);
  const questions = sections(text).map(({name,value})=>({name,value:/^_?pendente_?$/i.test(value)?'':value}));
  return {name:settings(root).name,questions,items,revision};
}
function change(root:string, body:{revision:string; answers?:string[]; feature?:Feature; edit?:boolean}) {
  const {text,revision,dir,items} = snapshot(root);
  if (revision!==body.revision) throw Error('Os arquivos mudaram. Copie seu rascunho e recarregue a página.');
  let path = join(root,'PROJECT.md'), result = text;
  if (Array.isArray(body.answers)) {
    const parts = sections(text);
    if (body.answers.length!==parts.length) throw Error('Questionário incompleto');
    const nl = text.includes('\r\n')?'\r\n':'\n';
    for (let i=parts.length-1;i>=0;i--) {
      const {value,start,end} = parts[i];
      const answer = body.answers[i].trim().replace(/\r?\n/g,nl) || '_Pendente_';
      if (/^## /m.test(answer)) throw Error('Use títulos de nível 3 ou inferior nas respostas.');
      if (value!==answer) result = result.slice(0,start)+nl+answer+nl+nl+result.slice(end);
    }
    sections(result);
  } else if (body.feature) {
    const f = body.feature;
    const previous = items.find(item=>item.id===f.id);
    if (!!previous!==!!body.edit) throw Error('Confira o identificador da funcionalidade');
    order([...items.filter(item=>item.id!==f.id),f]);
    path = join(dir,f.id+'.md');
    const block = '```json\n'+JSON.stringify({...previous,...f},null,2)+'\n```';
    result = previous ? read(path).replace(/^```json\s*\n[\s\S]*?^```[ \t]*\r?$/m,()=>block) : block+'\n';
  } else throw Error('Pedido inválido');
  const tmp = path+'.'+randomUUID();
  writeFileSync(tmp,result,{flag:'wx'});
  try {
    if (snapshot(root).revision!==revision) throw Error('Alteração concorrente. Recarregue a página.');
    renameSync(tmp,path);
  } finally { rmSync(tmp,{force:true}); }
  return data(root);
}

export function web(root:string, options:Parameters<typeof runner>[1]={}) {
  const agents=runner(root,options);
  const dist = join(import.meta.dirname,'dist');
  const server = createServer(async (req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'");
    const host = '127.0.0.1:'+req.socket.localPort;
    const route = req.url ?? '';
    const api = route.startsWith('/api/');
    if (req.headers.host!==host || (req.headers.origin && req.headers.origin!=='http://'+host)
        || (api && req.headers['x-techlab']!=='web') ||
        (req.method==='POST' && (req.headers.origin!=='http://'+host || req.headers['content-type']!=='application/json'))) {
      res.writeHead(403).end(); return;
    }
    res.setHeader('Content-Type','application/json; charset=utf-8');
    try {
      if (req.method==='GET') {
        if (/^\/api\/central\/F-\d{3,}$/.test(route)) return res.end(JSON.stringify(central(root,basename(route))));
        if (route==='/api/environment')return res.end(JSON.stringify({config:settings(root),report:doctor(root)}));
        if (route==='/api/agents') return res.end(JSON.stringify({...agents.status(),preferred:settings(root).agent}));
        if (route==='/api/project') return res.end(JSON.stringify(data(root)));
        if (route==='/api/board') return res.end(JSON.stringify(board(root)));
        if (route==='/api/plan') return res.end(JSON.stringify(plan(root)));
        if (/^\/api\/design\/F-\d{3,}$/.test(route)) return res.end(JSON.stringify(design(root,basename(route))));
        if (route==='/' || /^\/assets\/[\w.-]+\.(css|js)$/.test(route)) {
          const file = read(join(dist,route==='/'?'index.html':route));
          res.setHeader('Content-Type',(route==='/'?'text/html':route.endsWith('.js')?'text/javascript':'text/css')+'; charset=utf-8');
          return res.end(file);
        }
      } else if (req.method==='POST' && ['/api/project','/api/central','/api/agents','/api/settings'].includes(route)) {
        let raw = '';
        req.setEncoding('utf8');
        for await (const chunk of req) {
          raw+=chunk;
          if (raw.length>500000) return res.writeHead(413).end(JSON.stringify('Rascunho muito grande.'));
        }
        const body=JSON.parse(raw);
        if(route==='/api/agents')return res.end(JSON.stringify(agents.request(body)));
        if(agents.busy())throw Error('Aguarde ou cancele a execução antes de alterar o projeto.');
        if(route==='/api/settings'){
          const config=settings(root);
          const report=doctor(root,config.profile);
          if(report.checks.some(c=>['Exclusões Git','Isolamento'].includes(c.item)&&c.level!=='ok'))
            throw Error('Confirme o isolamento Git antes de salvar as preferências.');
          return res.end(JSON.stringify(saveSettings(root,{name:body.name,agent:body.agent,profile:config.profile},body.version)));
        }
        return res.end(JSON.stringify(route==='/api/central'?act(root,body):change(root,body)));
      }
      res.writeHead(404).end();
    } catch (e) {
      const message = e instanceof Error && !('code' in e) ? e.message : 'Confira os arquivos do projeto.';
      res.writeHead(400).end(JSON.stringify(message));
    }
  });
  server.on('close',agents.close);
  return server;
}
