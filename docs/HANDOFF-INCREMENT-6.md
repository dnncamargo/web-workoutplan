# Handoff — Continuação do Incremento 6

## Objetivo deste handoff

Dar continuidade ao projeto WorkoutPlan a partir da main sincronizada após a integração do Incremento 5. A próxima etapa funcional é o **Incremento 6 — Inteligência e enriquecimento dos exercícios**.

Este documento prepara a próxima sessão para começar pela auditoria e definição de escopo. Não autoriza implementar decisões técnicas ainda não aprovadas nem iniciar o Incremento 7, 8 ou 9.

## Estado do repositório

- Repositório: **dnncamargo/web-workoutplan**.
- Branch que entregou o Incremento 5: **feat/increment-5-today-workout-history**.
- Último commit de código/documentação antes desta atualização: **82b9adaee71ec57a5a6785da1b5d040f2fec8fcf**.
- Base main antes da integração: **8c1c09f7e80d8ec59b283c8e229f996e27225f06** (Incremento 4).
- CI do commit 82b9ada confirmado como concluído com sucesso.
- O Incremento 5 foi integrado junto com a atualização do roadmap e este handoff.
- A homologação manual do Incremento 5 continua pendente; consulte **docs/HANDOFF-INCREMENT-5.md**. Não afirmar que os cenários manuais foram validados.
- Verificar o estado efetivo de main, PR, merge commit e workflows no GitHub antes de iniciar. Este handoff não substitui a conferência do estado remoto.

## Primeiro passo obrigatório: sincronização local

O usuário mantém uma única worktree em Windows/PowerShell, normalmente em D:\usr\dan\Repository\web-workoutplan. Não criar clone ou worktree auxiliar.

Depois de confirmar no GitHub que a PR de integração do Incremento 5 foi mergeada, executar na worktree existente:

~~~powershell
git switch main
git fetch origin
git pull --ff-only origin main
git status --short --branch
git branch --show-current
git rev-parse HEAD
git rev-parse origin/main
~~~

Condições para prosseguir:
- branch atual main;
- HEAD igual a origin/main;
- worktree limpa;
- diretório corresponde à raiz do repositório esperado.

Se houver mudanças locais, divergência, branch inesperada ou qualquer estado que possa sobrescrever trabalho do usuário, parar e relatar. Não descartar alterações nem improvisar outra worktree.

## Instruções operacionais obrigatórias

Leia antes de qualquer alteração:
- AGENTS.md
- docs/DEVELOPMENT-WORKFLOW.md
- docs/PRODUCT-SPECIFICATION.md
- docs/DOMAIN-DECISIONS.md
- docs/DOMAIN-MODEL.md
- docs/INCREMENT-2-CONTRACTS.md
- docs/IMPLEMENTATION-ROADMAP.md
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

### Conteúdos candidatos já registrados no roadmap

1. Orientações do treinador: dicas de execução, postura, respiração, controle do movimento e erros comuns.
2. Demonstrações em vídeo: referências audiovisuais para compreender a execução.
3. Musculatura: músculos principais, secundários e estabilizadores envolvidos.
4. Articulações: articulações e movimentos articulares envolvidos.
5. Biomecânica e cuidados: explicações sobre mecânica do movimento e pontos de atenção.
6. Fontes e rastreabilidade: referências quando aplicáveis, origem do conteúdo e informação sobre geração/atualização.

### Regras de produto

- Separar conteúdo complementar de IA dos dados estruturais e da identidade do exercício.
- Não modificar automaticamente nome, exercício-base/variação, etapas conjugadas, prescrições ou dados revisados pelo usuário.
- Distinguir claramente conteúdo sugerido/gerado de conteúdo revisado e aceito.
- Preservar a possibilidade de revisão e correção pelo usuário. Definir o fluxo de aprovação antes de publicar conteúdo como orientação confiável.
- Evitar afirmações médicas, diagnósticos ou promessas de prevenção/reabilitação. Orientações devem ser informativas, seguras e proporcionais à evidência disponível.
- Referências anatômicas e biomecânicas exigem fontes confiáveis e revisão de qualidade; não apresentar texto gerado como evidência científica.
- Vídeos devem ser referências externas ou integrações permitidas. Não baixar, copiar ou hospedar mídia de terceiros sem avaliar direitos e condições de uso.
- O mesmo exercício pode aparecer em várias fichas/posições; definir como o conteúdo complementar é compartilhado sem duplicar entidades.
- Não tornar todos os campos de enriquecimento obrigatórios para que um exercício exista ou seja usado em uma ficha.

### Questões que exigem AUDIT / EVIDENCE / DECISION

Antes de propor arquitetura ou implementação:

