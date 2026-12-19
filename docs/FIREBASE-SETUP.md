# Configuração do Firebase

## Ambiente local

Copie os nomes de variáveis de .env.example para .env.local e preencha os valores da aplicação Web Firebase:

- NEXT_PUBLIC_FIREBASE_API_KEY
- NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
- NEXT_PUBLIC_FIREBASE_PROJECT_ID
- NEXT_PUBLIC_FIREBASE_APP_ID

NEXT_PUBLIC_FIREBASE_OWNER_UID é opcional durante a identificação inicial. Storage e Analytics não são inicializados. Não versione .env.local.

Para executar a aplicação contra o Firestore Emulator, configure opcionalmente NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 em .env.local e inicie o emulador Firestore. O cliente aceita somente loopback (127.0.0.1, localhost ou ::1); sem essa variável, conecta ao projeto Firebase configurado. O teste automatizado das regras sempre usa o projeto demo-workoutplan-rules e permanece isolado da produção.

O package.json fixa @grpc/grpc-js em 1.13.6 por override porque a dependência transitiva do Firestore limita essa biblioteca à linha 1.9.x, que contém avisos de segurança corrigidos em 1.13.6. O override permanece na mesma versão major e evita rebaixar o SDK Firebase.

## Primeiro login e identificação do proprietário

1. Inicie a aplicação e abra /login.
2. Selecione **Entrar com Google** e conclua o acesso.
3. Enquanto NEXT_PUBLIC_FIREBASE_OWNER_UID estiver vazio, a aplicação exibirá o UID da sessão autenticada. Use o botão **Copiar UID**.
4. Configure esse valor em NEXT_PUBLIC_FIREBASE_OWNER_UID no .env.local e reinicie o servidor de desenvolvimento. Em ambientes hospedados, configure a variável no ambiente correspondente e faça uma nova implantação.
5. Entre novamente com a mesma conta. A comparação é feita com user.uid; uma conta diferente não acessa as rotas privadas.

O aplicativo não escolhe automaticamente um proprietário. O UID deve ser obtido exclusivamente após autenticação Google.

## Organização dos documentos

Os documentos canônicos da conta ficam sempre no caminho privado do respectivo UID:

- users/{uid}/exercises/{exerciseId}: exercícios pessoais completos, incluindo elementos anatômicos customizados.
- users/{uid}/workoutSheets/{sheetId}: ficha editável com ownerId e referências aos exercícios pessoais.
- users/{uid}/workoutOccurrences/{occurrenceId}: ocorrência com snapshot, marcações e estado de conclusão ou substituição.
- users/{uid}/activeWorkout/current: ponteiro único para a ocorrência ativa. Seleção, substituição e conclusão atualizam esse documento na mesma transação que a ocorrência.
- exerciseLibrary/{exerciseId}: catálogo de exercícios do sistema, somente leitura para clientes.
- workoutPlans/{sheetId}: raiz pública com id, name e revisionId.
- workoutPlans/{sheetId}/revisions/{revisionId}: revisão pública imutável, com documentos separados para circuitos, placements e etapas.

A ficha privada e a referência pública para a revisão nova são gravadas no mesmo batch final. Os documentos da revisão são preparados antes, em batches limitados; até a raiz apontar para a revisão completa, leitores continuam vendo a versão anterior. A exclusão remove a ficha privada e a raiz pública e, em seguida, exclui explicitamente todas as subcoleções/revisões, pois apagar um documento Firestore não apaga suas subcoleções. Ocorrências já registradas permanecem preservadas porque guardam seu próprio snapshot.

Os documentos públicos são normalizados: circuitos, placements, etapas conjugadas e etapas de prescrição ficam em documentos separados, com campos escalares e ordem numérica. Não há listas de mapas aninhadas contendo campos arbitrários. Cada revisão começa como pending e só passa a published na mesma transação que troca o ponteiro da raiz e grava a ficha privada; revisões pendentes não podem ser lidas publicamente. As Security Rules aplicam allowlists e verificam tipos/identidade de cada documento público. A leitura pública de revisões publicadas exige que a raiz da ficha exista; isso mantém leituras antigas válidas durante a troca e bloqueia subcoleções órfãs após exclusão. Somente o proprietário configurado mantém leitura das revisões pendentes ou órfãs para permitir sua limpeza, sem expô-las publicamente. A aplicação reconstrói o contrato PublicWorkoutSheetView ao ler e valida a projeção completa com validatePublicWorkoutSheetView. Se uma revisão for substituída enquanto é lida, a aplicação tenta novamente com a revisão atual. Exercícios pessoais nunca são gravados na coleção pública exerciseLibrary. A projeção incorpora apenas os dados de exercício necessários para exibir a ficha.

O documento activeWorkout/current serializa transições concorrentes entre abas e dispositivos. A transação lê o ponteiro e a ocorrência referenciada antes de escrever; selecionar uma ficha já ativa reutiliza a ocorrência, selecionar outra exige confirmação e substitui a anterior, e concluir remove o ponteiro na mesma transação.

## Autenticação server-side para recursos de IA

As rotas server-side do Incremento 6 verificam o Firebase ID token com o Firebase Admin SDK e comparam o UID verificado com `FIREBASE_OWNER_UID`. A variável pública `NEXT_PUBLIC_FIREBASE_OWNER_UID` continua sendo apenas uma indicação para a interface e nunca autoriza chamadas ao servidor.

Para desenvolvimento local, configure em `.env.local` as variáveis abaixo, sem versionar o arquivo:

