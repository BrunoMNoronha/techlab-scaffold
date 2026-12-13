import { execFileSync } from 'node:child_process';
import { lstatSync, realpathSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export interface ActivationEnv {
  nodeVersion: string;
  userAgent: string | undefined;
  git: (args: string[], cwd: string) => string;
}

export interface ActivationResult {
  ok: boolean;
  messages: string[];
}

export class ActivationError extends Error {}

/** --initial-branch exige Git 2.28. */
export const MIN_GIT_VERSION = '2.28.0';

export const APP_README = `# Aplicação

Código publicável do projeto. Este diretório tem repositório Git próprio e é ignorado pelo repositório do scaffold.
Não dependa de nada fora de \`app/\`.
`;

export const APP_GITIGNORE = `node_modules/
dist/
.env
.env.*
!.env.example
*.log
.DS_Store
`;

export function defaultEnv(): ActivationEnv {
  return {
    nodeVersion: process.versions.node,
    userAgent: process.env.npm_config_user_agent,
    git: (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }),
  };
}

function parseVersion(version: string): number[] {
  return version.split('.').map((part) => Number.parseInt(part, 10) || 0);
}

/** Suporta apenas o formato ">=X[.Y[.Z]]", o único usado em package.json. */
export function satisfiesMinimum(version: string, range: string): boolean {
  const match = /^>=\s*(\d+(?:\.\d+){0,2})$/.exec(range.trim());
  if (!match) {
    throw new ActivationError(`Formato de engines.node não suportado: "${range}". Use ">=X.Y.Z".`);
  }
  const current = parseVersion(version);
  const minimum = parseVersion(match[1]);
  for (let i = 0; i < 3; i++) {
    const a = current[i] ?? 0;
    const b = minimum[i] ?? 0;
    if (a !== b) return a > b;
  }
  return true;
}

function checkEnvironment(root: string, env: ActivationEnv): string[] {
  const errors: string[] = [];

  const pkgPath = join(root, 'package.json');
  if (!existsSync(pkgPath)) {
    return [`package.json não encontrado em ${root}. Execute na raiz do scaffold.`];
  }
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as { engines?: { node?: string } };
  const range = pkg.engines?.node;
  if (!range) {
    errors.push('package.json não declara engines.node.');
  } else {
    try {
      if (!satisfiesMinimum(env.nodeVersion, range)) {
        errors.push(`Node.js ${env.nodeVersion} não atende ao mínimo ${range}.`);
      }
    } catch (error) {
      errors.push((error as Error).message);
    }
  }

  if (!env.userAgent?.startsWith('pnpm/')) {
    errors.push('Execute a ativação com "pnpm activate" (npm e outros gerenciadores são vedados).');
  }

  let gitVersionOutput: string | undefined;
  try {
    gitVersionOutput = env.git(['--version'], root);
  } catch {
    errors.push('git não encontrado no PATH.');
  }
  if (gitVersionOutput !== undefined) {
    const gitVersion = /(\d+\.\d+(?:\.\d+)?)/.exec(gitVersionOutput)?.[1];
    if (!gitVersion) {
      errors.push(`Não foi possível identificar a versão do git: "${gitVersionOutput.trim()}".`);
    } else if (!satisfiesMinimum(gitVersion, `>=${MIN_GIT_VERSION}`)) {
      errors.push(`git ${gitVersion} não atende ao mínimo ${MIN_GIT_VERSION}.`);
    }
  }

  const gitignorePath = join(root, '.gitignore');
  const ignoresApp =
    existsSync(gitignorePath) &&
    readFileSync(gitignorePath, 'utf8')
      .split(/\r?\n/)
      .some((line) => line.trim() === '/app/');
  if (!ignoresApp) {
    errors.push('.gitignore da raiz precisa conter a regra "/app/" para o scaffold não versionar a aplicação.');
  }

  return errors;
}

const SHORTCUT_HOSTS: Record<string, string> = {
  github: 'github.com',
  gitlab: 'gitlab.com',
  bitbucket: 'bitbucket.org',
};

/**
 * Reduz uma URL Git a "host/caminho" para comparar HTTPS, SSH, scp-like e os
 * atalhos de package.json ("github:user/repo", "gitlab:user/repo", "user/repo").
 */
