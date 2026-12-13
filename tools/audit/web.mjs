import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import chromium from '@sparticuz/chromium';
import { chromium as playwright } from 'playwright-core';
import { web } from '../web/server.ts';
import { plan } from '../plan/project.ts';
import { review } from '../review/review.ts';
import { execute } from '../implement/execute.ts';
import { activate } from '../activate/activate.ts';
import { board,record } from '../qa/model.ts';

const root=mkdtempSync(join(tmpdir(),'kanban-web-'));
const server=web(root);
let browser;
try {
  const source=resolve(import.meta.dirname,'../..');
  for(const f of ['PROJECT.md','package.json','.gitignore']) cpSync(join(source,f),join(root,f));
  for(const dir of ['docs/specs','docs/decisions','design']) mkdirSync(join(root,dir),{recursive:true});
  assert.equal(activate(root).ok,true);
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const url='http://127.0.0.1:'+server.address().port;
  assert.equal((await fetch(url+'/PROJECT.md')).status,404);
  assert.equal((await fetch(url+'/api/project',{headers:{Origin:'https://example.invalid','X-Techlab':'web'}})).status,403);
  browser=await playwright.launch({executablePath:await chromium.executablePath(),args:chromium.args.filter(arg=>arg!=='--disable-web-security')});
  const page=await browser.newPage({viewport:{width:1360,height:950}});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const button=name=>page.getByRole('button',{name,exact:true}).click();
  const field=name=>page.getByLabel(name,{exact:true});
  const visible=text=>page.getByText(text,{exact:true}).first().waitFor();
  await page.goto(url);
  await visible('Planejador');
  const answers=['Kanban da equipe','Tarefas sem visibilidade','Visualizar o andamento','Equipe de produto',
    'Criar e mover cartões','Título obrigatório','Duas colunas','Contas','Criação antes da movimentação',
    'Sem prazo','Uso local','Verde e âmbar'];
  for(let step=0;step<4;step++){
    await page.getByText('ETAPA 0'+(step+1)+' / 04').waitFor();
    for(let j=0;j<3;j++)await page.locator('textarea').nth(j).fill(answers[3*step+j]);
    if(step===0 && process.env.M9_SCREEN)await page.screenshot({path:process.env.M9_SCREEN,fullPage:true});
    await button(step===3?'Salvar respostas':'Continuar →');
    if(step===0){
      await page.getByText('ETAPA 02 / 04').waitFor();
      await page.reload();
      await visible('3 de 12 respostas');
    }
  }
  await visible('Ver funcionalidades →');
  await button('Ver funcionalidades →');
  for(let i=0;i<2;i++){
    await button('+ Nova funcionalidade');
    await field('Título').fill(i?'Mover cartão':'Criar cartão');
    await field('Prioridade').selectOption(i?'média':'alta');
    if(i)await page.getByRole('checkbox').check();
    await field('Regras').fill(i?'Não duplicar':'Remover espaços');
    await field('Critérios de aceite').fill(i?'Transferir de coluna':'Recusar vazio');
    await button('Salvar funcionalidade');
    await visible('Revisar instruções →');
  }
  await page.getByRole('button',{name:'Editar'}).first().click();
  await page.getByRole('checkbox').check();
  await button('Salvar funcionalidade');
  await page.getByText(/Ciclo:/).waitFor();
  await page.getByRole('checkbox').uncheck();
  await field('Título').fill('Adicionar cartão');
  await button('Salvar funcionalidade');
  await visible('Adicionar cartão');
  await button('Revisar instruções →');
  await page.locator('pre').waitFor();
  assert.equal(await page.locator('pre').textContent(),plan(root));
  const download=page.waitForEvent('download');
  await button('Baixar Markdown');
  assert.equal(readFileSync(await (await download).path(),'utf8'),plan(root));
  await field('Conteúdo').selectOption('design/F-002');
  await page.getByText(/## Telas/).waitFor();
  assert.equal((await page.locator('pre').textContent()).match(/^## /gm).length,3);
  await button('Painel');
  await visible('0 de 2 aceitas · 0%');
  const app=join(root,'app');
  const git=(...args)=>execFileSync('git',args,{cwd:app,encoding:'utf8'}).trim();
  for(const id of ['F-001','F-002']){
    writeFileSync(join(root,'design',id+'.md'),'Quadro de duas colunas');
    review(root,id,{hash:review(root,id).hash,name:'Simulação M9'});
    execute(root,id,'teste');
    if(id==='F-001'){
      const html=readFileSync(join(import.meta.dirname,'kanban/index.html'),'utf8');
      writeFileSync(join(app,'index.html'),html.replace('<script src="move.js"></script>',''));
    } else cpSync(join(import.meta.dirname,'kanban'),app,{recursive:true});
    git('add','.');
    git('-c','user.name=M9','-c','user.email=m9@example.invalid','commit','-qm',id);
    execute(root,id,'teste','--deliver',git('rev-parse','HEAD'));
    let row=board(root).rows.find(r=>r.id===id);
    row=record(root,id,row.token,'simulacao',1,'passou','Registro simulado '+id);
    record(root,id,row.token,'simulacao',0,'aceita','Simulação');
    await button('↻ Atualizar');
    await visible(board(root).summary);
    console.log(board(root).summary);
  }
  if(process.env.M9_PANEL)await page.screenshot({path:process.env.M9_PANEL,fullPage:true});
  await field('Filtrar fase').selectOption('Aceita');
  await page.locator('summary').first().click();
  await page.getByText(/Registro simulado F-001/).waitFor();
  await page.setViewportSize({width:360,height:800});
  for(const label of ['Painel','Instruções','Funcionalidades','Planejador']){
    await button(label);
    await page.getByRole('heading',{name:label,exact:true}).first().waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label);
  }
  const file=join(root,'PROJECT.md');
  const changed=readFileSync(file,'utf8')+'\n## Nota externa\nPreservar\n';
  writeFileSync(file,changed);
  await page.getByRole('textbox',{name:'Motivo do projeto'}).fill('Rascunho de outra sessão');
  await button('Salvar rascunho');
  await page.getByText(/Os arquivos mudaram/).waitFor();
  assert.equal(readFileSync(file,'utf8'),changed);
  assert.equal(await page.getByRole('textbox',{name:'Motivo do projeto'}).inputValue(),'Rascunho de outra sessão');
  assert.deepEqual(errors,[]);
  console.log('M9 OK · Chromium',browser.version());
} finally {
  await browser?.close();
  server.close();
  rmSync(root,{recursive:true,force:true});
}
