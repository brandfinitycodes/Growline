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

export const goalService = {
  /**
   * Real-time listener for a user's personal goals within a workspace.
   */
  subscribeGoals: (workspaceId, userId, callback) => {
    if (!workspaceId || !userId) return () => {};

    const q = query(collection(db, 'goals'), where('user_id', '==', userId));
    return onSnapshot(
      q,
      (snap) => {
        const goals = [];
        snap.forEach((docSnap) => {
          const data = docSnap.data();
          if (data.workspace_id === workspaceId) {
            goals.push({
              _id: docSnap.id,
              id: docSnap.id,
              ...data
            });
          }
        });

        goals.sort((a, b) => {
          const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt || 0).getTime();
          const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt || 0).getTime();
          return timeB - timeA;
        });

        callback(goals);
      },
      (err) => {
        console.error('Error subscribing to goals:', err);
      }
    );
  },

  /**
   * Create a new personal goal (Daily / Weekly / Monthly).
   */
  createGoal: async (workspaceId, userId, { title, period = 'Daily', target = 5 }) => {
    if (!workspaceId || !userId) throw new Error('Workspace and user are required');
    const docRef = await addDoc(collection(db, 'goals'), {
      workspace_id: workspaceId,
      user_id: userId,
      title: title.trim(),
      period,
      target: Math.max(1, Number(target) || 1),
      current: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return docRef.id;
  },

  /**
   * Update current progress or details of a goal.
   */
  updateGoal: async (goalId, updates) => {
    await updateDoc(doc(db, 'goals', goalId), {
      ...updates,
      updatedAt: serverTimestamp()
    });
  },

  /**
   * Delete a goal.
   */
  deleteGoal: async (goalId) => {
    await deleteDoc(doc(db, 'goals', goalId));
  }
};

export default goalService;
