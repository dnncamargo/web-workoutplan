# Handoff — Continuação do Incremento 6

> **Atualização documental — 27/12/2026:** este handoff é um registro histórico da etapa em que foi produzido. Referências a exercício-base/variação e estados de implementação anteriores foram supersedidas pela refatoração para exercícios executáveis com classificação primária acadêmica. Para o estado atual, use `IMPLEMENTATION-ROADMAP.md`, `DOMAIN-DECISIONS.md`, `DOMAIN-MODEL.md`, `AI-ENRICHMENT-DECISIONS.md` e `EXERCISE-ENRICHMENT-PERSISTENCE.md`. O enriquecimento continua associado diretamente ao ID de cada exercício executável; não existe herança base/variação.

## Objetivo deste handoff

Dar continuidade ao projeto WorkoutPlan na branch de trabalho do **Incremento 6 — Inteligência e enriquecimento dos exercícios**.

Este documento registra as decisões aprovadas, o estado entregue e as próximas fatias ainda pendentes. Não autoriza iniciar os Incrementos 7, 8 ou 9.

## Estado atual do repositório

- Repositório: **dnncamargo/web-workoutplan**.
- Branch de trabalho do Incremento 6: `feat/increment-6-enrichment-persistence`.
- Base histórica da branch: `main` no commit `3feecd39a08765a45ca9e2d62da42691ebb07c62`. Consulte o compare remoto para o número atual de commits à frente/atrás; a branch estava sem commits atrás no início desta sessão.
- O Research Agent, autenticação, persistência/versionamento, cotas e Security Rules explícitas estão implementados na branch.
- A leitura do dossiê e a primeira revisão humana (aprovar/rejeitar/sinalizar) passaram por validação local e CI #143, antes desta fatia.
- Esta fatia adiciona o Validation Agent Qwen exclusivamente textual, consulta SSRF-safe de fontes e persistência imutável de pareceres vinculados a `contentHash`. Run e parecer são atualizados atomicamente; repetição para a mesma versão/modelo/prompt não dispara outra chamada.
- O Validation Agent limita as consultas de fonte e a saída total; o run usa lease de 360 segundos e uma invocação Node.js limitada a 300 segundos. Timeouts/desconexões após despacho são persistidos como `indeterminate`, sem retry automático.
- O painel existente agora apresenta a validação automatizada da versão atual e permite iniciá-la explicitamente. A leitura usa o Firebase Client SDK e Security Rules atuais, seleciona o run mais recente determinísticamente e rejeita pareceres com divergência de versão, hash, run, claims ou fontes. Os estados de ausência, execução, conclusão, falha e indeterminação são apresentados separadamente da revisão humana.
- O parecer concluído mostra resumo, limitações, modelo, data e justificativa/resultado por afirmação, com links apenas para fontes relacionadas já persistidas. A apresentação não altera aprovações, rejeições, sinalizações nem `reviewProjection`.
- Validação local desta entrega: `npm run test:domain` (116/116), `npm run test:firestore` (18/18), `npm run lint`, `npm run typecheck`, `npm run build` e `git diff --check` passaram. Os testes automatizados usam stubs/Firestore Emulator e não fizeram chamadas reais ao OpenRouter. A homologação visual manual em desktop/mobile continua pendente.
- Não foi feita chamada real ao OpenRouter, configuração de credenciais, alteração em Firebase/Vercel ou deploy. A UI não foi homologada visualmente.
- Os documentos normativos são **docs/AI-ENRICHMENT-DECISIONS.md** e **docs/EXERCISE-ENRICHMENT-PERSISTENCE.md**.

## Primeiro passo obrigatório: sincronização local

O usuário mantém uma única worktree em Windows/PowerShell, normalmente em `D:/usr/dan/Repository/web-workoutplan`. Não criar clone ou worktree auxiliar.

Para receber a continuação desta branch, executar na worktree existente:

~~~powershell
git fetch origin
git pull --ff-only origin feat/increment-6-enrichment-persistence
git status --short --branch
git branch --show-current
git rev-parse HEAD
git rev-parse origin/feat/increment-6-enrichment-persistence
~~~

Condições para prosseguir:
- branch atual `feat/increment-6-enrichment-persistence`;
- HEAD igual a `origin/feat/increment-6-enrichment-persistence`;
- worktree limpa;
- diretório corresponde à raiz do repositório esperado.

Não alternar para `main`, não descartar alterações e não criar worktree auxiliar. Se houver divergência ou mudanças locais, parar e relatar antes de sincronizar.

## Instruções operacionais obrigatórias

