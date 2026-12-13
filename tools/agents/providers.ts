import { accessSync, constants, statSync } from 'node:fs';
import { delimiter, isAbsolute, join, resolve, sep } from 'node:path';

export const providers = {
  claude: { label:'Claude Code', args:['-p','--output-format','stream-json','--verbose',
    '--no-session-persistence','--permission-mode','acceptEdits','--tools','Read,Edit,Write,Glob,Grep'] },
  codex: { label:'Codex', args:['exec','--ephemeral','--sandbox','workspace-write','--json','-'] },
  gemini: { label:'Gemini CLI', args:['--approval-mode','auto_edit','--output-format','stream-json',
    '--prompt','Implemente a tarefa fornecida pela entrada padrão.'] }
};
export type Provider = keyof typeof providers;

export function environment(root:string, provider:Provider, path=process.env.PATH??'') {
  const folders=path.split(delimiter).filter(p=>isAbsolute(p) && resolve(p)!==resolve(root)
    && !resolve(p).startsWith(resolve(root)+sep));
  const env:NodeJS.ProcessEnv={PATH:folders.join(delimiter),NO_COLOR:'1'};
  const auth={
    claude:['ANTHROPIC_API_KEY','CLAUDE_CODE_OAUTH_TOKEN','CLAUDE_CONFIG_DIR'],
    codex:['CODEX_HOME','CODEX_API_KEY','OPENAI_API_KEY'],
    gemini:['GEMINI_API_KEY','GOOGLE_API_KEY','GOOGLE_APPLICATION_CREDENTIALS','GOOGLE_CLOUD_PROJECT','GOOGLE_CLOUD_LOCATION','GOOGLE_GENAI_USE_VERTEXAI']
  };
  for(const key of ['HOME','USER','LANG','LC_ALL','TMPDIR','XDG_CONFIG_HOME','HTTPS_PROXY','HTTP_PROXY','NO_PROXY',
    'SSL_CERT_FILE','NODE_EXTRA_CA_CERTS',...auth[provider]]) {
    if(process.env[key]) env[key]=process.env[key];
  }
  for(const folder of folders) {
    const file=join(folder,provider);
    try {
      accessSync(file,constants.X_OK);
      if(statSync(file).isFile()) return {file,env};
    } catch { continue; }
  }
  return null;
}

// Never forward tool arguments, model text, command output or raw diagnostics.
export function event(provider:Provider,line:string) {
  let e;
  try { e=JSON.parse(line); } catch { return; }
  if(!e || typeof e!=='object') return;
  if(e.type==='error' || e.type==='turn.failed' || e.is_error===true || e.type==='result' && e.status==='error')
    return 'error';
  if(provider==='codex' && e.type==='turn.completed' ||
     provider==='claude' && e.type==='result' && e.subtype==='success' ||
     provider==='gemini' && e.type==='result' && e.status==='success') return 'done';
  switch(e.type){
    case 'thread.started': case 'init': case 'system': return 'Sessão iniciada';
    case 'turn.started': return 'Analisando a tarefa';
    case 'tool_use': case 'item.started': return 'Executando etapa';
    case 'tool_result': case 'item.completed': return 'Etapa concluída';
    case 'message': case 'assistant': return 'Resposta em andamento';
  }
}
