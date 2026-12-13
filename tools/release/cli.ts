import { release } from './release.ts';

try {
  const result = release(process.cwd(),process.argv[2]==='package');
  console.log(JSON.stringify(result,null,2));
} catch (e) {
  const error = e as NodeJS.ErrnoException;
  console.error(e instanceof SyntaxError || error.code || 'stderr' in error ? 'Verificação interrompida. Confira Git, tar, permissões e bloqueios locais.' : error.message);
  process.exitCode = 1;
}
