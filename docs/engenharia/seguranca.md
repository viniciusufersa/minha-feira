# Minha Feira v1.0 • Segurança e dependências

## Correção temporária

O npm audit original indicava duas entradas moderadas pela mesma causa. O [GHSA-rfgr-cjwv-66j6](https://github.com/advisories/GHSA-rfgr-cjwv-66j6) descreve consumo excessivo de CPU por expressão regular na análise de intervalos de versão. O Serwist 9.6.0 fixa semver 7.8.5. Não houve demonstração de exploração no aplicativo.

O único override é @serwist/next → semver 7.8.6. O diff do package.json acrescenta cinco linhas. O package-lock.json altera apenas version, resolved e integrity em node_modules/semver. Outros consumidores que já compartilhavam essa cópia recebem a correção por deduplicação. Cópias 6.3.2 e o Serwist ficaram intactos. O npm ci isolado instalou 430 pacotes. npm ls semver confirmou 7.8.6 sob @serwist/next 9.6.0. npm audit final informou zero vulnerabilidades conhecidas. Remover o override quando a resolução oficial do mantenedor estiver corrigida e repetir instalação, auditoria e testes da PWA.

## Controles

- O servidor usa GEMINI_API_KEY no cabeçalho da chamada HTTPS ao Google. O navegador recebe somente a resposta estruturada e métricas. SCAN_TOKEN é um segredo independente de 32 bytes aleatórios, digitado pelo operador para abrir sessão. POST /api/session valida o segredo em tempo constante para comprimentos iguais. O cookie é assinado, HttpOnly, SameSite Strict, restrito a /api/scan e Secure no HTTPS. Expira em oito horas. DELETE limpa o cookie do dispositivo. Para invalidar todas as cópias, rotacione o segredo e reimplante. O código anterior é removido de sessionStorage. O endpoint também aceita o Bearer para cliente privado. A sessão exige origem compatível. Não use em computadores compartilhados.
- Git inicializado em main. Segredos, backups, arquivos SQLite e artefatos ficam fora do índice. Apenas .env.example contém os nomes das variáveis.
- O POST exige Bearer comparado em tempo constante para mesmo comprimento, JSON com tamanho declarado, até 4 milhões de bytes e até duas imagens. O Sharp decodifica JPEG com limite de 4 milhões de pixels e recodifica sem metadados. A aplicação não persiste capturas em banco, cache do worker ou backup. Não há logs da aplicação com imagem, token, prompt ou resposta. O Google processa as imagens conforme seus [termos de uso](https://ai.google.dev/gemini-api/terms). Evite rostos, documentos e dados privados.
- Zod valida entrada, candidato único completo, estrutura, campos permitidos, centavos e coerência de unidades. Sem ferramentas ou execução de conteúdo visual. O texto retornado é exibido pelo React. Uma leitura plausível ainda pode estar errada. A confirmação é obrigatória e a oferta exige ativação manual.
- A câmera reduz o lado maior para até 1.600 px. O cliente ajusta a qualidade JPEG, bloqueia envio concorrente e aborta em 32 s. O servidor limita a geração a 2.048 tokens e 25 s, sem retentativa automática. Falhas não alteram o carrinho.

## Limites e serverless

Apenas em loopback com SCAN_LOCAL_ONLY=1, fora de Vercel e Lambda, a reserva ocorre em transação SQLite no arquivo .scan.sqlite. Esse módulo nativo é experimental no Node 24 e evita perder contadores a cada reinício. Em hospedagem o Redis REST é obrigatório. Na ausência do serviço a leitura falha fechada. Não há cópia remota de compras.

Uma operação atômica reserva até 5 tentativas em 60 s, 40 por dia UTC e 400 por mês civil UTC. Cada tentativa reservada consome uma unidade mesmo se a foto falhar na decodificação ou o provedor falhar. Uma única operação simultânea, com trava de 40 s e liberação pelo proprietário. A mesma entrada fica bloqueada por 30 s via HMAC. Recodificar a imagem muda sua identificação. Só há chaves de período, quantidades, identificadores aleatórios e HMACs no Redis. Não enviar endereço IP, foto, produto ou nome ao armazenamento de cotas.

O scanner limita consumo autenticado. Tráfego anônimo inválido pode consumir invocações da hospedagem, sem autorização para chamar Gemini. Revise uso no painel da Vercel. A aplicação é pública e o scanner é privado. Não há sincronização nem separação entre usuários do mesmo perfil de navegador.

## Uso pessoal sem mensalidade

- [GitHub Free](https://docs.github.com/en/get-started/learning-about-github/githubs-plans) admite repositórios privados ilimitados com funcionalidades reduzidas. Sem automação paga ou Actions nesta entrega.
- [Vercel Hobby](https://vercel.com/docs/plans/hobby) para uso pessoal, com 100 GB de transferência rápida, 1 milhão de invocações, 4 horas de CPU ativa e 360 GB-hora de memória provisionada. O esgotamento pode suspender recursos até a renovação. A instalação já em cache deve continuar útil para lançamentos manuais.
- [Upstash Free](https://upstash.com/pricing/redis) inclui 500 mil comandos por mês e cerca de 250 MB. Uma leitura pode consumir vários comandos. Não há upgrade automático configurado. A cota vazia, indisponibilidade ou falha de validação impedem novas leituras.
- [Gemini 3.5 Flash-Lite](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) tem entrada e saída gratuitas em projetos elegíveis. Os tetos do projeto estão no [AI Studio](https://aistudio.google.com/rate-limit?timeRange=last-28-days). A chave de geração não informa o saldo nem certifica o plano. Sem habilitação de cobrança. O aplicativo não repete chamadas automaticamente após 429.
- IndexedDB depende da disponibilidade de espaço e das políticas do navegador. A cópia de segurança é responsabilidade do usuário.
