# M7 · Pacote de fontes por commit

Em 13/12/2026, adotamos a árvore Git de app/ como limite da entrega. O pacote é local e contém somente blobs regulares inspecionados. Arquivos ignorados que já estão versionados também passam pela inspeção. O scaffold, seu estado de QA e o histórico Git não entram pelo caminho de construção.

A verificação preserva os aceites herdados do M6 e exige evidência de pelo menos um aceite no commit final. Isso não equivale a testar novamente todas as funcionalidades. A entrega usa o bloqueio local do M5 e revalida as condições antes de disponibilizar o arquivo.

O empacotador extrai o tar.gz em diretório temporário e compara caminhos e hashes dos arquivos com os blobs de origem. Publica o arquivo apenas no diretório local, com criação exclusiva por link físico. O SHA-256 identifica o arquivo gerado. Metadados do tar podem variar entre execuções.

O teste automatizado executa um piloto Node em diretório temporário separado. O comando real não executa código do projeto. Este teste demonstra o fluxo de isolamento do piloto e não garante portabilidade de qualquer aplicação.
