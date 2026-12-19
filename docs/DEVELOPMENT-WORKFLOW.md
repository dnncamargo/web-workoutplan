# Fluxo operacional de desenvolvimento

Este documento define como usuário, agente Codex e ChatGPT trabalham juntos no repositório dnncamargo/web-workoutplan.

## Papéis

### Usuário
- Mantém o ambiente local e a worktree de trabalho.
- Atualiza a main local somente depois do merge do incremento anterior.
- Fornece credenciais ou configurações externas quando forem realmente necessárias.
- Executa as validações locais quando a implementação for conduzida remotamente.
- Decide sobre mudanças de escopo e acompanha o PR/merge.

### Agente GPT no Codex
- Pode executar implementação local quando explicitamente escolhido para o incremento.
- Lê primeiro AGENTS.md e os documentos relevantes.
- Audita o código existente e prioriza reutilização, legibilidade e manutenção.
- Trabalha em uma branch na mesma worktree.
- Testa, faz commit e publica a branch quando o incremento estiver pronto.
- Não abre PR nem faz merge por iniciativa própria.

### ChatGPT
- Planeja o incremento e prepara prompts completos quando o Codex for escolhido.
- Audita diretamente a branch remota pelo GitHub.
- Pode implementar diretamente em uma branch remota quando o usuário delegar explicitamente essa modalidade.
- Na implementação remota, cria commits agrupados fora da main; não afirma que lint, testes ou build passaram sem execução.
- Solicita validação local ao usuário e corrige na mesma branch com base nos resultados apresentados.
- Quando a validação e auditoria estiverem aprovadas, prepara/abre o PR e conduz a revisão com o usuário.
- Não faz merge prematuro nem considera deploy como substituto de revisão de código.

## Ciclo obrigatório

Fluxo com Codex local:

    AUDIT → EVIDENCE → DECISION → PROMPT
          → IMPLEMENT (Codex, branch local)
          → TEST → COMMIT → PUSH
          → REMOTE REVIEW (ChatGPT/GitHub)
          → PR → REVIEW → MERGE
          → SYNC LOCAL MAIN → NEXT INCREMENT

Fluxo com implementação remota delegada:

    AUDIT → EVIDENCE → DECISION
          → REMOTE IMPLEMENT (ChatGPT, feature branch)
          → LOCAL VALIDATION (usuário)
          → REMOTE FIX/REVIEW
          → PR → REVIEW → MERGE
          → SYNC LOCAL MAIN → NEXT INCREMENT

### 1. Início de um incremento

Antes de iniciar uma implementação local, o usuário deve começar com a main local atualizada após o merge anterior. O agente confirma o estado, sem descartar ou ocultar alterações:

    pwd
    git rev-parse --show-toplevel
    git status --short --branch
    git branch --show-current
    git rev-parse HEAD
    git rev-parse origin/main

Condições esperadas:
- diretório é a raiz de web-workoutplan;
- branch atual é main;
- HEAD coincide com origin/main;
- worktree está limpa.

Se alguma condição não for atendida, o agente deve parar, explicar a diferença e preservar o estado local. Não deve apagar alterações, trocar de branch de modo destrutivo ou criar outra worktree.

### 2. Execução local ou remota

Quando o Codex for escolhido:
- o ChatGPT prepara um prompt que referencia AGENTS.md e os documentos relevantes;
- o agente audita o código real antes de editar;
- cria uma branch na worktree existente;
- não usa git worktree add, clones auxiliares ou checkouts paralelos;
- implementa e valida localmente.

Quando a implementação remota for explicitamente delegada ao ChatGPT:
- o ChatGPT cria uma branch no GitHub a partir da main atual;
- agrupa os arquivos e alterações em commits coerentes, sem editar main;
- a Vercel pode gerar um Preview para a branch; não publicar alterações intermediárias;
- o usuário obtém a branch na worktree já existente e executa os testes;
- resultados e falhas são compartilhados para revisão e correção na mesma branch;
- o ChatGPT não declara sucesso de validação que não observou.

### 3. Validação e publicação

Executar as verificações pertinentes ao escopo, incluindo lint, typecheck, testes e build. Revisar o diff completo e git diff --check. Não afirmar validações não executadas.

Para o fluxo local, publicar a branch em um push agrupado após os testes.
Para o fluxo remoto, aguardar a validação local antes de abrir o PR.

### 4. Auditoria remota

O ChatGPT consulta o repositório e a branch no GitHub, sem pedir que o usuário envie diffs. A auditoria deve cobrir:
- alterações completas, não apenas o resumo;
- coerência com o código atual e os contratos existentes;
- reutilização versus duplicação;
- tipagem, tratamento de erros e segurança;
- cobertura e qualidade dos testes;
- efeitos colaterais e regressões prováveis;
- documentação e critérios de aceitação.

Se houver problemas, corrigir na mesma branch e repetir as verificações locais pertinentes.

### 5. PR, merge e sincronização

Quando a auditoria e as validações estiverem aprovadas:
- abrir PR da branch de trabalho para main;
- registrar no PR resumo, testes e riscos;
- revisar o PR;
- fazer merge somente depois da aprovação do incremento.

Depois do merge, o usuário atualiza a main local:

    git switch main
    git fetch origin
    git pull --ff-only origin main
    git status --short --branch
    git rev-parse HEAD
    git rev-parse origin/main

A próxima implementação só começa depois de confirmar HEAD == origin/main e worktree limpa.

## Política de deploys

A Vercel está conectada ao GitHub e usa a raiz do repositório:
- branch de trabalho publicada pode gerar Preview;
- merge em main pode gerar Production.

Para evitar consumo desnecessário de deploys:
- alterações de vários arquivos devem ser agrupadas em um único incremento/commit coerente;
- não publicar cada edição individual;
- não usar deploy manual para substituir testes locais;
- evitar pushes intermediários;
- validar lint, typecheck, testes e build antes do push final;
- não mudar configurações da Vercel sem necessidade.

Não se deve prometer que abrir um PR ou publicar uma branch não gerará deploy: isso depende da integração Git da Vercel. O fluxo apenas minimiza execuções redundantes.

## Padrão para prompts do Codex

Os prompts devem ser em texto simples, diretos e copiáveis. Incluir, no mínimo:

    SESSION: REUSE CURRENT SESSION
    REPOSITORY: dnncamargo/web-workoutplan
    WORKTREE: use only the already-open project worktree
    PROHIBITED: do not run git worktree add; do not clone another checkout

    FIRST:
    1. Read AGENTS.md and the relevant docs.
    2. Inspect pwd, repository root, branch, HEAD, origin/main and git status.
    3. Audit the existing implementation before editing.
    4. Identify reusable components, types, helpers, styles and tests.

    TASK:
    [one bounded implementation increment]

    ACCEPTANCE:
    [observable requirements]

    VALIDATION:
    [focused tests, npm run lint, npm run typecheck, npm run build as applicable]

    DELIVERY:
    Create/use a feature branch in the current worktree, commit coherent changes,
    push the branch once ready, and report branch + SHA + tests.
    Do not open a PR or merge.

Esse roteiro não substitui a análise técnica de cada tarefa: os arquivos e contratos reais sempre prevalecem sobre exemplos do prompt.
