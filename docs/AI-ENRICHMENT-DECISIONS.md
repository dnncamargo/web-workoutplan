# Incremento 6 — decisões aprovadas de IA e revisão humana

Este documento registra as decisões aprovadas para o enriquecimento inteligente da biblioteca de exercícios e distingue decisões normativas do estado efetivo da implementação. Ele complementa `PRODUCT-SPECIFICATION.md`, `DOMAIN-DECISIONS.md` e `IMPLEMENTATION-ROADMAP.md`; o estado das fatias entregues está atualizado no roadmap e no handoff do Incremento 6.

## Objetivo e limite

O Incremento 6 permitirá solicitar, sob demanda, o enriquecimento de um exercício com informações técnicas e referências que ajudem a compreender sua execução. O conteúdo enriquecido será um agregado separado dos dados estruturais do exercício.

A primeira versão contempla:
- orientações de execução, postura, respiração, controle do movimento e erros comuns;
- musculatura principal, secundária e estabilizadora;
- articulações e movimentos articulares envolvidos;
- explicações de biomecânica e pontos de atenção;
- imagens e vídeos como referências visuais/audiovisuais, com proveniência e condições de uso;
- fontes ligadas às afirmações que sustentam.

Ficam fora deste incremento: chatbot, criação automática de fichas ou prescrições, diagnóstico, recomendações médicas ou personalizadas, geração de imagens/vídeos, hospedagem de vídeos de terceiros e validação visual automática por IA.

## Idioma e identidade

- Preservar o nome original do exercício para identificação e rastreabilidade.
- Quando disponível, apresentar o nome em português brasileiro como título principal e o original como subtítulo.
- Usar denominação técnica corrente em português, sem tradução literal inadequada.
- Todo conteúdo produzido ou enriquecido por IA deve ser apresentado em português brasileiro. Termos científicos originais podem acompanhar a tradução quando ajudarem a preservar precisão.

## Fluxo de pesquisa, validação e aprovação

1. O proprietário solicita o enriquecimento de um exercício.
2. O **Research Agent** realiza a pesquisa, reúne fontes, encontra referências visuais/audiovisuais e produz um dossiê estruturado em português. Não aprova nem publica o próprio trabalho.
3. O **Validation Agent** revisa criticamente as afirmações e suas evidências, procurando suporte insuficiente, contradições, extrapolações, problemas de tradução e lacunas. Quando necessário, consulta as páginas originais por uma ferramenta própria do servidor, que aceita somente URLs exatas já reunidas pelo Research Agent no dossiê. Não recebe ferramentas de busca/descoberta; não aprova e não publica.
4. A interface apresenta cada afirmação junto das fontes e dos respectivos trechos/evidências, e apresenta imagens e vídeos de referência para inspeção direta.
5. O proprietário faz a revisão final: pode aceitar, editar, rejeitar ou solicitar nova pesquisa/correção. Somente a aprovação humana explícita torna o conteúdo aceito/visível como conteúdo revisado.

A validação automatizada é um parecer auxiliar, não uma garantia de verdade. Ausência de evidência ou divergência não resolvida deve permanecer claramente sinalizada. A revisão visual das imagens e vídeos será feita pelo próprio usuário, usando seu julgamento crítico; não haverá chamada de modelo para avaliar se a mídia visual é válida. O usuário pode aceitar ou rejeitar cada recurso visual diretamente na revisão humana.

### Acesso do Validation Agent às fontes — decisão técnica aprovada

