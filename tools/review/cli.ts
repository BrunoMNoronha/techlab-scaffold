import { review } from './review.ts';
try {
  const [id, ...args] = process.argv.slice(2);
  if (!id || (args.length && (args.length !== 3 || args[0] !== '--approve')))
    throw Error('Uso: pnpm review F-001 [--approve HASH "Nome"]');
  const r = review(process.cwd(),id,args.length ? {hash:args[1],name:args[2]} : undefined);
  console.log(r.snapshot, '\n\nRevisão:', r.hash, '\nEstado:', r.accepted ? 'aceita' : 'pendente');
} catch (e) {
  console.error((e as Error).message);
  process.exitCode = 1;
}