export function normalizeGitUrl(url: string): string {
  let value = url.trim().toLowerCase();
  const shortcut = /^(github|gitlab|bitbucket):([^/]+\/[^/]+)$/.exec(value);
  if (shortcut) {
    value = `${SHORTCUT_HOSTS[shortcut[1]]}/${shortcut[2]}`;
  } else if (/^[^/:@.]+\/[^/:@]+$/.test(value)) {
    value = `github.com/${value}`;
  }
  value = value.replace(/^[a-z+]+:\/\//, '');
  value = value.replace(/^[^@/]+@/, '');
  value = value.replace(/^([^/:]+):(?!\d+\/)/, '$1/');
  value = value.replace(/^([^/:]+):\d+\//, '$1/');
  return value.replace(/\/+$/, '').replace(/\.git$/, '');
}

function readScaffoldRepository(root: string): string | undefined {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as {
    repository?: string | { url?: string };
  };
  return typeof pkg.repository === 'string' ? pkg.repository : pkg.repository?.url;
}

/**
 * Cópia feita por git clone: renomeia "origin" para "scaffold" somente quando
 * "origin" aponta para o repositório do scaffold (package.json "repository")
 * e "scaffold" ainda não existe. Em qualquer outro caso não altera remotes.
 */
function handleInheritedOrigin(root: string, env: ActivationEnv): string[] {
  const remoteNames = env.git(['remote'], root).split(/\r?\n/).map((name) => name.trim());
  if (!remoteNames.includes('origin')) return [];
  if (remoteNames.includes('scaffold')) {
    return ['Remote "scaffold" já existe; remotes mantidos sem alterações.'];
  }
  const scaffoldRepository = readScaffoldRepository(root);
  if (!scaffoldRepository) {
    return ['"origin" mantido porque o repositório do scaffold não está declarado. Revise com "git remote -v".'];
  }
  const originUrl = env.git(['remote', 'get-url', 'origin'], root).trim();
  if (normalizeGitUrl(originUrl) !== normalizeGitUrl(scaffoldRepository)) {
    return ['Remote "origin" não aponta para o repositório do scaffold; mantido sem alterações.'];
  }
  env.git(['remote', 'rename', 'origin', 'scaffold'], root);
  return [
    'Remote "origin" herdado renomeado para "scaffold". Use "git remote add origin <url>" para o repositório deste projeto.',
  ];
}

export function activate(root: string, env: ActivationEnv = defaultEnv()): ActivationResult {
  const errors = checkEnvironment(root, env);
  if (errors.length > 0) {
    return { ok: false, messages: errors.map((e) => `ERRO: ${e}`) };
  }

  const messages: string[] = ['Ambiente verificado: Node.js, pnpm, git e .gitignore.'];
  if (!readScaffoldRepository(root)) {
    messages.push(
      'AVISO: package.json não declara "repository" do scaffold; um "origin" herdado de git clone não será renomeado.',
    );
  }
  const rootGit = join(root, '.git');
  const appDir = join(root, 'app');
  const appGit = join(appDir, '.git');

  function checkIsolation() {
    if (!existsSync(rootGit) || !lstatSync(appDir).isDirectory()) throw Error('Estrutura Git inválida');
    for (const dir of [root,appDir]) {
      const top = env.git(['rev-parse','--show-toplevel'],dir).trim();
      if (realpathSync(top) !== realpathSync(dir)) throw Error('Repositório Git incorreto');
    }
    // A ordem das regras importa. Confirme o resultado com o próprio Git.
    env.git(['check-ignore','-q','--','app/'],root);
    if (env.git(['ls-files','--','app'],root).trim()) throw Error('app/ já está no índice do scaffold');
  }

  if (existsSync(appGit)) {
    try { checkIsolation(); }
    catch {
      return {ok:false,messages:[...messages,'ERRO: verifique os dois repositórios e se a raiz ignora app/. Nada alterado.']};
    }
    messages.push('Projeto já ativado (app/.git existe); nada alterado.');
    return { ok: true, messages };
  }

  if (existsSync(appDir)) {
    return {
      ok: false,
      messages: [...messages, 'ERRO: app/ existe sem repositório Git próprio. Nada foi alterado; revise app/ manualmente.'],
    };
  }

  const created: string[] = [];
  try {
    if (existsSync(rootGit)) {
      messages.push('Repositório do scaffold já existe; histórico mantido.');
    } else {
      // Reserve a pasta antes do init para limpar apenas o que criamos, mesmo em falha parcial.
      mkdirSync(rootGit);
      created.push(rootGit);
      env.git(['init', '--quiet'], root);
      messages.push('Repositório Git do scaffold criado na raiz.');
    }

    mkdirSync(appDir);
    created.push(appDir);
    env.git(['init', '--quiet', '--initial-branch=main'], appDir);
    checkIsolation();
    writeFileSync(join(appDir, 'README.md'), APP_README);
    writeFileSync(join(appDir, '.gitignore'), APP_GITIGNORE);
    messages.push('app/ criado com repositório Git próprio (branch main), README.md e .gitignore.');
  } catch (error) {
    for (const path of created.reverse()) {
      rmSync(path, { recursive: true, force: true });
    }
    return {
      ok: false,
      messages: [
        ...messages,
        `ERRO: falha ao criar os repositórios: ${(error as Error).message.trim()}`,
        'Tudo o que esta execução criou foi removido; corrija o problema e execute "pnpm activate" novamente.',
      ],
    };
  }

  // Remotes só mudam depois que app/ foi criado com sucesso.
  if (!created.includes(rootGit)) {
    messages.push(...handleInheritedOrigin(root, env));
  }

  return { ok: true, messages };
}

export function run(): void {
  try {
    const result = activate(process.cwd());
    for (const message of result.messages) {
      (result.ok ? console.log : console.error)(message);
    }
    process.exitCode = result.ok ? 0 : 1;
  } catch (error) {
    console.error(`ERRO inesperado: ${(error as Error).message}`);
    process.exitCode = 1;
  }
}
