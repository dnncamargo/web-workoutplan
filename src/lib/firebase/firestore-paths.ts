export function assertFirestoreDocumentId(value: string, label: string): void {
  if (!value || value === "." || value === ".." || value.includes("/")) {
    throw new Error(label + " must be a non-empty Firestore document ID without path separators.");
  }
}
