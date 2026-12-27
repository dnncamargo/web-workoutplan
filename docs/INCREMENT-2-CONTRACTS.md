# Incremento 2 — contratos mínimos de domínio

Este documento traduz as decisões aprovadas em [DOMAIN-DECISIONS.md](DOMAIN-DECISIONS.md) em contratos conceituais e exemplos TypeScript. É uma referência para futura implementação; não declara tipos, validação ou persistência já existentes. Os exemplos não definem coleções Firestore, formato de documentos, UI ou mecanismos de sincronização.

## Identidades e anatomia

Identidade de exercício, identidade de elemento anatômico e identidade de posição em circuito são distintas. IDs são opacos e estáveis; nomes são rótulos de exibição e não chaves de relacionamento. A origem também participa da identidade anatômica, de modo que IDs de catálogo do sistema não colidam com IDs customizados.

```ts
type Id<Kind extends string> = string & { readonly __brand: Kind };
type OwnerId = Id<"OwnerId">;
type ExerciseId = Id<"ExerciseId">;
type ExerciseStepId = Id<"ExerciseStepId">;
type WorkoutSheetId = Id<"WorkoutSheetId">;
type CircuitId = Id<"CircuitId">;
type PlacementId = Id<"PlacementId">;
type OccurrenceId = Id<"OccurrenceId">;
type CivilDate = Id<"CivilDate">; // data civil local válida, formato YYYY-MM-DD
type ISOInstant = Id<"ISOInstant">; // instante ISO 8601 em UTC

type MuscleGroupElement =
  | { kind: "muscle-group"; source: "catalog"; id: string; name: string }
  | { kind: "muscle-group"; source: "custom"; ownerId: OwnerId; id: string; name: string };

type SpecificMuscleElement =
  | { kind: "specific-muscle"; source: "catalog"; id: string; name: string }
  | { kind: "specific-muscle"; source: "custom"; ownerId: OwnerId; id: string; name: string };

type MuscleRole = "primary" | "secondary" | "stabilizer";

interface ExerciseAnatomy {
  muscleGroups?: MuscleGroupElement[];
  muscles?: Array<{ muscle: SpecificMuscleElement; role: MuscleRole }>;
}

type BiomechanicalValue = string | number | boolean;
type BiomechanicalAttribute = { attribute: string; value: BiomechanicalValue };

interface ConjugatedExerciseStepDefinition {
  id: ExerciseStepId;
  name: string; // identifica a execução/técnica dentro do exercício conjugado
  instruction?: string;
}

type ExerciseExecutionDefinition =
  | { kind: "single" }
  | { kind: "conjugated"; steps: ConjugatedExerciseStepDefinition[] };

interface Exercise {
  id: ExerciseId;
  name: string; // único campo de conteúdo obrigatório
  primaryClassification?: ExercisePrimaryClassification; // opcional somente na leitura de registros legados
  execution: ExerciseExecutionDefinition;
  anatomy?: ExerciseAnatomy;
  biomechanics?: BiomechanicalAttribute[];
}

interface ExercisePrimaryClassification {
  kind: "muscle-group" | "specific-muscle";
  name: string;
}

// O campo é obrigatório em novos cadastros/salvamentos; a ausência é aceita
// somente durante a leitura e classificação manual dos registros antigos.
type ExerciseForWrite = Exercise & {
  primaryClassification: ExercisePrimaryClassification;
};
```

Os IDs e metadados necessários para referência são identidade/estrutura, não campos adicionais obrigatórios de cadastro. A classificação primária é única, acadêmica e composta por tipo (grupo muscular ou músculo específico) e nome; os dois tipos ocupam o mesmo nível, sem hierarquia obrigatória. Durante a transição, registros antigos sem classificação devem ser apresentados como pendentes e podem ser lidos, mas não podem ser gravados novamente sem classificação. Informações anatômicas complementares e biomecânicas são opcionais.

## Ficha, circuitos, posições e prescrição

```ts
type LoadPrescription =
  | { kind: "fixed"; kg: number }
  | { kind: "drop-set"; referenceKg: number; techniqueMarker: "drop-set" };

type ExecutionTarget =
  | { kind: "repetitions"; count: number }
  | { kind: "failure" }
  | { kind: "duration"; seconds: number };

interface SingleExercisePrescription {
  kind: "single";
  sets?: number;
  load?: LoadPrescription;
  target?: ExecutionTarget;
}

interface ConjugatedStepPrescription {
  stepId: ExerciseStepId;
  sets?: number;
  load?: LoadPrescription;
  target?: ExecutionTarget;
}

interface ConjugatedExercisePrescription {
  kind: "conjugated";
  steps: ConjugatedStepPrescription[];
}

type ExercisePrescription =
  | SingleExercisePrescription
  | ConjugatedExercisePrescription;

interface ExercisePlacement {
  id: PlacementId;
  exerciseId: ExerciseId;
  prescription?: ExercisePrescription;
}

interface Circuit {
  id: CircuitId;
  name?: string;
  placements: ExercisePlacement[]; // ordem da ficha/circuito
}

interface WorkoutSheet {
  id: WorkoutSheetId;
  ownerId: OwnerId; // metadado privado de propriedade
  name: string;
  circuits: Circuit[]; // ordem preservada
}
```

