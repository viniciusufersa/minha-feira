# Validação automatizada

## Reexecução da v1.0.1

Em Windows com Node.js 24.14.1 e npm 11.11.0, lint, typecheck e build de produção passaram. O Vitest passou 27 testes e o Playwright passou 16, incluindo Chrome e WebKit. O servidor de testes executou com as credenciais do scanner desativadas. A cobertura percentual não foi medida.

Na primeira execução, o WebKit não foi localizado no caminho padrão do ambiente. A suíte passou após apontar `PLAYWRIGHT_BROWSERS_PATH` para a instalação local existente. Essa reexecução não incluiu chamadas reais ao Gemini nem testes físicos de dispositivos.

## Histórico da v1.0

O registro abaixo preserva as evidências e as pendências da data do ensaio.

# Verificação consolidada • Minha Feira v1.0

## Ambiente local

Windows, Node 24 e compilação de produção. npm audit sem vulnerabilidades conhecidas, lint, TypeScript e build aprovados. Vitest 27/27 e Playwright 16/16. Cobertura percentual não medida. O servidor automático usa credenciais desativadas.

- Domínio e transações. Arredondamento, peso, centavos, grandes somas, descontos, condição de quantidade, produto duplicado no backup, migração, edição, exclusão, encerramento, histórico e restauração.
- Segurança simulada. Sessão expirada, adulterada e de outra origem, token inválido, JPEG falso, saída incompleta ou incoerente, cota zero, Redis indisponível, resposta inválida do Redis, concorrência e timeout. HTTP 429 do provedor simulado sem consumir a franquia até esgotá-la.
- Redis 8.0.5 real isolado em WSL. Entre 16 clientes paralelos, apenas uma reserva foi aceita. Testados proprietário incorreto, repetição, reinício com persistência, bloqueio diário e mensal.
- Chrome e WebKit emulados. Perfis Pixel 7 e iPhone 13 com toque, recarga offline, alteração de 555 g a R$ 10/kg para R$ 5,55, remoção e reabertura. Comparação da tela inicial e carrinho com capturas. Corrigidos aviso sobre botões e contagem de zero unidades em produtos por peso. Verificação da área reduzida, insets simulados, câmera virtual, manifesto, cache e atualização do worker por alteração da URL.
- Gemini real em Chrome local. A imagem sintética conjunta resultou em Aveia, 500 g, R$ 12,90, unidade. 3.004 ms de ponta a ponta e 2.637 ms no trecho Gemini, 1.361 tokens de entrada e 94 de saída. Conferência exigida e persistência verificadas. [Ensaio anterior com 14 cenários](reconhecimento-v0.4.md). A correção semântica em fotos físicas permanece aberta.

## Homologação em campo

No iPhone, instale pelo Safari e abra pelo ícone. Permita câmera, verifique lente traseira, orientação, foco e teclado. Faça uma compra pequena, repita fotos conjunta e separada, compare com a etiqueta, registre correções e não confirme dados duvidosos. Teste clube, quantidade mínima, duas embalagens, peso, corte, reflexo e falta de preço. Em modo avião edite o carrinho, feche e reabra. Reconecte, finalize, confira o recibo e exporte o backup. Não foram realizados teste físico, comparação de lentes ou medição de acurácia de supermercado.

## Produção HTTPS • 27/12/2026

[Minha Feira](https://minha-feira-xi.vercel.app) publicado com a árvore Git f1a82e74609f8b6f479d2afd32f775b10c5cef62. Projeto Next.js em Node 24 na equipe Hobby Minha Feira. GitHub privado verificado. Redis feira-cotas disponível no plano Free. O código foi publicado pela CLI em diretório isolado, sem integração automática de novos pushes. As alterações seguintes de documentação não mudam a build.

| Verificação | Evidência |
| --- | --- |
| HTTPS | HTTP 200 na raiz, worker, manifesto standalone e ícones de 180, 192 e 512 px |
| Acesso ao scanner | Sem autenticação, código inválido e origem divergente retornaram 401. Sessão válida retornou 204 com cookie Secure, HttpOnly, SameSite Strict |
| Controle remoto | Imagem inválida retornou 400 sem cache. Repetição imediata retornou 429 com o Redis de produção |
| Gemini real | Gemini 3.5 Flash-Lite, HTTP 200. Aveia 500 g a R$ 12,90 por unidade, conforme gabarito sintético. 2.517 ms de ponta a ponta e 1.570 ms no trecho Gemini. 1.361 tokens de entrada e 94 de saída |
| Carrinho em Chrome | Inclusão bloqueada sem confirmação, inclusão confirmada, persistência após recarga online e offline. Manifesto em cache e rota de leitura fora dele. Encerramento da sessão confirmado |
| WebKit e Chrome móveis emulados | Compra manual sem conexão de R$ 6,50, recarga, conclusão por Pix de R$ 6,45 e recuperação no histórico após reconexão |

As duas leituras v1.0 com Gemini real (local e pública) receberam a mesma entrada sintética. Cada uma corresponde a US$ 0,0006433 nas tarifas de referência pagas, calculadas com US$ 0,30 por milhão de tokens de entrada e US$ 2,50 por milhão de saída. Isso não representa cobrança nem estimativa da precisão em supermercados. A confirmação da franquia individual exige nova autenticação do proprietário no AI Studio. Nenhum cartão ou faturamento foi ativado.

**Encerramento do desenvolvimento — GO. Implantação — GO. Uso real como único instrumento de controle — NO-GO até homologação física.** Para o primeiro teste acompanhado, confira sempre a etiqueta e o caixa. A compra manual está disponível sem Gemini. A validação física inclui instalação pela tela inicial, câmera real, teclado, suspensão em segundo plano, sinal instável e comparação com o recibo.
