# Auditoria de preparação para publicação

## Escopo

Em 27/12/2026, a revisão cobriu a árvore do projeto, os três commits disponíveis, a tag de versão e todos os objetos presentes no Git local, inclusive objetos sem referência. O repositório remoto permanece privado.

Foram examinados nomes de arquivos, conteúdo textual, padrões de credenciais e dados pessoais, além de metadados EXIF, XMP e IPTC das imagens. As imagens de homologação foram inspecionadas visualmente. A busca incluiu formatos conhecidos de chaves Google, GitHub, AWS, Slack, Redis, JWT e chaves privadas, além de e-mails, CPF, telefone e caminhos de usuário.

## Resultado

| Verificação | Resultado |
| --- | --- |
| Histórico local | 127 objetos examinados antes da curadoria, incluindo 3 commits |
| Credenciais | Nenhuma correspondência nos padrões pesquisados |
| Dados pessoais em conteúdo | Nenhuma correspondência nos padrões pesquisados fora dos metadados de autoria |
| Imagens no Git | 38 objetos de imagem examinados, sem EXIF, XMP ou IPTC detectados |
| Autoria Git | Os 3 commits e a tag contêm e-mail fora do formato noreply do GitHub |
| Arquivos locais | Ambientes, bancos SQLite, logs, ZIPs, capturas intermediárias e artefatos de build estão fora do índice |

Os arquivos de homologação são desenhos sintéticos de produtos e etiquetas. As capturas do README mostram a interface com dados vazios. Os relatórios históricos e seus limites foram preservados em `docs/validacao`.

## Antes de tornar público

- Decida se os e-mails históricos de autoria podem ficar públicos. Para ocultá-los, configure um endereço noreply para futuros commits. Alterar o histórico e a tag exige autorização e coordenação específicas.
- Revise a licença de distribuição do código e das ilustrações antes de conceder direitos de uso. A licença da fonte está em `app/Instrument-LICENSE.txt`.
- Repita a auditoria após novas alterações e verifique também eventuais anexos, issues e dados do GitHub. Esta revisão cobriu objetos Git locais e a árvore de trabalho, sem auditar backups externos ou conteúdo de issues.

Uma busca por padrões não garante ausência de todo segredo ou dado pessoal. Se um segredo for identificado, revogue-o antes de avaliar qualquer limpeza de histórico.
