import { 
  collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, 
  query, where, DocumentData, QueryConstraint, onSnapshot
} from 'firebase/firestore';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './errors';

export async function createDocument(path: string, docId: string, data: any) {
  try {
    const docRef = doc(db, path, docId);
    await setDoc(docRef, data);
    return { ...data, id: docId };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addDocument(path: string, data: any) {
  try {
    const colRef = collection(db, path);
    const docRef = doc(colRef);
    await setDoc(docRef, data);
    return { ...data, id: docRef.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateDocument(path: string, docId: string, data: any) {
  try {
    const docRef = doc(db, path, docId);
    await updateDoc(docRef, data);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${path}/${docId}`);
  }
}

export async function deleteDocument(path: string, docId: string) {
  try {
    const docRef = doc(db, path, docId);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${path}/${docId}`);
  }
}

export async function getDocument(path: string, docId: string) {
  try {
    const docRef = doc(db, path, docId);
    const snapshot = await getDoc(docRef);
    if (snapshot.exists()) {
      return { ...snapshot.data(), id: snapshot.id };
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${path}/${docId}`);
  }
}

export async function listDocuments(path: string, constraints: QueryConstraint[] = []) {
  try {
    const colRef = collection(db, path);
    const q = query(colRef, ...constraints);
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeToDocuments(path: string, constraints: QueryConstraint[], callback: (data: any[]) => void) {
  const colRef = collection(db, path);
  const q = query(colRef, ...constraints);
  
  return onSnapshot(q, (snapshot) => {
    callback(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })));
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, path);
  });
}