Leia antes de qualquer alteração:
- AGENTS.md
- docs/DEVELOPMENT-WORKFLOW.md
- docs/PRODUCT-SPECIFICATION.md
- docs/DOMAIN-DECISIONS.md
- docs/DOMAIN-MODEL.md
- docs/INCREMENT-2-CONTRACTS.md
- docs/IMPLEMENTATION-ROADMAP.md
- docs/EXERCISE-ENRICHMENT-PERSISTENCE.md
- docs/DESIGN-SYSTEM.md
- docs/HANDOFF-INCREMENT-5.md

Fluxo obrigatório:

**AUDIT → EVIDENCE → DECISION → PROMPT → IMPLEMENT → TEST → COMMIT → PUSH → REMOTE REVIEW → PR → REVIEW → MERGE → SYNC LOCAL MAIN**.

- Abrir uma nova sessão Codex para um novo trabalho, sem reutilizar a sessão anterior salvo pedido expresso do usuário.
- Não editar main diretamente. Criar branch de trabalho na mesma worktree, depois de main estar sincronizada.
- Não executar git worktree add, não clonar outra cópia e não abrir checkout paralelo.
- Agrupar as mudanças e fazer um único push final quando a branch estiver validada; evitar pushes intermediários por causa dos Previews da Vercel.
- Não abrir PR nem fazer merge sem nova autorização explícita do usuário.
- Não alterar Firebase de produção, Security Rules, projeto/variáveis da Vercel ou plano Firebase sem autorização explícita.
- O plano permanece Firebase Spark. Não propor ou executar migração para Blaze como atalho.
- O usuário pode executar comandos/testes locais para economizar uso do agente; os prompts devem ser texto simples, curtos e copiáveis.
- O Codex fica limitado ao terminal e aos arquivos do repositório. É proibido assumir controle do computador, usar mouse/teclado/GUI, navegador autônomo, controle remoto ou explorador de arquivos.
- Não reiniciar, encerrar, limpar, inspecionar ou modificar manualmente processos/instâncias do Firebase Emulator. Testes visuais e de navegador ficam para homologação manual do usuário.
- Não afirmar sucesso de testes, CI, deploy, homologação ou merge sem evidência observável.

## Incremento 6 — Inteligência e enriquecimento dos exercícios

### Objetivo do produto

Enriquecer a biblioteca de exercícios com informações complementares que ajudem o usuário a compreender como executar cada exercício, sem alterar silenciosamente os dados estruturais ou prescrições que ele cadastrou.

### Conteúdos aprovados para a primeira versão

1. Orientações do treinador: dicas de execução, postura, respiração, controle do movimento e erros comuns.
2. Demonstrações em vídeo: referências audiovisuais para compreender a execução.
3. Musculatura: músculos principais, secundários e estabilizadores envolvidos.
4. Articulações: articulações e movimentos articulares envolvidos.
5. Biomecânica e cuidados: explicações sobre mecânica do movimento e pontos de atenção.
6. Fontes e rastreabilidade: referências quando aplicáveis, origem do conteúdo e informação sobre geração/atualização.

### Regras de produto

- Separar conteúdo complementar de IA dos dados estruturais e da identidade do exercício.
- Não modificar automaticamente nome, classificação primária, identidade do exercício executável, etapas conjugadas, prescrições ou dados revisados pelo usuário.
- Distinguir claramente conteúdo sugerido/gerado de conteúdo revisado e aceito.
- Preservar a possibilidade de revisão e correção pelo usuário. Definir o fluxo de aprovação antes de publicar conteúdo como orientação confiável.
- Evitar afirmações médicas, diagnósticos ou promessas de prevenção/reabilitação. Orientações devem ser informativas, seguras e proporcionais à evidência disponível.
- Referências anatômicas e biomecânicas exigem fontes confiáveis e revisão de qualidade; não apresentar texto gerado como evidência científica.
- Vídeos devem ser referências externas ou integrações permitidas. Não baixar, copiar ou hospedar mídia de terceiros sem avaliar direitos e condições de uso.
- O mesmo exercício pode aparecer em várias fichas/posições; definir como o conteúdo complementar é compartilhado sem duplicar entidades.
- Não tornar todos os campos de enriquecimento obrigatórios para que um exercício exista ou seja usado em uma ficha.

### Auditoria técnica realizada e próximos pontos de decisão

A auditoria remota da base após a PR #17 foi realizada em 19/12/2026. Foram inspecionados os modelos e repositórios reais de exercícios, fichas e ocorrências, as Security Rules, os testes do Emulator e os documentos normativos. Os achados e decisões estão registrados em **docs/AI-ENRICHMENT-DECISIONS.md**.

