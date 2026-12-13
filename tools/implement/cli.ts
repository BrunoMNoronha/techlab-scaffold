import { execute } from './execute.ts';

try {
  const args = process.argv.slice(2);
  if (!(args.length === 2 || (args.length === 3 && args[2] === '--release')
      || (args.length === 4 && args[2] === '--deliver')))
    throw Error('Uso: pnpm implement F-001 dev-1 [--release | --deliver SHA]');
  console.log(execute(process.cwd(),args[0],args[1],args[2],args[3]));
} catch (e) {
  console.error((e as Error).message);
  process.exitCode = 1;
}