- O Validation Agent não receberá `openrouter:web_search` nem `openrouter:web_fetch` nativos. A restrição `allowed_domains` do `web_fetch` limita domínios, mas não garante autorização por URL/caminho exato; instruções no prompt não substituem esse controle no servidor.
- A consulta será oferecida por uma ferramenta própria do aplicativo, por exemplo `fetch_dossier_source`, executada no servidor.
- A ferramenta só poderá buscar uma URL que corresponda exatamente a uma URL presente na lista de fontes do dossiê recebido do Research Agent. A allowlist será construída pelo servidor a partir desse dossiê; não será fornecida livremente pelo modelo nem ampliada pelo validador.
- A ferramenta não realizará buscas nem descobrirá fontes. Não aceitará URLs sugeridas pelo modelo que não estejam na allowlist. Redirecionamentos para URLs que não estejam autorizadas serão recusados; a implementação deverá revalidar cada destino antes de qualquer eventual seguimento.
- O gateway aplicará proteções SSRF: HTTPS, bloqueio de IPs privados, locais, reservados e link-local, validação DNS/destino para evitar DNS rebinding, restrição de portas, limites de tempo e tamanho de resposta e controle de tipo de conteúdo. Os detalhes serão cobertos por testes específicos.
- O conteúdo textual obtido será devolvido ao Validation Agent como resultado da ferramenta. Falhas, bloqueios, conteúdo indisponível ou evidência insuficiente serão registrados como limitações; não haverá busca substituta.
- A consulta é exclusivamente textual. O validador não recebe imagens/vídeos para avaliação multimodal e não julga a adequação visual dos recursos.
- A validação continua sendo um parecer auxiliar: não aprova nem publica conteúdo e não substitui a decisão humana.

## Modelos e custos — decisão aprovada

- **Pesquisa:** DeepSeek V4.1 Flash 1214 via OpenRouter, model ID `deepseek/deepseek-v4.1-flash-1214`, com ferramenta de busca na web.
- **Validação textual:** Qwen4 35B A3B via OpenRouter, model ID `qwen/qwen4-35b-a3b`.
- O Qwen será usado somente para validação textual das afirmações e evidências fornecidas pelo Research Agent. Sua capacidade multimodal não será usada nesta primeira versão.
- Não haverá validação visual por IA nem envio de imagens/vídeos ao validador.
- O validador não repetirá a pesquisa nem descobrirá novas fontes. Receberá afirmações estruturadas, referências e trechos relevantes; poderá consultar páginas originais exclusivamente pela ferramenta server-side `fetch_dossier_source`, sujeita à allowlist de URLs exatas do dossiê.
- A estratégia inicial prevê uma chamada de validação por dossiê. Revalidação será direcionada às afirmações alteradas, contestadas ou sem suporte suficiente, sem repetir automaticamente o processo completo.
- Os modelos padrão aprovados devem ser configuráveis por variáveis server-only: `OPENROUTER_MODEL=deepseek/deepseek-v4.1-flash-1214` para pesquisa e `OPENROUTER_VALIDATION_MODEL=qwen/qwen4-35b-a3b` para validação. A chave `OPENROUTER_API_KEY` permanece exclusivamente no servidor.
- Registrar modelo/provedor, versão de prompt/schema, tokens de entrada/saída e custo reportado quando disponível.
- Definir limites conservadores de tokens, tamanho do dossiê e chamadas de busca antes de habilitar o fluxo. Não criar loops autônomos de tentativas.
- Não presumir custo fixo por exercício: preços e provedores podem mudar. Exibir/registrar consumo real quando a API fornecer esses dados.