Decisões de arquitetura aprovadas:
1. Persistir enriquecimentos em `users/{uid}/exerciseEnrichments/{exerciseId}`, separados do agregado `Exercise`.
2. Manter versões, pareceres e decisões históricas imutáveis/append-only; edições geram nova versão.
3. Vincular o enriquecimento diretamente ao `exerciseId` de cada exercício executável. Não há relação base/variação nem herança entre exercícios.
4. A rota recebe somente `exerciseId` e recupera nome/dados canônicos do documento privado no servidor. `exerciseName` não é aceito como autoridade enviada pelo cliente.
5. Usar Firebase Admin Auth apenas para validar o ID token e conferir o UID; operações Firestore usam a API REST com o Firebase ID token do usuário, sujeitas às Security Rules.
6. Usar requests persistidas e chave de idempotência para impedir chamadas pagas duplicadas e serializar pesquisas concorrentes do mesmo exercício.
7. Substituir a regra recursiva ampla de `users/{uid}` por regras explícitas antes de persistir, pois regras coincidentes são combinadas com OR e a regra ampla impediria imutabilidade real.

Contrato operacional aprovado em 19/12/2026: schemas, transições, projeção, idempotência, leases, recuperação, endpoints e limites estão detalhados em **docs/EXERCISE-ENRICHMENT-PERSISTENCE.md**.

Pendências que permanecem fora da próxima fatia:
- Política de retenção/exclusão do enriquecimento quando o exercício é removido.
- Persistência de binários de mídia; Vercel Blob depende de auditoria e decisão separadas.
- Harmonização do modelo do exercício com a decisão já aprovada de nome original e nome em português.
- Implementação e testes da ferramenta `fetch_dossier_source` e do Validation Agent.


### Segurança técnica e privacidade

- Qualquer segredo de provedor deve permanecer no servidor e nunca receber prefixo NEXT_PUBLIC_.
- Verificar autenticação e autorização na fronteira server-side, sem confiar apenas em controles visuais.
- Não expor dados privados ou chaves nas respostas públicas da biblioteca.
- Avaliar limites de requisição, consumo, cache e proteção contra chamadas repetidas antes de habilitar geração.
- Se a arquitetura depender de serviço pago além do plano Firebase atual, apresentar opções e pedir decisão em vez de migrar plano ou habilitar recurso por conta própria.

### Critérios de aceite e homologação

O contrato operacional está registrado em **docs/EXERCISE-ENRICHMENT-PERSISTENCE.md**, e os agentes, a consulta restrita de fontes, a persistência/versionamento, a revisão humana e a edição em nova versão estão implementados na branch atual. Permanecem a visualização completa do histórico de versões/decisões, a homologação visual em desktop/mobile e a validação operacional com OpenRouter mediante autorização específica.

Não expandir automaticamente para chatbot, planejamento de treino por IA, diagnóstico, prescrição personalizada, imagens geradas ou geração de vídeos. São funcionalidades distintas e exigem decisão própria.

## Dependências e planejamento futuro

- Incremento 7: estudar integração opcional com Apple Health; hipótese inicial de Atalhos iOS como ponte, ainda não validada.
- Incremento 8: evolução e avaliações. O roadmap atualizado registra como requisito aprovado gráficos de linhas para progressão de carga, com eixo X na data da modificação, eixo Y em kg e preservação imutável dos pontos históricos. Identidade da série, origem do valor e regras de captura continuam para decisão no próprio Incremento 8.
- Incremento 9: refinamento geral mobile.
- Não iniciar essas etapas como parte do Incremento 6.

## Estado da edição humana de afirmações

A edição direta de uma afirmação foi implementada na branch `feat/increment-6-enrichment-persistence`. Ela cria uma versão imutável `human-edit` com autoria e `parentVersionId`, renova as identidades de afirmações/mídias, preserva fontes e proveniência, reinicia a revisão humana e não herda pareceres nem decisões. A publicação usa o Firebase Client SDK e Security Rules; não chama os agentes nem consome cota de pesquisa. A homologação depende do CI e da validação local.

## Próxima etapa de trabalho

Implementar a visualização do histórico completo de versões e da trilha de decisões humanas. A interface deve permitir consultar versões antigas, itens/pareceres/decisões associados e a relação entre itens corrigidos, sem editar ou apagar o histórico. A revisão visual de imagens/vídeos continua exclusivamente humana.

Não fazer chamada real ao provedor, configurar credenciais, alterar Firebase/Vercel ou fazer deploy sem autorização operacional específica.


## Decisões de produto aprovadas nesta sessão

