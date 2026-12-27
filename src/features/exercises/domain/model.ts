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

/**
 * Primary classification is a single academic muscle or muscle-group label.
 * Both kinds occupy the same classification level; there is no parent/child
 * hierarchy between a muscle group and an individual muscle.
 */
export interface ExercisePrimaryClassification {
  kind: "muscle-group" | "specific-muscle";
  name: string;
}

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

const exerciseNameCollator = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });

export interface Exercise {
  id: ExerciseId;
  name: string;
  /** Optional only while existing Firebase records are being classified. */
  primaryClassification?: ExercisePrimaryClassification;
  execution: ExerciseExecutionDefinition;
  anatomy?: ExerciseAnatomy;
  biomechanics?: BiomechanicalAttribute[];
}

export interface ExerciseClassificationGroup<T extends Pick<Exercise, "name" | "primaryClassification"> = Exercise> {
  key: string;
  label: string;
  classification?: ExercisePrimaryClassification;
  exercises: T[];
}

export function sortExercisesByName<T extends Pick<Exercise, "name">>(exercises: readonly T[]): T[] {
  return [...exercises].sort((left, right) => exerciseNameCollator.compare(left.name, right.name));
}

/** Sort by primary classification name, then by exercise name. Unclassified records come last. */
export function sortExercisesByPrimaryClassification<T extends Pick<Exercise, "name" | "primaryClassification">>(exercises: readonly T[]): T[] {
  return [...exercises].sort((left, right) => {
    const leftClass = left.primaryClassification?.name.trim() ?? "";
    const rightClass = right.primaryClassification?.name.trim() ?? "";
    if (!leftClass && rightClass) return 1;
    if (leftClass && !rightClass) return -1;
    const byClassification = exerciseNameCollator.compare(leftClass, rightClass);
    const byKind = (left.primaryClassification?.kind ?? "").localeCompare(right.primaryClassification?.kind ?? "");
    return byClassification || byKind || exerciseNameCollator.compare(left.name, right.name);
  });
}

/** Group the library alphabetically by primary classification, preserving no caller-owned array order. */
export function groupExercisesByPrimaryClassification<T extends Pick<Exercise, "name" | "primaryClassification">>(exercises: readonly T[]): ExerciseClassificationGroup<T>[] {
  const groups = new Map<string, ExerciseClassificationGroup<T>>();
  for (const exercise of exercises) {
    const classification = exercise.primaryClassification;
    const label = classification?.name.trim() || "Classificação pendente";
    const key = classification
      ? classification.kind + ":" + label.toLocaleLowerCase("pt-BR")
      : "unclassified";
    const existing = groups.get(key);
    if (existing) existing.exercises.push(exercise);
    else groups.set(key, { key, label, ...(classification ? { classification } : {}), exercises: [exercise] });
  }

  return [...groups.values()]
    .sort((left, right) => {
      if (!left.classification && right.classification) return 1;
      if (left.classification && !right.classification) return -1;
      const byLabel = exerciseNameCollator.compare(left.label, right.label);
      return byLabel || (left.classification?.kind ?? "").localeCompare(right.classification?.kind ?? "");
    })
    .map((group) => ({ ...group, exercises: sortExercisesByName(group.exercises) }));
}

export function validateExercise(value: unknown): string[] {
  const errors: string[] = [];
  if (!record(value)) return ["exercise must be an object"];
  // relationship is accepted only as a legacy read-compatibility field. It is
  // not part of the Exercise contract and is never written by the application.
  onlyKeys(value, ["id", "name", "relationship", "primaryClassification", "execution", "anatomy", "biomechanics"], "exercise", errors);
  if (!nonEmptyString(value.id)) errors.push("id must be a non-empty string");
  if (!nonEmptyString(value.name)) errors.push("name must be a non-empty string");
  if (value.relationship !== undefined) validateLegacyRelationship(value.relationship, errors);
  if (value.primaryClassification !== undefined) {
    if (!record(value.primaryClassification)) errors.push("primaryClassification must be an object");
    else {
      onlyKeys(value.primaryClassification, ["kind", "name"], "primaryClassification", errors);
      if (value.primaryClassification.kind !== "muscle-group" && value.primaryClassification.kind !== "specific-muscle") {
        errors.push("primaryClassification.kind must be muscle-group or specific-muscle");
      }
      if (!nonEmptyString(value.primaryClassification.name) || value.primaryClassification.name.trim().length === 0) {
        errors.push("primaryClassification.name must be a non-empty string");
      }
    }
  }
  if (!validateExecution(value.execution, errors)) { /* errors collected */ }
  if (value.anatomy !== undefined) validateAnatomy(value.anatomy, errors);
  if (value.biomechanics !== undefined) validateBiomechanics(value.biomechanics, errors);
  return errors;
}

function validateLegacyRelationship(value: unknown, errors: string[]): void {
  if (!record(value)) { errors.push("legacy relationship must be an object"); return; }
  if (value.kind === "base") {
    onlyKeys(value, ["kind"], "legacy relationship", errors);
  } else if (value.kind === "variation") {
    onlyKeys(value, ["kind", "baseExerciseId"], "legacy relationship", errors);
    if (!nonEmptyString(value.baseExerciseId)) errors.push("legacy relationship.baseExerciseId must be a non-empty string");
  } else {
    errors.push("legacy relationship.kind is invalid");
  }
}

/**
 * Validates a new exercise write. Legacy relationships and unclassified records
 * remain readable during cleanup, but cannot be created or saved again.
 */
export function validateExerciseForWrite(value: unknown): string[] {
  const errors = validateExercise(value);
  if (!record(value)) return errors;
  if ("relationship" in value) errors.push("relationship is legacy and cannot be written");
  if (value.primaryClassification === undefined) {
    errors.push("primaryClassification is required for new exercise writes");
  }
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
    const valueErrors = validateExercise(item);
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
