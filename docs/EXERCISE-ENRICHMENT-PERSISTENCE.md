# Incremento 6 — contrato de persistência, versionamento e operações

**Status:** contrato aprovado em 19/12/2026; persistência, versionamento, cotas, Security Rules e revisão humana básica estão implementados na branch de trabalho. A integração do Validation Agent e a consulta segura às fontes estão sendo implementadas nesta branch; aguardar CI e validação local antes de considerar a fatia concluída.
**Escopo:** contrato normativo para armazenamento privado, integridade e revisão humana. A existência do código na branch não significa ativação ou implantação em produção.

Complementa [AI-ENRICHMENT-DECISIONS.md](AI-ENRICHMENT-DECISIONS.md). O enriquecimento permanece privado, separado do agregado estrutural `Exercise`, associado ao `exerciseId` e sujeito à aprovação humana.

## 1. Princípios invariantes

1. A solicitação identifica o exercício por `exerciseId`; o servidor lê o documento canônico em `users/{uid}/exercises/{exerciseId}`. Não aceitar nome, anatomia, biomecânica ou outros dados do exercício como autoridade enviada pelo cliente.
2. Firebase Admin SDK é usado somente para verificar o Firebase ID token. As operações de dados usam Firestore REST com o próprio Firebase ID token do proprietário, sujeitas às Security Rules.
3. Cada pesquisa concluída e cada edição humana de conteúdo criam uma nova versão. Versões, seus itens, pareceres e decisões históricas não são atualizados nem excluídos.
4. Uma edição preserva a proveniência e cria nova versão pendente. Nenhuma decisão da versão anterior é herdada automaticamente.
5. O Validation Agent emite pareceres; não aprova nem publica. Apenas decisões humanas explícitas determinam o estado editorial dos itens.
6. Nenhuma chamada externa é repetida automaticamente quando o resultado da chamada anterior pode ser desconhecido.
7. Persistir somente texto, metadados e URLs de referência. Não persistir binários de imagens/GIFs nesta fatia.
8. Firebase Spark permanece como restrição. Não introduzir Cloud Functions, Cloud Scheduler, Firebase Storage ou serviço pago adicional.

## 2. Estrutura Firestore

Caminhos privados, sempre sob o UID autenticado:

```text
users/{uid}/exerciseEnrichments/{exerciseId}
  requests/{requestId}
  versions/{versionId}
    claims/{claimId}
    sources/{sourceId}
    mediaCandidates/{mediaCandidateId}
    validations/{validationId}
  decisions/{decisionId}

users/{uid}/exerciseEnrichmentUsage/{periodId}
```

Exercícios-base e variações possuem agregados de enriquecimento independentes. Uma variação não herda automaticamente dados da base.

### 2.1 Documento raiz do enriquecimento

`users/{uid}/exerciseEnrichments/{exerciseId}`

| Campo | Tipo | Regra |
|---|---|---|
| `schemaVersion` | inteiro | Inicia em `1`. |
| `exerciseId` | string | Igual ao ID do documento e do exercício canônico. |
| `latestVersionId` | string ou null | Ponteiro para a última versão concluída. |
| `latestVersionNumber` | inteiro | Inicia em `0`; incrementa a cada versão concluída. |
| `activeRequestId` | string ou null | No máximo uma pesquisa ativa por exercício. |
| `activeRequestLeaseExpiresAt` | timestamp ou null | Prazo da reserva/execução ativa. |
| `lastDecisionSequence` | inteiro | Sequência monotônica de eventos humanos; inicia em `0`. |
| `lastDecisionId` | string ou null | ID do último evento em `decisions`; inicia em `null` e acompanha a sequência. |
| `reviewProjection` | mapa ou null | Resumo da revisão da versão atual, derivado dos eventos. |
| `createdAt`, `updatedAt` | timestamp | Instantes do servidor. |

A projeção `reviewProjection` contém `versionId`, `state`, `itemCount`, `pendingCount`, `approvedCount`, `rejectedCount`, `flaggedCount`, `itemStates` e `computedAt`. O mapa `itemStates` usa chaves `claim:{claimId}` e `media:{mediaCandidateId}`; cada chave presente recebe `approved`, `rejected` ou `flagged`. Uma chave ausente significa `pending`. O mapa tem no máximo 32 itens (24 afirmações e 8 mídias) e mantém apenas estados, nunca textos. Ele é uma projeção transacional derivada; não substitui nem altera a coleção append-only de decisões.

