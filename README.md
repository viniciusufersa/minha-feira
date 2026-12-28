<div align="center">
  <img src="public/basket.png" width="96" alt="Cesta de feira em pixel art" />
  <h1>Minha Feira</h1>
  <p>Aplicativo web instalável para acompanhar compras de supermercado.</p>
  <p><a href="https://minha-feira-xi.vercel.app"><strong>Abrir aplicativo ↗</strong></a> · <a href="#execução-local">Executar localmente</a> · <a href="#arquitetura">Arquitetura</a></p>
</div>

## O problema

Durante a compra, é fácil perder a conta do total ao comparar preços por peso, descontos e ofertas condicionais. A etiqueta também pode trazer vários valores, e o total estimado pode divergir do valor pago no caixa.

O Minha Feira reúne lista, orçamento e carrinho em uma PWA de uso pessoal. O registro manual funciona offline após a instalação do cache. Quando há conexão e o scanner está configurado, o usuário pode enviar fotos ao Gemini e revisar a leitura antes de adicionar o produto.

## Demonstração

<img src="docs/imagens/inicio-desktop.png" width="900" alt="Tela inicial no desktop com acesso à feira, scanner e listas" />

<details>
  <summary>Ver a interface em tela móvel</summary>
  <p><img src="docs/imagens/inicio-mobile.png" width="280" alt="Tela inicial em viewport móvel com navegação inferior" /></p>
</details>

Capturas da aplicação com dados vazios. A imagem móvel usa um viewport emulado.

## Funcionalidades

- **Feira** — orçamento, total acumulado, quantidade, preço por unidade ou medida e descontos.
- **Listas** — criação de listas e marcação dos itens vinculados ao carrinho.
- **Scanner** — captura ou seleção de imagens, revisão dos dados e inclusão mediante confirmação.
- **Histórico** — recibos com valor estimado, valor pago e opção de repetir a compra.
- **Dados locais** — armazenamento no navegador e exportação ou importação de backup JSON.

## Stack

| Área | Tecnologias |
| --- | --- |
| Interface | Next.js, React, TypeScript, CSS, Lucide e Motion |
| Dados locais | IndexedDB com Dexie |
| PWA | Serwist e service worker |
| Reconhecimento | Gemini, Sharp e Zod |
| Controle de consumo | Redis REST na hospedagem, SQLite no modo local |
| Testes | Vitest e Playwright |

## Arquitetura

A interface mantém compras e listas no IndexedDB. O servidor atende a autenticação e o reconhecimento visual. O fluxo manual não depende do Gemini nem do Redis.

~~~mermaid
flowchart LR
  UI["Interface React"] <--> DB["IndexedDB / Dexie"]
  UI --> API["API do scanner"]
  API --> Quota["Controle de cota"]
  API --> Gemini["Gemini"]
~~~

As regras de compra e os cálculos estão em [lib/domain.ts](lib/domain.ts). Dinheiro é representado em centavos inteiros e quantidades em milésimos da unidade. A persistência em [lib/db.ts](lib/db.ts) valida o estado e detecta alterações concorrentes antes de gravar. O agregado local simplifica transações para uso pessoal, com custo crescente conforme o histórico aumenta.

A navegação usa uma única página para facilitar o uso offline. O service worker mantém os recursos da interface em cache e deixa a API de reconhecimento fora dele. As decisões e migrações estão em [Arquitetura](docs/engenharia/arquitetura.md) e os detalhes visuais em [Design](docs/engenharia/design.md).

## Reconhecimento multimodal

O scanner aceita uma foto conjunta ou duas imagens separadas de produto e etiqueta. O servidor valida e recodifica as imagens, solicita uma resposta estruturada ao Gemini e valida o resultado com Zod. Informações ambíguas precisam de revisão. A leitura não modifica o carrinho diretamente.

Os [cenários de reconhecimento](docs/validacao/reconhecimento-v0.4.md) registram ensaios com imagens sintéticas e chamadas reais à API. Esses resultados não medem a precisão em supermercados. O [gabarito](homologacao/gabarito.json) e as [imagens de ensaio](homologacao) estão disponíveis para inspeção.

## Segurança e consumo

- A chave Gemini fica no servidor. Um código independente autoriza a sessão do scanner.
- A API limita tamanho, tempo e frequência das chamadas. Na hospedagem, o controle de cota usa Redis compartilhado e bloqueia leituras se o serviço estiver indisponível.
- O aplicativo não grava fotos no banco local, no backup ou nos logs. As imagens são enviadas ao provedor quando a leitura é solicitada.

Consulte [Segurança](docs/engenharia/seguranca.md) para controles, limites e riscos conhecidos.

## Persistência e uso offline

Abra a aplicação com internet para preparar o cache. No iPhone, use **Compartilhar → Adicionar à Tela de Início** no Safari. No Android, procure a opção de instalação no Chrome. Teste a abertura e o registro manual em modo avião antes de depender do uso offline.

Compras e listas ficam no dispositivo. Exporte um backup em **Configurações** antes de trocar de aparelho ou endereço. A importação substitui o estado local após confirmação.

## Testes automatizados

Vitest cobre regras de domínio, validação e controles do scanner. Playwright verifica fluxos de compra, interface móvel e funcionamento offline. O [relatório de validação](docs/validacao/testes-v1.0.md) distingue testes simulados, chamadas reais e verificações de campo.

## Execução local

Use Node.js 24 e npm 11. Na raiz do projeto, execute no PowerShell

~~~powershell
npm.cmd ci
npm.cmd run build
npm.cmd run start -- -H 127.0.0.1 -p 3425
~~~

Abra [http://127.0.0.1:3425](http://127.0.0.1:3425). Para desenvolvimento, use `npm.cmd run dev` em outra porta. O service worker é gerado na build de produção.

O scanner é opcional. Copie `.env.example` para `.env.local` e configure `GEMINI_API_KEY` e um `SCAN_TOKEN` aleatório e independente. Use `SCAN_LOCAL_ONLY=1` apenas no computador local. Em hospedagem, configure Redis REST conforme [Segurança](docs/engenharia/seguranca.md). Nunca compartilhe o arquivo de ambiente. No aplicativo, informe somente o código do scanner em **Configurações**.

Para executar as verificações

~~~powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npx playwright install webkit
npm.cmd run e2e
~~~

Os testes de navegador requerem Google Chrome, WebKit e a porta 3423 livre. O servidor de testes desativa as credenciais.

## Limitações conhecidas

- O reconhecimento pode errar preços e condições. Confira a etiqueta antes de confirmar.
- A API exige conexão, credenciais e cota disponível. Sem ela, o registro manual continua acessível.
- Não há sincronização entre dispositivos. O navegador pode apagar dados locais ao liberar espaço ou quando seus dados são limpos.
- A câmera depende de permissão e de um contexto HTTPS confiável, exceto em localhost. A seleção direta de HEIC não é aceita.
- Os ensaios com imagens sintéticas não estabelecem uma taxa de acerto em fotos reais de gôndolas.

## Documentação

- [Arquitetura](docs/engenharia/arquitetura.md) e [design](docs/engenharia/design.md)
- [Segurança e controle de consumo](docs/engenharia/seguranca.md)
- [Validação do reconhecimento](docs/validacao/reconhecimento-v0.4.md) e [testes](docs/validacao/testes-v1.0.md)
- [Auditoria para publicação](docs/auditoria-publicacao.md)
