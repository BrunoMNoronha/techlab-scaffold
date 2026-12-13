import { web } from './server.ts';
const server = web(process.cwd());
server.listen(0,'127.0.0.1',()=>{
  const address = server.address();
  if (address && typeof address!=='string') console.log('TechLab+  http://127.0.0.1:'+address.port);
});
for(const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>{
  server.close();
  server.closeAllConnections();
});