Estados da revisão:
- `not_started`: nenhum item recebeu decisão humana;
- `in_progress`: há pelo menos uma decisão e ainda existem itens pendentes;
- `completed`: todos os itens revisáveis da versão receberam uma decisão.

Os itens revisáveis são afirmações e candidatos de mídia. Pareceres automatizados não contam como decisões. A ação `flag` resulta em estado `flagged`, não em aprovação.

### 2.2 Solicitações de pesquisa

`users/{uid}/exerciseEnrichments/{exerciseId}/requests/{requestId}`

| Campo | Tipo | Regra |
|---|---|---|
| `schemaVersion` | inteiro | `1`. |
| `operation` | string | Nesta fatia: `research`. |
| `exerciseId` | string | ID canônico do exercício. |
| `status` | enum | Ver máquina de estados. |
| `idempotencyKeyHash` | string | SHA-256; nunca armazenar a chave original. |
| `requestFingerprint` | string | Hash do contrato normalizado recebido. |
| `exerciseSnapshotHash` | string | Hash da representação canônica do exercício usada na pesquisa. |
| `createdAt`, `updatedAt` | timestamp | Instantes do servidor. |
| `reservedAt`, `startedAt`, `finishedAt` | timestamp ou null | Marco de cada fase. |
| `leaseExpiresAt` | timestamp ou null | Prazo da reserva/execução. |
| `model`, `promptVersion` | string | Modelo e versão do prompt realmente usados. |
| `resultVersionId` | string ou null | Preenchido somente após persistência concluída. |
| `usage` | mapa ou null | Tokens, buscas e custo reportado, quando disponível. |
| `usageDayId`, `usageMonthId` | string ou null | IDs dos documentos diário e mensal; permanecem `null` em `reserved` e são preenchidos ao iniciar `running`, junto com a atualização dos contadores. |
| `failure` | mapa ou null | Código interno, etapa e mensagem segura; nunca segredo. |

O cliente gera uma chave UUID v4 no header `Idempotency-Key` e a reutiliza em qualquer repetição da mesma operação. O `requestId` será um SHA-256 determinístico de `uid + exerciseId + operation + Idempotency-Key`. A chave é escopada ao proprietário, exercício e operação; sua forma original não é persistida.

`requestFingerprint` é calculado a partir do JSON normalizado da operação. Se o contrato receber novos campos no futuro, reutilizar uma chave com conteúdo diferente deve responder `409 Conflict`.

Estados:

| Estado | Significado | Terminal |
|---|---|---|
| `reserved` | Reserva criada; nenhuma chamada ao provedor foi iniciada. | Não |
| `running` | Tentativa marcada como iniciada; a chamada externa pode ter sido enviada. | Não |
| `succeeded` | Dossiê e nova versão persistidos atomicamente. | Sim |
| `failed` | Falha conhecida; não há resultado válido para publicar. | Sim |
| `indeterminate` | Não foi possível determinar se o provedor processou/cobrou a chamada. | Sim |

Transições permitidas:
- `reserved → running`;
- `reserved → failed`, somente quando a reserva expirar antes do despacho;
- `running → succeeded`;
- `running → failed`, quando há resposta conclusiva de erro ou conteúdo inválido;
- `running → indeterminate`, quando timeout, desconexão ou falha de transporte impede confirmar o resultado externo.

Não permitir retorno de estado terminal a `reserved` ou `running`. Uma nova tentativa deliberada cria uma nova chave e um novo documento de solicitação.

### 2.3 Reservas, concorrência e recuperação

- No máximo uma solicitação `reserved` ou `running` por exercício.
- A reserva inicial expira após **30 segundos**. Se expirar ainda em `reserved`, o servidor pode encerrá-la como `failed` com código `reservation_expired`; nenhuma cota é consumida e nenhuma chamada ao provedor foi iniciada.
- Antes de chamar OpenRouter, uma transação muda `reserved → running`, grava `startedAt`/lease e consome as cotas diária e mensal. A chamada externa só pode ocorrer após a confirmação do commit dessa transação.
- O lease de `running` é de **180 segundos**; o timeout atual da chamada OpenRouter é de 100 segundos. O lease não autoriza repetir a chamada.
- Se `running` ultrapassar o lease, uma leitura/solicitação subsequente pode marcá-la como `indeterminate` e liberar o ponteiro ativo. Não há recuperação automática que reenvie a chamada.
- Falha de transporte, timeout ou resposta ilegível depois do despacho é `indeterminate`, pois o provedor pode ter processado e cobrado.
- Resposta conclusiva de rejeição do provedor ou saída inválida recebida é `failed`; registrar uso/custo quando fornecido. A tentativa continua contando na cota porque já entrou em `running`.
- Se o exercício for alterado durante a pesquisa, o servidor compara o hash canônico antes de concluir. Se o exercício não existir mais ou seu conteúdo relevante tiver mudado, encerra sem criar versão, com falha conhecida `exercise_changed_during_research` ou `exercise_unavailable`. A tentativa já iniciada continua contabilizada.
- A recuperação é *lazy*: ocorre quando chega nova solicitação ou consulta. Não usar TTL pago, Scheduler ou job em segundo plano.