A prescrição pertence à posição ExercisePlacement, nunca ao registro reutilizável Exercise. A posição referencia diretamente a identidade executável do exercício. Para exercício simples, a prescrição mantém séries, carga e um único alvo opcionais. Para exercício conjugado, a prescrição identifica as etapas configuradas e permite informar séries, carga e alvo de execução independentemente por etapa. O alvo de cada etapa é opcional quando ainda não prescrito ou não aplicável; quando informado, é exatamente um dos modos da união. A falha é um modo genérico, sem subtipo.

Séries e repetições são inteiros positivos quando informadas. Duração é um inteiro positivo em segundos. Carga fixa e carga de referência do drop set são números finitos positivos em quilogramas. Não há limites máximos, regra de arredondamento ou passos de carga definidos. O contrato não permite combinar dois modos de execução no mesmo alvo. A variante de prescrição (single/conjugated) deve corresponder à estrutura de execução definida no exercício.

A carga é escalar em quilogramas. Para exercícios bilaterais, representa uma carga simétrica nos dois lados e pode ser apresentada como 10/10 kg; não há valores independentes por lado. No drop set, referenceKg é a carga de referência/máxima e techniqueMarker identifica a técnica; reduções individuais não fazem parte do contrato. As etapas internas de um exercício conjugado recebem apenas a prescrição resumida por etapa descrita acima; não há registro da execução de cada série nem descanso controlado.

## Representação pública segura

A ficha interna contém ownerId para verificar propriedade, mas esse metadado não deve ser exposto na leitura pública. A leitura pública utiliza uma projeção segura com os nomes e prescrições necessários para exibir os circuitos.

```ts
interface PublicExerciseSummary {
  id: ExerciseId;
  name: string;
  execution: ExerciseExecutionDefinition;

}

interface PublicExercisePlacement {
  id: PlacementId;
  exercise: PublicExerciseSummary;
  prescription?: ExercisePrescription;
}

interface PublicCircuitView {
  id: CircuitId;
  name?: string;
  placements: PublicExercisePlacement[];
}

interface PublicWorkoutSheetView {
  id: WorkoutSheetId;
  name: string;
  circuits: PublicCircuitView[];
}
```

PublicWorkoutSheetView é um contrato de leitura, não uma nova identidade de ficha nem uma estrutura Firestore prescrita. Não contém ownerId, marcações, ocorrências, histórico ou dados pessoais. A projeção inclui os nomes de exercícios necessários para apresentar a ficha sem depender de uma leitura pública de registros pessoais da biblioteca. Como Firebase Security Rules autorizam documentos inteiros e não filtram campos individuais, qualquer documento futuramente lido publicamente deve conter somente dados públicos seguros; metadados privados não podem ser misturados no mesmo documento público.

## Snapshot

O snapshot é um valor capturado ao selecionar a ficha, preservado independentemente de mudanças posteriores nos documentos atuais. Ele copia estrutura e ordem dos circuitos, identidade, nome e classificação primária do exercício escolhido, execução conjugada e prescrição tal como estavam na seleção. Snapshots anteriores à classificação não recebem a classificação atual retroativamente.

```ts
interface ConjugatedExerciseStepSnapshot {
  id: ExerciseStepId;
  name: string;
  instruction?: string;
}

type ExerciseExecutionSnapshot =
  | { kind: "single" }
  | { kind: "conjugated"; steps: ConjugatedExerciseStepSnapshot[] };

interface ExerciseDisplaySnapshot {
  selectedExerciseId: ExerciseId;
  selectedName: string;
  primaryClassification?: ExercisePrimaryClassification; // ausente apenas em snapshots antigos/legados
  execution: ExerciseExecutionSnapshot;
}

interface ExercisePlacementSnapshot {
  placementId: PlacementId;
  exercise: ExerciseDisplaySnapshot;
  prescription?: ExercisePrescription;
}

interface CircuitSnapshot {
  circuitId: CircuitId;
  name?: string;
  placements: ExercisePlacementSnapshot[]; // ordem capturada
}

interface WorkoutSnapshot {
  workoutSheetId: WorkoutSheetId;
  workoutName: string;
  circuits: CircuitSnapshot[]; // estrutura e ordem capturadas
}
```

