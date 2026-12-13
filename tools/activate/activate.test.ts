import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import vitestConfig from '../../vitest.config.ts';
import { activate, defaultEnv, normalizeGitUrl, satisfiesMinimum, type ActivationEnv } from './activate.ts';

const SCAFFOLD_URL = 'https://git.exemplo.dev/Exemplo/scaffold.git';

let root: string;

function env(overrides: Partial<ActivationEnv> = {}): ActivationEnv {
  return { ...defaultEnv(), nodeVersion: '22.18.0', userAgent: 'pnpm/10.28.0 node/v22.18.0', ...overrides };
}

const realGit = defaultEnv().git;

/** git real, exceto pelos comandos interceptados. */
function gitWith(intercept: (args: string[], cwd: string) => string | undefined): ActivationEnv['git'] {
  return (args, cwd) => intercept(args, cwd) ?? realGit(args, cwd);
}

function createScaffold(gitignore = '/app/\nnode_modules/\n', repository: unknown = { type: 'git', url: SCAFFOLD_URL }): void {
  writeFileSync(join(root, 'package.json'), JSON.stringify({ repository, engines: { node: '>=22.18' } }));
  writeFileSync(join(root, '.gitignore'), gitignore);
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'scaffold-'));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('satisfiesMinimum', () => {
  it('compara versões', () => {
    expect(satisfiesMinimum('22.18.0', '>=22.18')).toBe(true);
    expect(satisfiesMinimum('24.1.0', '>=22.18')).toBe(true);
    expect(satisfiesMinimum('22.17.9', '>=22.18')).toBe(false);
  });

  it('recusa formatos não suportados', () => {
    expect(() => satisfiesMinimum('22.18.0', '^22')).toThrow();
  });
});

describe('normalizeGitUrl', () => {
  it('trata HTTPS, SSH e scp-like como o mesmo repositório', () => {
    const expected = 'github.com/exemplo/scaffold';
    expect(normalizeGitUrl('https://github.com/Exemplo/scaffold.git')).toBe(expected);
    expect(normalizeGitUrl('https://user:token@github.com/exemplo/scaffold')).toBe(expected);
    expect(normalizeGitUrl('git@github.com:exemplo/scaffold.git')).toBe(expected);
    expect(normalizeGitUrl('ssh://git@github.com:22/exemplo/scaffold.git')).toBe(expected);
    expect(normalizeGitUrl('git+https://github.com/exemplo/scaffold.git')).toBe(expected);
    expect(normalizeGitUrl('https://github.com/exemplo/scaffold.git/')).toBe(expected);
    expect(normalizeGitUrl('github:exemplo/scaffold')).toBe(expected);
    expect(normalizeGitUrl('exemplo/scaffold')).toBe(expected);
    expect(normalizeGitUrl('gitlab:exemplo/scaffold')).toBe('gitlab.com/exemplo/scaffold');
  });
});

