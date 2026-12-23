import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  onSnapshot,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';

export const noteService = {
  /**
   * Real-time listener for a user's private notes within a workspace.
   */
  subscribeNotes: (workspaceId, userId, callback) => {
    if (!workspaceId || !userId) return () => {};

    const q = query(collection(db, 'notes'), where('user_id', '==', userId));
    return onSnapshot(
      q,
      (snap) => {
        const notes = [];
        snap.forEach((docSnap) => {
          const data = docSnap.data();
          if (data.workspace_id === workspaceId) {
            notes.push({
              _id: docSnap.id,
              id: docSnap.id,
              ...data
            });
          }
        });

        notes.sort((a, b) => {
          if (Boolean(b.pinned) !== Boolean(a.pinned)) {
            return b.pinned ? 1 : -1;
          }
          const timeA = a.updatedAt?.toDate ? a.updatedAt.toDate().getTime() : new Date(a.updatedAt || 0).getTime();
          const timeB = b.updatedAt?.toDate ? b.updatedAt.toDate().getTime() : new Date(b.updatedAt || 0).getTime();
          return timeB - timeA;
        });

        callback(notes);
      },
      (err) => {
        console.error('Error subscribing to notes:', err);
      }
    );
  },

  /**
   * Create a private note.
   */
  createNote: async (workspaceId, userId, { title, content, category = 'Meeting' }) => {
    if (!workspaceId || !userId) throw new Error('Workspace and user are required');
    const docRef = await addDoc(collection(db, 'notes'), {
      workspace_id: workspaceId,
      user_id: userId,
      title: title.trim(),
      content: content.trim(),
      category,
      pinned: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return docRef.id;
  },

  /**
   * Update a private note.
   */
  updateNote: async (noteId, updates) => {
    await updateDoc(doc(db, 'notes', noteId), {
      ...updates,
      updatedAt: serverTimestamp()
    });
  },

  /**
   * Delete a private note.
   */
  deleteNote: async (noteId) => {
    await deleteDoc(doc(db, 'notes', noteId));
  }
};

export default noteService;
