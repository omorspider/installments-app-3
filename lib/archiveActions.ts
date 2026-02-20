import { DocumentReference, serverTimestamp, updateDoc } from "firebase/firestore";

export async function archiveDoc(ref: DocumentReference) {
  await updateDoc(ref, { isArchived: true, updatedAt: serverTimestamp() });
}

export async function restoreDoc(ref: DocumentReference) {
  await updateDoc(ref, { isArchived: false, updatedAt: serverTimestamp() });
}