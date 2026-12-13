import { posix } from 'node:path';

const sensitive = /(?:^|\/)(?:\.env(?:\..*)?|\.npmrc|\.netrc|\.pypirc|id_(?:rsa|dsa|ecdsa|ed25519)|credentials(?:\.json)?|.*\.(?:pem|key|p12|pfx|jks|kdbx|log|sqlite3?|sql))$/i;
const privateDir = /(?:^|\/)(?:\.git|\.techlab-local|node_modules|\.ssh|\.aws|\.gnupg)(?:\/|$)/i;
const patterns = [
  /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/,
  /(?:github_pat_|gh[pousr]_|sk-(?:proj-)?|xox[baprs]-)[A-Za-z0-9_-]{16,}/,
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/,
  /\b[a-z][\w+.-]{0,30}:\/\/[^\s/:]+:[^\s/@]+@/i,
  /\bBearer\s+[\w.~+/-]{12,}/i,
  /(?:password|passwd|senha|secret|token|api[_-]?key|access[_-]?key|private[_-]?key)["']?\s*[:=]\s*["']?(?!process\.env\.|import\.meta\.env\.)[\w./+=!@#$%-]{4,}/i,
];

export function scan(path:string, bytes:Buffer) {
  const base = posix.basename(path);
  if (privateDir.test(path) || (sensitive.test(path) && base !== '.env.example'))
    throw Error('Arquivo privado: '+path);
  const raw = bytes.toString('latin1');
  if (patterns.some(p => p.test(raw)))
    throw Error('Possível credencial: '+path+' (valor omitido)');
  if (bytes.includes(0) && !/\.(?:png|jpe?g|gif|webp|ico|woff2?|ttf|otf|mp[34]|webm|pdf)$/i.test(path))
    throw Error('Binário não suportado: '+path);
  if (bytes.includes(0)) return;
  const text = bytes.toString('utf8');
  for (const m of text.matchAll(/(?:\bfrom\s*|\b(?:import|require)\s*\(?\s*|\b(?:src|href)\s*=\s*|["'](?:file:|link:))["']?(\.\.\/[^"'\s]*)/g)) {
    const target = posix.join(posix.dirname(path),m[1]);
    if (target==='..' || target.startsWith('../')) throw Error('Referência fora de app/: '+path);
  }
}