1. Inspecionar a biblioteca e os modelos reais de exercício, variação, anatomia e biomecânica. Conferir src/features/exercises, os contratos, validações, repositórios e Security Rules existentes.
2. Localizar integrações de IA já presentes, dependências, rotas server-side, variáveis de ambiente e eventuais padrões de geração. Não assumir que uma integração citada em conversas ou documentos está ativa.
3. Identificar limites reais do Firebase Spark, da hospedagem e da arquitetura atual. Não introduzir Cloud Functions, tarefas agendadas, armazenamento de mídia ou serviços pagos sem decisão explícita.
4. Comparar opções de geração e recuperação de informação: geração textual, busca de fontes, catálogo curado e referências de vídeo. Explicitar custos, latência, confiabilidade, disponibilidade e riscos.
5. Decidir quais dados são armazenados, qual é a proveniência mínima, como registrar modelo/provedor/versão e quando o conteúdo fica desatualizado.
6. Definir se o usuário pode editar o texto gerado, aprovar/rejeitar campos individualmente e solicitar nova geração; preservar o histórico necessário para auditoria.
7. Definir comportamento quando não houver fonte confiável, quando fontes divergirem ou quando a geração falhar. Não inventar anatomia, músculos ou vídeos.
8. Definir critérios de aceitação e testes antes de editar código.

### Segurança técnica e privacidade

- Qualquer segredo de provedor deve permanecer no servidor e nunca receber prefixo NEXT_PUBLIC_.
- Verificar autenticação e autorização na fronteira server-side, sem confiar apenas em controles visuais.
- Não expor dados privados ou chaves nas respostas públicas da biblioteca.
- Avaliar limites de requisição, consumo, cache e proteção contra chamadas repetidas antes de habilitar geração.
- Se a arquitetura depender de serviço pago além do plano Firebase atual, apresentar opções e pedir decisão em vez de migrar plano ou habilitar recurso por conta própria.

### Critérios de aceite a definir no planejamento

O incremento só deve ser especificado depois de decidir:
- quais campos enriquecidos entram na primeira versão;
- como o usuário distingue conteúdo gerado, revisado e aceito;
- como são exibidas fontes e vídeos;
- como o conteúdo fica vinculado ao exercício-base ou à variação;
- como uma nova geração ou edição preserva rastreabilidade;
- como funcionam estados vazios, falhas e ausência de fonte;
- quais testes de domínio, integração, autorização e interface serão exigidos.

Não expandir automaticamente para chatbot, planejamento de treino por IA, diagnóstico, prescrição personalizada, imagens geradas ou geração de vídeos. São funcionalidades distintas e exigem decisão própria.

## Dependências e planejamento futuro

- Incremento 7: estudar integração opcional com Apple Health; hipótese inicial de Atalhos iOS como ponte, ainda não validada.
- Incremento 8: evolução e avaliações. O roadmap atualizado registra como requisito aprovado gráficos de linhas para progressão de carga, com eixo X na data da modificação, eixo Y em kg e preservação imutável dos pontos históricos. Identidade da série, origem do valor e regras de captura continuam para decisão no próprio Incremento 8.
- Incremento 9: refinamento geral mobile.
- Não iniciar essas etapas como parte do Incremento 6.

## Entrega esperada da próxima sessão

A auditoria inicial do Incremento 6 foi realizada em 19/12/2026 e as decisões técnicas já aprovadas estão consolidadas em `AI-ENRICHMENT-DECISIONS.md`. O próximo passo é definir a modalidade da primeira fatia de implementação (execução local pelo Codex ou implementação remota explicitamente delegada), confirmar novamente a base Git e então trabalhar somente em branch própria. A atualização documental não iniciou implementação de código nem alterou serviços externos.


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

### Auditoria e decisões técnicas registradas em 19/12/2026
- Stack confirmada: Next.js 16.4.6, React 19.3.1, TypeScript e Firebase Client SDK. Não havia Route Handlers/API routes, Firebase Admin SDK ou integração server-side OpenRouter no código auditado.
- `OPENROUTER_API_KEY` estava configurada como variável de ambiente, mas não era consumida pelo código. Nenhum segredo foi alterado ou revelado durante a auditoria.
- O backend novo deverá usar Route Handler do App Router no runtime Node.js padrão.
- Pesquisa: DeepSeek V4.1 Flash 1214 (`deepseek/deepseek-v4.1-flash-1214`). Validação textual: Qwen4 35B A3B (`qwen/qwen4-35b-a3b`).
- A consulta do Validation Agent será feita por ferramenta própria server-side com allowlist de URLs exatas e proteções SSRF; o `openrouter:web_fetch` nativo não será exposto ao validador.
- Autenticação: Firebase Admin SDK `verifyIdToken` e comparação do UID verificado com `FIREBASE_OWNER_UID`; as credenciais administrativas serão provisionadas pelo usuário somente quando necessário.
- Permanecem para as próximas decisões de implementação: persistência/versionamento, schemas completos, limites operacionais/custos, testes e eventual armazenamento de mídia. Auditar Vercel Blob apenas se essa opção entrar no escopo.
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

Os modelos, a autenticação server-side e o mecanismo de consulta restrita do Validation Agent estão decididos. Permanecem pendentes a definição detalhada de persistência/versionamento, schemas, limites de custo/uso, testes e eventual auditoria de Vercel Blob caso armazenamento de mídia entre no escopo. A primeira fatia de implementação ainda precisa ser explicitamente autorizada e executada em branch própria.
