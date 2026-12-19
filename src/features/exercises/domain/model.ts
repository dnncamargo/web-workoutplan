export type Id<Kind extends string> = string & { readonly __brand: Kind };
export type OwnerId = Id<"OwnerId">;
export type ExerciseId = Id<"ExerciseId">;
export type ExerciseStepId = Id<"ExerciseStepId">;

export type MuscleGroupElement =
  | { kind: "muscle-group"; source: "catalog"; id: string; name: string }
  | { kind: "muscle-group"; source: "custom"; ownerId: OwnerId; id: string; name: string };
export type SpecificMuscleElement =
  | { kind: "specific-muscle"; source: "catalog"; id: string; name: string }
  | { kind: "specific-muscle"; source: "custom"; ownerId: OwnerId; id: string; name: string };
export type MuscleRole = "primary" | "secondary" | "stabilizer";
export interface ExerciseAnatomy {
  muscleGroups?: MuscleGroupElement[];
  muscles?: Array<{ muscle: SpecificMuscleElement; role: MuscleRole }>;
}
export type BiomechanicalValue = string | number | boolean;
export type BiomechanicalAttribute = { attribute: string; value: BiomechanicalValue };
export interface ConjugatedExerciseStepDefinition { id: ExerciseStepId; name: string; instruction?: string }
export type ExerciseExecutionDefinition =
  | { kind: "single" }
  | { kind: "conjugated"; steps: ConjugatedExerciseStepDefinition[] };
export type ExerciseRelationship = { kind: "base" } | { kind: "variation"; baseExerciseId: ExerciseId };

const exerciseNameCollator = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });

export function sortExercisesByName<T extends Pick<Exercise, "name">>(exercises: readonly T[]): T[] {
  return [...exercises].sort((left, right) => exerciseNameCollator.compare(left.name, right.name));
}
export interface Exercise {
  id: ExerciseId;
  name: string;
  relationship: ExerciseRelationship;
  execution: ExerciseExecutionDefinition;
  anatomy?: ExerciseAnatomy;
  biomechanics?: BiomechanicalAttribute[];
}

export function validateExercise(value: unknown, exercises: readonly Exercise[] = []): string[] {
  const errors: string[] = [];
  if (!record(value)) return ["exercise must be an object"];
  onlyKeys(value, ["id", "name", "relationship", "execution", "anatomy", "biomechanics"], "exercise", errors);
  if (!nonEmptyString(value.id)) errors.push("id must be a non-empty string");
  if (!nonEmptyString(value.name)) errors.push("name must be a non-empty string");
  if (!record(value.relationship) || (value.relationship.kind !== "base" && value.relationship.kind !== "variation")) {
    errors.push("relationship.kind must be base or variation");
  } else if (value.relationship.kind === "base") {
    onlyKeys(value.relationship, ["kind"], "relationship", errors);
  } else {
    onlyKeys(value.relationship, ["kind", "baseExerciseId"], "relationship", errors);
    const baseId = value.relationship.baseExerciseId;
    if (baseId === value.id) errors.push("relationship.baseExerciseId cannot reference itself");
    const base = exercises.find((item) => item.id === baseId);
    if (!base) errors.push("relationship.baseExerciseId must reference an existing exercise");
    else if (base.relationship.kind !== "base") errors.push("relationship.baseExerciseId must reference a base exercise");
  }
  if (!validateExecution(value.execution, errors)) { /* errors collected */ }
  if (value.anatomy !== undefined) validateAnatomy(value.anatomy, errors);
  if (value.biomechanics !== undefined) validateBiomechanics(value.biomechanics, errors);
  return errors;
}

export function validateExerciseCollection(exercises: readonly unknown[]): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  exercises.forEach((item, index) => {
    if (record(item) && typeof item.id === "string") {
      if (ids.has(item.id)) errors.push(`exercises[${index}].id must be unique`);
      ids.add(item.id);
    }
  });
  exercises.forEach((item, index) => {
    const references = exercises.filter((candidate): candidate is Exercise => record(candidate) && typeof candidate.id === "string" && record(candidate.relationship) && candidate.relationship.kind === "base" && validateExercise(candidate).length === 0);
    const valueErrors = validateExercise(item, references);
    errors.push(...valueErrors.map((error) => `exercises[${index}].${error}`));
  });
  return errors;
}

