import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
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

const APP_README = `# Aplicação

Código publicável do projeto. Este diretório tem repositório Git próprio e é ignorado pelo repositório do scaffold.
Não dependa de nada fora de \`app/\`.
`;

const APP_GITIGNORE = `node_modules/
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

  try {
    env.git(['--version'], root);
  } catch {
    errors.push('git não encontrado no PATH.');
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

export function activate(root: string, env: ActivationEnv = defaultEnv()): ActivationResult {
  const errors = checkEnvironment(root, env);
  if (errors.length > 0) {
    return { ok: false, messages: errors.map((e) => `ERRO: ${e}`) };
  }

  const messages: string[] = ['Ambiente verificado: Node.js, pnpm, git e .gitignore.'];
  const appDir = join(root, 'app');
  const appGit = join(appDir, '.git');

  if (existsSync(appDir) && !existsSync(appGit)) {
    return {
      ok: false,
      messages: [...messages, 'ERRO: app/ existe sem repositório Git próprio. Nada foi alterado; revise app/ manualmente.'],
    };
  }

  if (existsSync(join(root, '.git'))) {
    const remotes = env.git(['remote', '-v'], root).trim();
    messages.push('Repositório do scaffold já existe; mantido sem alterações.');
    if (remotes) {
      messages.push(`AVISO: remotes configurados no scaffold:\n${remotes}`);
    }
  } else {
    env.git(['init', '--quiet'], root);
    messages.push('Repositório Git do scaffold criado na raiz.');
  }

  if (existsSync(appGit)) {
    messages.push('app/ já ativado; nada alterado.');
    return { ok: true, messages };
  }

  mkdirSync(appDir, { recursive: true });
  env.git(['init', '--quiet', '--initial-branch=main'], appDir);
  writeFileSync(join(appDir, 'README.md'), APP_README);
  writeFileSync(join(appDir, '.gitignore'), APP_GITIGNORE);
  messages.push('app/ criado com repositório Git próprio (branch main), README.md e .gitignore.');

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

