# Arquitetura e design

## Convenções de manutenção

Use identificadores em inglês e mensagens de interface, documentação e commits em português brasileiro. Mantenha os prefixos de Conventional Commits e descreva uma mudança por commit. Nomeie testes seguindo `should_<resultado>_when_<condição>`. Execute as [verificações do projeto](../../README.md#execução-local) antes de integrar alterações.

## Fluxo local

Next.js 16.5.3 com App Router e React 19.3.1. A página estática app/page.tsx coordena as quatro áreas e os diálogos. A navegação local mantém uma única URL para uso offline. O estado transitório usa hooks do React. Zustand seria redundante com a assinatura reativa do Dexie neste escopo. O servidor atende autenticação do scanner e reconhecimento. Compras e listas ficam no dispositivo.

O módulo lib/domain.ts concentra os tipos, invariantes e operações puras. As regras financeiras desta caixa pessoal rodam localmente para funcionar sem rede. Não existe cobrança nem registro financeiro autorizado por servidor. lib/db.ts valida a estrutura com Zod antes de gravar ou restaurar em uma transação IndexedDB. A gravação compara a versão lida com o estado armazenado. Em caso de conflito, reabra o formulário.

O registro local agrega uma ShoppingSession aberta, sessões concluídas, ShoppingList e UserPreferences. ShoppingListItem pertence à lista. A cópia da sessão guarda as marcações. ShoppingItem inclui Product e vínculo opcional com a entrada da lista. Remover o produto desfaz a marcação. Store é o nome informado. PriceHistory é derivado das compras encerradas com identidade confirmada, sem índice duplicado. Só há comparação com a última ocorrência de nome, marca, embalagem e unidade idênticos. O valor é o preço normal registrado, sem rateio de descontos do caixa.

O esquema v2 adiciona preferências à versão 1 por migração Dexie. A v3 separa datas e aceita a importação de backups v2. O backup v3 exige identificadores e vínculos válidos, dinheiro inteiro, objetos estritos e sessões coerentes. Não há mesclagem. Para o volume pessoal, um agregado permite substituir ou concluir a feira de forma atômica. Cada alteração relê e regrava o agregado, cujo custo cresce com o histórico. Limite de 500 linhas por feira e 1.000 entradas por lista.

### Migração temporal

As sessões passam a ter purchaseDate como data civil YYYY-MM-DD e createdAt, startedAt e finishedAt como instantes ISO UTC. Criar e iniciar são uma única ação na interface, por isso os dois primeiros instantes podem coincidir. A conclusão só grava finishedAt. Ao repetir, a nova sessão recebe novos registros temporais. O histórico ordena e filtra pela data civil. A consulta de preços continua seguindo a ordem dos registros finalizados.

Na v2, date continha o início de sessões ativas e era sobrescrito ao concluir. A migração deriva a data civil no fuso do dispositivo que abre a base ou importa o backup. Para compras encerradas mantém o instante final e deixa criação e início nulos. Para uma sessão ativa preserva o instante existente como criação e início. Não há tentativa de reconstruir o fuso original. A atualização ocorre em transação Dexie. O validador recusa versões desconhecidas.

## Cálculo

Dinheiro em centavos inteiros. Quantidades em milésimos da unidade selecionada. A entrada decimal é separada como texto. Produtos por unidade exigem inteiros. O preço promocional substitui o normal para toda a quantidade quando o mínimo é alcançado e a oferta foi habilitada. A multiplicação usa BigInt. Soma-se 500 ao produto e divide-se por 1.000 com truncamento, arredondando meio centavo para cima por linha. Subtrai-se o desconto absoluto uma vez. Desconto superior ao bruto é inválido. A soma das linhas constitui a estimativa. A diferença no histórico é o valor pago menos a estimativa.

## Reconhecimento e cache

Scanner.tsx usa getUserMedia, createImageBitmap com orientação do arquivo e canvas com lado máximo de 1.600 px. O vídeo para ao desmontar o scanner. O POST /api/scan exige sessão assinada ou Bearer privado, tamanho declarado e JSON de até 4.000.000 bytes com um ou dois JPEGs em base64. O servidor limita tentativas e compara o token com timingSafeEqual. Sharp valida o JPEG, limita a quatro milhões de pixels e recodifica sem metadados. A chamada ao Gemini tem prazo de 25 segundos. A instrução de sistema trata imagens como dados, sem ferramentas. A saída precisa passar pelo esquema Zod e pela revisão humana. Isso reduz o risco de instruções maliciosas e erros de leitura, sem garantia de exatidão.

Serwist 9.6 com webpack, cache prévio da raiz, manifesto, ícones, ilustrações, fontes, CSS e scripts. A rota de IA fica fora do cache. Há registro explícito e atualização por consentimento. Em desenvolvimento, use outra origem para evitar interferência de um cache anterior.

## Sistema visual

Consulte [biblioteca visual](design.md) para variantes, estados, tipografia e composição. A fonte Instrument Sans está no projeto com licença SIL OFL. Newsreader continua empacotada via Fontsource. A folha Geist deixou de ser importada. O pacote permanece no manifesto anterior, sem uso no bundle da interface. A v1.0 preserva as dependências da v0.4. O módulo nativo node:sqlite é usado apenas para contadores em modo local. Em serverless, o Redis mantém a reserva compartilhada.
