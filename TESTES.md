# Verificação consolidada • Minha Feira v1.0

## Ambiente local

Windows, Node 24 e compilação de produção. npm audit sem vulnerabilidades conhecidas, lint, TypeScript e build aprovados. Vitest 27/27 e Playwright 16/16. Cobertura percentual não medida. O servidor automático usa credenciais desativadas.

- Domínio e transações. Arredondamento, peso, centavos, grandes somas, descontos, condição de quantidade, produto duplicado no backup, migração, edição, exclusão, encerramento, histórico e restauração.
- Segurança simulada. Sessão expirada, adulterada e de outra origem, token inválido, JPEG falso, saída incompleta ou incoerente, cota zero, Redis indisponível, resposta inválida do Redis, concorrência e timeout. HTTP 429 do provedor simulado sem consumir a franquia até esgotá-la.
- Redis 8.0.5 real isolado em WSL. Entre 16 clientes paralelos, apenas uma reserva foi aceita. Testados proprietário incorreto, repetição, reinício com persistência, bloqueio diário e mensal.
- Chrome e WebKit emulados. Perfis Pixel 7 e iPhone 13 com toque, recarga offline, alteração de 555 g a R$ 10/kg para R$ 5,55, remoção e reabertura. Comparação da tela inicial e carrinho com capturas. Corrigidos aviso sobre botões e contagem de zero unidades em produtos por peso. Verificação da área reduzida, insets simulados, câmera virtual, manifesto, cache e atualização do worker por alteração da URL.
- Gemini real em Chrome local. A imagem sintética conjunta resultou em Aveia, 500 g, R$ 12,90, unidade. 3.004 ms de ponta a ponta e 2.637 ms no trecho Gemini, 1.361 tokens de entrada e 94 de saída. Conferência exigida e persistência verificadas. [Ensaio anterior com 14 cenários](RECONHECIMENTO.md). A correção semântica em fotos físicas permanece aberta.

## Homologação em campo

No iPhone, instale pelo Safari e abra pelo ícone. Permita câmera, verifique lente traseira, orientação, foco e teclado. Faça uma compra pequena, repita fotos conjunta e separada, compare com a etiqueta, registre correções e não confirme dados duvidosos. Teste clube, quantidade mínima, duas embalagens, peso, corte, reflexo e falta de preço. Em modo avião edite o carrinho, feche e reabra. Reconecte, finalize, confira o recibo e exporte o backup. Não foram realizados teste físico, comparação de lentes ou medição de acurácia de supermercado.
