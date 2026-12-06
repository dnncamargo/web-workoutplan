# WorkoutPlan — especificação funcional de referência

Este documento consolida decisões aprovadas de produto. Descreve comportamentos esperados, não funcionalidades já implementadas. As decisões de domínio estão detalhadas em [DOMAIN-DECISIONS.md](DOMAIN-DECISIONS.md) e [DOMAIN-MODEL.md](DOMAIN-MODEL.md); os contratos mínimos estão em [INCREMENT-2-CONTRACTS.md](INCREMENT-2-CONTRACTS.md).

## 1. Produto e público

WorkoutPlan é uma aplicação pessoal, web e mobile-first cuja função principal é apresentar fichas digitais de treino, orientar sua execução e manter histórico simples das atividades realizadas. Cada pessoa organiza o próprio treinamento com sua conta. O produto não é CRM de treinadores, não gerencia alunos nem agenda atendimentos.

## 2. Experiência e navegação

A experiência prioriza celular. A interface desktop adapta a mesma hierarquia, sem criar um fluxo de produto separado.

- Hoje, sem treino ativo, apresenta treinos disponíveis.
- Hoje, com treino ativo, apresenta seus circuitos até a conclusão.
- Calendário permite consultar o histórico; não há agendamento futuro no modelo inicial.
- Fichas e Exercícios dão acesso às prescrições e à biblioteca.
- Evolução pode apresentar o histórico simples disponível, sem métricas que dependam de dados que o produto não registra.

## 3. Biblioteca de exercícios

A biblioteca contém exercícios-base e variações com identidades próprias. Um exercício existe independentemente de seu uso em ficha. O nome é o único campo de conteúdo obrigatório; dados técnicos, anatômicos e biomecânicos são opcionais.

Um exercício pode ter execução simples ou conjugada. O exercício conjugado é uma única identidade composta por duas ou mais etapas internas nomeadas e ordenadas, com instruções opcionais. Exemplo: supino conjugado 30º com barra e halteres. As etapas são componentes do exercício, não exercícios independentes nem posições separadas na ficha. A identidade conjugada pode ser reutilizada em fichas diferentes.

A anatomia combina catálogos controlados pelo sistema e elementos customizados pelo usuário, com identidades distintas. Grupos musculares e músculos específicos não se confundem; músculos específicos podem ser principal, secundário ou estabilizador. Dados biomecânicos são extensíveis e revisáveis, sem catálogo fechado aprovado.

O cadastro pode conter informações de execução e referência que sejam pertinentes, mas não exige detalhes científicos, mídia ou campos anatômicos em todos os exercícios. Nenhuma integração com IA é requisito do Incremento 2.

## 4. Fichas e circuitos

Ficha é uma prescrição editável e reutilizável, composta por circuitos. Cada circuito contém exercícios ordenados. A ordem pertence ao circuito; a mesma identidade de exercício pode aparecer em fichas diferentes.

Para exercício simples, a prescrição da posição pode registrar séries, carga em kg e um único modo de execução: quantidade definida de repetições, falha genérica ou duração em segundos. Para exercício conjugado, cada etapa interna pode ter suas próprias séries, carga e alvo de execução, mantendo a ordem definida no cadastro do exercício. Séries e repetições são inteiros positivos; duração é um inteiro positivo em segundos; carga é um número finito positivo em kg. Não há limites máximos definidos. Para execução bilateral, a carga é simétrica nos dois lados (exemplo: 10/10 kg), sem acompanhamento lateral independente. Drop set registra a carga de referência/máxima e um marcador da técnica, sem armazenar reduções individuais. Cada posição de exercício na ficha recebe uma única marcação de realizado ou parcialmente realizado; em um conjugado, essa marcação abrange todas as etapas. As marcações não determinam a conclusão do treino.

## 5. Seleção, execução e conclusão

Quando o proprietário seleciona uma ficha, é criada uma ocorrência com identidade estável, **selectedOn** (data civil local) e **selectedAt** (instante ISO 8601 UTC), além do snapshot da ficha naquele momento. O snapshot preserva também as etapas, nomes, instruções opcionais e ordem dos exercícios conjugados, assim como as prescrições específicas de cada etapa. **selectedOn** é a data usada para identificar a atividade; **selectedAt** distingue seleções feitas no mesmo dia sem prescrever a ordenação visual do histórico. Há no máximo uma ocorrência ativa por proprietário. Selecionar novamente a ficha já ativa reabre a mesma ocorrência. Selecionar uma ficha diferente exige confirmação, substitui a anterior sem contar como conclusão e cria uma nova ocorrência.

Não é obrigatório registrar cada série efetivamente executada nem cada mudança de carga. As etapas internas de um conjugado não possuem marcações ou conclusões separadas: o exercício é marcado como uma unidade. A conclusão do treino é independente das marcações por exercício e pode ser manual ou automática na virada da data civil. Na conclusão manual, **completedOn** é a data local da confirmação. Na automática, **completedOn** representa o dia seguinte a **selectedOn**, mesmo quando a persistência acontece somente na retomada posterior do navegador.

## 6. Histórico e calendário

O histórico preserva ocorrências concluídas e seus snapshots mesmo após mudanças nas fichas; várias ocorrências concluídas podem existir na mesma data civil e são relacionadas à data da atividade (**selectedOn**). O proprietário pode corrigir marcações de exercícios após a conclusão, sem reabrir a ocorrência ou alterar seu snapshot estrutural, data ou origem da conclusão. Calendário serve para consulta do histórico, não para planejar ou agendar datas futuras no modelo inicial.

## 7. Transição da data civil

A solução permanece no plano Firebase Spark e não usa Cloud Functions nem Cloud Scheduler. Datas de treino usam a data civil local do dispositivo com semântica `YYYY-MM-DD`, sem deslocamento causado por conversão UTC. O cliente reconcilia a conclusão automaticamente, de forma idempotente, usando o padrão de data civil do `web-hubsocial`. Com o navegador fechado ou suspenso, a conclusão é persistida quando a aplicação for retomada.

## 8. Acesso e privacidade

Não há fluxo separado de rascunho/publicação no modelo inicial. Fichas disponíveis e circuitos podem ser visualizados publicamente por uma representação segura, contendo nomes/variações, etapas conjugadas e prescrições necessários à exibição, sem **ownerId** ou dados pessoais. Edição, seleção de treino, marcações e conclusão são privadas ao proprietário autenticado. Histórico e informações pessoais não são expostos por leitura pública. Como Security Rules não filtram campos individuais de um documento, documentos acessíveis publicamente não podem conter dados privados. Interface e configuração pública do Firebase não são mecanismos de autorização.

## 9. Limites aprovados

Não fazem parte do escopo aprovado: cronômetro integrado obrigatório; botão “Change Side”; registro individual de séries e alterações de carga; avaliação/escala de qualidade de repetições; tipos específicos de falha; etapas detalhadas de drop set; marcações ou conclusão independentes das etapas de um conjugado; automação da execução conjugada; bi-sets/tri-sets automatizados; rodadas, circuitos automatizados ou descanso com controle de execução; métricas baseadas em dados que o usuário não registra; agendamento futuro; infraestrutura paga para tarefas agendadas. Recomendações anteriores não listadas como decisão aprovada não devem ser convertidas em requisito.
