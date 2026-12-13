import React,{useEffect,useState} from 'react';
import './agents.css';

function duration(job){
  const seconds=Math.floor(((job.end??Date.now())-job.start)/1000);
  return Math.floor(seconds/60)+' min '+seconds%60+' s';
}
export default function AgentPanel({api,data,actor,eligible,dirty,onReview}){
  const [state,set]=useState({history:[],providers:[]});
  const [provider,pick]=useState(''),[preview,show]=useState(null);
  const [busy,wait]=useState(false),[error,warn]=useState(''),[offline,disconnected]=useState(false);
  const {id}=data.row;
  const selected=state.providers.find(p=>p.id===(provider||state.preferred))??state.providers.find(p=>p.available);
  const title=key=>state.providers.find(p=>p.id===key)?.label??key;
  const current=state.history.find(j=>j.run===state.active);
  const history=state.history.filter(j=>j.id===id||j===current);
  const latest=history[0];
  useEffect(()=>{
    let stopped=false,timer;
    async function poll(){
      try {
        const result=await api('agents');
        if(!stopped){set(result);disconnected(false)}
      }catch{if(!stopped)disconnected(true)}
      if(!stopped)timer=setTimeout(poll,1000);
    }
    poll();
    return ()=>{stopped=true;clearTimeout(timer)};
  },[api]);
  useEffect(()=>{show(null);warn('')},[actor,provider]);
  async function act(action,details={}){
    if(action==='start'&&!confirm('Executar '+selected.label+' em uma cópia temporária? A CLI poderá enviar o contexto e ler arquivos usando sua conta. Pode haver cobrança.'))return;
    if(action==='cancel'&&!confirm('Cancelar a execução de '+current.id+'? As propostas parciais serão descartadas.'))return;
    wait(true);warn('');
    try{
      const reply=await api('agents',{id,actor:actor.trim(),action,version:data.version,provider:selected?.id,
        digest:preview?.digest,confirm:action==='start'||action==='cancel',...details});
      if(action==='preview')show(reply);
      else if(action==='proposal')onReview(details.path,reply);
      else {show(null);set(await api('agents'))}
    }catch(e){warn(e.message)}finally{wait(false)}
  }
  const ready=eligible&&!dirty&&!busy&&!offline&&!current;
  return <section className="agents">
    <div className="between"><small>AGENTES EXTERNOS</small><b className="badge">{offline?'Sem conexão':current?'Em execução':'Fila livre'}</b></div>
    <h2>Executar com uma CLI</h2>
    <p>Use a conta configurada no computador do servidor. As alterações ficam em uma cópia temporária até sua revisão.</p>
    <div className="providers">{state.providers.map(p=><button key={p.id} aria-label={p.label} aria-pressed={selected?.id===p.id}
      disabled={!p.available||busy||!!current} onClick={()=>pick(p.id)}>{p.label}<span>{p.available?'CLI detectada':'Não encontrada'}</span></button>)}</div>
    {!eligible&&<p className="hint">Reserve a tarefa e informe o identificador do titular.</p>}
    {(!selected||!selected.available)&&<p className="hint">Instale uma CLI no PATH, autentique-se no terminal e reinicie o servidor.</p>}
    {error&&<div role="alert">{error}</div>}
    {!current&&!preview&&<button disabled={!ready||!selected?.available} onClick={()=>act('preview')}>Conferir envio</button>}
    {preview&&!current&&<div className="dispatch">
      <h3>Contexto para {selected?.label}</h3><pre>{preview.prompt}</pre>
      <b>Arquivos da cópia ({preview.files.length})</b><pre>{preview.files.join('\n')||'Nenhum arquivo'}</pre>
      {!!preview.skipped.length&&<details><summary>Fora da cópia ({preview.skipped.length})</summary><pre>{preview.skipped.join('\n')}</pre></details>}
      <p>Confira informações privadas antes de iniciar. A CLI utiliza suas permissões locais e pode consumir créditos.</p>
      <div className="actions"><button disabled={busy} onClick={()=>show(null)}>Fechar prévia</button>
        <button className="primary" disabled={!ready} onClick={()=>act('start')}>Iniciar execução</button></div>
    </div>}
    {latest&&<div className="run">
      <div className="between"><b>{title(latest.provider)} · {latest.id}</b><span>{duration(latest)}</span></div>
      <p aria-live="polite">{latest.phase}</p>
      <p className="hint">{latest.actor} · {new Date(latest.start).toLocaleString('pt-BR')} {latest.code!=null?' · saída '+latest.code:''}</p>
      <ol>{latest.events.slice(-6).map((e,i)=><li key={i}><time>{new Date(e.time).toLocaleTimeString('pt-BR')}</time>{e.label}</li>)}</ol>
      {current&&<button disabled={busy||current.phase==='Encerrando'} onClick={()=>act('cancel',{run:current.run})}>Cancelar execução</button>}
      {!!latest.skipped&&<p>{latest.skipped} alterações ou itens fora dos limites do editor.</p>}
      {!!latest.paths.length&&<p>Confira cada proposta no editor antes de criar o commit.</p>}
      {latest.paths.map(path=><button key={path} disabled={!ready||latest.actor!==actor.trim()} onClick={()=>act('proposal',{run:latest.run,path})}>Revisar {path}</button>)}
    </div>}
    {history.length>1&&<details><summary>Execuções anteriores nesta sessão</summary>
      {history.slice(1).map(job=><div key={job.run}><p>{title(job.provider)} · {new Date(job.start).toLocaleTimeString('pt-BR')} · {job.phase}</p>
      {job.paths.map(path=><button key={path} disabled={!ready||job.actor!==actor.trim()} onClick={()=>act('proposal',{run:job.run,path})}>Revisar {path}</button>)}</div>)}</details>}
  </section>
}