Uma solicitação com a mesma chave retorna estado/resultado persistido e nunca chama OpenRouter novamente. Outra chave enquanto existir uma operação ativa no mesmo exercício recebe `409 research_in_progress`, com o identificador da solicitação ativa.

### 2.4 Versões

`users/{uid}/exerciseEnrichments/{exerciseId}/versions/{versionId}`

O documento de metadados da versão contém:

| Campo | Tipo | Regra |
|---|---|---|
| `schemaVersion` | inteiro | `1`. |
| `versionId`, `exerciseId` | string | Identidades da versão e do exercício. |
| `versionNumber` | inteiro | Sequência crescente dentro do exercício. |
| `origin` | enum | `research` ou `human-edit`. |
| `parentVersionId` | string ou null | Versão de origem para edição. |
| `exerciseNameAtGeneration` | string | Nome canônico capturado no início. |
| `exerciseSnapshotHash` | string | Hash do exercício pesquisado. |
| `locale` | string | `pt-BR`. |
| `summary` | string | Até 3.000 caracteres. |
| `limitations` | string[] | Até 16 itens, cada um até 500 caracteres. |
| `generation` | mapa | Provedor/modelo, prompt/schema, tokens, buscas, custo reportado e requestId, quando aplicável. |
| `contentHash` | string | Hash do conteúdo completo normalizado. |
| `createdAt` | timestamp | Instante do servidor. |

Campos adicionais para `origin: human-edit`:
- `createdByUid`: UID do proprietário que realizou a edição.
- `editedClaimId`: ID da afirmação na versão-pai que foi corrigida.
- `claimCount` e `mediaCount`: quantidades de itens que iniciam pendentes na nova projeção.

Para `origin: research`, `parentVersionId` permanece `null` e a versão é publicada pelo fluxo de conclusão da pesquisa. Para `origin: human-edit`, `parentVersionId` aponta obrigatoriamente para a versão que ainda era a mais recente no início da transação; os campos de autoria/edição e as contagens são obrigatórios.

A versão não contém listas extensas embutidas. Afirmações, fontes, candidatos de mídia e pareceres ficam em documentos filhos. A criação do conjunto da versão e a atualização do ponteiro raiz devem fazer parte de uma operação atômica, respeitando os limites da API.

### 2.5 Documentos-filhos da versão

**Afirmação — `claims/{claimId}`**
- `topic`: `execution`, `musculature`, `joints`, `biomechanics` ou `safety`;
- `statement`: até 700 caracteres;
- `evidenceSummary`: até 1.200 caracteres;
- `agentConfidence`: `low`, `medium` ou `high`;
- `sourceIds`: até 8 IDs de fontes da mesma versão;
- `evidenceStatus`: `linked` ou `insufficient`.

**Fonte — `sources/{sourceId}`**
- `title`: até 300 caracteres;
- `url`: HTTPS, até 2.048 caracteres;
- `excerpt`: até 2.400 caracteres;
- `accessedAt`: timestamp;
- `authorOrInstitution`: opcional, até 300 caracteres;
- `licenseStatus`: inicia como `not-assessed`; não inferir licença pela mera disponibilidade da URL.

**Candidato de mídia — `mediaCandidates/{mediaCandidateId}`**
- `kind`: `image` ou `video`;
- `title`: até 180 caracteres;
- `url` e `sourceUrl`: HTTPS, até 2.048 caracteres cada;
- `reviewStatus`: inicia como `pending-human-review`;
- `licenseStatus`: inicia como `not-assessed`.

Nenhuma mídia é aprovada por IA. A aceitação editorial não substitui a avaliação de direitos/licença. Não copiar mídia de terceiros.

**Execução de validação — `validationRuns/{runId}`**