describe('activate', () => {
  it('cria o repositório do scaffold e app/ com repositório próprio', () => {
    createScaffold();
    const result = activate(root, env());

    expect(result.ok).toBe(true);
    expect(existsSync(join(root, '.git'))).toBe(true);
    expect(existsSync(join(root, 'app', '.git'))).toBe(true);
    expect(existsSync(join(root, 'app', 'README.md'))).toBe(true);
    expect(readFileSync(join(root, 'app', '.gitignore'), 'utf8')).toContain('.env');

    const status = execFileSync('git', ['status', '--porcelain', '--untracked-files=all'], { cwd: root, encoding: 'utf8' });
    expect(status).not.toContain('app/');
    const branch = execFileSync('git', ['symbolic-ref', '--short', 'HEAD'], { cwd: join(root, 'app'), encoding: 'utf8' });
    expect(branch.trim()).toBe('main');
  });

  it('é idempotente', () => {
    createScaffold();
    activate(root, env());
    writeFileSync(join(root, 'app', 'README.md'), 'conteúdo do projeto');

    const result = activate(root, env());

    expect(result.ok).toBe(true);
    expect(readFileSync(join(root, 'app', 'README.md'), 'utf8')).toBe('conteúdo do projeto');
  });

  function remotes(): string[] {
    return execFileSync('git', ['remote'], { cwd: root, encoding: 'utf8' }).trim().split('\n').filter(Boolean).sort();
  }

  function cloneWithOrigin(originUrl: string, extra: Record<string, string> = {}): void {
    execFileSync('git', ['init', '--quiet'], { cwd: root });
    execFileSync('git', ['remote', 'add', 'origin', originUrl], { cwd: root });
    for (const [name, url] of Object.entries(extra)) {
      execFileSync('git', ['remote', 'add', name, url], { cwd: root });
    }
  }

  it('renomeia o origin do scaffold para scaffold, de forma idempotente', () => {
    createScaffold();
    cloneWithOrigin('git@git.exemplo.dev:exemplo/scaffold.git');

    expect(activate(root, env()).ok).toBe(true);
    expect(remotes()).toEqual(['scaffold']);
    const url = execFileSync('git', ['remote', 'get-url', 'scaffold'], { cwd: root, encoding: 'utf8' });
    expect(url.trim()).toBe('git@git.exemplo.dev:exemplo/scaffold.git');

    expect(activate(root, env()).ok).toBe(true);
    expect(remotes()).toEqual(['scaffold']);
  });

  it('não altera origin que aponta para outro repositório', () => {
    createScaffold();
    cloneWithOrigin('https://git.exemplo.dev/exemplo/meu-projeto.git');

    expect(activate(root, env()).ok).toBe(true);
    expect(remotes()).toEqual(['origin']);
  });

  it('não altera remotes quando scaffold já existe', () => {
    createScaffold();
    cloneWithOrigin(SCAFFOLD_URL, { scaffold: SCAFFOLD_URL });

    expect(activate(root, env()).ok).toBe(true);
    expect(remotes()).toEqual(['origin', 'scaffold']);
  });

  it('avisa e não altera origin quando package.json não declara repository', () => {
    createScaffold(undefined, null);
    cloneWithOrigin(SCAFFOLD_URL);

    const result = activate(root, env());

    expect(result.ok).toBe(true);
    expect(remotes()).toEqual(['origin']);
    expect(result.messages.join('\n')).toContain('AVISO');
  });

  it('não altera app/ existente sem .git', () => {
    createScaffold();
    mkdirSync(join(root, 'app'));
    writeFileSync(join(root, 'app', 'index.ts'), 'x');

    const result = activate(root, env());

    expect(result.ok).toBe(false);
    expect(existsSync(join(root, 'app', '.git'))).toBe(false);
    expect(existsSync(join(root, '.git'))).toBe(false);
  });

  it.each([
    ['sem /app/ no .gitignore', () => createScaffold('node_modules/\n'), env()],
    ['fora do pnpm', () => createScaffold(), env({ userAgent: 'npm/10.0.0 node/v22.18.0' })],
    ['sem user agent', () => createScaffold(), env({ userAgent: undefined })],
    ['Node abaixo do mínimo', () => createScaffold(), env({ nodeVersion: '20.10.0' })],
    [
      'sem git',
      () => createScaffold(),
      env({
        git: () => {
          throw new Error('ENOENT');
        },
      }),
    ],
  ])('falha sem alterar nada: %s', (_name, setup, testEnv) => {
    setup();

    const result = activate(root, testEnv);

    expect(result.ok).toBe(false);
    expect(existsSync(join(root, '.git'))).toBe(false);
    expect(existsSync(join(root, 'app'))).toBe(false);
  });

  it('recusa git anterior a 2.28 sem criar nada', () => {
    createScaffold();
    const testEnv = env({ git: gitWith((args) => (args[0] === '--version' ? 'git version 2.20.1\n' : undefined)) });

    const result = activate(root, testEnv);

    expect(result.ok).toBe(false);
    expect(result.messages.join('\n')).toContain('2.28.0');
    expect(existsSync(join(root, '.git'))).toBe(false);
    expect(existsSync(join(root, 'app'))).toBe(false);
  });

  it('aceita versão do git no formato do Windows', () => {
    createScaffold();
    const testEnv = env({ git: gitWith((args) => (args[0] === '--version' ? 'git version 2.45.1.windows.1\n' : undefined)) });

    expect(activate(root, testEnv).ok).toBe(true);
  });

  it('limpa uma inicialização parcial da raiz e permite nova tentativa', () => {
    createScaffold();
    const failingEnv = env({
      git: gitWith((args, cwd) => {
        if (args[0] === 'init' && cwd === root) {
          mkdirSync(join(root, '.git', 'objects'), { recursive: true });
          throw new Error('falha parcial na raiz');
        }
        return undefined;
      }),
    });

    const failed = activate(root, failingEnv);
    expect(failed.ok).toBe(false);
    expect(failed.messages.join('\n')).toContain('falha parcial na raiz');
    expect(existsSync(join(root, '.git'))).toBe(false);
    expect(existsSync(join(root, 'app'))).toBe(false);
    expect(activate(root, env()).ok).toBe(true);
  });

  it('desfaz o que criou quando o git init de app/ falha e permite nova tentativa', () => {
    createScaffold();
    const failingEnv = env({
      git: gitWith((args, cwd) => {
        if (args[0] === 'init' && cwd.endsWith('app')) throw new Error('falha simulada');
        return undefined;
      }),
    });

    const failed = activate(root, failingEnv);

    expect(failed.ok).toBe(false);
    expect(failed.messages.join('\n')).toContain('falha simulada');
    expect(existsSync(join(root, 'app'))).toBe(false);
    expect(existsSync(join(root, '.git'))).toBe(false);

    expect(activate(root, env()).ok).toBe(true);
    expect(existsSync(join(root, 'app', '.git'))).toBe(true);
  });

  it('preserva o repositório existente e não mexe em remotes quando app/ falha', () => {
    createScaffold();
    cloneWithOrigin(SCAFFOLD_URL);
    const failingEnv = env({
      git: gitWith((args, cwd) => {
        if (args[0] === 'init' && cwd.endsWith('app')) throw new Error('falha simulada');
        return undefined;
      }),
    });

    expect(activate(root, failingEnv).ok).toBe(false);
    expect(existsSync(join(root, '.git'))).toBe(true);
    expect(existsSync(join(root, 'app'))).toBe(false);
    expect(remotes()).toEqual(['origin']);
  });

  it('não altera remotes nem a raiz em projeto já ativado', () => {
    createScaffold();
    cloneWithOrigin(SCAFFOLD_URL);
    mkdirSync(join(root, 'app'));
    execFileSync('git', ['init', '--quiet'], { cwd: join(root, 'app') });

    const result = activate(root, env());

    expect(result.ok).toBe(true);
    expect(remotes()).toEqual(['origin']);
    expect(existsSync(join(root, 'app', 'README.md'))).toBe(false);
  });

  it('avisa sobre repository ausente mesmo sem origin', () => {
    createScaffold(undefined, null);

    const result = activate(root, env());

    expect(result.ok).toBe(true);
    expect(result.messages.join('\n')).toContain('AVISO');
  });

  it('falha sem package.json', () => {
    const result = activate(root, env());
    expect(result.ok).toBe(false);
  });
});