function validateExecution(value: unknown, errors: string[]): boolean {
  if (!record(value) || (value.kind !== "single" && value.kind !== "conjugated")) {
    errors.push("execution.kind must be single or conjugated"); return false;
  }
  if (value.kind === "single") { onlyKeys(value, ["kind"], "execution", errors); return true; }
  onlyKeys(value, ["kind", "steps"], "execution", errors);
  if (!Array.isArray(value.steps) || value.steps.length < 2) { errors.push("execution.steps must contain at least two steps"); return false; }
  const ids = new Set<string>();
  value.steps.forEach((step, index) => {
    if (!record(step) || !nonEmptyString(step.id) || !nonEmptyString(step.name)) { errors.push(`execution.steps[${index}] must have id and name`); return; }
    onlyKeys(step, ["id", "name", "instruction"], `execution.steps[${index}]`, errors);
    if (ids.has(step.id)) errors.push(`execution.steps[${index}].id must be unique`);
    ids.add(step.id);
    if (step.instruction !== undefined && typeof step.instruction !== "string") errors.push(`execution.steps[${index}].instruction must be a string`);
  });
  return true;
}
function validateAnatomy(value: unknown, errors: string[]): void {
  if (!record(value)) { errors.push("anatomy must be an object"); return; }
  onlyKeys(value, ["muscleGroups", "muscles"], "anatomy", errors);
  if (value.muscleGroups !== undefined) {
    validateElements(value.muscleGroups, "muscle-group", errors, "anatomy.muscleGroups");
    validateElementIdentities(value.muscleGroups, "anatomy.muscleGroups", errors);
  }
  if (value.muscles !== undefined) {
    if (!Array.isArray(value.muscles)) errors.push("anatomy.muscles must be an array");
    else {
      const elements: unknown[] = [];
      value.muscles.forEach((item, i) => {
        if (record(item)) onlyKeys(item, ["muscle", "role"], `anatomy.muscles[${i}]`, errors);
        if (!record(item) || !["primary", "secondary", "stabilizer"].includes(String(item.role))) errors.push(`anatomy.muscles[${i}].role is invalid`);
        if (!record(item) || !validElement(item.muscle, "specific-muscle")) errors.push(`anatomy.muscles[${i}].muscle is invalid`);
        else elements.push(item.muscle);
      });
      validateElementIdentities(elements, "anatomy.muscles", errors);
    }
  }
}
function validateElementIdentities(elements: unknown, path: string, errors: string[]): void {
  if (!Array.isArray(elements)) return;
  const identities = new Set<string>();
  elements.forEach((item, index) => {
    if (!record(item) || typeof item.id !== "string" || typeof item.source !== "string") return;
    const identity = `${item.source}:${item.source === "custom" ? String(item.ownerId) : ""}:${item.id}`;
    if (identities.has(identity)) errors.push(`${path}[${index}] identity must be unique`);
    identities.add(identity);
  });
}
function validateElements(value: unknown, kind: string, errors: string[], path: string): void {
  if (!Array.isArray(value)) { errors.push(`${path} must be an array`); return; }
  value.forEach((item, i) => { if (!validElement(item, kind)) errors.push(`${path}[${i}] is invalid`); });
}
function validElement(value: unknown, kind: string): boolean {
  if (!record(value) || value.kind !== kind || !["catalog", "custom"].includes(String(value.source)) || !nonEmptyString(value.id) || !nonEmptyString(value.name)) return false;
  const keys = value.source === "custom" ? ["kind", "source", "ownerId", "id", "name"] : ["kind", "source", "id", "name"];
  if (Object.keys(value).some((key) => !keys.includes(key))) return false;
  return value.source !== "custom" || nonEmptyString(value.ownerId);
}
function validateBiomechanics(value: unknown, errors: string[]): void {
  if (!Array.isArray(value)) { errors.push("biomechanics must be an array"); return; }
  value.forEach((item, i) => {
    if (!record(item) || typeof item.attribute !== "string" || !(typeof item.value === "string" || typeof item.value === "boolean" || (typeof item.value === "number" && Number.isFinite(item.value)))) errors.push(`biomechanics[${i}] must contain an attribute and finite scalar value`);
    else onlyKeys(item, ["attribute", "value"], `biomechanics[${i}]`, errors);
  });
}
function record(value: unknown): value is Record<string, unknown> { return typeof value === "object" && value !== null && !Array.isArray(value); }
function nonEmptyString(value: unknown): value is string { return typeof value === "string" && value.length > 0; }
function onlyKeys(value: Record<string, unknown>, allowed: string[], path: string, errors: string[]): void {
  for (const key of Object.keys(value)) if (!allowed.includes(key)) errors.push(`${path}.${key} is not allowed`);
}