Documento operacional que serializa uma chamada do Validation Agent para uma combinação de versão, conteúdo, modelo e prompt:
- `runId` e `validationId`: SHA-256 determinístico de UID, exercício, versão, `contentHash`, modelo e `promptVersion`. Repetir a mesma combinação reutiliza o run e não despacha outra chamada.
- `versionId` e `contentHash`: identificam exatamente a versão imutável avaliada.
- `status`: `running`, `succeeded`, `failed` ou `indeterminate`.
- `model`, `promptVersion`, `actorUid`, `createdAt`, `updatedAt` e `leaseExpiresAt`.
- Lease de **360 segundos**. Se expirar enquanto `running`, a recuperação lazy cria um parecer imutável `failed` com limitação `validation_failed:lease_expired` e encerra o run como `indeterminate`.
- Um run só pode sair de `running` junto da criação do documento de parecer correspondente. A criação do parecer e a transição terminal são atômicas. Runs não podem ser excluídos.

**Parecer — `validations/{validationId}`**
- `runId`: corresponde ao ID do run e do próprio documento;
- `versionId` e `contentHash`: vinculam o parecer ao conteúdo avaliado;
- `status`: `completed` ou `failed`;
- `model`, `promptVersion`, `createdAt`;
- `summary` e `limitations`;
- `claimAssessments`: no máximo 24, cada um com `claimId`, resultado `supported`, `partially_supported`, `unsupported`, `contradicted` ou `not_assessable`, resumo e IDs das fontes consultadas;
- uso/custo reportado, quando disponível.

Um parecer nunca altera a projeção de aprovação. Revalidação cria outro documento; não substitui o anterior. O Validation Agent continua restrito às URLs exatas do dossiê e não recebe ferramenta de busca.

### 2.6 Decisões humanas append-only

`users/{uid}/exerciseEnrichments/{exerciseId}/decisions/{decisionId}`

Campos:
- `sequence`: inteiro único e crescente, atribuído por transação a partir de `lastDecisionSequence + 1`;
- `versionId`, `itemType` (`claim` ou `media`) e `itemId`;
- `action`: `approve`, `reject` ou `flag`;
- `flagCategory`, obrigatório apenas para `flag`: `incorrect_information`, `anatomy_biomechanics`, `unsuitable_source`, `translation`, `media` ou `other`;
- `note`, opcional, até 1.000 caracteres;
- `actorUid`: UID do proprietário autenticado;
- `createdAt`: timestamp do servidor.

A decisão vigente de um item é o evento de maior `sequence` para a combinação `versionId + itemType + itemId`. A projeção da versão atual é recalculada na mesma transação que cria o evento e atualiza o documento raiz. Decisões de versões antigas permanecem consultáveis, mas não são herdadas por versões novas.

Editar texto ou evidência cria nova versão com novas identidades de itens e proveniência preservada. Os itens da nova versão começam pendentes. Sinalizar não exige observação.

### 2.7 Edição humana de afirmações

A primeira edição é restrita a uma afirmação da versão atual e altera somente seu texto e sua síntese de evidências. A operação usa o Firebase Client SDK autenticado do proprietário; não chama Research Agent ou Validation Agent e não consome cota de pesquisa.

O cliente lê a versão-pai imutável e monta a versão completa antes da transação. A validação de domínio confirma que a afirmação pertence ao dossiê, que a edição realmente altera o conteúdo, que os limites de texto e itens são respeitados e que todas as referências continuam dentro das fontes da versão-pai.

Regras de identidade e proveniência:
- O documento da nova versão usa `origin: human-edit`, `parentVersionId`, `createdByUid`, `editedClaimId`, `claimCount` e `mediaCount`.
- O manifesto `claimLineage` associa cada novo ID de afirmação ao ID-pai; `mediaLineage` faz o mesmo para mídias; `sourceIds` identifica as fontes copiadas. As Security Rules conferem cada documento-filho contra esse manifesto, evitando leituras adicionais do parent para cada item no lote.
- Todas as afirmações recebem novos IDs e `parentClaimId`; somente a afirmação identificada por `editedClaimId` pode ter texto/síntese alterados. As demais preservam seu conteúdo.
- As fontes são copiadas para a nova versão preservando IDs, URLs, trechos, autoria, data de acesso e status de licença.
- Mídias recebem novos IDs e `parentMediaId`, mantendo URL, título, origem e estado `pending-human-review`.
- Pareceres automatizados e decisões humanas não são copiados nem herdados. As versões anteriores continuam intactas.
- A mesma transação cria a versão e seus filhos, atualiza `latestVersionId`/`latestVersionNumber` e reinicia a projeção com todos os itens revisáveis pendentes. `lastDecisionSequence` e `lastDecisionId` permanecem inalterados.
- A publicação só ocorre se a versão-pai ainda for a mais recente e não houver pesquisa ativa. Duas edições concorrentes sobre a mesma versão não podem ambas avançar o ponteiro.

