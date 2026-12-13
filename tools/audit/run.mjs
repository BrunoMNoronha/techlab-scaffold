import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import chromium from '@sparticuz/chromium';
import { chromium as playwright } from 'playwright-core';

const source = resolve(import.meta.dirname,'../..');
const fixture = join(import.meta.dirname,'kanban');
const root = mkdtempSync(join(tmpdir(),'techlab-m8-'));
const isolated = mkdtempSync(join(tmpdir(),'kanban-final-'));
const app = join(root,'app');
const actor = 'simulacao-m8';
const f1 = 'F-001', f2 = 'F-002';
const read = file => readFileSync(file,'utf8');
const scripts = JSON.parse(read(join(source,'package.json'))).scripts;
function cli(command,args=[],input='',failure) {
  const [runtime,...parts] = scripts[command].split(' ');
  assert.equal(runtime,'node');
  const r = spawnSync(process.execPath,[...parts,...args],{cwd:root,input,encoding:'utf8',timeout:30000});
  assert.equal(r.status,failure ? 1 : 0,command+' '+args.join(' ')+' '+r.stderr);
  if (failure) assert.match(r.stderr,failure);
  return r.stdout;
}
const git = (...args) => execFileSync('git',args,{cwd:app,encoding:'utf8'}).trim();
function deliver(id) {
  git('add','.');
  git('-c','user.name=Simulacao','-c','user.email=m8@example.invalid','commit','-qm',id);
  const sha = git('rev-parse','HEAD');
  cli('implement',[id,actor,'--deliver',sha]);
  console.log(id,sha);
}
async function testBoard(page,folder,move) {
  await page.goto(pathToFileURL(join(folder,'index.html')).href);
  const field = page.getByRole('textbox');
  await field.fill('   ');
  await field.press('Enter');
  assert.equal(await page.locator('article').count(),0);
  assert.match(await page.getByRole('alert').innerText(),/título/);
  await field.fill('  Revisar  ');
  await page.getByRole('button',{name:'Adicionar cartão'}).click();
  assert.equal(await page.getByRole('alert').textContent(),'');
  assert.deepEqual(await page.locator('#todo span').allTextContents(),['Revisar']);
  if (move) {
    await page.getByRole('button',{name:'Iniciar Revisar'}).click();
    assert.deepEqual(await page.locator('#doing span').allTextContents(),['Revisar']);
    await field.fill('Publicar');
    await field.press('Enter');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    assert.equal(await page.locator(':focus').getAttribute('aria-label'),'Iniciar Publicar');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#todo article').count(),0);
    assert.deepEqual(await page.locator('#doing span').allTextContents(),['Revisar','Publicar']);
    assert.equal(await page.locator('#doing article:focus span').textContent(),'Publicar');
    assert.deepEqual(await page.locator('output').allTextContents(),['0','2']);
  }
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}
async function panel(page,n) {
  const summary = n+' de 2 aceitas · '+(50*n)+'%';
  assert.ok(cli('status').includes(summary));
  await page.goto(pathToFileURL(join(root,'.techlab-local/painel.html')).href);
  assert.equal(await page.locator('h1').innerText(),summary);
  assert.equal(await page.locator('article').count(),2);
  console.log(summary);
}

let browser;
try {
  for (const path of ['package.json','PROJECT.md','.gitignore','tools/activate','tools/plan','tools/design',
    'tools/review','tools/implement','tools/qa','tools/release'])
    cpSync(join(source,path),join(root,path),{recursive:true});
  for (const path of ['docs/specs','docs/decisions','design']) mkdirSync(join(root,path),{recursive:true});
  cli('activate');
  assert.match(cli('activate'),/já ativado/);
  assert.equal(git('rev-parse','--show-toplevel'),app);
  execFileSync('git',['check-ignore','app/README.md'],{cwd:root});
  cli('plan',[],'Visibilidade\nFila confusa\nDistinguir etapas\nEquipe\nCriar e mover\nTítulo obrigatório\nDuas colunas\nContas\nAlta\nSem prazo\nUso local\nVerde e âmbar\n');
  for (const id of [f1,f2]) {
    const first = id===f1;
    const spec = {id,titulo:first?'Criar cartão':'Mover cartão',prioridade:'alta',dependencias:first?[]:[f1],
      regras:[first?'Remover espaços nas extremidades':'Não duplicar cartões'],
      criterios:first?['Recusar vazio','Criar com título limpo']:['Mover por clique','Mover por teclado']};
    writeFileSync(join(root,'docs/specs',id+'.md'),'```json\n'+JSON.stringify(spec)+'\n```');
    writeFileSync(join(root,'design',id+'.md'),'Quadro com A fazer e Em andamento. Foco visível.');
  }
  const plan = cli('plan',['--export']);
  assert.equal(plan,cli('plan',['--export']));
  assert.ok(plan.indexOf(f1)<plan.indexOf(f2));
  cli('implement',[f1,actor],'',/Aceite pendente/);
  for (const id of [f1,f2]) {
    assert.equal(cli('design',[id]).match(/^## /gm).length,3);
    const hash = cli('review',[id]).match(/Revisão: ([a-f0-9]{64})/)[1];
    cli('review',[id,'--approve',hash,actor]);
  }
  cli('implement',[f2,actor],'',/Dependência pendente/);
  browser = await playwright.launch({executablePath:await chromium.executablePath(),args:chromium.args});
  console.log('Chromium',browser.version());
  const page = await browser.newPage({offline:true,viewport:{width:1280,height:800}});
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  await panel(page,0);
  cli('implement',[f1,actor]);
  cli('implement',[f1,'concorrente'],'',/Reservada/);
  const index = read(join(fixture,'index.html'));
  writeFileSync(join(app,'index.html'),index.replace('<script src="move.js"></script>',''));
  cpSync(join(fixture,'README.md'),join(app,'README.md'));
  deliver(f1);
  await testBoard(page,app,false);
  cli('qa',[f1,actor],'1\nErro visível\n3\nSimular pausa\n');
  cli('qa',[f1,actor],'\n1\nTítulo limpo\nACEITAR\n');
  await panel(page,1);
  cli('package',[],'',/Aceite pendente/);
  cli('implement',[f2,actor]);
  writeFileSync(join(app,'index.html'),index);
  cpSync(join(fixture,'move.js'),join(app,'move.js'));
  deliver(f2);
  await testBoard(page,app,true);
  cli('qa',[f2,actor],'1\nClique validado\n1\nTab e Enter validados\nACEITAR\n');
  await panel(page,2);
  const checked = JSON.parse(cli('check'));
  const pack = JSON.parse(cli('package'));
  assert.equal(pack.commit,checked.commit);
  assert.equal(pack.commit,git('rev-parse','HEAD'));
  assert.equal(createHash('sha256').update(readFileSync(pack.output)).digest('hex'),pack.sha256);
  execFileSync('tar',['-xzf',pack.output,'-C',isolated]);
  assert.deepEqual(readdirSync(isolated).sort(),['.gitignore','README.md','index.html','move.js']);
  rmSync(root,{recursive:true,force:true});
  for (const width of [1280,360]) {
    await page.setViewportSize({width,height:800});
    await testBoard(page,isolated,true);
  }
  assert.deepEqual(errors,[]);
  console.log('M8 OK · pacote isolado · 1280 e 360 px · SHA-256',pack.sha256);
} finally {
  await browser?.close();
  for (const dir of [root,isolated]) rmSync(dir,{recursive:true,force:true});
}
