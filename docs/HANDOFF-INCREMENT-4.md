# Registro técnico — Incremento 4: Biblioteca de exercícios e fichas

## Estado

- **Status:** concluído e integrado à `main`.
- **Pull request:** [#9 — feat: implement exercise library and workout sheets](https://github.com/dnncamargo/web-workoutplan/pull/9).
- **Branch de implementação:** `feat/increment-4-library-sheets`.
- **Commit da branch validado pelo CI:** `e865d07d337c42011d38a0832d7a5f5fe9342e00`.
- **Merge commit:** `8c1c09f7e80d8ec59b283c8e229f996e27225f06`.
- **Data do merge:** 19/12/2026.
- **Validação registrada:** CI aprovado, com testes de domínio e Firestore Emulator, lint, typecheck e build. A PR também registra homologação manual dos fluxos centrais de cadastro, fichas, prescrições, persistência e proteção contra exclusões inválidas.

Este documento recupera a entrega a partir da PR integrada. Não representa uma nova implementação nem substitui a inspeção do código atual.

## Objetivo

Entregar a biblioteca pessoal de exercícios e o gerenciamento de fichas de treinamento, reutilizando a fundação de domínio e persistência do Incremento 3. Exercícios existem independentemente de sua utilização em fichas; fichas organizam circuitos, posições e prescrições.

## Entregas

### Biblioteca de exercícios

- Consulta ao catálogo público do sistema.
- CRUD de exercícios pessoais para o proprietário autenticado.
- Relação entre exercício-base e variações, com identidades distintas.
- Exercícios conjugados representados como uma única identidade, composta por duas ou mais etapas internas nomeadas e ordenadas.
- Proteção contra exclusão ou alteração estrutural de exercícios que estejam referenciados por variações ou fichas.
- Estados de carregamento, vazio, erro e sucesso nas interações da biblioteca.

### Fichas de treinamento

- Listagem e consulta de fichas.
- Criação, edição e exclusão das fichas próprias.
- Organização de cada ficha em circuitos.
- Organização e reordenação de exercícios dentro dos circuitos.
- Prescrições para exercícios simples.
- Prescrições por etapa para exercícios conjugados, preservando a identidade única do exercício e a ordem interna das etapas.
- Persistência por meio dos repositórios e contratos Firestore criados no Incremento 3.
- Consulta pública pela projeção allowlisted existente, sem expor documentos privados ou dados do proprietário.

### Estados e feedback visual

- Estados de carregamento, vazio, erro e sucesso nos fluxos de biblioteca e fichas.
- Componente reutilizável `InlineNotice` para mensagens de erro, sucesso, atenção e informação.
- Confirmações visuais padronizadas para exclusão de exercícios e fichas.
- Documentação do padrão de avisos e confirmações no sistema visual.

## Arquivos principais alterados

- `src/app/exercises/exercise-library.tsx`
- `src/app/exercises/exercises.module.css`
- `src/app/workouts/page.tsx`
- `src/app/workouts/new/page.tsx`
- `src/app/workouts/[sheetId]/edit/page.tsx`
- `src/app/workouts/workout-sheet-editor.tsx`
- `src/app/workouts/workout-sheet-editor.module.css`
- `src/app/workouts/workout-sheet-list.tsx`
- `src/app/workouts/workouts.module.css`
- `src/components/ui/inline-notice.tsx`
- `src/components/ui/inline-notice.module.css`
- `docs/DESIGN-SYSTEM.md`
- `docs/IMPLEMENTATION-ROADMAP.md`

A PR também ajustou componentes de autenticação e layout para integrar os novos fluxos. Consulte a [lista de arquivos da PR #9](https://github.com/dnncamargo/web-workoutplan/pull/9/files) para o inventário exato.

## Contratos e limites reutilizados

- Exercícios são entidades independentes de fichas.
- Exercício-base e variação possuem identidades próprias e relação explícita.
- Exercício conjugado é uma entidade, não uma sequência de exercícios independentes na ficha; suas etapas internas são nomeadas e ordenadas.
- Circuitos e posições determinam a organização da ficha.
- Prescrições pertencem às posições da ficha; não alteram a identidade reutilizável do exercício.
- Prescrições de exercícios conjugados podem ser definidas por etapa interna.
- A projeção pública segue as allowlists e os repositórios do Incremento 3.
- Não duplicar autorização ou persistência na camada visual; reutilizar os contratos e repositórios existentes.

## Validação e homologação registradas

A PR #9 registra:
- CI aprovado no commit `e865d07d337c42011d38a0832d7a5f5fe9342e00`.
- Testes de domínio e Firestore Emulator aprovados.
- Lint, typecheck e build aprovados.
- Homologação manual de cadastros de exercício-base, variação e conjugado.
- Montagem de fichas, circuitos e prescrições.
- Persistência dos dados.
- Bloqueios de exclusão de exercícios referenciados.
- Exclusão de ficha.

A PR não lista o roteiro manual completo nem evidências detalhadas de cada cenário; consultar a conversa/registro operacional correspondente se for necessário reproduzir a homologação.

## Melhoria de UX adiada

O layout foi considerado tecnicamente aprovado, mas a UX mobile não foi considerada finalizada. A PR registrou uso esperado predominantemente em celular (aproximadamente 95%) e adiou o refinamento abrangente para uma etapa própria.

Diretrizes registradas:
- Preferir botões diretos, listas/carrosséis acionados por botões e switches.
- Evitar dropdowns em fluxos com listas crescentes.
- Considerar composição compacta, inclusive três colunas quando houver legibilidade.
- Reduzir rolagem desnecessária ou ancorar a tela na seção editada.
- Preservar os contratos de domínio ao realizar refinamento visual.

Essas diretrizes não significam que todo refinamento foi implementado nesta PR.

## Limites preservados

- Firebase Spark mantido.
- Sem implantação de Security Rules em produção.
- Sem alteração de ambiente ou configuração Vercel.
- Dados pessoais permanecem isolados pelo UID do proprietário.
- Nenhuma rodada abrangente de refinamento mobile foi incluída nesta entrega.

## Referências

- [PR #9](https://github.com/dnncamargo/web-workoutplan/pull/9)
- [Sistema visual](DESIGN-SYSTEM.md)
- [Persistência e segurança — Incremento 3](HANDOFF-INCREMENT-3.md)
- [Roadmap](IMPLEMENTATION-ROADMAP.md)

## Relação com incremento seguinte

O Incremento 5 passou a utilizar biblioteca, fichas, repositórios e contratos de ocorrência para compor Hoje, execução, histórico e calendário. O snapshot histórico preserva a estrutura e as prescrições registradas na seleção, mesmo quando fichas ou exercícios atuais são alterados posteriormente.