As Security Rules distinguem `human-edit` de `research`, exigem o proprietário, a relação com a versão-pai, a autoria, as identidades dos itens-filhos e a projeção pendente. Os documentos publicados permanecem create-only. O helper de domínio também verifica a correspondência dos itens e a preservação das fontes antes da transação.

### 2.8 Contadores de uso

`users/{uid}/exerciseEnrichmentUsage/{periodId}`

- Documentos diários: `day-YYYY-MM-DD`.
- Documentos mensais: `month-YYYY-MM`.
- Períodos calculados no servidor com o fuso IANA `America/Sao_Paulo`, sem depender do fuso configurado no navegador.
- Campos: `periodType`, `periodKey`, `startedCount`, `updatedAt`, `lastRequestId`, `lastExerciseId` e `lastStartedAt`.
- `lastRequestId`, `lastExerciseId` e `lastStartedAt` vinculam cada incremento à solicitação e à transição que o originou; os dois documentos de período devem acompanhar a mesma transação.
- Limites máximos: **3 pesquisas por dia** e **30 por mês**. As Security Rules também recusam incrementos que ultrapassem esses limites.

O contador aumenta exatamente uma vez na transição `reserved → running`, na mesma transação que atualiza a solicitação e o lock da raiz. Solicitações expiradas ainda em `reserved` não consomem cota. Tentativas iniciadas contam mesmo se falharem ou ficarem indeterminadas; não há reembolso automático por incerteza de cobrança.

## 3. Contrato HTTP

### Iniciar/repetir pesquisa

`POST /api/exercises/enrichment/research`

Headers:
- `Authorization: Bearer <Firebase ID token>`;
- `Idempotency-Key: <UUID v4>`;
- `Content-Type: application/json`.

Body estrito:

```json
{
  "exerciseId": "..."
}
```

Nenhum outro campo é aceito. O servidor autentica o UID, lê o exercício em `users/{uid}/exercises/{exerciseId}` e deriva nome/dados canônicos. Respostas para exercício inexistente ou não pertencente ao proprietário não devem revelar dados de outra conta.

### Solicitar validação textual

`POST /api/exercises/enrichment/validate`

Headers:
- `Authorization: Bearer <Firebase ID token>`;
- `Content-Type: application/json`.

Body estrito:

```json
{
  "exerciseId": "...",
  "versionId": "..."
}
```

O servidor autentica o proprietário, confirma que a versão solicitada ainda é a versão mais recente e recupera claims/fontes persistidos. O cliente não envia URLs, afirmações, texto de fontes, modelo ou UID. O `runId` determinístico vincula UID, exercício, versão, `contentHash`, modelo e prompt. Repetições com a mesma combinação consultam o mesmo run/parecer e não iniciam outra chamada. Um modelo ou prompt diferente produz uma identidade de validação distinta. A rota declara `maxDuration = 300` no runtime Node.js; se a invocação terminar antes da conclusão, o run permanece reservado até expirar seu lease de 360 segundos e é então recuperado como indeterminado, sem retry automático.

O Validation Agent usa somente a ferramenta própria `fetch_dossier_source`, sem busca ou navegação nativas. O servidor monta a allowlist a partir dos documentos `sources` da versão. Cada URL precisa corresponder exatamente a uma fonte; redirects também precisam corresponder exatamente a outra URL permitida. A consulta valida DNS/IP e fixa a conexão ao endereço público validado antes de estabelecer HTTPS.

### Respostas do POST de validação

| Status | Uso |
|---|---|
| `200` | Run/parecer terminal já existente para a mesma versão, hash, modelo e prompt. |
| `201` | Parecer recém-concluído e persistido. |
| `202` | A validação correspondente ainda está em andamento; incluir `runId` e `Retry-After`. |
| `400` | JSON ou identificadores inválidos. |
| `401` / `403` | Token ausente/inválido ou UID não autorizado. |
| `404` | Exercício/versão não disponível para o proprietário. |
| `409` | Versão deixou de ser a versão mais recente ou run não está mais ativo. |
| `413` | Corpo acima de 16 KiB. |
| `502` | Parecer concluído como falha ou resposta do provedor inválida. |
| `503` | Credencial/serviço indisponível ou falha de persistência. |
| `504` | Lease expirado e resultado externo indeterminado; não iniciar uma nova chamada automaticamente. |

