# Roteiro de implementação — WorkoutPlan

Este roteiro organiza o trabalho conforme as decisões aprovadas em `DOMAIN-DECISIONS.md`. Não transforme recomendações ou premissas antigas em requisitos. A ordem futura pode ser reavaliada, mas mudanças de escopo dependem de decisão de produto.

Os incrementos 0 a 5 representam a fundação e o fluxo principal do produto. O Incremento 6 está em andamento: pesquisa, persistência/versionamento, validação textual, revisão humana, apresentação do parecer e edição humana em nova versão foram implementados na branch de trabalho. Permanecem o histórico visual completo de versões/decisões e a homologação final. Os incrementos 7 a 9 permanecem como direções futuras, com escopos e critérios próprios a detalhar.

## Estado da base

- Scaffold Next.js, TypeScript, React e CSS Modules; Firebase Authentication com Google.
- Firebase Firestore client SDK, repositórios, Security Rules e testes do Emulator implementados no Incremento 3.
- Modelos de domínio e validadores de exercícios, fichas, snapshots e ocorrências implementados em `src/features/*/domain/model.ts`.
- Biblioteca pessoal de exercícios, consulta ao catálogo público, CRUD de fichas, circuitos e prescrições implementados no Incremento 4.
- O fluxo Hoje, execução, histórico e calendário do Incremento 5 está implementado e integrado; a homologação manual permanece pendente.
- O Incremento 6 inclui Research Agent e Validation Agent server-side, consulta de fontes com allowlist/SSRF, persistência imutável de versões/pareceres/decisões, revisão humana inicial, painel do parecer automatizado e edição humana de afirmações em novas versões na branch de trabalho.
- O contrato de persistência/versionamento está implementado e documentado em `EXERCISE-ENRICHMENT-PERSISTENCE.md`; o histórico visual de versões/decisões e a homologação final continuam pendentes.
- O produto permanece no Firebase Spark. Firebase Storage e Cloud Functions/Cloud Scheduler não fazem parte da arquitetura aprovada até aqui; qualquer necessidade futura depende de decisão específica.
- A configuração e a implantação das Security Rules em produção permanecem uma etapa operacional separada, sujeita a revisão e autorização explícita.

## Incrementos concluídos

### Incremento 0 — Auditoria e estabilização do scaffold

Concluído. Estabilizou a configuração local e as verificações do projeto.

### Incremento 1 — Firebase e autenticação inicial

Concluído. Login Google, persistência local da sessão, recuperação da autenticação e configuração inicial do Firebase estão versionados. As regras de produção permanecem default-deny até revisão e implantação manual autorizada.

### Incremento 2 — Fundação do domínio e contratos de dados

Concluído e integrado. Os contratos aprovados estão implementados em:

- `src/features/exercises/domain/model.ts`
- `src/features/workouts/domain/model.ts`
- `src/features/occurrences/domain/model.ts`

