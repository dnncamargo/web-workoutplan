# Configuração do Firebase

## Ambiente local

Copie os nomes de variáveis de `.env.example` para `.env.local` e preencha os valores da aplicação Web Firebase:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

`NEXT_PUBLIC_FIREBASE_OWNER_UID` é opcional durante a identificação inicial. Storage e Analytics não são inicializados nesta fase. Não versione `.env.local`.

O `package.json` fixa `@grpc/grpc-js` em `1.13.6` por override porque a dependência transitiva do Firestore limita essa biblioteca à linha `1.9.x`, que contém avisos de segurança corrigidos em `1.13.6`. O override permanece na mesma versão major e evita rebaixar o SDK Firebase.

## Primeiro login e identificação do proprietário

1. Inicie a aplicação e abra `/login`.
2. Selecione **Entrar com Google** e conclua o acesso.
3. Enquanto `NEXT_PUBLIC_FIREBASE_OWNER_UID` estiver vazio, a aplicação exibirá o UID da sessão autenticada. Use o botão **Copiar UID**.
4. Configure esse valor em `NEXT_PUBLIC_FIREBASE_OWNER_UID` no `.env.local` e reinicie o servidor de desenvolvimento. Em ambientes hospedados, configure a variável no ambiente correspondente e faça uma nova implantação.
5. Entre novamente com a mesma conta. A comparação é feita com `user.uid`; uma conta diferente não acessa as rotas privadas.

O aplicativo não escolhe automaticamente um proprietário. O UID deve ser obtido exclusivamente após autenticação Google.

## Rotas nesta fase

Públicas: `/login`, `/exercises` e `/workouts`.

Privadas na interface: `/`, `/calendar`, `/history`, `/settings` e `/workouts/new`. O bloqueio por UID no cliente controla a experiência e a navegação; ele não autoriza operações de banco. As regras Firestore permanecem default-deny até a Fase 2, quando deverão validar o UID no servidor do Firebase para cada operação.

Se o login falhar, confira se Google está habilitado no Firebase Authentication e se o domínio de acesso consta na lista de domínios autorizados do projeto.

## Roteiro de testes manuais

- **Login Google:** em `/login`, entrar com Google e confirmar que a conta autenticada aparece na tela.
- **Logout:** sair e confirmar que uma rota privada redireciona para `/login`.
- **Restauração da sessão:** após login, recarregar a página ou fechar e reabrir o navegador; a sessão local deve ser recuperada sem pedir login novamente.
- **Obter UID:** sem `NEXT_PUBLIC_FIREBASE_OWNER_UID`, entrar e copiar o UID exibido; conferir que o valor vem da sessão Firebase.
- **UID ausente:** manter a variável vazia, abrir uma rota privada e confirmar que o UID e as instruções para configurar o proprietário aparecem, sem liberar o conteúdo privado.
- **UID correspondente:** configurar a variável com o UID copiado, reiniciar/reimplantar a aplicação, entrar com essa conta e confirmar acesso a `/`, `/calendar`, `/history`, `/settings` e `/workouts/new`.
- **Outra conta:** com o UID do proprietário configurado, entrar com uma conta Google diferente e confirmar que as rotas privadas mostram acesso restrito; `/exercises` e `/workouts` continuam públicas.

O roteiro depende de uma conta Google de teste e deve ser executado no navegador com os domínios autorizados. A validação automatizada local não substitui esses passos.
