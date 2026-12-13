import React,{useEffect,useState} from 'react';
import './settings.css';

export default function Settings({api,configure,change,reset,dirty,say}){
  const [form,set]=useState(null),[report,show]=useState(null),[busy,wait]=useState(false);
  const [error,warn]=useState('');
  async function load(){
    wait(true);warn('');
    try{
      const data=await api('environment');
      show(data.report);
      if(!dirty)set(data.config);
    }catch(e){warn(e.message)}
    finally{wait(false)}
  }
  useEffect(()=>{load()},[]);
  function update(key,value){set({...form,[key]:value});change()}
  async function save(e){
    e.preventDefault();wait(true);warn('');
    try{
      const config=await api('settings',{version:form.version,name:form.name,agent:form.agent});
      set(config);configure(config.name);reset();say('Preferências salvas');
    }catch(e){warn(e.message)}
    finally{wait(false)}
  }
  const count=level=>report.checks.filter(c=>c.level===level).length;
  const labels={ok:'Disponível',aviso:'Aviso',erro:'Erro',pendente:'Pendente'};
  return <div className="settings">
    <div className="heading"><div><h1>Configuração</h1><p>Preferências desta cópia e diagnóstico do ambiente.</p></div>
      <button disabled={busy} onClick={load}>{busy?'Verificando…':'Verificar novamente'}</button></div>
    {error&&<div role="alert">{error}</div>}
    {form&&<><section><div className="between"><small>PREFERÊNCIAS LOCAIS</small><span className="badge">Perfil {form.profile}</span></div>
      <form onSubmit={save}><fieldset disabled={busy}><div className="preferences">
        <label>Nome do projeto<input aria-label="Nome do projeto" required maxLength="100" value={form.name} onChange={e=>update('name',e.target.value)}/></label>
        <label>Agente preferido<select aria-label="Agente preferido" value={form.agent} onChange={e=>update('agent',e.target.value)}>
          <option value="auto">Primeiro disponível</option><option value="claude">Claude Code</option><option value="codex">Codex</option><option value="gemini">Gemini CLI</option>
        </select></label></div>
        <div className="between"><p className="hint">A seleção não inicia o agente nem envia dados.</p>
        <button className="primary" disabled={!dirty}>Salvar preferências</button></div>
      </fieldset></form></section>
      <section className="summary"><small>DIAGNÓSTICO</small><h2>{report.ready?'Ambiente pronto':'Preparação incompleta'}</h2>
        <div className="metrics">{['ok','aviso','pendente','erro'].map(level=><span key={level}><b>{count(level)}</b> {labels[level]}</span>)}</div>
      </section>
      <section className="checks"><h2>Verificações</h2>
        {[...report.checks].sort((a,b)=>['erro','pendente','aviso','ok'].indexOf(a.level)-['erro','pendente','aviso','ok'].indexOf(b.level)).map(c=>
          <div className="checkrow" key={c.item}><strong>{c.item}</strong><p>{c.detail}</p><b className={'badge '+c.level}>{labels[c.level]}</b></div>)}
        <p className="hint">Para alterar o perfil ou reparar dependências, execute <code>node setup.mjs</code> na raiz do projeto.</p>
      </section></>}
  </div>
}
