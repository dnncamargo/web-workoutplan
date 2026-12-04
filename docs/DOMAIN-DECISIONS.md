# WorkoutPlan — decisões de domínio pendentes

Este documento lista questões que precisam de decisão antes de fechar os contratos do Incremento 2. Nenhuma alternativa abaixo está aprovada por estar listada aqui.

## 1. Taxonomia anatômica e extensibilidade

- **Confirmado:** grupos musculares e músculos específicos devem ser associados aos exercícios; músculos têm papéis principal, secundário e estabilizador. As classificações devem ser consistentes e revisáveis.
- **Em aberto:** catálogo fechado/curado, entradas criadas pelo usuário ou combinação; granularidade anatômica; identificadores estáveis e nomes apresentados.
- **Impacto:** determina tipos, validação, filtros, compatibilidade de dados e se valores livres podem gerar classificações inconsistentes.
- **Alternativas apoiadas:** taxonomia controlada ou extensível. A especificação não escolhe entre elas.

## 2. Dimensões biomecânicas e cardinalidades

- **Confirmado:** o exercício pode registrar articulações, funções/movimentos, ROM, perfil de resistência, contração e características relacionadas ao comprimento muscular.
- **Em aberto:** vocabulário de cada dimensão, quantidade de valores por exercício, relações entre articulação e movimento e quais campos podem ficar ausentes.
- **Impacto:** define formato dos contratos, consistência anatômica e filtros futuros.
- **Alternativas apoiadas:** uma ou várias associações por exercício são estruturalmente possíveis; a especificação não determina cardinalidades nem catálogos.

## 3. Variações e herança do exercício

- **Confirmado:** exercício pode possuir variações.
- **Em aberto:** variação incorporada ao exercício ou exercício independente; campos herdados, substituíveis ou sempre explícitos.
- **Impacto:** afeta identidade, consultas, edição, prescrição e snapshot histórico.
- **Alternativas apoiadas:** variações incorporadas ou registros independentes. Não há decisão documentada entre elas.

## 4. Repetições e critérios de falha

- **Confirmado:** execução por quantidade definida de repetições, repetições até a falha ou duração em segundos; a falha pode ser técnica ou concêntrica momentânea.
- **Em aberto:** quantidade única ou intervalo; se uma prescrição até a falha deve indicar critério; se critério pode ser combinado com meta de repetições.
- **Impacto:** determina a união de prescrição e quais combinações o validador aceitará.
- **Alternativas apoiadas:** quantidade única ou intervalo são possibilidades ainda não escolhidas; a falha pode ser registrada com um dos critérios nomeados, mas a obrigatoriedade não foi definida.

## 5. Escala de avaliação da qualidade

- **Confirmado:** qualidade pode ser acompanhada por série ou exercício; deve aceitar observação e classificação, sem confundir avaliação subjetiva com diagnóstico. O acompanhamento é opcional.
- **Em aberto:** escala/categorias, parametrização, obrigatoriedade da observação e se a configuração pertence ao plano, à sessão ou a ambos.
- **Impacto:** afeta tipos, valores válidos, comparação histórica e experiência de registro.
- **Alternativas apoiadas:** escala parametrizável na interface ou conjunto de classificações explícitas; a especificação não define a escala final.

## 6. Unidade de carga e cálculo da redução do drop set

- **Confirmado:** há carga fixa e drop set com carga inicial e uma ou mais reduções por percentual ou valor absoluto; etapas podem ter prescrição e descanso próprios.
- **Em aberto:** unidade (por exemplo, kg ou lb), unidade global ou por registro, base percentual (carga inicial ou etapa anterior) e arredondamento.
- **Impacto:** evita valores ambíguos, determina validações e permite reconstruir a execução histórica.
- **Alternativas apoiadas:** redução percentual baseada na carga inicial ou na etapa anterior; ambas são plausíveis, sem escolha na especificação.

## 7. Parâmetros das técnicas avançadas e sobreposição do drop set

- **Confirmado:** o catálogo inicial prevê drop set, rest-pause, myo-reps, cluster sets, parciais, sobrecarga excêntrica e tempo controlado. Métodos de organização e parâmetros de execução devem ser modelados conforme sua natureza.
- **Em aberto:** parâmetros necessários por técnica, valores padrão, regras de combinação e como representar drop set sem duplicá-lo entre técnica e protocolo de carga.
- **Impacto:** impede um contrato genérico que não valida dados ou que armazena a mesma configuração em dois lugares.
- **Alternativas apoiadas:** distinguir configurações de método de série e parâmetros de execução; representar drop set como protocolo de carga, como técnica aplicada, ou referenciado por ambos. A decisão final não está feita.

## 8. Rodadas e descansos dos blocos

- **Confirmado:** blocos individual, bi-set e tri-set; podem definir rodadas, descanso entre exercícios e descanso após a rodada. Cada exercício conserva configuração própria.
- **Em aberto:** rodadas obrigatórias/opcionais, descansos aplicáveis a cada bloco, valores zero e limites.
- **Impacto:** determina cardinalidade, validações, semântica do cronômetro e como a ficha pode ser executada.
- **Alternativas apoiadas:** campo de rodadas obrigatório ou opcional; descanso entre exercícios pode ser aplicável somente a blocos com mais de um exercício, mas essa regra não foi aprovada.

## 9. Mudanças na ficha após agendamento

- **Confirmado:** ficha reutilizável e treino programado são entidades distintas; programar não equivale a executar.
- **Em aberto:** agendamento referencia a ficha atual ou preserva cópia da versão existente na data do agendamento; efeito de editar/excluir a ficha vinculada.
- **Impacto:** afeta reprodução do que estava planejado e a ligação entre agenda, execução e histórico.
- **Alternativas apoiadas:** referência à ficha atual ou snapshot no agendamento. A especificação exige snapshot da sessão realizada, não define snapshot do agendamento.

## 10. Registros de sessão, snapshots e edição após conclusão

- **Confirmado:** sessão representa o que ocorreu; usuário pode marcar treino realizado, parcial ou não realizado; histórico preserva exercícios, séries, repetições, cargas e técnicas executados mesmo após mudanças na ficha.
- **Em aberto:** campos por série, conteúdo completo do snapshot, status “não realizado” em agendamento ou sessão, edição de sessões concluídas, versionamento e migração dos snapshots.
- **Impacto:** determina quais fatos são duráveis, como corrigir erros e como versões futuras leem registros antigos.
- **Alternativas apoiadas:** manter “não realizado” no agendamento e criar sessão somente para execução, ou permitir um registro de sessão não executada; o produto não decidiu. Versionar o formato do snapshot é proposta de engenharia ainda sem formato aprovado.

## 11. Datas, fuso horário e convenções de unidade

- **Confirmado:** agendamentos ocorrem em datas; fusos/datas devem ser tratados consistentemente. Sessões registram duração, cargas e repetições.
- **Em aberto:** data civil versus instante, fuso associado ao usuário/evento, convenções de unidade e se carga usa a mesma unidade em toda a conta.
- **Impacto:** evita deslocamentos de dia no calendário e comparações históricas incompatíveis.
- **Alternativas apoiadas:** data civil ou timestamp com fuso explícito; a especificação não fixa a representação. Unidade de carga também permanece em aberto, conforme a questão 6.

## Encaminhamento

O próximo ChatGPT deve discutir estas questões com o usuário e registrar as decisões antes de autorizar a implementação. O Codex não deve escolher silenciosamente uma alternativa durante a criação dos contratos.
