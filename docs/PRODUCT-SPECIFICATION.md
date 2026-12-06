# WorkoutPlan — especificação funcional de referência

Este documento consolida decisões aprovadas de produto. Descreve comportamentos esperados, não funcionalidades já implementadas. As decisões de domínio estão detalhadas em [DOMAIN-DECISIONS.md](DOMAIN-DECISIONS.md) e [DOMAIN-MODEL.md](DOMAIN-MODEL.md).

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

A biblioteca contém exercícios-base e suas variações. A identidade de um exercício é reutilizável em diferentes fichas. Informações anatômicas e biomecânicas são opcionais, extensíveis e revisáveis. O produto não impõe taxonomia fechada.

O cadastro pode conter informações de execução e referência que sejam pertinentes, mas não exige detalhes científicos, mídia ou campos anatômicos em todos os exercícios. Nenhuma integração com IA é requisito do Incremento 2.

## 4. Fichas e circuitos

Ficha é uma prescrição editável e reutilizável, composta por circuitos. Cada circuito contém exercícios ordenados. A ordem pertence ao circuito; a mesma identidade de exercício pode aparecer em fichas diferentes.

Prescrição simples pode registrar séries quando aplicáveis, carga, repetições, duração, falha genérica e drop set. Exercícios podem ser marcados como realizados ou parcialmente realizados, mas tais marcações não determinam a conclusão do treino.

## 5. Seleção, execução e conclusão

Quando o proprietário seleciona uma ficha, é criada uma ocorrência com snapshot da ficha naquele momento. Há no máximo uma ocorrência ativa por vez. Se outra ficha for selecionada com uma ocorrência ativa, a substituição exige confirmação e não conta como conclusão.

Não é obrigatório registrar cada série efetivamente executada nem cada mudança de carga. A conclusão do treino é independente das marcações por exercício e pode ser manual ou automática na virada da data civil.

## 6. Histórico e calendário

O histórico preserva ocorrências e seus snapshots mesmo após mudanças nas fichas. Calendário serve para consulta do histórico, não para planejar ou agendar datas futuras no modelo inicial.

## 7. Transição da data civil

A solução permanece no plano Firebase Spark e não usa Cloud Functions nem Cloud Scheduler. O cliente reconcilia a conclusão automaticamente, de forma idempotente, usando o padrão de data civil do `web-hubsocial`. Com o navegador fechado ou suspenso, a conclusão é persistida quando a aplicação for retomada.

## 8. Acesso e privacidade

Fichas publicadas e circuitos podem ser visualizados publicamente. Seleção de treino, marcações, conclusão e edição são privadas ao proprietário autenticado. Histórico e informações pessoais são privados. As regras de acesso devem ser compatíveis com Firebase Security Rules; interface e configuração pública do Firebase não são mecanismos de autorização.

## 9. Limites aprovados

Não fazem parte do escopo aprovado: cronômetro integrado obrigatório; botão “Change Side”; registro individual de séries e alterações de carga; avaliação/escala de qualidade de repetições; tipos específicos de falha; etapas detalhadas de drop set; rodadas, circuitos automatizados ou descanso com controle de execução; métricas baseadas em dados que o usuário não registra; agendamento futuro; infraestrutura paga para tarefas agendadas. Recomendações anteriores não listadas como decisão aprovada não devem ser convertidas em requisito.
