import type { board } from './model.ts';
function esc(s:string) {
  return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
}
export function html({rows,summary}:ReturnType<typeof board>) {
  const count = (phase:string) => rows.filter(r => r.phase===phase).length;
  const percent = rows.length ? 100*count('Aceita')/rows.length : 0;
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>TechLab+ · Progresso</title>
<style>
*{box-sizing:border-box}body{font:16px/1.5 system-ui;background:#eff3f5;color:#142e3c;margin:0}
main{max-width:980px;margin:auto;padding:5vw 4vw}header{background:#102e3b;color:white;padding:28px;border-radius:18px}
small{letter-spacing:.1em;color:#98e4cc}h1{font-size:clamp(25px,4vw,42px);margin:12px 0}
progress{width:100%;accent-color:#21bb90}article{background:white;padding:22px;margin:14px 0;border-radius:14px;border:1px solid #dce6ec;overflow-wrap:anywhere}
h2{font-size:19px;margin:0}b{display:inline-block;background:#e5eef7;padding:4px 12px;border-radius:8px;margin-bottom:10px}
.ok{background:#cef6e3;color:#005637}.warn{background:#ffead6;color:#803300}summary{cursor:pointer;color:#125a73}footer{color:#456171}
</style><main><header><small>TECHLAB+ / ENTREGA LOCAL</small><h1>${summary}</h1>
<progress aria-label="Progresso" max="100" value="${percent}"></progress>
<p>${count('Em teste')} em teste · ${count('Correção')} em correção · ${count('Bloqueada')} bloqueadas</p></header>
${rows.map(r => `<article><b class="${r.phase==='Aceita'?'ok':['Correção','Bloqueada'].includes(r.phase)?'warn':''}">${r.phase}</b>
<h2>${esc(r.id)} · ${esc(r.title)}</h2><p>Responsável: ${esc(r.owner)} · Próxima ação: ${esc(r.next)}</p>
<details><summary>${r.steps.filter(s => s.last?.result==='passou').length} de ${r.steps.length} critérios passaram</summary>
<ol>${r.steps.map(s => '<li>'+esc(s.expected)+' — '+(s.last ? esc([s.last.result,s.last.actor,s.last.note,s.last.date,s.last.head.slice(0,10)].join(' · ')) : 'pendente')+'</li>').join('')}</ol></details></article>`).join('')}
<footer>Atualizado em ${new Date().toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})} · Brasília. Execute pnpm status para atualizar.</footer></main></html>`;
}
