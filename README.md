# WorkoutPlan

Aplicação web responsiva para planejamento e acompanhamento de treinamento pessoal.

## Stack

- Next.js 16.4.6 (App Router)
- React 19.3.1
- TypeScript
- CSS Modules
- npm 10.9.2
- Node.js 24.x

## Documentação do projeto

- [Instruções obrigatórias para agentes](AGENTS.md)
- [Fluxo operacional de desenvolvimento](docs/DEVELOPMENT-WORKFLOW.md)
- [Especificação funcional do produto](docs/PRODUCT-SPECIFICATION.md)
- [Roteiro de implementação](docs/IMPLEMENTATION-ROADMAP.md)
- [Decisões de IA e revisão humana](docs/AI-ENRICHMENT-DECISIONS.md)
- [Contrato de persistência do enriquecimento](docs/EXERCISE-ENRICHMENT-PERSISTENCE.md)
- [Handoff do Incremento 6](docs/HANDOFF-INCREMENT-6.md)
- [Modelo de domínio aprovado](docs/DOMAIN-MODEL.md)
- [Decisões de domínio aprovadas](docs/DOMAIN-DECISIONS.md)
- [Contratos do Incremento 2](docs/INCREMENT-2-CONTRACTS.md)
- [Sistema visual e layout canônico](docs/DESIGN-SYSTEM.md)
- [Handoff geral — contexto histórico](docs/HANDOFF-NEXT-CHAT.md)
- [Handoff específico do Incremento 2](docs/HANDOFF-INCREMENT-2.md)
- [Configuração do Firebase e primeiro acesso](docs/FIREBASE-SETUP.md)

## Requisitos e desenvolvimento local

Requisitos: Node.js 24.x e npm 10.9.2.

```bash
npm ci
npm run dev
```

`npm ci` instala as dependências conforme o `package-lock.json` versionado. Use `npm install` ao alterar dependências para atualizar o manifesto e o lockfile. Abra http://localhost:3000.

## Verificações

```bash
npm run lint
npm run typecheck
npm run build
```

## Implantação

O projeto é conectado ao Vercel pelo GitHub. A branch `main` é a branch de produção e as alterações nela iniciam uma nova implantação.

- Framework: Next.js
- Root Directory: raiz do repositório
- Node.js: 24.x
- Install Command: `npm install --no-audit --no-fund`
- Build Command: `next build` (detecção automática do Next.js)

Consulte [o fluxo operacional](docs/DEVELOPMENT-WORKFLOW.md) antes de publicar alterações.

## Estrutura atual

- `src/app`: rotas e layout do App Router.
- `src/components`: componentes reutilizáveis da interface.
- `src/features`: módulos de domínio a serem adicionados conforme forem implementados.
- `src/lib`: integrações e utilitários.
- `docs`: especificações, roteiro e handoff.

## Estado atual

Os incrementos 0 a 4 estão integrados. O Incremento 5 conecta Hoje, execução, reconciliação automática, histórico e calendário à persistência Firestore; confira `docs/HANDOFF-INCREMENT-5.md` para validações e homologação manual pendente. A tela de `/calendar` redireciona para o calendário consultivo em `/history`.

O Firebase Authentication usa Google. Consulte [o guia de configuração](docs/FIREBASE-SETUP.md) para preparar o ambiente, obter o UID do proprietário e habilitar o acesso privado. O arquivo `.env.local` contém a configuração local e não deve ser versionado. As Security Rules e os testes do Firestore Emulator estão versionados; a produção deve permanecer default-deny até revisão e implantação manual.