### Leitura e apresentação do parecer

O painel de enriquecimento lê `validationRuns` e `validations` da versão mais recente diretamente pelo Firebase Client SDK, sob as Security Rules do proprietário. A leitura escolhe o run mais recente por `createdAt` e, em empate ou data inválida, pelo `runId` em ordem lexicográfica. Um parecer só é exposto quando `runId`, `versionId` e `contentHash` coincidem com o run e a versão exibida, todas as afirmações correspondem exatamente às claims dessa versão e todas as fontes pertencem ao conjunto de fontes da mesma versão. Dados de outra versão/hash ou referências inconsistentes não são exibidos.

O painel apresenta os estados não solicitada, em andamento, concluída, falha conhecida e resultado indeterminado. A validação só é iniciada por ação explícita e usa o POST existente com Firebase ID token; não há endpoint GET adicional nem repetição automática. O parecer mostra resumo, limitações, modelo, data, resultado e justificativa por afirmação e links para as fontes do dossiê. Ele é informativo e não altera decisões nem projeção da revisão humana.

O `runId` não depende de uma chave aleatória enviada pelo cliente: é determinístico para a versão imutável e o par modelo/prompt. A repetição do POST, mesmo após reload, reutiliza o mesmo run.

### Consultar estado

`GET /api/exercises/enrichment/research?exerciseId=...&requestId=...`

A consulta autentica o proprietário e retorna somente o estado e metadados da solicitação daquele exercício. Não chama modelos nem inicia buscas. Pode resolver leases expirados por transição controlada e auditável, sem repetir chamadas externas.

### Códigos HTTP

| Status | Uso |
|---|---|
| `200` | Consulta ou repetição de solicitação já existente em estado terminal. |
| `201` | Nova pesquisa concluída e versão persistida. |
| `202` | A mesma chave ainda está em execução; incluir `requestId` e `Retry-After`. |
| `400` | JSON, `exerciseId` ou `Idempotency-Key` inválido/ausente. |
| `401` / `403` | Token ausente/inválido ou UID diferente do proprietário configurado. |
| `404` | Exercício/solicitação não disponível para o proprietário. |
| `409` | Chave reutilizada com fingerprint diferente ou outra pesquisa ativa no mesmo exercício. |
| `413` | Corpo acima de 16 KiB. |
| `429` | Limite diário ou mensal alcançado. |
| `502` | Falha conclusiva do provedor ou resposta recebida que não passou na validação do schema. |
| `504` | Resultado externo indeterminado; informar `requestId` e não sugerir repetição com nova chave automaticamente. |

O limite de corpo é **16 KiB** e deve ser imposto enquanto o stream é lido, antes de acumular o corpo completo em memória. `Content-Length` é apenas rejeição antecipada opcional, nunca a única proteção.

Repetir o POST com a mesma chave devolve o estado persistido. O cliente mantém a chave durante a incerteza e só gera outra quando o usuário iniciar deliberadamente uma nova pesquisa.

## 4. Limites aprovados

| Controle | Limite |
|---|---:|
| Pesquisas iniciadas por dia | 3 |
| Pesquisas iniciadas por mês | 30 |
| Pesquisas ativas por exercício | 1 |
| Buscas Exa por pesquisa | 3 |
| Resultados totais de busca | 10 |
| Tokens de saída por pesquisa | 4.500 |
| Afirmações por versão | 24 |
| Fontes por versão | 20 |
| Fontes associadas por afirmação | 8 |
| Candidatos de mídia por versão | 8 |
| Validação automática padrão | 1 run por versão + contentHash/modelo/prompt; repetição da mesma combinação reutiliza o resultado. |
| Validation Agent | até 3 rodadas da Responses API, 4 consultas de fonte por parecer e 4.500 tokens de saída totais. |
| Consulta de fonte | HTTPS em porta 443, até 2 redirects exatos permitidos, 7 segundos por DNS/consulta, 128 KiB por resposta e 8.000 caracteres de texto por fonte. |
| Duração do Route Handler | 300 segundos no runtime Node.js; o lease de 360 segundos permite recuperar lazy após o limite da invocação. |
| Lease de validação | 360 segundos; expiração lazy encerra como `indeterminate`, sem reenvio automático. |
| Texto de uma afirmação | 700 caracteres |
| Resumo de evidência | 1.200 caracteres |
| Trecho de fonte | 2.400 caracteres |
| Texto de resumo da versão | 3.000 caracteres |
| Corpo HTTP | 16 KiB |
| Documento Firestore individual — orçamento interno | 32 KiB |
| Versão completa — orçamento agregado interno | 256 KiB |

