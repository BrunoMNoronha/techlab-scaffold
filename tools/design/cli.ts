import { design } from './design.ts';
try {
  console.log(design(process.cwd(),process.argv[2]));
} catch (e) {
  console.error((e as Error).message);
  process.exitCode = 1;
}