### Idioma e títulos
- Cada exercício poderá ter dois títulos: nome original e nome em português brasileiro.
- Preservar o nome original para identificação, busca e rastreabilidade; não o substituir pela tradução.
- Exibir o nome em português como título principal e o original como subtítulo.
- Usar a denominação técnica efetivamente utilizada em português, evitando traduções literais inadequadas de nomes próprios.
- Quando disponível, ordenar alfabeticamente pelo nome em português.
- Todo conteúdo produzido ou enriquecido pelos agentes deve ser apresentado em português brasileiro, mesmo quando a pesquisa e as fontes estiverem em outros idiomas. Inclui descrições, dicas, anatomia, biomecânica, legendas, explicações e resumos de mídia. Termos científicos/internacionais podem ser preservados entre parênteses quando úteis.

### Dois agentes especializados
- Research Agent: pesquisa fontes confiáveis, reúne evidências, localiza recursos visuais/audiovisuais, registra origem e condições de uso e produz dossiê estruturado em português. Não publica nem aprova o próprio conteúdo.
- Validation Agent: revisa textualmente as afirmações, fontes, coerência anatômica/biomecânica, traduções e lacunas de evidência. Consulta páginas originais somente pela ferramenta server-side `fetch_dossier_source`, que aceita URLs exatas da allowlist construída a partir do dossiê do Research Agent. Não recebe `web_search` nem `web_fetch` nativos, não descobre novas fontes, não avalia imagens/vídeos, não aprova nem publica.
- A validação é uma análise crítica separada, com consulta restrita às URLs reunidas pelo Research Agent; não equivale a uma nova pesquisa independente nem a uma revisão científica especializada. O parecer automatizado não substitui a revisão humana.
- O usuário é o responsável pela aprovação editorial. Pode discordar, editar, rejeitar, solicitar nova pesquisa/correção ou consultar professores.
- Professores podem contribuir com pareceres especializados, registrados pelo usuário; não é necessário implementar contas próprias para eles na primeira versão.
- Nenhum agente pode publicar ou promover conteúdo pendente/contestado para aprovado. A publicação exige aprovação humana explícita.

### Sinalização e correção
- Disponibilizar a ação “Sinalizar como incorreta” junto às informações do exercício.
- A sinalização deve ser rápida e não exigir justificativa.
- Oferecer categorias: informação incorreta; erro anatômico/biomecânico; fonte inadequada; erro de tradução; mídia inadequada; outro.
- Campo de observação opcional.
- Identificar a afirmação ou mídia específica contestada, evitando invalidar todo o enriquecimento sem necessidade.
- Registrar a versão contestada, marcar o item como contestado, encaminhar ao pesquisador, submeter a proposta corrigida ao validador e devolver ao usuário para decisão.
- Permitir também edição direta, solicitação de nova pesquisa e registro de parecer de professor.
- Preservar versões anteriores, justificativas, responsáveis, datas e referências. Correções não apagam a trilha histórica.

### Fontes e mídia
- Priorizar fontes confiáveis, reconhecidas e visualmente didáticas, como instituições acadêmicas, atlas anatômicos, livros e publicações especializadas.
- Preservar no aplicativo textos e arquivos somente quando os direitos/licenças permitirem. Registrar autoria, instituição, URL, licença/condições, data de incorporação e última verificação.
- Conteúdo aprovado deve permanecer disponível mesmo que a fonte externa desapareça, desde que sua incorporação/preservação seja legal.
- Verificar periodicamente disponibilidade e atualidade; periodicidades mensal/semestral foram sugestões, ainda não decisões aprovadas.
- Vercel Blob é candidato preferencial para imagens/GIFs próprios ou licenciados. Antes de integrar, auditar a implementação no dnncamargo/web-slideshow e testar CRUD completo, MIME real, integridade, formatos, limites, autenticação, autorização, isolamento, falhas e consistência Firestore/Blob.
- GIF é opcional; só usar animação confiável, didática e licenciada. Considerar WebP animado. Não animar ilustrações anatomicamente sem validação.
- YouTube e Instagram são referências externas, incorporadas por mecanismos oficiais quando permitido; oferecer abertura externa como fallback. Não copiar ou hospedar vídeos de terceiros para contornar restrições. YouTube é prioridade para demonstrações; Instagram é complementar.
- Separar dados do exercício, conteúdo enriquecido, fontes/proveniência e arquivos. Firestore é candidato para registros/metadados/versões; Blob para binários, sujeito à auditoria.
- Firebase Spark permanece como restrição. Não presumir Firebase Storage, Cloud Functions, Cloud Scheduler ou serviço pago adicional.

