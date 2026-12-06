# Incremento 2 — contratos mínimos de domínio

Este documento traduz as decisões aprovadas em [DOMAIN-DECISIONS.md](DOMAIN-DECISIONS.md) em contratos conceituais e exemplos TypeScript. É uma referência para futura implementação; não declara tipos, validação ou persistência já existentes. Os exemplos não definem coleções Firestore, formato de documentos, UI ou mecanismos de sincronização.

## Identidades e anatomia

Identidade de exercício, identidade de elemento anatômico e identidade de posição em circuito são distintas. IDs são opacos e estáveis; nomes são rótulos de exibição e não chaves de relacionamento. A origem também participa da identidade anatômica, de modo que IDs de catálogo do sistema não colidam com IDs customizados.

```ts
type Id<Kind extends string> = string & { readonly __brand: Kind };
type OwnerId = Id<"OwnerId">;
type ExerciseId = Id<"ExerciseId">;
type WorkoutSheetId = Id<"WorkoutSheetId">;
type CircuitId = Id<"CircuitId">;
type PlacementId = Id<"PlacementId">;
type OccurrenceId = Id<"OccurrenceId">;
type CivilDate = Id<"CivilDate">; // data civil local válida, formato YYYY-MM-DD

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

interface Exercise {
  id: ExerciseId;
  name: string; // único campo de conteúdo obrigatório
  relationship:
    | { kind: "base" }
    | { kind: "variation"; baseExerciseId: ExerciseId };
  anatomy?: ExerciseAnatomy;
  biomechanics?: BiomechanicalAttribute[];
}
```

`id`, `relationship` e metadados necessários para referência são identidade/estrutura, não campos adicionais obrigatórios de cadastro. Informações técnicas, inclusive anatomia e biomecânica, são opcionais. Os atributos biomecânicos são extensíveis; não há vocabulário, valores permitidos, catálogo anatômico, cardinalidade máxima ou classificação científica adicional aprovada. Uma variação tem identidade própria e referência a um exercício-base; este contrato não presume herança automática de campos.

## Ficha, circuitos, posições e prescrição

```ts
type LoadPrescription =
  | { kind: "fixed"; kg: number }
  | { kind: "drop-set"; referenceKg: number; techniqueMarker: "drop-set" };

interface ExercisePrescription {
  sets?: number;
  load?: LoadPrescription;
  repetitions?: number;
  durationSeconds?: number;
  failure?: boolean; // indicação genérica, sem subtipo
}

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
  ownerId: OwnerId;
  name: string;
  circuits: Circuit[]; // ordem preservada
}
```

A prescrição pertence à posição (`ExercisePlacement`), nunca ao registro reutilizável `Exercise`. A posição pode referenciar exercício-base ou variação. A carga é escalar em quilogramas; em exercício bilateral representa os dois lados simetricamente e pode ser apresentada como `10/10 kg`. Não há valores independentes por lado. No drop set, `referenceKg` é a carga de referência/máxima e `techniqueMarker` identifica a técnica; reduções individuais não fazem parte do contrato. Não há prescrição de etapas, descanso ou execução de séries.

Os campos de prescrição são opcionais quando não aplicáveis ou não informados. Este contrato não fixa limites numéricos, regra de arredondamento, intervalo de repetições, taxonomia de falha ou exclusividade entre repetições e duração.

## Snapshot

O snapshot é um valor capturado ao selecionar a ficha, preservado independentemente de mudanças posteriores nos documentos atuais. Ele copia estrutura e ordem dos circuitos, identidade e rótulo de exibição do exercício escolhido, identidade/nome da variação quando houver e a prescrição tal como estava na seleção.

```ts
interface ExerciseDisplaySnapshot {
  selectedExerciseId: ExerciseId;
  baseExerciseId: ExerciseId;
  baseName: string;
  variation?: { id: ExerciseId; name: string };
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

Os IDs e nomes capturados permitem exibir a identidade histórica sem depender exclusivamente das fichas/exercícios atuais. Se `selectedExerciseId` for o ID-base, `variation` fica ausente; se identificar uma variação, `variation.id` deve corresponder a ele. A ordem do array é normativa; não se recalcula consultando a ficha atual. Dados pessoais ou histórico não pertencem ao snapshot público da ficha.

## Marcações, ocorrência e conclusão

Ausência de marcação significa não marcada. A marcação está associada à posição do snapshot, e não ao exercício reutilizável.

```ts
type ExerciseCompletionMarker = "completed" | "partial";
type CompletionSource = "manual" | "automatic";