Os IDs, nomes e classificação primária capturados permitem exibir a identidade histórica sem depender exclusivamente das fichas/exercícios atuais. A classificação é opcional apenas para leitura de snapshots antigos. selectedName é o nome efetivamente exibido na posição. execution também é copiado para o snapshot: em um exercício conjugado, preserva a identidade, os nomes, as instruções opcionais e a ordem de todas as etapas internas. A prescrição da posição preserva as configurações próprias de cada etapa. A ordem dos arrays é normativa; não se recalcula consultando a ficha atual. Dados pessoais ou histórico não pertencem ao snapshot público da ficha.

## Marcações, ocorrência e conclusão

Ausência de marcação significa não marcada. A marcação está associada à posição do snapshot, e não ao exercício reutilizável.

```ts
type ExerciseCompletionMarker = "completed" | "partial";
type CompletionSource = "manual" | "automatic";

interface OccurrenceBase {
  id: OccurrenceId;
  ownerId: OwnerId; // proprietário da ocorrência, não necessariamente autor da ficha pública
  workoutSheetId: WorkoutSheetId;
  selectedOn: CivilDate; // data civil local da atividade
  selectedAt: ISOInstant; // instante real da seleção, usado para distinguir ocorrências no mesmo dia
  snapshot: WorkoutSnapshot;
  exerciseMarkers: Partial<Record<PlacementId, ExerciseCompletionMarker>>;
}

type TrainingOccurrence =
  | (OccurrenceBase & { state: "active" })
  | (OccurrenceBase & {
      state: "completed";
      completionSource: CompletionSource;
      completedOn: CivilDate;
    })
  | (OccurrenceBase & { state: "replaced" });

type HistoricalRecord = Extract<TrainingOccurrence, { state: "completed" }>;
```

HistoricalRecord é a própria ocorrência concluída, preservando seu ID; não se cria cópia com outra identidade. Podem existir várias ocorrências concluídas para o mesmo selectedOn. O dia da atividade no histórico é selectedOn; completedOn registra a data civil lógica de conclusão. Uma ocorrência substituída não é conclusão nem item do histórico de treinos concluídos.

## Transições válidas

- Selecionar ficha sem ocorrência ativa cria ocorrência ativa com novo ID, data civil local (selectedOn), instante de seleção (selectedAt) e snapshot atual.
- Selecionar novamente a mesma ficha ativa retorna/reabre a ocorrência existente, mantendo ID, snapshot e marcações.
- Selecionar ficha diferente com ocorrência ativa só prossegue após confirmação: a ativa passa a replaced sem origem de conclusão e uma nova ocorrência ativa é criada com novo ID e snapshot.
- Conclusão manual muda active para completed com completionSource: "manual" e completedOn igual à data civil local da confirmação, mesmo que exercícios estejam sem marcação ou parcialmente marcados.
- Reconciliação automática muda active para completed com completionSource: "automatic" e completedOn igual ao dia civil imediatamente seguinte a selectedOn, mesmo que a persistência só aconteça quando o navegador for retomado em data posterior.
- Marcações do exercício ativo podem ser ausentes, completed ou partial; mudar uma marcação não conclui a ocorrência.
- O proprietário pode corrigir marcações em ocorrências completed. A correção altera somente os marcadores daquela ocorrência; não reabre a ocorrência, não altera completedOn, completionSource ou snapshot.
- Ocorrências replaced não recebem novas marcações/correções.
- Estados terminais (completed, replaced) não voltam a active. Selecionar novamente a ficha após sua ocorrência ter sido concluída ou substituída cria nova ocorrência.

## Data e reconciliação idempotente

CivilDate representa a data local do dispositivo em YYYY-MM-DD, sem armazenar ou converter como instante UTC para decidir o dia do treino. A validação runtime confirma formato e existência da data no calendário. ISOInstant é um instante ISO 8601 UTC válido, criado automaticamente pelo sistema ao selecionar uma ficha.

Ao retomar/usar o app, o cliente compara a data civil local atual com selectedOn da ocorrência ativa. Se today > selectedOn, conclui automaticamente com origem automática e completedOn igual a selectedOn mais um dia civil; não usa a data tardia da persistência. Se não houver ocorrência ativa ou a data ainda não virou, não altera nada. Repetir a reconciliação após a ocorrência estar concluída é uma operação sem efeito (idempotente). Navegador fechado ou suspenso posterga a gravação até a retomada.

Várias ocorrências concluídas podem compartilhar selectedOn. A regra de no máximo uma ativa é por proprietário, não por data. selectedAt pode ser utilizado como chave temporal para ordenar consultas cronologicamente, mas não determina uma decisão de apresentação visual.

## Invariantes de validação