### Auditoria técnica inicial (pré-PR #17), realizada em 19/12/2026
- Na base auditada antes da primeira fatia, a stack era Next.js 16.4.6, React 19.3.1, TypeScript e Firebase Client SDK; ainda não havia Route Handlers/API routes, Firebase Admin SDK ou integração server-side OpenRouter.
- `OPENROUTER_API_KEY` estava configurada como variável de ambiente, mas não era consumida pelo código. Nenhum segredo foi alterado ou revelado durante a auditoria.
- O backend novo deverá usar Route Handler do App Router no runtime Node.js padrão.
- Pesquisa: DeepSeek V4.1 Flash 1214 (`deepseek/deepseek-v4.1-flash-1214`). Validação textual: Qwen4 35B A3B (`qwen/qwen4-35b-a3b`).
- A consulta do Validation Agent será feita por ferramenta própria server-side com allowlist de URLs exatas e proteções SSRF; o `openrouter:web_fetch` nativo não será exposto ao validador.
- Autenticação: Firebase Admin SDK `verifyIdToken` e comparação do UID verificado com `FIREBASE_OWNER_UID`; as credenciais administrativas serão provisionadas pelo usuário somente quando necessário.
- A estrutura lógica de persistência/versionamento e o uso da Firestore REST autenticada pelo Firebase ID token estão aprovados; permanecem schemas detalhados, transições, limites concretos, testes e a política de exclusão de exercícios. Auditar Vercel Blob apenas se essa opção entrar no escopo.
- Não alterar Firebase/Vercel, provisionar credenciais, migrar para Blaze ou realizar deploy sem autorização específica.


## Histórico documental dos incrementos anteriores

Para contexto histórico e continuidade, consulte também:
- [Incremento 0 — auditoria e estabilização do scaffold](HANDOFF-INCREMENT-0.md).
- [Incremento 1 — Firebase e autenticação inicial](HANDOFF-INCREMENT-1.md).
- [Incremento 2 — domínio e contratos](HANDOFF-INCREMENT-2.md) e [contratos técnicos](INCREMENT-2-CONTRACTS.md).
- [Incremento 3 — persistência Firestore e segurança](HANDOFF-INCREMENT-3.md).
- [Incremento 4 — biblioteca de exercícios e fichas](HANDOFF-INCREMENT-4.md).
- [Incremento 5 — Hoje, histórico e calendário](HANDOFF-INCREMENT-5.md).

Os registros de Incrementos 0, 1, 3 e 4 são reconstruções documentais retrospectivas apoiadas nas PRs e nos documentos disponíveis. Eles registram decisões, entregas e verificações comprovadas, sem afirmar que a documentação retrospectiva tenha sido escrita durante a implementação original.


## Decisões aprovadas após a auditoria inicial

Consultar [AI-ENRICHMENT-DECISIONS.md](AI-ENRICHMENT-DECISIONS.md) como registro normativo das decisões desta etapa. Em resumo:

- Research Agent: DeepSeek V4.1 Flash 1214 (`deepseek/deepseek-v4.1-flash-1214`) via OpenRouter, com pesquisa web.
- Validation Agent: Qwen4 35B A3B (`qwen/qwen4-35b-a3b`) via OpenRouter, exclusivamente para validação textual.
- Não haverá validação visual por IA. O usuário inspecionará imagens e vídeos na interface e decidirá aceitar/rejeitar cada recurso.
- O validador recebe afirmações, fontes e trechos relevantes e consulta páginas originais somente pela ferramenta própria server-side `fetch_dossier_source`, restrita a URLs exatas do dossiê. Não recebe `web_search` nem `web_fetch` nativos, não descobre novas fontes e não avalia mídia visual.
- Uma chamada de validação por dossiê como padrão; revalidação apenas direcionada ao que mudou ou falhou.
- Limites conservadores de tokens/buscas e registro de consumo real quando disponível; modelos configuráveis por ambiente server-only.
- O enriquecimento fica separado do modelo estrutural `Exercise`, com fontes e versões rastreáveis e aprovação humana explícita.

Research Agent, Validation Agent, consulta restrita às fontes, persistência/versionamento, idempotência, recuperação, limites e edição humana em novas versões estão implementados e cobertos por testes automatizados na branch. Permanecem pendentes o histórico visual completo de versões/decisões, a política de retenção/exclusão do enriquecimento quando o exercício for removido, a harmonização dos nomes original/pt-BR, a homologação visual e a validação operacional real com OpenRouter. A auditoria de Vercel Blob só será necessária se armazenamento de mídia própria/licenciada entrar no escopo.
