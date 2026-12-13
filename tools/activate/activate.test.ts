import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { activate, defaultEnv, satisfiesMinimum, type ActivationEnv } from './activate.ts';

let root: string;

function env(overrides: Partial<ActivationEnv> = {}): ActivationEnv {
  return { ...defaultEnv(), nodeVersion: '22.18.0', userAgent: 'pnpm/10.28.0 node/v22.18.0', ...overrides };
}

function createScaffold(gitignore = '/app/\nnode_modules/\n'): void {
  writeFileSync(join(root, 'package.json'), JSON.stringify({ engines: { node: '>=22.18' } }));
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

  it('mantém o repositório existente do scaffold e avisa sobre remotes', () => {
    createScaffold();
    execFileSync('git', ['init', '--quiet'], { cwd: root });
    execFileSync('git', ['remote', 'add', 'origin', 'https://example.invalid/scaffold.git'], { cwd: root });

    const result = activate(root, env());

    expect(result.ok).toBe(true);
    expect(result.messages.join('\n')).toContain('example.invalid/scaffold.git');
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

  it('falha sem package.json', () => {
    const result = activate(root, env());
    expect(result.ok).toBe(false);
  });
});
