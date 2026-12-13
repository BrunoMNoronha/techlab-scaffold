# M7 · Verificação e pacote independente

Na raiz ativada, pnpm check deve verificar o escopo, aceites funcionais M6, ausência de reservas, limpeza do repositório app/ e arquivos do commit atual. Manter a regra de aceites herdados do M6 e exigir que ao menos um aceite cubra o HEAD final. Sem esse aceite, indicar nova entrega e testes. Bloquear escopo vazio e exigir README.md com instruções.

Examinar blobs Git, inclusive arquivos ocultos. Bloquear links, submódulos, artefatos privados, dependências locais externas evidentes, arquivos de ambiente e indícios de credenciais. Relatar categoria e caminho sem imprimir linhas, valores ou conteúdo. A detecção é heurística. Não executar scripts da aplicação.

pnpm package deve repetir a verificação, materializar apenas os blobs verificados de app/ e gerar .techlab-local/app-<commit>.tar.gz com resumo SHA-256. Não incluir históricos, arquivos ignorados não rastreados ou dados da raiz. Recusar sobrescrita e remover temporários em caso de erro. Conferir os bytes após extrair o pacote em pasta isolada antes de disponibilizá-lo. Não enviar nem publicar.

Aceite de integração: em piloto temporário, bloquear marcador sintético sem expor o valor, corrigir, entregar e testar novamente, extrair e executar a aplicação sem acesso ao scaffold. Validar ainda alteração de HEAD, árvore suja, escopo incompleto e links.
