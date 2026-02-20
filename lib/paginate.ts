import { QueryDocumentSnapshot } from "firebase/firestore";

export type PageState<T> = {
  items: T[];
  lastDoc: QueryDocumentSnapshot | null;
  done: boolean;
};

export function initPage<T>(): PageState<T> {
  return { items: [], lastDoc: null, done: false };
}