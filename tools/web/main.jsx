import React, {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import './style.css';
import Settings from './Settings.jsx';
import Central from './Central.jsx';

const groups = ['Objetivo','Pessoas e regras','Escopo e prioridades','Entrega e identidade'];
const hints = [
  'Por que vale a pena construir este produto?', 'O que atrapalha o trabalho hoje?', 'Qual mudança indicará que o projeto deu certo?',
  'Quem utiliza, decide e dá suporte?', 'Quais tarefas as pessoas precisam realizar?', 'Quais condições devem ser respeitadas?',
  'O que entra nesta entrega?', 'O que pode ficar para depois?', 'Quais resultados são indispensáveis?',
  'Indique datas, dependências ou “sem prazo”.', 'Quais hipóteses precisam ser confirmadas?', 'Descreva telas, cores e formas de interação.'
];
const nav = ['Planejador','Funcionalidades','Instruções','Painel','Central de agentes','Configuração'];
const paths = ['M4 20h4L20 8l-4-4L4 16z M13 7l4 4','M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z','M9 5h11M9 12h11M9 19h11M4 5h1M4 12h1M4 19h1','M4 20V9M12 20V4M20 20v-7','M3 7h18v13H3z M12 3v4 M8 12v2 M16 12v2 M9 17h6'];
const icon=i=><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d={paths[i]}/></svg>;
async function api(path,body) {
  const r=await fetch('/api/'+path,{method:body?'POST':'GET',headers:{'X-Techlab':'web','Content-Type':'application/json'},body:JSON.stringify(body)});
  if(r.status===403) throw Error('Abra o endereço local exibido pelo servidor.');
  const result=await r.json();
  if (!r.ok) throw Error(result);
  return result;
}
function App(){
  const [project,set]=useState(),[tab,show]=useState(0),[error,warn]=useState(''),[dirty,edit]=useState(false),[notice,say]=useState('');
  useEffect(()=>{api('project').then(set).catch(e=>warn(e.message))},[]);
  useEffect(()=>{
    function leave(e){if(dirty){e.preventDefault();e.returnValue=true}}
    window.addEventListener('beforeunload',leave);
    return ()=>window.removeEventListener('beforeunload',leave);
  },[dirty]);
  function go(i){
    if(i===tab || (dirty&&!confirm('Descartar as alterações não salvas?')))return;
    edit(false);warn('');say('');show(i);
    window.scrollTo(0,0);
  }
  async function save(payload){
    try{
      const data=await api('project',{...payload,revision:project.revision});
      set(data);edit(false);warn('');say('Alterações salvas');return true;
    }catch(e){warn(e.message);say('');window.scrollTo(0,0);return false}
  }
  const reset=()=>{edit(false);warn('');say('')};
  const Screen=[Planner,Features,Instructions,Dashboard,Central,Settings][tab];
  return <div className="shell"><aside><div className="brand"><strong>TechLab<span>+</span></strong><small>SCAFFOLD</small></div>
    <nav>{nav.map((label,i)=><button key={label} aria-current={tab===i?'page':undefined} onClick={()=>go(i)}>{icon(i)}{label}</button>)}</nav>
    <div className="local"><i/> Ambiente local</div></aside>
    <main><header><div className="project"><strong>Projeto</strong> / {project?.name}</div><span role="status">{dirty?'Alterações pendentes':notice}</span></header>
    <div className="wrap">{error&&<div role="alert">{error}</div>}
    {(project||tab===5)&&<Screen {...{configure:name=>set(p=>p?{...p,name}:p),project,save,go,dirty,warn,say,reset,api,change:()=>{edit(true);say('')}}}/>}</div></main></div>
}
function Planner({project,save,go,dirty,change}){
  const [a,update]=useState(project.questions.map(q=>q.value)),[busy,wait]=useState(false);
  const filled=v=>!!v.trim()&&!/^_?pendente_?$/i.test(v.trim());
  const [step,select]=useState(Math.max(0,Math.floor(a.findIndex(x=>!filled(x))/3)));
  const done=a.filter(filled).length;
  async function advance(n){
    if(busy)return;
    wait(true);
    if(!dirty||await save({answers:a})){
      if(n===4) {wait(false);return}
      select(n);window.scrollTo(0,0);
    }
    wait(false);
  }
  return <><div className="heading"><div><h1>Planejador</h1><p>Defina o produto antes de implementar.</p></div>
    <div className="meter"><b>{done} de 12 respostas</b><progress value={done} max="12"/></div></div>
    <div className="steps">{groups.map((g,i)=><button disabled={busy} key={g} aria-current={step===i?'step':undefined} onClick={()=>advance(i)}><em>{a.slice(i*3,i*3+3).every(filled)?'✓':i+1}</em>{g}</button>)}</div>
    <section><small>ETAPA 0{step+1} / 04</small><h2>{groups[step]}</h2>
    {a.slice(step*3,step*3+3).map((v,j)=>{
      const i=step*3+j;
      return <label key={i}>{project.questions[i].name}<textarea disabled={busy} rows="2" placeholder={hints[i]} value={v} onChange={e=>{update(a.with(i,e.target.value));change()}}/></label>
    })}
    <p className="hint">Ao trocar de etapa, o rascunho é salvo em PROJECT.md. Mudanças podem exigir nova aprovação.</p>
    <div className="actions"><button disabled={!dirty||busy} onClick={()=>advance(step)}>Salvar rascunho</button>
    {step<3?<button className="primary" disabled={busy} onClick={()=>advance(step+1)}>Continuar →</button>:
    dirty?<button className="primary" disabled={busy} onClick={()=>advance(4)}>Salvar respostas</button>:<button className="primary" onClick={()=>go(1)}>Ver funcionalidades →</button>}</div></section></>
}
const lines=s=>s.split('\n').map(x=>x.trim()).filter(Boolean);
function Features({project,save,change,dirty,go,reset}){
  const {items}=project;
  const [draft,update]=useState(null),[busy,wait]=useState(false);
  function open(f){
    const id='F-'+String(Math.max(0,...items.map(x=>Number(x.id.slice(2))))+1).padStart(3,'0');
    update(f?{...f,regras:f.regras.join('\n'),criterios:f.criterios.join('\n'),edit:true}:
      {id,titulo:'',prioridade:'alta',dependencias:[],regras:'',criterios:'',edit:false});
  }
  function field(k,v){update({...draft,[k]:v});change()}
  async function submit(e){
    e.preventDefault();wait(true);
    const {edit,...f}=draft;
    if(await save({edit,feature:{...f,titulo:f.titulo.trim(),regras:lines(f.regras),criterios:lines(f.criterios)}}))update(null);
    wait(false);
  }
  return <><div className="heading"><div><h1>Funcionalidades</h1><p>Ordem de execução por dependências e prioridade.</p></div>
  {!draft&&<button className="primary" onClick={()=>open()}>+ Nova funcionalidade</button>}</div>
  {draft?<form onSubmit={submit}><section><fieldset disabled={busy}><small>{draft.id}</small>
    <label>Título<input required value={draft.titulo} onChange={e=>field('titulo',e.target.value)}/></label>
    <label>Prioridade<select aria-label="Prioridade" value={draft.prioridade} onChange={e=>field('prioridade',e.target.value)}>{['alta','média','baixa'].map(x=><option key={x}>{x}</option>)}</select></label>
    {items.filter(x=>x.id!==draft.id).map(x=><label className="check" key={x.id}><input type="checkbox" checked={draft.dependencias.includes(x.id)} onChange={e=>field('dependencias',e.target.checked?[...draft.dependencias,x.id]:draft.dependencias.filter(id=>id!==x.id))}/>Depende de {x.id} · {x.titulo}</label>)}
    {['regras','criterios'].map(k=><label key={k}>{k==='regras'?'Regras':'Critérios de aceite'}<textarea required rows="3" placeholder="Um item por linha" value={draft[k]} onChange={e=>field(k,e.target.value)}/></label>)}
    <p>Alterar o plano pode invalidar aprovações anteriores.</p>
    <div className="actions"><button type="button" onClick={()=>{if(!dirty||confirm('Descartar alterações?')){update(null);reset()}}}>Cancelar</button>
    <button className="primary">Salvar funcionalidade</button></div></fieldset></section></form>:
    <>{!items.length&&<section>Comece pela primeira ação que o usuário precisa realizar.</section>}
    {items.map(f=><section key={f.id}><div className="between"><small>{f.id} · PRIORIDADE {f.prioridade.toUpperCase()}</small><button onClick={()=>open(f)}>Editar</button></div>
    <h2>{f.titulo}</h2><p>{f.criterios.length} {f.criterios.length===1?'critério':'critérios'} · {f.dependencias.length?'Depende de '+f.dependencias.join(', '):'Sem dependências'}</p></section>)}
    {!!items.length&&<button className="primary" onClick={()=>go(2)}>Revisar instruções →</button>}</>}</>
}
function Instructions({project,go}){
  const [path,select]=useState('plan'),[text,set]=useState(''),[error,warn]=useState(''),[copied,say]=useState('');
  useEffect(()=>{let active=true;set('');warn('');say('');api(path).then(v=>active&&set(v)).catch(e=>active&&warn(e.message));return()=>{active=false}},[path]);
  return <><h1>Instruções</h1><p>Revise o texto antes de compartilhar com o agente.</p>
  <section><label>Conteúdo<select aria-label="Conteúdo" value={path} onChange={e=>select(e.target.value)}><option value="plan">Plano completo</option>{project.items.map(f=><option key={f.id} value={'design/'+f.id}>Design · {f.id} · {f.titulo}</option>)}</select></label>
  {error&&<div role="alert">{error}</div>}
  {text&&<><pre>{text}</pre><div className="actions"><button onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/markdown'}));a.download=path.replace('/','-')+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}}>Baixar Markdown</button>
  <button className="primary" onClick={async()=>{try{await navigator.clipboard.writeText(text);say('Copiado')}catch{say('Selecione o texto para copiar')}}}>{copied||'Copiar instruções'}</button></div></>}</section>
  <button onClick={()=>go(3)}>Abrir painel →</button></>
}
function Dashboard(){
  const [data,set]=useState(),[error,warn]=useState(''),[filter,pick]=useState(''),[time,stamp]=useState('');
  async function refresh(){try{set(await api('board'));warn('');stamp(new Date().toLocaleTimeString('pt-BR'))}catch(e){warn(e.message)}}
  useEffect(()=>{refresh();const t=setInterval(()=>{if(!document.hidden)refresh()},15000);return()=>clearInterval(t)},[]);
  const rows=data?.rows||[],count=phase=>rows.filter(r=>r.phase===phase).length;
  return <><div className="heading"><div><h1>Painel</h1><p>Atualização automática a cada 15 s · {time}</p></div><button onClick={refresh}>↻ Atualizar</button></div>
  {error&&<div role="alert">{error}</div>}
  <section className="summary"><small>PROGRESSO DA ENTREGA</small><h2>{data?.summary||'Carregando…'}</h2>
  <progress max={rows.length||1} value={count('Aceita')}/><div className="metrics">{['Em teste','Correção','Bloqueada'].map(p=><span key={p}><b>{count(p)}</b> {p}</span>)}</div></section>
  <div className="between"><h2>Funcionalidades</h2><select aria-label="Filtrar fase" value={filter} onChange={e=>pick(e.target.value)}><option value="">Todas as fases</option>{[...new Set([...rows.map(r=>r.phase),filter].filter(Boolean))].map(p=><option key={p}>{p}</option>)}</select></div>
  {!rows.some(r=>!filter||r.phase===filter)&&<p>Nenhuma funcionalidade nesta seleção.</p>}
  {rows.filter(r=>!filter||r.phase===filter).map(r=><section key={r.id}><div className="between"><small>{r.id}</small><b className="badge">{r.phase}</b></div><h2>{r.title}</h2>
    <p>Responsável · {r.owner}</p><div className="next">{r.next}</div>
    <details><summary>{r.steps.filter(s=>s.last?.result==='passou').length} de {r.steps.length} {r.steps.length===1?'critério aprovado':'critérios aprovados'}</summary>
    <p>Revisão · {r.hash||'pendente'}<br/>Entrega · {r.commit||'pendente'}</p>
    {r.steps.map((s,i)=><div className="evidence" key={i}><b>{s.expected}</b><p>{s.last?[s.last.result,s.last.actor,s.last.note,s.last.date].join(' · '):'Pendente'}</p></div>)}</details></section>)}</>
}
createRoot(document.getElementById('root')).render(<App/>);