- `FIREBASE_ADMIN_PROJECT_ID`: ID do mesmo projeto Firebase usado pela aplicação.
- `FIREBASE_ADMIN_CLIENT_EMAIL`: e-mail da service account criada para uso server-side.
- `FIREBASE_ADMIN_PRIVATE_KEY`: chave privada da service account. Pode ser inserida como valor multilinha ou com `\\n` representando quebras de linha.
- `FIREBASE_OWNER_UID`: UID exato da conta Google proprietária, obtido após autenticação.

Crie uma service account com o escopo mínimo necessário para verificar tokens do Firebase Authentication. Nesta primeira fatia, o Admin SDK é usado somente para `verifyIdToken`; não é usado para ler ou gravar Firestore. Não compartilhe a chave privada no chat, em tickets ou no repositório.

Em hospedagem, configure as mesmas variáveis como secrets/variáveis server-side nos ambientes necessários. Não use prefixo `NEXT_PUBLIC_` e não altere Firebase ou Vercel automaticamente.

## Regras e configuração do proprietário

As regras versionadas em firestore.rules permitem leitura pública do catálogo exerciseLibrary e das projeções workoutPlans. Clientes não podem gravar em exerciseLibrary. Somente o proprietário configurado pode criar, alterar ou excluir os documentos públicos. A raiz de workoutPlans contém apenas id, name e revisionId; revisões, circuitos, placements e etapas possuem allowlists próprias, sem campos de owner ou histórico. Os documentos sob users/{uid}/... exigem que a conta seja o proprietário configurado e que uid corresponda ao UID autenticado. Clientes não podem ler nem alterar appConfig/owner; caminhos sem regra correspondente permanecem negados.

Para criar a configuração do proprietário manualmente no Firebase Console:

1. Faça login na aplicação com a conta Google proprietária e copie o UID mostrado pela sessão autenticada (user.uid). Não escolha ou deduza esse valor por e-mail.
2. No Firebase Console, abra o projeto correto e acesse **Firestore Database > Data**.
3. Crie a coleção appConfig e o documento owner.
4. Adicione o campo uid do tipo **string**, usando exatamente o UID copiado da conta Google.
5. Revise o projeto e o UID antes de salvar. Não crie esse documento pelo cliente da aplicação.

O Console usa privilégios administrativos; as regras impedem clientes de ler ou modificar esse documento. Sem appConfig/owner.uid, as escritas públicas administrativas e todo acesso privado são negados.

As regras não são implantadas automaticamente. Após revisão e criação do documento do proprietário no Console, um operador autorizado pode publicar somente as regras com firebase deploy --only firestore:rules --project web-workoutplan. A produção permanece com as regras default-deny até essa etapa manual e aprovação explícita.

## Emulator e testes das regras

O Emulator Suite está configurado exclusivamente para Firestore em 127.0.0.1:8080; não há alias Firebase de produção para testes. npm run test:firestore usa o projeto isolado demo-workoutplan-rules, inicia somente o Firestore Emulator e roda os testes das regras e dos repositórios. O teste também recusa qualquer FIRESTORE_EMULATOR_HOST que não seja loopback, impedindo conexão com Firestore remoto.

O Firebase CLI fica isolado em tooling/firestore-emulator/, com manifesto e lockfile próprios, fora das dependências da aplicação. O comando de teste instala esse pacote de tooling de forma reproduzível quando a versão local estiver ausente ou desatualizada. npm audit verifica as dependências da aplicação; npm run audit:firestore-tooling verifica separadamente os avisos transitivos do CLI e não deve ser omitido ao revisar a cadeia de ferramentas.

Na primeira execução, o Firebase CLI pode baixar o binário local do emulador. Requisitos e passos:

    npm ci
    npm run test:firestore

Para iniciar o emulador manualmente, use firebase emulators:start --only firestore --project demo-workoutplan-rules. O CLI carrega firestore.rules conforme firebase.json.

## Rotas nesta fase

Públicas: /, /login, /exercises e /workouts.

Privadas na interface: /calendar, /history, /settings e /workouts/new. O bloqueio por UID no cliente controla a experiência e a navegação; as Security Rules são a autorização efetiva das operações Firestore. As regras locais estão prontas para revisão, mas não foram implantadas: a produção permanece default-deny.

Se o login falhar, confira se Google está habilitado no Firebase Authentication e se o domínio de acesso consta na lista de domínios autorizados do projeto.

## Roteiro de testes manuais

- **Login Google:** em /login, entrar com Google e confirmar que a conta autenticada aparece na tela.
- **Navegação pública:** sem login, abrir /, /exercises e /workouts e confirmar que a consulta é permitida.
- **Login sob demanda:** sem login, acessar /calendar, /history, /settings ou /workouts/new; confirmar solicitação de login e retorno à rota solicitada após autenticar.
- **Logout:** sair e confirmar que as rotas privadas solicitam login, enquanto /, /exercises e /workouts permanecem acessíveis.
- **Restauração da sessão:** após login, recarregar a página ou fechar e reabrir o navegador; a sessão local deve ser recuperada sem pedir login novamente.
- **Obter UID:** sem NEXT_PUBLIC_FIREBASE_OWNER_UID, entrar e copiar o UID exibido; conferir que o valor vem da sessão Firebase.
- **UID ausente:** manter a variável vazia, autenticar e confirmar que UID e instruções para configurar o proprietário aparecem sem ocultar os controles de conta; a navegação pública continua disponível e as rotas privadas não liberam conteúdo.
- **UID correspondente:** configurar a variável com o UID copiado, reiniciar/reimplantar a aplicação, entrar com essa conta e confirmar acesso às rotas privadas.
- **Outra conta:** com o UID do proprietário configurado, entrar com uma conta Google diferente e confirmar que as rotas privadas mostram acesso restrito; /exercises e /workouts continuam públicas.

O roteiro depende de uma conta Google de teste e deve ser executado no navegador com os domínios autorizados. A validação automatizada local não substitui esses passos.
