import {
  collection,
  doc,
  getDocs,
  addDoc,
  deleteDoc,
  query,
  where,
  limit,
  onSnapshot,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';

export const announcementService = {
  // Get all announcements for a workspace
  getAnnouncements: async (workspaceId) => {
    if (!workspaceId) return [];

    try {
      const q = query(collection(db, 'announcements'), where('workspace_id', '==', workspaceId));
      const snap = await getDocs(q);
      const announcements = [];

      snap.forEach((docSnap) => {
        announcements.push({
          _id: docSnap.id,
          id: docSnap.id,
          ...docSnap.data()
        });
      });

      return announcements.sort((a, b) => {
        const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt || 0).getTime();
        const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt || 0).getTime();
        return timeB - timeA;
      });
    } catch (error) {
      console.error('Error fetching announcements:', error);
      throw error;
    }
  },

  // Real-time listener for announcements (capped to maxItems for fast initial load)
  subscribeAnnouncements: (workspaceId, callback, maxItems = 50) => {
    if (!workspaceId) return () => {};

    const q = query(collection(db, 'announcements'), where('workspace_id', '==', workspaceId), limit(maxItems));
    return onSnapshot(
      q,
      (snap) => {
        const announcements = [];
        snap.forEach((docSnap) => {
          announcements.push({
            _id: docSnap.id,
            id: docSnap.id,
            ...docSnap.data()
          });
        });

        announcements.sort((a, b) => {
          const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt || 0).getTime();
          const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt || 0).getTime();
          return timeB - timeA;
        });

        callback(announcements);
      },
      (error) => {
        console.error('Error subscribing to announcements:', error);
      }
    );
  },

  // Create new announcement
  createAnnouncement: async (data, authorId, authorName = 'Leader') => {
    if (!data.title || !data.body) throw new Error('Title and body are required');
    if (!data.workspace_id) throw new Error('Workspace ID is required');

    const announcementData = {
      title: data.title.trim(),
      body: data.body.trim(),
      workspace_id: data.workspace_id,
      author: authorId,
      author_name: authorName,
      createdAt: serverTimestamp()
    };

    const docRef = await addDoc(collection(db, 'announcements'), announcementData);
    return {
      _id: docRef.id,
      id: docRef.id,
      ...announcementData
    };
  },

  // Delete announcement
  deleteAnnouncement: async (id) => {
    if (!id) throw new Error('Announcement ID is required');
    const docRef = doc(db, 'announcements', id);
    await deleteDoc(docRef);
    return { success: true, id };
  }
};

export default announcementService;
