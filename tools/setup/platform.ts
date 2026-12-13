// Somente argumentos internos constantes são enviados ao cmd.exe.
export function invocation(command:string,args:string[],platform=process.platform){
  if(platform!=='win32'||!['pnpm','corepack'].includes(command))return {command,args};
  if(!args.every(arg=>/^[a-zA-Z0-9_-]+$/.test(arg)))throw Error('Argumento de instalação inválido.');
  return {command:'cmd.exe',args:['/d','/s','/c',command,...args]};
}