interface OccurrenceBase {
  id: OccurrenceId;
  ownerId: OwnerId; // proprietário da ocorrência, não necessariamente autor da ficha pública
  workoutSheetId: WorkoutSheetId;
  selectedOn: CivilDate;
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

`HistoricalRecord` é a própria ocorrência concluída, preservando seu ID; não se cria cópia com outra identidade. Pode haver várias ocorrências concluídas para o mesmo `CivilDate`. Uma ocorrência substituída não é conclusão nem item de histórico de treinos concluídos.

## Transições válidas

- Selecionar ficha sem ocorrência ativa cria ocorrência ativa com novo ID, data civil local e snapshot atual.
- Selecionar novamente a mesma ficha ativa retorna/reabre a ocorrência existente, mantendo ID, snapshot e marcações.
- Selecionar ficha diferente com ocorrência ativa só prossegue após confirmação: a ativa passa a `replaced` sem origem de conclusão e uma nova ocorrência ativa é criada com novo ID e snapshot.
- Conclusão manual muda `active` para `completed` com `completionSource: "manual"`, mesmo que exercícios estejam sem marcação ou parcialmente marcados.
- Reconciliação automática muda `active` para `completed` com `completionSource: "automatic"` quando a data civil atual do dispositivo é posterior a `selectedOn`.
- Marcações do exercício ativo podem ser ausentes, `completed` ou `partial`; mudar uma marcação não conclui a ocorrência.
- Estados terminais (`completed`, `replaced`) não voltam a `active`. Selecionar novamente a ficha após sua ocorrência ter sido concluída cria nova ocorrência.

O comportamento de correção de marcações após uma ocorrência terminal não foi decidido; este contrato não define uma operação para essa correção.

## Data e reconciliação idempotente

`CivilDate` representa a data local do dispositivo em `YYYY-MM-DD`, sem armazenar ou converter como instante UTC para decidir o dia do treino. A validação runtime confirma formato e existência da data no calendário.

Ao retomar/usar o app, o cliente compara a data local atual com a data da ocorrência ativa. Se `today > selectedOn`, conclui automaticamente com origem automática e data `today`; se não houver ocorrência ativa ou a data ainda não virou, não altera nada. Repetir a reconciliação após a ocorrência estar concluída é uma operação sem efeito (idempotente). Navegador fechado ou suspenso posterga a gravação até a retomada.

Várias ocorrências concluídas podem compartilhar data civil. A regra de no máximo uma ativa é por proprietário, não por data.

## Invariantes de validação

- IDs de exercício, ficha, circuito, posição, ocorrência e elementos anatômicos são estáveis no respectivo domínio; identidades de posição não se confundem com as de exercício.
- Elemento anatômico customizado tem origem `custom`, proprietário e ID próprios; catálogo do sistema tem origem `catalog`. Grupo muscular e músculo específico são tipos separados mesmo em nível de tipo, e IDs únicos dentro de sua origem/tipo.
- Variação referencia um exercício-base existente, não a si própria nem a outra variação como base. Não há herança implícita de conteúdo.
- O nome do exercício está presente. Não há limite de tamanho aprovado. Informações técnicas são opcionais.
- Papéis musculares aceitos são exatamente `primary`, `secondary` e `stabilizer`; apenas associação de músculo específico recebe papel.
- Referências de exercício das posições e identidades do snapshot devem ser coerentes no momento da seleção. IDs de posição no snapshot e nas marcações devem pertencer aos circuitos capturados.
- Arrays de circuitos e posições preservam a ordem capturada. A mesma identidade de exercício pode aparecer em várias posições.
- Cargas são números em kg; carga bilateral não admite valores por lado. Drop set contém apenas carga de referência e marcador, sem reduções individuais.
- Números informados são finitos. Não se impõem limites, arredondamento, contagem inteira, mínimo de circuitos/posições ou combinações exclusivas que não tenham sido aprovadas.
- Só a ocorrência `active` pode ser concluída ou substituída. Conclusão tem origem manual/automática; substituição não é conclusão.
- Para cada proprietário existe no máximo uma ocorrência `active`; IDs de ocorrência são distintos mesmo quando ficha e data civil se repetem.
- Ocorrência guarda snapshot suficiente para renderizar estrutura, nomes/variações e prescrição histórica sem depender exclusivamente de entidades atuais.
- Ficha disponível e circuitos são publicamente legíveis sem estado separado `draft`/`published`. Edição e operações de ocorrência são privadas ao proprietário; histórico e dados pessoais não são expostos publicamente.

## Concorrência e fronteiras de acesso

O estado ativo deve ser reconciliado pelo cliente no Firebase Spark, sem Cloud Functions ou Cloud Scheduler. Uma implementação futura com persistência precisa fazer a reivindicação/substituição da ocorrência ativa de modo atômico entre abas e dispositivos concorrentes. Uma verificação local isolada não garante a invariante. Este documento não escolhe mecanismo nem estrutura de persistência.

Fichas disponíveis podem ser lidas publicamente. Edição da ficha, seleção, substituição, marcações, conclusão e leitura do histórico pertencem ao proprietário autenticado. A ocorrência e o histórico são privados e nunca devem ser incluídos em respostas públicas de ficha. Os contratos de autorização devem permanecer compatíveis com Firebase Security Rules; este documento não altera regras existentes.

## Limites e questões não definidas

Não incluir UI, CRUD, persistência Firestore, mudanças em Security Rules, IA, cronômetro, registro por série executada, execução independente por lado ou dependências novas. Também não estão aprovados catálogos anatômicos concretos, classificações científicas, limites numéricos, regras de escala/unidade além de kg, regra de arredondamento, edição pós-conclusão ou ordenação visual de múltiplos registros do mesmo dia.
