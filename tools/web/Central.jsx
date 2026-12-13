import React,{useEffect,useState} from 'react';
import './central.css';
import AgentPanel from './AgentPanel.jsx';

const messages={
  approve:'Aprovar a especificação desta revisão?',
  release:'Liberar a reserva? Os arquivos de app/ serão mantidos.',
  deliver:'Entregar o commit exibido para os testes?',
  accept:'Confirmar o aceite funcional desta entrega?',
  commit:'Gravar o conteúdo revisado e criar o commit local?'
};

export default function Central({project,api,change,reset,dirty,go}){
  const [id,select]=useState(project.items[0]?.id);
  const [actor,identify]=useState('');
  const [data,set]=useState(null);
  const [busy,wait]=useState(false);
  const [error,warn]=useState('');
  const [message,notify]=useState('');
  const [stage,choose]=useState(0);
  const [context,show]=useState('');
  function discard(){
    if(dirty&&!confirm('Descartar o rascunho desta etapa?')) return false;
    reset();warn('');notify('');return true;
  }
  async function load(key,auto=true){
    const info=await api('central/'+key);
    set(info);
    if(auto) choose(info.active?1:!info.revision?.accepted?0:info.row.ready||info.row.phase==='Aceita'?2:1);
  }
  async function refresh(key){
    wait(true);show('');set(null);
    try{await load(key)}catch(e){warn(e.message)}finally{wait(false)}
  }
  useEffect(()=>{if(id)refresh(id)},[id]);
  async function run(action,details={}){
    warn('');notify('');
    if(!actor.trim()){warn('Informe o responsável pela ação.');window.scrollTo(0,0);return}
    const confirmation=messages[action];
    const target=details.path||details.sha||data.row.commit;
    if(confirmation&&!confirm(confirmation+'\n'+id+' · '+actor.trim()+'\n'+target))return;
    wait(true);
    try{
      const result=await api('central',{id,version:data.version,actor:actor.trim(),action,confirm:!!confirmation,...details});
      if(action==='open')return JSON.parse(result);
      reset();
      if(action==='reserve') {show(result);notify('Reserva ativa. Contexto disponível.')}
      else {notify(result);if(['deliver','release'].includes(action))show('')}
      await load(id,!['design','commit','release','test'].includes(action));
      return true;
    }catch(e){warn(e.message);window.scrollTo(0,0)}
    finally{wait(false)}
  }
  const row=data?.row;
  return <div className="central">
    <div className="heading"><div><h1>Central de agentes</h1><p>Coordene o trabalho de cada funcionalidade.</p></div>
    {id&&<button disabled={busy} onClick={()=>discard()&&refresh(id)}>↻ Atualizar</button>}</div>
    {!id?<section><h2>Defina uma funcionalidade</h2><button onClick={()=>go(1)}>Abrir funcionalidades</button></section>:
    <fieldset disabled={busy}>
      <div className="selectors"><label>Funcionalidade<select aria-label="Funcionalidade" value={id} onChange={e=>{if(discard())select(e.target.value)}}>{project.items.map(x=><option key={x.id} value={x.id}>{x.id} · {x.titulo}</option>)}</select></label>
      <label>Responsável pela ação<input aria-label="Responsável pela ação" placeholder="Ex.: dev-1" disabled={dirty&&stage===1} value={actor} onChange={e=>identify(e.target.value)}/></label></div>
      {error&&<div role="alert">{error}</div>}
      {message&&<div className="success" role="status">{message}</div>}
      {data&&<>
        <div className="queue"><div className="between"><small>FILA LOCAL</small><b className="badge">{row.phase}</b></div>
          <div className="assignments">{data.reservations.length?data.reservations.map(r=><span key={r.id}>{r.id} · {r.owner}</span>):'Nenhuma reserva ativa'}</div>
          {row.phase!=='Implementação'&&<p>{row.next}</p>}
        </div>
        <div className="steps">{['Revisão','Implementação','Testes guiados'].map((s,i)=>
          <button key={s} aria-current={i===stage?'step':undefined} onClick={()=>{if(stage!==i&&discard())choose(i)}}><em>{i+1}</em>{s}</button>)}</div>
        {stage===0&&<Review key={data.version} {...{data,run,change,dirty}}/>}
        {stage===1&&<Implementation key={data.version} {...{data,run,context,change,dirty,reset,actor,api}}/>}
        {stage===2&&<Testing key={data.version} {...{row,run,change,dirty}}/>}
      </>}
    </fieldset>}
  </div>
}

function Review({data,run,change,dirty}){
  const [visual,write]=useState(data.visual??'');
  const {revision}=data;
  return <section><small>PRODUTO E DESIGN</small><h2>Revisar especificação</h2>
    <label>Conclusão visual<textarea aria-label="Conclusão visual" rows="4" placeholder="Descreva a tela, estados e interações ou justifique a ausência de interface." value={visual} onChange={e=>{write(e.target.value);change()}}/></label>
    <p className="hint">Preserve as referências selecionadas. Alterar o design exige nova aprovação.</p>
    <button disabled={!dirty} onClick={()=>run('design',{text:visual})}>Salvar design</button>
    {revision&&!dirty&&<><h3>Conteúdo da revisão</h3><pre>{revision.snapshot}</pre>
      <p className="hash">SHA-256 · {revision.hash}</p>
      {revision.accepted?<b className="badge">Especificação aprovada</b>:<button className="primary" onClick={()=>run('approve',{sha:revision.hash})}>Aprovar especificação</button>}</>}
  </section>
}

