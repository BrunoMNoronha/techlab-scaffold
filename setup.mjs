const [major,minor]=process.versions.node.split('.').map(Number);
if(major<22 || major===22&&minor<18){
  const msg='Use Node.js 22.18 ou posterior. Recomendado: Node.js 24.';
  console.error(process.argv.includes('--json')?JSON.stringify({ready:false,error:msg}):msg);
  process.exitCode=1;
}else{
  try{
    const {runSetup}=await import('./tools/setup/cli.ts');
    await runSetup(import.meta.dirname,process.argv.slice(2));
  }catch(error){
    const message=error instanceof Error && !('code' in error) ? error.message : 'Confira os arquivos, permissões e pré-requisitos da instalação.';
    console.error(process.argv.includes('--json')?JSON.stringify({ready:false,error:message}):message);
    process.exitCode=1;
  }
}