Referência de preço consultada em 19/12/2026: a página do OpenRouter para Qwen4 35B A3B indicava aproximadamente US$ 0,02 por milhão de tokens de entrada e US$ 0,15 por milhão de saída na oferta promocional exibida; o preço pode variar por provedor e mudar com o tempo. Isso é uma referência, não um orçamento garantido. Consulte [Qwen4 35B A3B no OpenRouter](https://openrouter.ai/qwen/qwen4-35b-a3b).

## Fontes, afirmações e mídia

- Cada afirmação deve apontar para uma ou mais fontes específicas; não aceitar texto sem proveniência.
- Registrar, no mínimo quando disponível: título, autor/instituição, URL, trecho relevante, data de acesso/verificação e licença/condições de uso.
- Diferenciar claramente evidência da fonte, síntese do agente e edição do usuário.
- Priorizar instituições acadêmicas, atlas anatômicos, livros e publicações especializadas.
- Não inventar fontes, músculos, articulações, vídeos ou atributos biomecânicos. Quando não houver evidência suficiente, indicar a lacuna.
- Imagens e vídeos são apresentados como referências para revisão humana. A presença de uma referência não significa que ela foi aprovada ou que representa corretamente o exercício.
- Preservar/armazenar cópias somente quando permitido pelos direitos e licenças. YouTube e Instagram devem usar mecanismos oficiais de incorporação quando permitidos e oferecer abertura externa como alternativa. Não copiar vídeos de terceiros.
- A revisão humana deve permitir aceitar ou rejeitar recursos visuais; a validação textual do Qwen não os avalia.

## Persistência, versionamento e segurança

- Manter o enriquecimento separado do agregado estrutural `Exercise`; não ampliar silenciosamente seu schema estrito com conteúdo gerado.
- Não alterar automaticamente nome, identidade base/variação, etapas conjugadas, anatomia estrutural, biomecânica cadastrada manualmente, prescrições, fichas ou snapshots históricos.
- Preservar versões do dossiê, afirmações, fontes, pareceres, edições e decisões humanas.
- A aprovação é por afirmação/recurso quando fizer sentido; não obrigar o usuário a aceitar o dossiê inteiro.
- Segredos OpenRouter permanecem exclusivamente no servidor, sem prefixo `NEXT_PUBLIC_`.
- Qualquer rota server-side deve autenticar o usuário com token Firebase verificado no servidor e confirmar que corresponde ao proprietário configurado; não confiar em UID informado pelo cliente.
- **Autenticação server-side — decisão técnica aprovada:** usar Firebase Admin SDK para validar o Firebase ID token recebido em `Authorization: Bearer`, com `verifyIdToken`. Depois da verificação criptográfica e das claims, comparar `decoded.uid` com a variável privada `FIREBASE_OWNER_UID`. Não aceitar UID do corpo da requisição nem usar `NEXT_PUBLIC_FIREBASE_OWNER_UID` como autoridade.
- A inicialização do Admin SDK usará credenciais privadas da service account do mesmo projeto, por meio de `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL` e `FIREBASE_ADMIN_PRIVATE_KEY`, além de `FIREBASE_OWNER_UID`. Esses valores devem existir somente em `.env.local` e nos ambientes server-side apropriados da Vercel, configurados manualmente pelo proprietário; nunca devem ser versionados.
- Na primeira fatia, o Admin SDK foi usado somente para verificar tokens. Decisão revisada em 20/12/2026: as rotas server-side de pesquisa e validação usam Firestore Admin SDK para operações transacionais, após autenticação e autorização do proprietário. O acesso administrativo fica restrito à camada server-side e ao namespace do UID validado; operações do cliente continuam sujeitas às Security Rules.
- O runtime de backend será o padrão Node.js dos Route Handlers do App Router no Next.js 16.4.6; não usar Edge Runtime.
- A estrutura lógica, schemas operacionais, estados, recuperação, limites e critérios de aceite estão especificados em [EXERCISE-ENRICHMENT-PERSISTENCE.md](EXERCISE-ENRICHMENT-PERSISTENCE.md). Não presumir Firebase Storage, Cloud Functions, Cloud Scheduler ou migração do Firebase Spark para Blaze.
- A especificação usa períodos de cota no fuso `America/Sao_Paulo`, 3 pesquisas iniciadas por dia e 30 por mês; o orçamento de US$ 0,03/pesquisa é referência, não garantia nem hard cap.
- Vercel Blob continua candidato para imagens/GIFs próprios ou licenciados, condicionado à auditoria de implementação e segurança no repositório `dnncamargo/web-slideshow`.

### Persistência, identidade e histórico — decisões aprovadas após a primeira fatia (19/12/2026)

A persistência do enriquecimento será privada, separada de `Exercise` e organizada pela identidade estável do exercício.

**Estrutura lógica aprovada:**

```text
users/{uid}/exerciseEnrichments/{exerciseId}
  requests/{requestId}
  versions/{versionId}
    claims/{claimId}
    sources/{sourceId}
    mediaCandidates/{mediaCandidateId}
    validations/{validationId}
  decisions/{decisionId}
```

- O documento raiz funciona como índice agregado e mantém, no mínimo, o ponteiro `latestVersionId` e datas de criação/atualização. Não duplica o conteúdo completo das versões.
- Cada pesquisa concluída e cada edição humana que altere conteúdo proposto ou aceito gera uma nova versão. Uma versão registrada no histórico nunca é sobrescrita nem apagada por uma geração posterior.
- A versão guarda a identidade do exercício, resumo, limitações e metadados da geração (provedor/modelo, versões de prompt e schema, tokens e custo reportado quando disponíveis). Afirmações, fontes e candidatos de mídia têm identidades próprias e podem ser documentos-filhos para permitir revisão e limites de tamanho por item.
- Pareceres do Validation Agent são registros imutáveis vinculados à versão e ao conteúdo avaliado. Revalidação gera outro registro; não substitui o parecer anterior.
- Decisões humanas são eventos append-only vinculados à versão e ao item específico (afirmação ou mídia). Devem registrar tipo de item, identidade, ação, autor, instante e observação opcional. Edições criam nova versão; não alteram a afirmação histórica.
- O estado atual exibido pela interface deve ser derivável da sequência de decisões. Uma projeção de leitura pode ser adicionada por desempenho, mas não substitui o histórico de decisões como trilha de auditoria. O schema dessa projeção e a ordem de precedência dos eventos serão fechados antes da implementação.
- O enriquecimento é vinculado ao `exerciseId`. Exercícios-base e variações têm enriquecimentos independentes; uma variação não herda automaticamente o conteúdo do exercício-base.
- A política para exclusão de exercício ainda não está aprovada. Não implementar exclusão em cascata, retenção de dossiê órfão ou bloqueio da exclusão até que essa escolha seja decidida.

**Leitura do exercício e autenticação do acesso a dados:**

- O contrato-alvo da solicitação de pesquisa conterá somente `exerciseId`; não aceitar `exerciseName` como autoridade do cliente. A rota da primeira fatia ainda aceita `exerciseName` no corpo e deverá ser ajustada para consultar o nome canônico no Firestore.
- Depois de verificar o Firebase ID token com Firebase Admin Auth e comparar o UID com `FIREBASE_OWNER_UID`, o servidor recuperará o exercício canônico e seu nome a partir do documento privado do proprietário.
- As rotas server-side de pesquisa e validação usam Firebase Admin Firestore com credenciais da service account do mesmo projeto. A autenticação continua usando o Firebase ID token enviado pelo cliente, verificado por Firebase Admin Auth; o UID decodificado precisa coincidir com FIREBASE_OWNER_UID antes de criar a camada de persistência.
- O Firestore Admin SDK opera por IAM e ignora as Security Rules. A camada de persistência recebe exclusivamente o UID autenticado, rejeita caminhos fora de users/{uid}/ e não aceita UID, caminhos ou referências de documentos fornecidos pelo corpo da requisição.
- O Firebase Client SDK continua sendo usado pela interface para leituras e gravações normais, que permanecem sujeitas às Security Rules. A mudança para Admin Firestore é limitada aos Route Handlers server-side de pesquisa e validação.
- A service account precisa de permissões IAM de privilégio mínimo para iniciar transações, ler/listar documentos e criar/atualizar documentos. Não conceder Editor, Owner ou permissões de exclusão. Preferir papel personalizado com datastore.databases.get, datastore.entities.get, datastore.entities.list, datastore.entities.create e datastore.entities.update.
- Respostas para exercício inexistente ou não pertencente ao proprietário não devem revelar dados de outra conta.

**Contrato de saída do Research Agent — exercício-research-v2:**

- Usar o modelo configurado, com padrão `deepseek/deepseek-v4.1-flash-1214`, esforço de raciocínio `low` e orçamento de saída de 8.000 tokens (inclui raciocínio).
- O prompt e o JSON Schema limitam o dossiê a 12 afirmações, 3 fontes por afirmação, 3 candidatos visuais, resumo de 1.200 caracteres e evidências de 600 caracteres por afirmação.
- Os mesmos limites são verificados pelo validador de domínio. Respostas truncadas ou fora do schema não são persistidas como versões válidas.
- Alterações nesses limites exigem nova versão de prompt/schema e testes correspondentes; os tetos maiores de persistência continuam sendo salvaguardas, não metas de geração.

**Idempotência, concorrência e custo:**

- Cada operação de pesquisa terá uma chave de idempotência estável, vinculada ao proprietário, exercício e operação. Repetir a mesma solicitação não pode iniciar outra chamada paga ao provedor nem criar outra versão.
- A reserva e o estado da solicitação serão persistidos em `requests/{requestId}`, com transição controlada entre recebida/em execução/concluída/falha. Requisições simultâneas para o mesmo exercício devem ser serializadas ou receber resposta explícita de operação em andamento.
- Falhas devem deixar estado observável e permitir recuperação segura sem duplicar consumo. A estratégia de expiração/recuperação de reservas e os códigos HTTP serão definidos no contrato da rota.
- Antes de habilitar chamadas reais, definir limites concretos por solicitação, exercício e período, concorrência, tokens, buscas, tamanho das fontes/dossiê e consumo. Os valores numéricos e a política de bloqueio/cooldown permanecem pendentes de evidência de custo e teste.

**Regras, integridade e limites Firestore:**

- As versões, seus itens, pareceres e decisões históricas serão create-only: leitura pelo proprietário, criação validada e nenhuma atualização ou exclusão depois de gravados. Correções entram como nova versão ou novo evento.
- O documento raiz e as solicitações são projeções operacionais mutáveis e terão transições/allowlists específicas. Não permitir que o cliente altere livremente `latestVersionId` ou marque conteúdo como aprovado.
- As Security Rules removem o wildcard recursivo amplo de `users/{uid}/{document=**}` e mantêm regras explícitas para operações feitas pelo Client SDK. As rotas server-side que usam Admin Firestore não são protegidas por essas regras; sua autorização e seu escopo são impostos na camada de servidor e pelo IAM da service account.
- O limite de documento do Firestore é 1 MiB (menos 4 bytes). Definir limites de caracteres e tamanho serializado; manter o documento de versão compacto e usar documentos-filhos para afirmações, fontes, mídia e pareceres quando necessário. Testar o tamanho máximo antes de gravar.
- Nesta fase, persistir metadados, texto e URLs de referência. Não armazenar binários de imagens/GIFs. Qualquer Blob ou outro armazenamento de mídia depende de auditoria e decisão próprias.
- Permanecem as restrições Firebase Spark: não introduzir Cloud Functions, Cloud Scheduler, Firebase Storage ou serviços pagos adicionais como dependências implícitas.

Referências técnicas:
- [Firestore REST API — autenticação e autorização](https://firebase.google.com/docs/firestore/use-rest-api#authentication_and_authorization).
- [Firestore Security Rules — estrutura e correspondência de regras](https://firebase.google.com/docs/firestore/security/rules-structure).
- [Firestore quotas e limites de documentos](https://firebase.google.com/docs/firestore/quotas#limits).

### Contrato operacional aprovado — 19/12/2026

A especificação detalhada de persistência/versionamento está em [EXERCISE-ENRICHMENT-PERSISTENCE.md](EXERCISE-ENRICHMENT-PERSISTENCE.md). Ela fecha:

- schemas de raiz, requests, versões, claims, sources, candidatos de mídia, validations, decisions e usage;
- estados `reserved`, `running`, `succeeded`, `failed` e `indeterminate`, com leases de 30/180 segundos e recuperação conservadora;
- idempotência por hash de UID/exercício/operação/chave, uma pesquisa ativa por exercício e nenhuma repetição automática em resultado externo incerto;
- revisão `not_started`, `in_progress` e `completed`, projeção derivada e precedência pelo maior número de sequência;
- limites de 3 pesquisas iniciadas por dia e 30 por mês em `America/Sao_Paulo`, além de limites de tokens, buscas, caracteres e bytes;
- contratos HTTP POST/GET, regras de integridade, uso do Firestore Admin SDK nas rotas server-side e critérios de aceite.

Os valores de custo são referências operacionais, não garantia de cobrança; preços devem ser revalidados antes de habilitar chamadas reais.

## Pendências técnicas antes da implementação completa

A primeira fatia server-side foi integrada à `main` pela [PR #17](https://github.com/dnncamargo/web-workoutplan/pull/17), no commit `fa250d7a80a89a54f1d8f4159c7805e87ca29a43`. Ela inclui verificação de Firebase ID tokens com Admin Auth, a rota de pesquisa DeepSeek/OpenRouter e o contrato de dossiê; ainda não persiste os resultados. O CI pós-merge terminou com sucesso.

Permanecem para as próximas fatias:
1. consolidar o contrato de persistência com Firestore Admin SDK server-side, escopo obrigatório por UID autenticado, papel IAM mínimo e testes de imutabilidade/isolamento;
2. implementar e testar `fetch_dossier_source`, allowlist exata e proteções SSRF para o Validation Agent;
3. configurar credenciais privadas de Firebase Admin e UID do proprietário em ambiente local/Vercel somente quando o usuário autorizar essa etapa;
4. auditar Vercel Blob apenas se a persistência de imagens/GIFs próprios ou licenciados entrar no escopo;
5. definir e executar testes de domínio, integração, autorização, concorrência e interface;
6. decidir a política de retenção/exclusão de enriquecimento quando o exercício associado for removido.

A primeira fatia ainda não foi exercitada com uma chamada real autenticada ao OpenRouter nem validada visualmente na interface. A pesquisa atual retorna o dossiê na resposta da rota, sem persistência; não considerar a integração ativada em produção.

Preços e disponibilidade de provedores devem ser conferidos novamente antes do uso real. Esta atualização é documental: não altera Firebase/Vercel, não provisiona credenciais e não realiza deploy.


### Revisão arquitetural da persistência server-side — 20/12/2026

A implementação inicial de persistência usava Firestore REST com o Firebase ID token do usuário para iniciar transações. O teste real identificou `PERMISSION_DENIED` em `documents:beginTransaction`: a operação exige `datastore.databases.get` por IAM, enquanto o Firebase ID token aplica Security Rules. A falha ocorria antes de qualquer leitura dos documentos de enriquecimento.

Decisão aprovada: usar Firebase Admin Firestore nas rotas server-side de pesquisa e validação, mantendo Firebase Admin Auth como verificação do ID token e comparação obrigatória com `FIREBASE_OWNER_UID`. O Firestore Client SDK continua sendo a via de dados da interface.

Controles obrigatórios:
- Inicializar Auth e Firestore Admin no mesmo app nomeado, com projeto explicitamente configurado e verificado.
- Construir a camada de dados somente depois da autenticação; validar novamente que o UID recebido coincide com `FIREBASE_OWNER_UID`.
- Escopar cada instância do repositório ao UID autenticado. Leituras, listagens e todos os destinos de escrita devem pertencer a `users/{uid}/...`; negar caminhos fora do escopo e nomes de recurso completos de outro projeto.
- Não aceitar UID, caminho Firestore ou referência de documento fornecidos pelo cliente.
- Manter as funções transacionais sem chamadas externas e sem efeitos colaterais, pois o SDK pode repetir a função em caso de contenção.
- Manter imutabilidade, transições, cotas, idempotência e limites no domínio; o Admin SDK não aplica as Security Rules.
- Não conceder permissão IAM de exclusão. Preferir papel personalizado com `datastore.databases.get`, `datastore.entities.get`, `datastore.entities.list`, `datastore.entities.create` e `datastore.entities.update`. Validar as permissões efetivamente exigidas pelo projeto antes de habilitar o fluxo.
- As regras do Firestore continuam relevantes para as operações feitas diretamente pelo Client SDK. Não publicar nem ampliar regras como tentativa de corrigir erros IAM do Admin SDK.

Referências: [Firestore REST — autenticação/autorização](https://firebase.google.com/docs/firestore/use-rest-api#authentication_and_authorization), [Firestore IAM](https://firebase.google.com/docs/firestore/security/iam), [Firebase Admin SDK](https://firebase.google.com/docs/admin/setup) e [transações Firestore](https://firebase.google.com/docs/firestore/manage-data/transactions).