function Implementation({data,run,context,change,dirty,reset,actor,api}){
  const {active,row,revision}=data;
  const [path,name]=useState('index.html'),[file,open]=useState(null),[code,write]=useState('');
  const [preview,view]=useState(false),[copied,copy]=useState(false);
  const mine=active&&active.owner===actor.trim();
  const valid=revision?.accepted&&(!active||active.hash===revision.hash);
  async function start(){
    const original=await run('open',{path});
    if(original){open(original);write(original.text??'')}
  }
  return <>
    <section><small>DESENVOLVIMENTO</small><h2>{active?'Reserva de '+active.owner:'Reservar funcionalidade'}</h2>
      <p>{active?'Apenas o titular pode editar, liberar ou entregar a tarefa.':'Use um identificador sem espaços. Cada executor pode reservar uma tarefa nesta cópia.'}</p>
      {!valid&&<p>Confira o design e a aprovação da revisão atual.</p>}
      <div className="actions">
        {active&&<button disabled={!mine||dirty} onClick={()=>run('release')}>Liberar reserva</button>}
        <button disabled={!valid||!!active&&!mine||dirty} className="primary" onClick={()=>run('reserve')}>{active?'Recuperar contexto':'Reservar e gerar contexto'}</button>
      </div>
      {context&&mine&&valid&&<details><summary>Contexto para o agente</summary><pre>{context}</pre>
        <button onClick={async()=>{try{await navigator.clipboard.writeText(context);copy(true)}catch{copy(false);alert('Selecione o texto para copiar.')}}}>{copied?'Copiado':'Copiar contexto'}</button></details>}
    </section>
    <AgentPanel {...{api,data,actor,dirty}} eligible={mine&&valid} onReview={(path,proposal)=>{
      name(path);open({text:proposal.original});write(proposal.text);view(true);change();
      requestAnimationFrame(()=>document.getElementById('editor')?.scrollIntoView());
    }}/>
    {mine&&valid&&<><section id="editor"><small>EDITOR LOCAL · APP/</small><h2>Implementar alteração</h2>
      <p>Abra ou crie um arquivo por vez. Você também pode trabalhar no seu editor e atualizar a central após o commit.</p>
      <label>Arquivo em app/<input aria-label="Arquivo em app/" disabled={!!file} value={path} onChange={e=>name(e.target.value)}/></label>
      {!file?<button onClick={start}>Abrir arquivo</button>:<>
        {!preview?<label>Conteúdo<textarea className="code" aria-label="Conteúdo do arquivo" rows="13" spellCheck={false} value={code} onChange={e=>{write(e.target.value);change()}}/></label>:
          <div className="diff"><div><b>Antes</b><pre>{file.text??'Arquivo novo'}</pre></div><div><b>Depois</b><pre>{code}</pre></div></div>}
        {!row.head&&<p className="hint">O primeiro commit inclui os modelos originais de README.md e .gitignore se ainda estiverem intactos.</p>}
        <div className="actions">
        {!preview?<><button onClick={()=>{if(!dirty||confirm('Descartar alterações?')){open(null);reset()}}}>Fechar arquivo</button>
        <button disabled={!dirty||!code.trim()} className="primary" onClick={()=>view(true)}>Revisar alteração</button></>:
        <><button onClick={()=>view(false)}>Voltar ao editor</button>
        <button className="primary" onClick={()=>run('commit',{path,original:file.text,text:code})}>Criar commit local</button></>}
        </div></>}
    </section>
    <section><small>ENTREGA</small><h2>Enviar para testes locais</h2><p className="hash">{row.head||'Aguardando o primeiro commit.'}</p>
      <button disabled={dirty||!row.head||row.head===active.baseline} className="primary" onClick={()=>run('deliver',{sha:row.head})}>Entregar commit para testes</button>
    </section></>}
  </>
}

function Testing({row,run,change,dirty}){
  const pending=row.steps.findIndex(s=>s.last?.result!=='passou');
  const [index,pick]=useState(Math.max(0,pending)),[result,mark]=useState(''),[note,write]=useState('');
  const step=row.steps[index];
  return <section><small>QUALIDADE · {row.id}</small><h2>Testes guiados</h2>
    <p className="hash">Entrega · {row.commit||'pendente'}<br/>HEAD atual · {row.head||'pendente'}</p>
    {row.steps.map((s,i)=><button key={i} disabled={dirty} className="criterion" aria-pressed={index===i} onClick={()=>pick(i)}><span>{i+1}. {s.expected}</span><b>{s.last?.result??'pendente'}</b></button>)}
    {step.last&&<p className="next">{step.last.actor} · {step.last.note} · {step.last.date}</p>}
    {row.ready?<><h3>Passo {index+1} de {row.steps.length}</h3><p>{step.expected}</p><p className="hint">Teste na aplicação e registre o que observou. Uma falha exige nova entrega.</p>
      <label>Resultado<select aria-label="Resultado" value={result} onChange={e=>{mark(e.target.value);change()}}><option value="">Escolha um resultado</option>
      {['passou','falhou','não testado'].map(r=><option key={r}>{r}</option>)}</select></label>
      <label>Observação e evidência<textarea aria-label="Observação e evidência" value={note} placeholder="Informe o observado ou o motivo da pendência." onChange={e=>{write(e.target.value);change()}}/></label>
      <div className="actions"><button disabled={!result||!note.trim()} onClick={()=>run('test',{step:index+1,result,note})}>Registrar resultado</button>
      <button disabled={pending!==-1||dirty} className="primary" onClick={()=>run('accept')}>Aceitar entrega</button></div></>:<p>{row.next}</p>}
  </section>
}