- IDs de exercício, etapa interna, ficha, circuito, posição, ocorrência e elementos anatômicos são estáveis no respectivo domínio; identidades de posição e de etapa não se confundem com a identidade do exercício.
- Elemento anatômico customizado tem origem custom, proprietário e ID próprios; catálogo do sistema tem origem catalog. Grupo muscular e músculo específico são tipos separados mesmo em nível de tipo, e IDs únicos dentro de sua origem/tipo.
- Cada exercício tem uma única classificação primária; grupos musculares e músculos específicos ocupam o mesmo nível. Classificação ausente é permitida apenas durante a transição de registros existentes.
- A execução do exercício é single ou conjugated. A forma conjugated contém pelo menos duas etapas internas ordenadas, com IDs distintos e nomes; instruções podem ser omitidas. Etapas são componentes da identidade do exercício, não registros Exercise independentes.
- A estrutura da prescrição deve corresponder ao tipo de execução do exercício. Na forma conjugated, cada configuração de etapa referencia uma etapa existente no exercício, sem duplicidade; configurações de algumas etapas podem permanecer ausentes.
- O nome do exercício está presente. Não há limite de tamanho aprovado. Informações técnicas são opcionais.
- Papéis musculares aceitos são exatamente primary, secondary e stabilizer; apenas associação de músculo específico recebe papel.
- Referências de exercício das posições e identidades do snapshot devem ser coerentes no momento da seleção. IDs de posição no snapshot e nas marcações devem pertencer aos circuitos capturados.
- Arrays de circuitos e posições preservam a ordem capturada. A mesma identidade de exercício pode aparecer em várias posições.
- Séries, repetições e duração são inteiros positivos quando informados; cargas são números finitos positivos em kg. Nenhum máximo ou regra de arredondamento foi aprovado.
- Alvo de execução contém um único modo: repetições, falha genérica ou duração. Não se combinam modos no mesmo alvo. Em exercício conjugado, cada etapa configurada tem no máximo um alvo próprio.
- A marcação completed/partial continua associada à ExercisePlacement: todas as etapas de um exercício conjugado compartilham uma única marcação. Não há conclusão individual de etapa.
- Carga bilateral é simétrica; não há carga ou execução independente por lado. Drop set contém apenas carga de referência e marcador, sem reduções individuais.
- Só a ocorrência active pode ser concluída ou substituída. Conclusão tem origem manual/automática; substituição não é conclusão.
- Para cada proprietário existe no máximo uma ocorrência active; IDs de ocorrência são distintos mesmo quando ficha e data civil se repetem.
- Ocorrência guarda snapshot suficiente para renderizar estrutura, nomes e prescrição histórica sem depender exclusivamente de entidades atuais.
- Marcações podem ser alteradas em ocorrências active ou completed, mas não em replaced; corrigir marcações não altera estado, conclusão ou snapshot.
- selectedOn é a data local da atividade; selectedAt é um instante ISO 8601 UTC. Para conclusão automática, completedOn é o dia civil seguinte a selectedOn, independentemente do atraso de persistência; o histórico agrupa pela data da atividade.
- Ficha disponível e circuitos são publicamente legíveis por uma projeção segura sem ownerId e dados pessoais. Edição e operações de ocorrência são privadas; histórico e dados pessoais não são expostos publicamente.

## Concorrência e fronteiras de acesso

O estado ativo deve ser reconciliado pelo cliente no Firebase Spark, sem Cloud Functions ou Cloud Scheduler. Uma implementação futura com persistência precisa fazer a reivindicação/substituição da ocorrência ativa de modo atômico entre abas e dispositivos concorrentes. Uma verificação local isolada não garante a invariante. Este documento não escolhe mecanismo nem estrutura de persistência.

Fichas disponíveis podem ser lidas publicamente. Edição da ficha, seleção, substituição, marcações, conclusão e leitura do histórico pertencem ao proprietário autenticado. A ocorrência e o histórico são privados e nunca devem ser incluídos em respostas públicas de ficha. A projeção pública omite ownerId e dados pessoais; documentos públicos não podem misturar campos privados porque Security Rules não oferecem filtragem de campos. Os contratos de autorização devem permanecer compatíveis com Firebase Security Rules; este documento não altera regras existentes.

## Limites e questões não definidas

Não incluir UI, CRUD, persistência Firestore, mudanças em Security Rules, IA, cronômetro, registro por série executada, execução independente por lado, marcações individuais de etapas conjugadas, automação de execução das etapas ou dependências novas. Exercício conjugado não equivale a bi-set/tri-set: não cria ExercisePlacement independentes nem introduz automação de sequência, rodadas ou descanso. Também não estão aprovados catálogos anatômicos concretos, classificações científicas, limites máximos, regra de arredondamento, edição do snapshot ou ordenação visual de múltiplos registros do mesmo dia. A correção das marcações de exercícios concluídos está definida acima e não reabre a ocorrência.