describe('cli', () => {
  const cli = join(dirname(fileURLToPath(import.meta.url)), 'cli.ts');

  function runCli(userAgent: string | undefined) {
    const childEnv = { ...process.env, npm_config_user_agent: userAgent };
    if (userAgent === undefined) delete childEnv.npm_config_user_agent;
    return spawnSync(process.execPath, [cli], { cwd: root, env: childEnv, encoding: 'utf8' });
  }

  it('termina com 0 quando ativa', () => {
    createScaffold();
    const result = runCli('pnpm/10.28.0 node/v22.18.0');
    expect(result.status).toBe(0);
    expect(existsSync(join(root, 'app', '.git'))).toBe(true);
  });

  it('termina com 1 quando recusa', () => {
    createScaffold();
    const result = runCli(undefined);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('pnpm activate');
  });
});

describe('vitest.config', () => {
  it('restringe os testes do scaffold a tools/ e ignora app/', () => {
    expect(vitestConfig.test?.include).toEqual(['tools/**/*.test.ts']);
    expect(vitestConfig.test?.exclude).toContain('app/**');
  });
});

it('recusa regra posterior que reintroduz app/ no scaffold', () => {
  createScaffold('/app/\n!/app/\n');
  expect(activate(root,env()).ok).toBe(false);
  expect(existsSync(join(root,'.git'))).toBe(false);
  expect(existsSync(join(root,'app'))).toBe(false);
});

it('não considera uma pasta .git vazia como repositório ativado', () => {
  createScaffold();
  realGit(['init','--quiet'],root);
  mkdirSync(join(root,'app','.git'),{recursive:true});
  expect(activate(root,env()).ok).toBe(false);
  expect(existsSync(join(root,'app','.git'))).toBe(true);
});
