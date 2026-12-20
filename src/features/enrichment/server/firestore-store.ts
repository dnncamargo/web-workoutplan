import type {
  FirestoreDocument,
  FirestoreTransaction,
} from "./firestore-rest.ts";

export interface FirestoreDataStore {
  get(path: string): Promise<FirestoreDocument | null>;
  list(path: string, pageSize?: number): Promise<FirestoreDocument[]>;
  transaction<T>(
    work: (tx: FirestoreTransaction) => Promise<T>,
    attempts?: number,
  ): Promise<T>;
}