Os 32 KiB por documento e 256 KiB por versão são limites internos conservadores, não limites máximos do Firestore. O limite técnico documentado de um documento Firestore Standard é 1 MiB; validar o tamanho serializado UTF-8 antes de gravar e manter margem para metadados.

### Referência de orçamento

Usar **US$ 0,03 por pesquisa** como orçamento de referência e **US$ 0,90 por mês** no limite de 30 pesquisas. Não tratar esses valores como garantia nem como limite de cobrança tecnicamente imposto: o custo real depende dos preços vigentes do modelo, provedor e ferramentas de busca. Registrar `inputTokens`, `outputTokens`, `webSearchRequests` e `reportedCostUsd` quando disponibilizado. Antes de habilitar chamadas reais, reconfirmar preços e verificar se é possível aplicar limite de preço/provedor no OpenRouter; se o custo projetado superar a referência, parar e pedir nova decisão.

A busca Exa Fast/Instant tem preço documentado de US$ 0,007 por solicitação, até 10 resultados incluídos; esse custo é adicional ao custo de tokens do modelo. Três buscas representam até US$ 0,021 apenas para a ferramenta, não o custo completo.

## 5. Segurança e integridade das regras

A regra recursiva `match /users/{uid}/{document=**}` foi removida porque concedia permissões amplas que seriam combinadas por OR com regras específicas. O acesso privado agora é declarado explicitamente para preservar os caminhos existentes:
- `users/{uid}`;
- `users/{uid}/exercises/{exerciseId}`;
- `users/{uid}/workoutSheets/{sheetId}`;
- `users/{uid}/workoutOccurrences/{occurrenceId}`;
- `users/{uid}/activeWorkout/{pointerId}`.

As regras específicas de `exerciseEnrichments` e `exerciseEnrichmentUsage` aplicam os seguintes controles:
- leitura restrita ao proprietário;
- raiz e requests mutáveis somente por allowlists e transições verificáveis (`reserved → running|failed` e `running → succeeded|failed|indeterminate`);
- a raiz só move `latestVersionId` junto com a criação da versão e a conclusão da request; não aceita aprovação sem evento de decisão correspondente;
- versões, claims, sources, mediaCandidates, validations e decisões humanas são create-only: permitir criação válida e negar update/delete;
- `validationRuns` permite criação em `running` e uma transição terminal ligada atomicamente à criação do parecer da mesma versão, `contentHash` e runId; negar update/delete após o estado terminal;
- `sequence` de decisão é único e crescente, ligado ao `lastDecisionId` e à atualização da projeção da raiz no mesmo commit;
- os contadores diário e mensal só aumentam uma unidade, na mesma transação da transição `reserved → running`, vinculados a `requestId`, `exerciseId` e `startedAt`, respeitando os tetos de 3/dia e 30/mês;
- negar acesso anônimo, por outro UID e a caminhos não explicitamente permitidos;
- preservar as regras públicas existentes de `exerciseLibrary`, `workoutPlans` e `appConfig` sem ampliar permissões.

Como o backend usa Firebase ID token do proprietário, as Security Rules não distinguem uma chamada legítima do Route Handler de uma chamada direta feita pelo próprio proprietário. Elas devem impor integridade de estrutura, transições e isolamento; não são prova criptográfica de que uma chamada OpenRouter aconteceu. A API do aplicativo é a superfície apresentada pela UI; o proprietário continua sendo a fronteira de confiança do produto pessoal.

Operações dependentes de leituras e atualizações concorrentes devem usar transações Firestore REST. Ler todos os documentos necessários antes de enviar writes; commit transacional e precondições protegem root, request e usage. O commit aplica escritas atomicamente. Testar o comportamento real com Firebase ID token e Security Rules no Emulator antes de qualquer configuração de produção.

## 6. Critérios de aceite da implementação

