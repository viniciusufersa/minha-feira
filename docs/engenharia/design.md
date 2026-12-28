# Minha Feira v0.2 · Biblioteca visual

A versão mantém a maçã da marca, a cesta, a câmera, o papel e as superfícies pastel. As referências disponíveis eram as telas aprovadas da v0.1 e os dois textos de refinamento. Não havia imagens adicionais anexadas. Instrument Sans e Newsreader foram adotadas sem itálico. Não foram usados arquivos comerciais da Anthropic.

## Decisões de composição

| Antes | Depois |
| --- | --- |
| Total zero e ausência de orçamento no primeiro acesso | Convite para abrir a feira. A feira ativa mostra mercado, total e saldo na mesma superfície clicável |
| Navegação com grande fundo selecionado | Traço terracota animado, variação de peso e aria-current |
| Produto em formulário longo | Nome, preço, unidade e quantidade com subtotal. Detalhes expansíveis e revisão obrigatória no scanner |
| Código privado recorrente | Configuração na aba e correção após recusa do servidor |
| Uma data para etapas diferentes | Calendário da compra e instantes separados de criação, início e conclusão |
| Histórico em linhas simples | Agrupamento diário, filtro pelos meses com compras, recibo e confirmação ilustrada |
| Confirmações do navegador | Diálogos com ação explícita e opção de cancelar |

## Tokens de app/style.css

| Papel | Tokens e valores |
| --- | --- |
| Fundo e entrada | paper #FAF8F3, field #FFFEF9 |
| Leitura | ink #292D24, muted #595F51 |
| Delimitação | border #DEDED3, line #D4D6C9 |
| Ação | action #293B28, hover #40563B, focus #486738 |
| Progresso e sucesso | sage #DCE8CD, olive #718C57, ok #30532C |
| Abertura e captura | butter #F5E5A6 |
| Organização | lavender #E8E2F3, sky #DCE9F2 |
| Informação | info #294754 sobre sky |
| Alerta | alert #89391F sobre peach #F3DFD4 |
| Indicador ativo | terra #C97858 |

A escala de espaçamento parte de 4 px. As superfícies usam raios de 12 a 24 px e controles compactos podem usar formato de cápsula. Newsreader estrutura títulos, totais e subtotais, com numerais tabulares solicitados em CSS. Instrument Sans atende à navegação, aos rótulos e às linhas de produto. Corpo de 16 px, rótulos de 14 e títulos fluidos. A coluna principal mede até 944 px. Navegação inferior até 760 px e folhas móveis até 560 px. Safe areas no topo e na base.

## Componentes

| Componente | Composição e estados |
| --- | --- |
| Button, IconButton | Base shadcn/ui adaptada com Slot e CVA. Primário, contorno, discreto e destrutivo. Botão de ação com pelo menos 48 px e ícone em alvo mínimo de 44 px. Foco, hover, toque e desabilitado |
| Input, CurrencyInput | Altura de controle de 50 px, rótulo persistente, teclado decimal, R$ fixo, vírgula e duas casas na saída. Erro junto ao campo |
| QuantityStepper | Entrada direta e ações de 44 px. Passos de 1 un, 100 g ou 0,1 kg/L. Casas fracionárias conforme a unidade |
| Select, DatePicker, SearchField | Controle visual próprio, semântica nativa de seleção e personalização do menu onde base-select é compatível. Calendário com grade de sete colunas e dia selecionado. Pesquisa e filtro de mês em conjunto |
| Checkbox, RadioGroup, Switch, CategoryChip | Controles de formulário com rótulos clicáveis. Marcação de 22 px, chave de 40 × 22 px e alvos mínimos de 44 px. Categorias ilustradas e campo livre |
| Dialog, BottomSheet | Mesmo núcleo responsivo com dialog modal, foco delimitado, Escape e fechar. Até 510 px no desktop. Rolagem interna e altura adaptada ao visualViewport. Scanner, preferências e abertura de feira ocupam a tela no celular |
| FilePicker, Confirm | Seleção por rótulo acessível. Ações destrutivas requerem decisão em diálogo |
| InlineAlert, Toast | Alerta persistente para falha, informação em azul e confirmação breve por 1,9 s. Sem dados privados |
| Skeleton, LoadingIndicator | Estrutura da tela ao carregar o banco e animação de maçã e cesta enquanto o servidor trabalha. Sem porcentagens simuladas |
| EmptyState | Cesta, bloco de notas, recibos e câmera indisponível. Variante compacta em compras recentes |
| ShoppingCard, BudgetIndicator | Estado inicial e ativo. Progresso, saldo e avisos a 80%, 100% e acima do teto |
| ProductRow, Receipt | Nome e unidade em coluna flexível, oferta, desconto e subtotal. Recibo com separação tracejada, valor pago, estimativa, diferença e detalhe temporal |
| ScannerViewport | Vídeo contido, guia de enquadramento, obturador de 62 px, uma ou duas fotos, alternativa manual, nova tentativa |
| BottomNavigation | Quatro destinos, texto e ícone. Indicador compartilhado em Motion, navegação horizontal no desktop |

Motion trata transições de tela, folha, total, inclusão, remoção e conclusão. CSS trata foco, pressão, seleção e processamento. A preferência de movimento reduzido desabilita deslocamentos e animações CSS. A biblioteca de PNGs locais inclui cenário com dithering, categorias, cestas, câmera, recibos, calendário, lista e conclusão.

## Interface v0.3

A feira ativa usa resumo e ações fixas na lateral em telas largas. Até 820 px as ações ficam na base, acima da navegação quando presente. A lista associada mostra progresso e abre sob demanda. O peso inferior a 1 kg aparece em gramas, mantendo o preço por kg e a quantidade original no banco.

O rodapé do produto agrupa subtotal e confirmação. Abaixo de 520 px de altura os dois ficam lado a lado. A alça é um indicador visual. Use o botão de fechar ou Escape. A câmera oferece iluminação somente se a faixa de vídeo informar suporte. O envio fica desabilitado sem rede.

No histórico, o resumo soma os pagamentos do mês selecionado ou do mês mais recente entre os resultados da busca. O recibo mostra pagamento menos estimativa. Pix, crédito, débito e dinheiro preenchem o campo editável de pagamento. A versão mantém o esquema v3 e o endpoint da v0.2.
