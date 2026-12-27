# Minha Feira v1.0.1

**[Abrir a aplicação HTTPS](https://minha-feira-xi.vercel.app)**

No iPhone, abra o link no Safari, toque em Compartilhar e escolha Adicionar à Tela de Início. Se aparecer, ative Abrir como App da Web. Abra o ícone com internet e, em Configurações, informe o código privado do scanner. Transfira apenas o valor de SCAN_TOKEN por um gerenciador de senhas. Nunca transfira a chave do Google nem o arquivo de ambiente. Confirme a abertura em modo avião antes de sair. Para levar dados do computador ao iPhone, use a exportação e restauração descritas abaixo.

Caixa pessoal em português brasileiro. O nome de exibição está em `lib/config.ts`. O identificador interno do banco permanece estável mesmo após trocar o nome.

Nos campos de dinheiro, digite apenas os dígitos. Por exemplo, `1290` aparece como R$ 12,90. Também é possível colar um valor formatado em reais. Para receber esta versão no aplicativo instalado, abra-o com internet e toque em **Atualizar aplicativo** quando a opção aparecer.

## Executar no Windows

Use Node.js 24 e npm 11. Na pasta do projeto, execute em PowerShell ou Git Bash.

```sh
npm.cmd ci
npm.cmd run build
npm.cmd run start -- -H 127.0.0.1 -p 3425
```

O comando ci faz uma instalação limpa a partir do lockfile. Se as dependências e a build já estiverem na pasta de entrega, basta iniciar o servidor. Abra [o aplicativo](http://127.0.0.1:3425). Mantenha o mesmo endereço, porta e navegador para recuperar os dados. Para desenvolver use `npm.cmd run dev` em outra porta. O service worker é gerado apenas na build de produção.

Se a versão anterior ainda aparecer, salve os formulários e exporte o backup em Configurações. Recarregue e toque em **Atualizar aplicativo** quando oferecido. Se necessário, feche as abas desse endereço e reabra. Não limpe o armazenamento. A base local migra para v3 na primeira abertura. A versão anterior não abre diretamente um banco já migrado.

Comece em **Iniciar feira** para definir mercado, orçamento e uma cópia de uma lista salva. **Escanear** na tela inicial abre automaticamente uma sessão se necessário. Toque no lápis do carrinho para ajustar a feira. Toque no produto para alterar preço ou quantidade. Expanda **Informações adicionais** para categorias, descontos, ofertas, vínculo com lista e identidade. O subtotal considera as condições de quantidade e o desconto da linha. Ao finalizar, informe o valor real do caixa. Em Histórico, abra uma compra para conferir a diferença ou repetir os itens pelos preços normais anteriores. Revise preços ao repetir.

## Ativar o scanner

O registro manual funciona sem configuração. Apenas em instalações novas, copie `.env.example` para `.env.local` na raiz e preencha os valores privados somente nesse arquivo. Reinicie o servidor. Não use prefixos públicos.

- GEMINI_API_KEY recebe a chave do Google AI Studio de um projeto autorizado. Confira a disponibilidade e a cota do [Gemini 3.5 Flash-Lite](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite). GEMINI_MODEL pode selecionar outro Flash estável compatível com imagens, [generateContent](https://aistudio.google.com/api-reference/generate-content) e resposta JSON estruturada.
- SCAN_TOKEN recebe um segredo aleatório independente. Gere 32 bytes em um gerenciador de senhas, codificados em hexadecimal (64 caracteres). Em **Configurações**, preencha **Código privado do scanner** com esse segredo e salve. Se o servidor rejeitar o código, o scanner oferece correção. Nunca digite a chave do Google nesse campo. O servidor valida o código e emite cookie HttpOnly por até 8 horas. Use Configurações para esquecê-lo. Troque-o no servidor se for exposto.
- SCAN_PER_MINUTE, SCAN_PER_DAY e SCAN_PER_MONTH têm limites padrão de 5, 40 e 400. Zero bloqueia leituras. SCAN_LOCAL_ONLY=1 destina-se ao computador local. Veja [segurança e custos](SEGURANCA.md) e [cenários de reconhecimento](RECONHECIMENTO.md).

Enquadre o produto e a etiqueta juntos ou adicione uma segunda imagem antes de ler. O arquivo de entrada pode ser JPEG, PNG ou WebP até 12 MB. Confira todos os dados, insira valores ausentes e confirme. Preço por kg requer quantidade em kg, por exemplo 0,350 para 350 g. Para preço de 100 g sem valor exato por grama, prefira o equivalente por kg. A oferta vale para todas as unidades ao atingir o mínimo. Confirme condições como fidelidade e validade. Ofertas por conjuntos não lineares devem ser ajustadas no desconto total.

As fotos são enviadas ao servidor e ao Gemini apenas ao solicitar leitura. O aplicativo não as grava no banco, nos logs ou no backup. Verifique os termos de retenção do provedor antes de usar imagens pessoais. Evite incluir pessoas, documentos e códigos privados nas fotos.

## Instalação e dados

Após abrir com internet, aguarde a instalação do cache antes de depender do modo offline. No [Chrome Android](https://support.google.com/chrome/answer/9658361?hl=pt-BR&co=GENIE.Platform%3DAndroid), procure a instalação pelo menu. No [Safari do iPhone](https://support.apple.com/pt-br/guide/iphone/iphea86e5236/ios), use Compartilhar e Adicionar à Tela de Início. Teste a câmera e abra o aplicativo instalado antes de sair de casa. Para outro dispositivo, use HTTPS com certificado confiável. O endereço local acima funciona apenas no próprio computador. [A câmera](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) requer contexto seguro e permissão. HEIC direto não é aceito. A câmera escolhida depende do sistema.

Quando houver uma versão aguardando, salve os formulários e use **Atualizar aplicativo**. Offline, o scanner em nuvem fica indisponível. Limpeza do navegador, navegação privada e descarte de armazenamento pelo sistema podem eliminar dados. A instalação pode ter armazenamento separado da aba. Exporte o JSON em Configurações antes de mudar de origem, dispositivo ou reinstalar. O arquivo contém dados em texto simples. Exportação v3 e importação v2 ou v3 até 20 MB, com resumo e confirmação de substituição integral.

## Datas e recibos

A data sugerida é a do dispositivo. Corrija pelo lápis da feira ativa ou, após finalizar, abra o recibo em Histórico e expanda **Data e horários**. Selecione a data e toque em **Corrigir data**. A mudança preserva os horários registrados. Compras encerradas na versão anterior podem exibir “Sem registro” em criação e início.

## Verificação e hospedagem

```sh
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npx playwright install webkit
npm.cmd run e2e
```

E2E significa ponta a ponta. Requer Google Chrome instalado e porta 3423 livre. A suíte sobe e encerra um servidor com as credenciais desativadas. As capturas ficam em ../work. Também é necessário o WebKit do Playwright. Para testar o script compartilhado em Linux com Redis e redis-cli, execute bash tests/quota.sh.

### Publicação

Use a equipe Minha Feira no plano Hobby, projeto Next.js, Node 24 e build npm run build. Importe apenas a árvore do commit aprovado de main, sem arquivos privados. Configure GEMINI_API_KEY e SCAN_TOKEN como segredos de Production. Não defina SCAN_LOCAL_ONLY em hospedagem. Conecte a integração Upstash for Redis Free somente em Production com autoUpgrade e eviction desativados. A aplicação reconhece KV_REST_API_URL e KV_REST_API_TOKEN. Para uma conexão REST equivalente use SCAN_REDIS_URL e SCAN_REDIS_TOKEN. Reimplante após alterar variáveis. Confirme a equipe antes de cada publicação e teste autenticação, cota, carrinho e cache.

### Recuperação

Exporte antes de reinstalar ou trocar de endereço. No aplicativo instalado, abra Configurações, escolha Importar backup JSON, confira os totais e confirme Substituir dados. A importação apaga o estado anterior após confirmação. Guarde uma cópia dele antes. Reabra a feira e confira o último recibo. Se a gravação falhar por conflito, reabra a tela e revise a alteração.

Veja [arquitetura e design](ARQUITETURA.md) e [biblioteca visual](DESIGN.md) e [relatório de testes](TESTES.md).
