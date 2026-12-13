import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import chromium from '@sparticuz/chromium';
import { chromium as playwright } from 'playwright-core';
import { web } from '../web/server.ts';
import { plan } from '../plan/project.ts';
import { review } from '../review/review.ts';
import { activate } from '../activate/activate.ts';
import { board } from '../qa/model.ts';

const root=mkdtempSync(join(tmpdir(),'kanban-web-'));
// Only local doubles are visible to the web runner. Never use the host's provider accounts.
const binaries=mkdtempSync(join(tmpdir(),'agents-web-'));
for(const name of ['claude','codex','gemini']){
  const script=`#!${process.execPath}
    const fs=process.getBuiltinModule('fs');
    if(!fs.readFileSync(0,'utf8').includes('F-001'))process.exit(2);
    console.log(JSON.stringify({type:'turn.started'}));
    if('${name}'==='claude')setInterval(()=>{},1000);
    else {
      fs.writeFileSync('index.html',${JSON.stringify(readFileSync(join(import.meta.dirname,'kanban/index.html'),'utf8').replace('<script src="move.js"></script>',''))});
      setTimeout(()=>console.log(JSON.stringify({type:'turn.completed'})),2800);
    }
  `;
  writeFileSync(join(binaries,name),script,{mode:0o700});
}
const server=web(root,{path:binaries});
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
  const context=await browser.newContext({viewport:{width:1360,height:950}});
  const page=await context.newPage();
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const button=name=>page.getByRole('button',{name,exact:true}).click();
  const field=name=>page.getByLabel(name,{exact:true});
  const visible=text=>page.getByText(text,{exact:true}).first().waitFor();
  await page.goto(url);
  await visible('Planejador');
  await button('Configuração');
  await field('Nome do projeto').fill('Kanban M12');
  await field('Agente preferido').selectOption('codex');
  await button('Salvar preferências');
  await visible('Preferências salvas');
  await button('Verificar novamente');
  await page.reload();
  await button('Configuração');
  await field('Nome do projeto').waitFor();
  assert.equal(await field('Nome do projeto').inputValue(),'Kanban M12');
  assert.equal(await field('Agente preferido').inputValue(),'codex');
  await button('Planejador');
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
  git('config','user.name','Auditoria M10');
  git('config','user.email','m10@example.invalid');
  page.on('dialog',dialog=>dialog.accept());
  const centralTab='Central de agentes';
  const action=async name=>{
    const pending=page.waitForResponse(r=>r.url().endsWith('/api/central')&&r.request().method()==='POST');
    await button(name);
    const response=await pending;
    assert.equal(response.status(),200,await response.text());
    await page.locator('.central>fieldset:not([disabled])').waitFor();
  };
  const editFile=async(path,content)=>{
    await field('Arquivo em app/').fill(path);
    await action('Abrir arquivo');
    await field('Conteúdo do arquivo').fill(content);
    await button('Revisar alteração');
    await action('Criar commit local');
    await page.getByText(/Commit local [a-f0-9]{40}/).waitFor();
    assert.equal(readFileSync(join(app,path),'utf8'),content);
  };
  for(const id of ['F-001','F-002']){
    await button(centralTab);
    await field('Funcionalidade').selectOption(id);
    await field('Responsável pela ação').fill('simulacao-m10');
    await field('Conclusão visual').fill('Quadro de duas colunas. Foco visível.');
    await action('Salvar design');
    await action('Aprovar especificação');
    assert.equal(review(root,id).accepted,true);
    await action('Reservar e gerar contexto');
    await page.locator('.central summary').click();
    await page.locator('.central pre').filter({hasText:'simulacao-m10'}).waitFor();
    if(id==='F-001'){
      await action('Liberar reserva');
      await action('Reservar e gerar contexto');
      if(process.env.M10_SCREEN)await page.screenshot({path:process.env.M10_SCREEN,fullPage:true});
    }
    const html=readFileSync(join(import.meta.dirname,'kanban/index.html'),'utf8');
    if(id==='F-001'){
      await page.getByRole('button',{name:'Codex',exact:true}).waitFor();
      assert.equal(await page.getByRole('button',{name:'Codex',exact:true}).getAttribute('aria-pressed'),'true');
      await button('Claude Code');
      await button('Conferir envio');
      await button('Iniciar execução');
      await visible('Cancelar execução');
      await button('Painel');
      await button(centralTab);
      await field('Responsável pela ação').fill('simulacao-m10');
      await button('Cancelar execução');
      await page.locator('.run p').filter({hasText:/^Cancelada$/}).waitFor();
      await button('Codex');
      await button('Conferir envio');
      await button('Iniciar execução');
      await visible('Cancelar execução');
      if(process.env.M11_SCREEN){await page.locator('.run li').filter({hasText:'Analisando a tarefa'}).waitFor();await page.locator('.agents').screenshot({path:process.env.M11_SCREEN});}
      await visible('Revisar index.html');
      if(process.env.M11_REVIEW)await page.locator('.agents').screenshot({path:process.env.M11_REVIEW});
      assert.equal(git('ls-files','index.html'),'');
      await button('Revisar index.html');
      await action('Criar commit local');
      await page.getByText(/Commit local [a-f0-9]{40}/).waitFor();
      assert.equal(readFileSync(join(app,'index.html'),'utf8'),html.replace('<script src="move.js"></script>',''));
    }
    else {
      await editFile('move.js',readFileSync(join(import.meta.dirname,'kanban/move.js'),'utf8'));
      await editFile('index.html',html);
    }
    assert.equal(git('status','--porcelain'),'');
    await action('Entregar commit para testes');
    if(id==='F-001'){
      await field('Resultado').selectOption('não testado');
      await field('Observação e evidência').fill('Pausa de auditoria');
      await action('Registrar resultado');
      assert.equal(await page.getByRole('button',{name:'Aceitar entrega'}).isDisabled(),true);
      await button('Painel');await button(centralTab);
      await field('Responsável pela ação').fill('simulacao-m10');
      await page.getByText(/Pausa de auditoria/).waitFor();
    }
    const pilot=await page.context().newPage();
    pilot.setDefaultTimeout(4000);
    await pilot.goto(pathToFileURL(join(app,'index.html')).href);
    const title=pilot.getByRole('textbox');
    await title.fill('   ');
    await title.press('Enter');
    assert.equal(await pilot.locator('article').count(),0);
    await title.fill(' Revisar ');
    await title.press('Enter');
    assert.equal(await pilot.locator('#todo span').textContent(),'Revisar');
    if(id==='F-002'){
      await pilot.getByRole('button',{name:'Iniciar Revisar'}).click();
      assert.equal(await pilot.locator('#todo article').count(),0);
      assert.deepEqual(await pilot.locator('#doing span').allTextContents(),['Revisar']);
    }
    await pilot.close();
    await field('Resultado').selectOption('passou');
    await field('Observação e evidência').fill('Registro simulado '+id+(id==='F-001'?' · Título vazio recusado':' · Cartão movido sem duplicação'));
    if(process.env.M10_TEST&&id==='F-002')await page.screenshot({path:process.env.M10_TEST,fullPage:true});
    await action('Registrar resultado');
    await action('Aceitar entrega');
    assert.equal(board(root).rows.find(r=>r.id===id).phase,'Aceita');
    await button('Painel');
    await visible(board(root).summary);
    console.log(board(root).summary);
  }
  if(process.env.M9_PANEL)await page.screenshot({path:process.env.M9_PANEL,fullPage:true});
  await field('Filtrar fase').selectOption('Aceita');
  await page.locator('summary').first().click();
  await page.getByText(/Registro simulado F-001/).waitFor();
  await page.setViewportSize({width:360,height:800});
  for(const label of ['Configuração','Central de agentes','Painel','Instruções','Funcionalidades','Planejador']){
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
  console.log('M9 a M12 (CLIs simuladas) OK · Chromium',browser.version());
} finally {
  await browser?.close();
  server.close();
  rmSync(root,{recursive:true,force:true});
  rmSync(binaries,{recursive:true,force:true});
}
