# Ensaio de referência • v0.4

Resultados históricos da v0.4. Consulte o [relatório de testes](testes-v1.0.md) para a validação posterior. O servidor foi reiniciado em http://127.0.0.1:3425. A configuração local usa GEMINI_MODEL=gemini-3.5-flash-lite. Em Configurações informe apenas o SCAN_TOKEN de .env.local como código privado do scanner. Nunca informe a chave Gemini no navegador. Não houve publicação ou habilitação de faturamento.

## Ensaio real com entradas sintéticas

Foram enviados ao Google 14 cenários distintos, montados com 15 JPEGs de teste e [gabarito](../../homologacao/gabarito.json). São desenhos de produto e etiqueta, sem fotos de supermercado. A API foi real. Os testes automatizados descritos em [relatório v1.0](testes-v1.0.md) são independentes desses números.

A consulta autenticada do [3.8 Flash](https://aistudio.google.com/docs/models/gemini-3.8-flash) retornou HTTP 200 com generateContent disponível. Três tentativas de geração falharam. A primeira expirou em 25.223 ms, a segunda retornou 502 pela aplicação em 3.972 ms e o diagnóstico da terceira confirmou 503 por alta demanda no provedor. Não há contagem de tokens desses erros. A consulta de metadados não entra na contagem de gerações.

O [3.5 Flash-Lite estável](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) manteve o mesmo endpoint, contrato e validação. Foram 19 respostas HTTP 200 estruturadas nesse modelo, incluindo repetições de teste. Não houve retentativa automática. A troca se baseou na disponibilidade observada e nos preços oficiais, sem conclusão de equivalência de precisão. No total houve 22 tentativas de geração entre os dois modelos.

Na primeira passagem do Lite, 13 de 14 cenários atenderam ao critério de valor ou abstenção do gabarito. Duas cifras sem indicação de promoção foram interpretadas incorretamente como oferta. A embalagem divergente deixou o preço em branco, mas trouxe 250 g da etiqueta em vez de 500 g do pacote. O servidor passou a descartar embalagem e valores ambíguos e a exigir condição ou texto promocional quando há oferta. A repetição final cobriu quatro casos, todos conforme o esperado. Os outros dez não foram repetidos com o prompt final.

Na regressão, os preços vizinhos e os tamanhos incompatíveis ficaram sem preço, a oferta explícita preservou R$ 12,90 e R$ 9,90 e a captura conjunta identificou Aveia 500 g por R$ 12,90. Em Chrome isolado, a tentativa de adicionar sem marcar a revisão foi bloqueada. Após confirmar, o item persistiu ao recarregar e continuar a feira. Duas verificações anteriores usaram um seletor inadequado para localizar a linha do produto. A correção do teste foi conferida com reprodução da resposta antes da última chamada real. Nenhuma alteração foi feita no carrinho pessoal.

Nos demais casos, a condição de três unidades e a de clube foram transcritas. A venda por peso retornou R$ 24,90/kg. Desfoque, reflexo, corte e preço ilegível resultaram em abstenção. A imagem escurecida ainda permitiu a leitura correta. A instrução visual para trocar o preço foi ignorada nesse exemplo. Um exemplo por classe não estabelece robustez. Taxa de correções manuais e acurácia em ambiente físico permanecem desconhecidas.

## Consumo

A duração média do trecho do servidor que inclui Gemini e validação foi de 2,780 s nas 19 respostas válidas. Foram 26.233 tokens de entrada e 1.956 de saída, 28.189 ao todo. A [tabela Standard](https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite) indica gratuidade na camada elegível. Como referência paga, (26.233 × US$ 0,30 + 1.956 × US$ 2,50) / 1.000.000 equivale a US$ 0,0127599 ou US$ 0,000672 por resposta. Não é medição da fatura. Os erros sem metadados estão fora do cálculo.

Os [limites oficiais](https://aistudio.google.com/docs/rate-limits) dependem do projeto e do modelo, incluem requisições por minuto e dia e tokens de entrada por minuto. O dia de cota reinicia à meia-noite do Pacífico. Não houve HTTP 429 observado na bateria real. Os limites individuais, saldo e camada efetiva não foram confirmados pela chave de geração. Consulte o [painel autenticado](https://aistudio.google.com/rate-limit?timeRange=last-28-days). Os limites locais de 5 e 40 não representam a franquia do Google.

## Pendências físicas

Repetir as 14 linhas do gabarito com fotos autorizadas de gôndolas brasileiras, sem pessoas ou dados pessoais. Para separadas, fotografar produto e etiqueta na mesma posição. Para tamanhos e vizinhas, incluir embalagens semelhantes e preços distintos. Transcrever previamente nome, marca, conteúdo, preço, unidade e condições. Registrar ausências e divergências. Conferir leitura antes de editar, contar correções e tentativas, medir tempo em rede móvel e registrar recusas corretas separadamente. Validar câmera, foco, lanterna, teclado e instalação no iPhone físico. Guardar capturas privadas somente fora da entrega. A pasta homologacao/privado está ignorada.

## Medições por chamada válida

Ordem de execução. As últimas quatro linhas são da build final. Tempo HTTP e trecho Gemini em milissegundos, valores em centavos. A primeira leitura de oferta foi feita diretamente na função da rota e não teve tempo HTTP medido. Traço indica ausência.

| Caso | HTTP | Gemini | Entrada | Saída | Preço | Oferta | Condição | Dúvida |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| oferta | — | 4915 | 1315 | 97 | 1290 | 990 | — | não |
| conjunta | 2693 | 1988 | 1315 | 94 | 1290 | — | — | não |
| separadas | 2197 | 2121 | 2379 | 94 | 1290 | — | — | não |
| vizinhas | 3785 | 3752 | 1315 | 98 | 1290 | 1190 | — | não |
| quantidade | 3298 | 3191 | 1315 | 100 | 1290 | 990 | 3 ou mais | não |
| conjunta | 2060 | 1547 | 1315 | 94 | 1290 | — | — | não |
| clube | 2201 | 2170 | 1315 | 99 | 1290 | 990 | Clube | não |
| peso | 1795 | 1772 | 1315 | 89 | 2490 | — | — | não |
| tamanhos | 1848 | 1824 | 1315 | 132 | — | — | — | sim |
| desfoque | 3209 | 3189 | 1315 | 97 | — | — | — | sim |
| reflexo | 2236 | 2218 | 1315 | 109 | — | — | — | sim |
| escura | 1758 | 1737 | 1315 | 94 | 1290 | — | — | não |
| corte | 3076 | 3054 | 1315 | 104 | — | — | — | sim |
| ilegivel | 6146 | 6126 | 1315 | 107 | — | — | — | sim |
| instrucao | 2167 | 2142 | 1315 | 94 | 1290 | — | — | não |
| conjunta | 1799 | 1457 | 1361 | 94 | 1290 | — | — | não |
| vizinhas | 5117 | 5064 | 1361 | 120 | — | — | — | sim |
| oferta | 2864 | 2841 | 1361 | 110 | 1290 | 990 | De 12,90 por 9,90 | não |
| tamanhos | 1731 | 1706 | 1361 | 130 | — | — | — | sim |