Os testes de domínio verificam validação estrita, classificação primária, anatomia, prescrições, projeção pública, snapshots, datas civis e transições de ocorrência. A implementação foi integrada pela [PR #7](https://github.com/dnncamargo/web-workoutplan/pull/7).

### Incremento 3 — Persistência Firestore e segurança

Concluído e integrado pela [PR #8](https://github.com/dnncamargo/web-workoutplan/pull/8).

- Inicialização reutilizável do Firestore no cliente, com opção local para conexão ao Emulator.
- Repositório privado de exercícios, com validação da coleção e proteção de referências usadas por fichas.
- Repositório de fichas com revisão pública normalizada e publicação por troca atômica do ponteiro da raiz.
- Repositório de ocorrências com snapshot, marcações, conclusão manual, reconciliação automática e histórico.
- Documento `users/{uid}/activeWorkout/current` como ponto único de serialização transacional da ocorrência ativa.
- Security Rules com allowlists de campos e tipos, catálogo do sistema somente leitura e documentos pessoais protegidos por UID.
- Testes do Emulator para autorização, persistência, projeção, transições, idempotência e seleção concorrente.

A implantação das regras e a configuração do proprietário em produção não são consideradas concluídas por esta etapa.

### Incremento 4 — Biblioteca de exercícios e fichas

Concluído e integrado pela [PR #9](https://github.com/dnncamargo/web-workoutplan/pull/9), no commit `8c1c09f7e80d8ec59b283c8e229f996e27225f06`.

**Biblioteca de exercícios:**

- Busca e consulta ao catálogo público.
- CRUD dos exercícios pessoais.
- Classificação primária acadêmica por grupo muscular ou músculo individual; musculatura complementar permanece separada.
- Definição de exercícios conjugados com etapas ordenadas.
- Proteção contra exclusão ou alteração estrutural que invalide referências usadas por fichas.

**Fichas de treinamento:**

- Consulta pública de fichas e identificação das fichas próprias.
- Criação, edição e exclusão das próprias fichas.
- Organização em circuitos e ordenação de exercícios.
- Prescrições simples e por etapa de exercício conjugado.
- Carga fixa, drop-set, repetições, duração e execução até a falha.

A PR teve CI aprovado, incluindo testes de domínio, testes do Firestore Emulator, lint, typecheck e build. O Incremento 4 está integrado; uma rodada ampla de refinamento da experiência mobile permanece adiada para uma etapa posterior.

## Incremento 5 — Hoje, execução, histórico e calendário (concluído e integrado)

Concluído e integrado à `main`. O CI do commit final da branch terminou com sucesso. A homologação manual no navegador/Emulator permanece pendente e está documentada em `HANDOFF-INCREMENT-5.md`; o merge não substitui essa validação.

Implementar a experiência mobile-first do fluxo cotidiano de treino, reutilizando os contratos e repositórios existentes.

- **Hoje sem treino ativo:** apresentar as fichas disponíveis e permitir selecionar uma ficha para iniciar.
- **Substituição:** solicitar confirmação antes de trocar uma ocorrência ativa por outra.
- **Treino ativo:** exibir os circuitos e exercícios da ficha selecionada, com navegação adequada ao celular.
- **Marcação:** permitir marcar cada posição de exercício como realizada ou parcialmente realizada. Em exercícios conjugados, a marcação continua sendo única para o exercício completo.
- **Conclusão manual:** permitir finalizar o treino independentemente das marcações individuais.
- **Conclusão automática:** reconciliar a ocorrência quando a aplicação for retomada após a mudança da data civil, preservando as regras de data já aprovadas.
- **Histórico:** consultar ocorrências concluídas e seus snapshots, preservando a versão da ficha utilizada em cada treino.
- **Calendário:** consultar o histórico por data, usando a data da atividade (`selectedOn`). O calendário é para consulta, não para agendamento futuro.

Preservar os contratos de ocorrência e os limites de registro aprovados. Não adicionar registro individual de séries, repetições ou alterações de carga, cronômetro obrigatório, automação de circuitos ou marcações independentes para etapas de conjugados.

## Refatoração de classificação primária dos exercícios

A branch `feat/exercise-primary-classification` substitui o modelo ativo de exercício-base/variação por exercícios executáveis com classificação primária acadêmica. IDs existentes são preservados; não há migração automática nem alteração de dados de produção. Registros antigos podem continuar sendo lidos durante a correção manual.

**Etapa 2 — Consolidar o domínio:** contrato atual sem relação base/variação; cada novo salvamento exige classificação primária acadêmica. O campo permanece opcional no tipo de leitura apenas para acomodar registros antigos ainda não classificados. Novos snapshots capturam a classificação vigente no momento da seleção; snapshots históricos sem esse dado continuam legíveis.

**Etapa 3 — Consolidar as listagens:** concluída. Exercícios são agrupados alfabeticamente pela classificação e ordenados pelo nome dentro do grupo; fichas são ordenadas pelo nome. A ordem dos circuitos e dos exercícios dentro de cada ficha permanece personalizada.

**Etapa 4 — Revisar persistência e compatibilidade:** novos salvamentos privados rejeitam `relationship` e exigem classificação; Security Rules não permitem esses campos legados nem nas posições públicas. A leitura de documentos/snapshots antigos continua compatível, sem os regravar automaticamente.

**Etapa 5 — Revisar interface e documentação:** formulário e apresentações não expõem base/variação; o seletor de exercícios usa os grupos da classificação. Contratos, especificação, decisões e este roadmap registram o comportamento atual.

**Etapa 6 — Validação final:** CI integral, auditoria do diff e homologação visual. O CI deve ser confirmado no commit final; a validação visual manual em celular/desktop permanece uma verificação separada. Não alterar IDs, documentos de produção ou a ordem personalizada das fichas.

## Incremento em andamento e planejamento futuro

O Incremento 6 está em andamento. Os Incrementos 7 a 9 registram objetivos considerados para evolução do produto; não são especificações fechadas nem autorização para ampliar o escopo dos incrementos 0 a 5. Cada etapa futura deverá ter seu próprio levantamento, decisões de produto, critérios de aceitação e avaliação técnica.

### Incremento 6 — Inteligência e enriquecimento dos exercícios (em andamento)

Enriquecer a biblioteca com informações complementares produzidas ou selecionadas com auxílio de IA, associadas a cada exercício, sem alterar silenciosamente sua identidade ou suas prescrições.

**Conteúdos aprovados para a primeira versão:**
- Orientações de execução: postura, respiração, controle do movimento e erros comuns.
- Musculatura principal, secundária e estabilizadora; articulações e movimentos articulares.
- Biomecânica e pontos de atenção, sempre com fontes e limitações explícitas.
- Referências externas de imagens e vídeos para inspeção humana, sem cópia de mídia de terceiros.
- Fontes, trechos, proveniência, modelo, uso reportado e histórico de versões/revisão.

**Implementado na branch de trabalho:**
- Research Agent DeepSeek via OpenRouter, com busca limitada e saída estruturada em pt-BR.
- Autenticação server-side Firebase Admin Auth; o Admin SDK é usado somente para verificar o token.
- Persistência privada via Firestore REST autenticada pelo ID token do proprietário: reservas, idempotência, leases, recuperação, cotas de 3/dia e 30/mês, versionamento e publicação atômica.
- Security Rules explícitas no lugar do wildcard amplo para `users/{uid}`; requests/root com transições limitadas e versões/filhos/decisões create-only.
- Revisão humana inicial por afirmação e mídia, com decisões append-only e projeção transacional.
- Validation Agent Qwen4 via OpenRouter, exclusivamente textual, sem ferramentas nativas de busca/navegação; a consulta a fontes usa `fetch_dossier_source` com allowlist exata e proteções SSRF.
- Pareceres imutáveis vinculados ao `contentHash`, com execução idempotente por versão/modelo/prompt; run e parecer são gravados atomicamente.
- Painel apresenta o parecer automatizado por afirmação e o mantém separado da revisão humana; a validação não altera decisões editoriais.
- Edição humana de afirmação cria uma nova versão `human-edit`, com autoria, parentVersionId, novas identidades/manifestos de linhagem para claims/mídias, fontes preservadas, revisão reiniciada e rejeição de versão obsoleta ou pesquisa ativa.

**Verificações:** as fatias anteriores do Validation Agent e do painel de parecer passaram no CI. A edição humana está nesta branch; o CI e a validação local desta entrega devem ser conferidos antes de PR/merge. Os testes automatizados não fazem chamadas reais ao OpenRouter.

**Pendências do Incremento 6:**
- Apresentar o histórico visual completo de versões e decisões humanas, sem alterar registros históricos.
- Homologação visual manual em celular e desktop com a conta proprietária.
- Validar uma chamada real autenticada ao OpenRouter somente após autorização explícita e credenciais provisionadas; testes automatizados não fazem chamadas reais.
- Decidir política de retenção/exclusão do enriquecimento quando o exercício for removido.
- Harmonizar nome original e nome em português no modelo do exercício.
- Auditar Vercel Blob somente se armazenamento de arquivos próprios/licenciados entrar no escopo.

Firebase Spark permanece como restrição. Não introduzir Firebase Storage, Cloud Functions, Cloud Scheduler, serviços pagos adicionais ou deploy/configuração de produção sem decisão e autorização específicas.

### Incremento 7 — Integração opcional com Apple Health

Estudar uma forma opcional de receber ou importar informações do Apple Health autorizadas pelo usuário.

- A hipótese inicial é avaliar o aplicativo Atalhos (Shortcuts) do iOS como possível ponte para enviar informações ao WorkoutPlan.
- A solução inicialmente considerada não exige desenvolver um aplicativo nativo para iOS nem depender de Apple Watch.
- A viabilidade técnica, os tipos de dados suportados, permissões, fluxo de envio, sincronização, privacidade e tratamento de duplicidades precisam ser investigados antes de definir a implementação.
- Não assumir acesso direto ao HealthKit por uma aplicação web/PWA nem tratar o uso de Atalhos como solução já validada.

### Incremento 8 — Evolução e avaliações

Planejar consultas e visualizações sobre a evolução do treinamento e avaliações registradas pelo usuário.

**Requisito aprovado — evolução de carga:**

- A área **Evoluções** deverá apresentar gráficos de linhas para acompanhar a progressão da carga ao longo do tempo.
- O eixo X representa as datas em que a carga foi modificada; o eixo Y representa a carga registrada em quilogramas.
- Cada alteração de carga acompanhada deverá gerar um novo ponto histórico, preservando o valor e a data da modificação. Uma alteração posterior não pode sobrescrever nem apagar os registros anteriores.
- A data da modificação deverá ser consultável junto ao valor correspondente, inclusive em uma apresentação detalhada dos pontos do gráfico.
- O escopo é o histórico das modificações da carga prescrita/acompanhada. Isso não autoriza registro individual de séries executadas, repetições realizadas por série ou cargas efetivamente levantadas em cada sessão.

**Decisões ainda necessárias antes da implementação:**

- Definir a identidade da série acompanhada a partir do ID estável do exercício executável; não há mais identidade de exercício-base/variação.
- Definir se a progressão é compartilhada entre fichas que referenciam o mesmo exercício ou se há contexto adicional por ficha, sem duplicar o exercício nem alterar seu ID.
- Definir em quais operações a alteração será registrada, como a edição da carga na prescrição, e como serão tratados valores iniciais, remoções, ausência de carga e correções.
- Definir a persistência do histórico, ordenação temporal, fuso/data civil, importação retroativa e política de correção sem perda da trilha.
- Definir quais avaliações físicas serão registradas, sua periodicidade e como serão consultadas.
- Utilizar somente dados que o WorkoutPlan efetivamente armazena e que tenham significado definido. Evitar métricas que dependam de séries executadas ou outros dados não registrados.
- A relação com dados eventualmente importados do Apple Health deverá ser definida após a investigação do Incremento 7.

Este requisito de histórico de alterações de carga atualiza parcialmente o limite anterior que excluía o registro de mudanças de carga: passa a ser necessário preservar eventos de modificação para a evolução, sem introduzir registro por série ou de execução efetiva. Antes de implementar o Incremento 8, harmonizar os documentos de decisões, modelo e especificação de domínio com esta decisão.

### Incremento 9 — Refinamento geral da experiência mobile

Realizar uma avaliação ponta a ponta da experiência depois que os principais fluxos estiverem funcionais. A expectativa é de uso predominantemente em celular (aproximadamente 95%).

Pontos já identificados para orientar a avaliação:

- Preferir ações diretas e botões claros a dropdowns em listas que podem crescer.
- Preferir switches ou controles segmentados quando forem mais adequados que menus suspensos.
- Buscar composições compactas, inclusive em três colunas quando houver legibilidade.
- Reduzir rolagem vertical desnecessária e avaliar áreas de rolagem controlada.
- Ao editar um artefato, manter a área de edição visível ou ancorar a navegação nela.
- Revisar acessibilidade, hierarquia visual, estados vazios, mensagens, confirmações e consistência entre telas.

O refinamento deverá preservar a identidade visual e os contratos de domínio aprovados. Não deve introduzir funcionalidades novas apenas como consequência de ajustes visuais.

## Preparação operacional de produção — atividade separada

A conclusão dos incrementos funcionais não significa que a configuração de produção esteja pronta. Antes de considerar a operação em produção concluída, será necessário:

- Configurar `appConfig/owner` no projeto Firebase de produção.
- Revisar e aprovar explicitamente a implantação das Security Rules.
- Verificar autenticação, acesso privado e projeções públicas no ambiente de produção.
- Conferir o estado dos deployments e a configuração da Vercel.

Não executar essas ações sem autorização explícita. O plano Firebase permanece Spark; uma migração para Blaze não está autorizada.

## Critério de encerramento

Para cada incremento, executar as validações pertinentes ao escopo, revisar `git diff --check` e o diff completo, atualizar a documentação afetada e relatar claramente verificações, riscos e pendências. Publicação, PR e merge seguem `DEVELOPMENT-WORKFLOW.md` e `AGENTS.md`. A implantação de regras de produção é uma ação separada e exige aprovação explícita.


### Decisões de produto aprovadas para o Incremento 6

- Cada exercício poderá ter nome original e nome em português brasileiro. O original será preservado; o português será o título principal e base da ordenação alfabética quando disponível.
- Todo conteúdo produzido/enriquecido por IA será apresentado em português brasileiro, mesmo quando pesquisado em outros idiomas; termos técnicos originais podem acompanhar a tradução quando úteis.
- O fluxo de enriquecimento terá dois agentes: Research Agent (pesquisa e estrutura evidências) e Validation Agent (revisão crítica independente). Nenhum publica diretamente.
- O usuário mantém a autoridade de aprovação, podendo editar, rejeitar, solicitar correção/nova pesquisa ou consultar professores. Pareceres externos podem ser registrados sem contas próprias de professores na primeira versão.
- A interface terá “Sinalizar como incorreta”, sem justificativa obrigatória, categorias de problema e observação opcional. A contestação será vinculada ao item específico e passará por nova pesquisa, validação e decisão humana, com histórico preservado.
- Fontes, licenças, autoria, datas de verificação e proveniência devem ser rastreáveis. Preservar cópias somente quando permitido; indisponibilidade de fonte deve gerar busca de alternativa, sem substituição silenciosa.
- Vercel Blob é candidato para imagens/GIFs próprios ou licenciados, condicionado à auditoria do uso no repositório dnncamargo/web-slideshow e a testes CRUD, MIME real, integridade, segurança e consistência.
- GIFs são opcionais. YouTube e Instagram serão referências externas com incorporação oficial quando permitida e fallback para abertura na plataforma; não copiar vídeos de terceiros.
- Separar conteúdo, fontes/metadados e arquivos. Firestore e Vercel Blob são candidatos para essas responsabilidades, sujeitos à auditoria. Firebase Spark permanece como restrição; não presumir serviços pagos, Storage ou tarefas agendadas.
- As decisões de produto e arquitetura já aprovadas estão consolidadas em `AI-ENRICHMENT-DECISIONS.md`. A implementação de cada fatia ainda exige contratos detalhados, critérios de aceitação, revisão de segurança, limites concretos e validações antes de PR/merge.


## Índice de registros por incremento

Os registros históricos e handoffs específicos estão organizados por número:

| Incremento | Tema | Documento |
|---|---|---|
| 0 | Auditoria e estabilização do scaffold | [HANDOFF-INCREMENT-0.md](HANDOFF-INCREMENT-0.md) |
| 1 | Firebase e autenticação inicial; fundação de segurança preparatória | [HANDOFF-INCREMENT-1.md](HANDOFF-INCREMENT-1.md) |
| 2 | Domínio e contratos de dados | [HANDOFF-INCREMENT-2.md](HANDOFF-INCREMENT-2.md) e [INCREMENT-2-CONTRACTS.md](INCREMENT-2-CONTRACTS.md) |
| 3 | Persistência Firestore e segurança | [HANDOFF-INCREMENT-3.md](HANDOFF-INCREMENT-3.md) |
| 4 | Biblioteca de exercícios e fichas | [HANDOFF-INCREMENT-4.md](HANDOFF-INCREMENT-4.md) |
| 5 | Hoje, execução, histórico e calendário | [HANDOFF-INCREMENT-5.md](HANDOFF-INCREMENT-5.md) |
| 6 | Inteligência e enriquecimento dos exercícios | [HANDOFF-INCREMENT-6.md](HANDOFF-INCREMENT-6.md) e [AI-ENRICHMENT-DECISIONS.md](AI-ENRICHMENT-DECISIONS.md) |

Os documentos dos Incrementos 0, 1, 3 e 4 foram organizados como registros retrospectivos a partir das PRs integradas e dos documentos versionados. Quando o detalhe exato de um teste, cenário ou arquivo não estava documentado nas evidências disponíveis, o registro mantém essa limitação explícita em vez de presumir cobertura.


## Decisões aprovadas do Incremento 6

O escopo, os dois agentes, os modelos-padrão, a revisão visual humana, os limites de custo e as regras de versionamento estão consolidados em [AI-ENRICHMENT-DECISIONS.md](AI-ENRICHMENT-DECISIONS.md). Essas decisões não significam que a implementação esteja concluída. A auditoria técnica e os critérios de implementação continuam obrigatórios.