- [ ] POST aceita somente `exerciseId` e exige `Idempotency-Key`; o nome é sempre recuperado do documento canônico.
- [ ] GET consulta estado sem disparar pesquisa.
- [ ] Leitura do corpo interrompe o stream ao exceder 16 KiB.
- [ ] Tokens, UID e dados privados são validados no servidor; nenhum segredo vai ao cliente.
- [ ] Reserva, lock por exercício e limites diário/mensal são atômicos e concorrentes.
- [ ] Repetição de chave não inicia segunda chamada nem cria outra versão.
- [ ] Reserva expirada antes do despacho é recuperável sem consumo; lease de execução expirado vira `indeterminate` sem retry automático.
- [ ] Sucesso persiste a versão e documentos-filhos, conclui request e move latestVersionId atomicamente.
- [ ] Mudança do exercício durante pesquisa é detectada antes de concluir.
- [ ] Falhas conhecidas e resultados indeterminados são distinguíveis e observáveis.
- [ ] Versões e filhos são imutáveis; decisões são append-only e sua precedência é testada.
- [ ] A projeção de revisão corresponde aos eventos e reinicia pendente em nova versão.
- [ ] A leitura do dossiê mais recente é privada e limitada ao proprietário; filhos de versão são apresentados com suas fontes e referências.
- [ ] Cada decisão humana cria evento append-only com sequência crescente e atualiza `itemStates`/contadores na mesma transação; a Security Rule recusa projeções sem evento correspondente.
- [ ] Alterar a decisão vigente de um item substitui somente seu estado projetado e preserva todos os eventos anteriores.
- [ ] O Validation Agent recebe somente claims/fontes da versão e não recebe ferramenta de busca/navegação nativa.
- [ ] `fetch_dossier_source` só consulta URLs HTTPS exatas do dossiê; redirects fora da allowlist, IPs privados/reservados e respostas fora do orçamento são recusados.
- [ ] Consultas repetidas para a mesma versão/`contentHash`/modelo/prompt reutilizam o mesmo run e não disparam uma segunda chamada.
- [ ] Run e parecer são vinculados por transação; o parecer é create-only e não altera a projeção de revisão humana.
- [ ] Edição humana cria versão `human-edit` vinculada à versão-pai atual, com novas identidades para afirmações/mídias e fontes preservadas.
- [ ] Manifestos de linhagem da versão correspondem aos IDs de afirmações/mídias e à lista de fontes vinculadas aos documentos-filhos.
- [ ] Nova versão mantém autor e afirmação editada, não herda decisões/pareceres, reinicia os itens pendentes e preserva a sequência histórica de decisões.
- [ ] Publicação de edição é atômica, rejeita versão obsoleta/pesquisa ativa e é protegida por Security Rules create-only.
- [ ] Security Rules substituem o wildcard amplo sem quebrar exercícios, fichas, ocorrências, ponteiro ativo, catálogo e planos públicos.
- [ ] Testes do Emulator cobrem proprietário, outros UIDs, anônimo, caminhos desconhecidos, imutabilidade, limites e escritas concorrentes.
- [ ] Limites de caracteres e bytes são testados com serialização UTF-8.
- [ ] `npm run lint`, `npm run typecheck`, `npm run test:domain`, `npm run test:firestore`, `npm run build` e `git diff --check` passam conforme aplicável.

## 7. Pendências deliberadamente fora desta fatia

- Política de retenção/exclusão do enriquecimento quando o exercício for removido. Não fazer cascata, orphan retention ou bloqueio de exclusão sem decisão específica.
- Interface para exibir o parecer textual do Validation Agent por afirmação, separada da decisão humana. O parecer persistido ainda não aparece no painel.

- Consulta visual do histórico de versões e da trilha completa de decisões; os eventos já ficam persistidos e imutáveis, mas esta tela mostra a versão mais recente e seu estado atual.
- Persistência de binários, Vercel Blob ou Firebase Storage.
- Harmonização do modelo do exercício para nome original e nome pt-BR.
- Homologação visual manual e ativação de produção.
- Configuração de credenciais privadas Firebase Admin, variáveis Vercel, implantação das Security Rules ou alteração remota de serviço exige autorização operacional específica.

## 8. Referências técnicas

- [Firestore REST API — autenticação e autorização](https://firebase.google.com/docs/firestore/use-rest-api#authentication_and_authorization).
- [Firestore REST API — método documents:commit](https://firebase.google.com/docs/firestore/reference/rest/v1/projects.databases.documents/commit).
- [Firestore — transações e gravações em lote](https://firebase.google.com/docs/firestore/manage-data/transactions).
- [Firestore — cotas e limites](https://firebase.google.com/docs/firestore/quotas#limits).
- [OpenRouter — pesquisa web e uso](https://openrouter.ai/docs/api_reference/responses/web-search).
- [OpenRouter — preços e uso da busca](https://github.com/OpenRouterTeam/docs/blob/main/guides/features/server-tools/web-search.mdx).
