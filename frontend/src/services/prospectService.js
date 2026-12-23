import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';

export const prospectService = {
  // Get all prospects for a workspace
  getProspects: async (workspaceId) => {
    if (!workspaceId) return [];

    try {
      const q = query(collection(db, 'prospects'), where('workspace_id', '==', workspaceId));
      const snap = await getDocs(q);
      const prospects = [];

      snap.forEach((docSnap) => {
        const data = docSnap.data();
        prospects.push({
          _id: docSnap.id,
          id: docSnap.id,
          ...data
        });
      });

      return prospects.sort((a, b) => {
        const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt || 0).getTime();
        const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt || 0).getTime();
        return timeB - timeA;
      });
    } catch (error) {
      console.error('Error fetching prospects:', error);
      throw error;
    }
  },

  // Real-time listener for prospects
  subscribeProspects: (workspaceId, callback) => {
    if (!workspaceId) return () => {};

    const q = query(collection(db, 'prospects'), where('workspace_id', '==', workspaceId));
    return onSnapshot(
      q,
      (snap) => {
        const prospects = [];
        snap.forEach((docSnap) => {
          prospects.push({
            _id: docSnap.id,
            id: docSnap.id,
            ...docSnap.data()
          });
        });

        prospects.sort((a, b) => {
          const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt || 0).getTime();
          const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt || 0).getTime();
          return timeB - timeA;
        });

        callback(prospects);
      },
      (error) => {
        console.error('Error subscribing to prospects:', error);
      }
    );
  },

  // Add a new prospect
  addProspect: async (data, ownerId, ownerName = 'Member') => {
    if (!data.name || !data.mobile) throw new Error('Name and mobile are required');
    if (!data.workspace_id) throw new Error('Workspace ID is required');

    const prospectData = {
      name: data.name.trim(),
      mobile: data.mobile.trim(),
      city: data.city || '',
      source: data.source || '',
      stage: data.stage || 'New',
      nextDate: data.nextDate || null,
      note: data.note || '',
      workspace_id: data.workspace_id,
      owner: ownerId,
      owner_name: ownerName,
      createdAt: serverTimestamp()
    };

    const docRef = await addDoc(collection(db, 'prospects'), prospectData);
    return {
      _id: docRef.id,
      id: docRef.id,
      ...prospectData
    };
  },

  // Update prospect details or stage
  updateProspect: async (prospectId, updates) => {
    if (!prospectId) throw new Error('Prospect ID is required');
    const docRef = doc(db, 'prospects', prospectId);
    await updateDoc(docRef, updates);
    return { _id: prospectId, id: prospectId, ...updates };
  },

  // Delete a prospect
  deleteProspect: async (prospectId) => {
    if (!prospectId) throw new Error('Prospect ID is required');
    const docRef = doc(db, 'prospects', prospectId);
    await deleteDoc(docRef);
    return { success: true, id: prospectId };
  }
};

export default prospectService;
