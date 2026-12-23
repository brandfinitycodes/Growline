import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  arrayUnion,
  arrayRemove,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';

export const lessonService = {
  // Get all lessons for a workspace with completion status for current user
  getLessons: async (workspaceId, currentUserId = null) => {
    if (!workspaceId) return [];

    try {
      const q = query(collection(db, 'lessons'), where('workspace_id', '==', workspaceId));
      const snap = await getDocs(q);
      const lessons = [];

      snap.forEach((docSnap) => {
        const data = docSnap.data();
        const completedBy = data.completed_by || [];
        const isCompletedForMe = currentUserId ? completedBy.includes(currentUserId) : false;

        lessons.push({
          _id: docSnap.id,
          id: docSnap.id,
          completed_by: completedBy,
          isCompletedForMe,
          ...data
        });
      });

      return lessons.sort((a, b) => {
        const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt || 0).getTime();
        const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt || 0).getTime();
        return timeB - timeA;
      });
    } catch (error) {
      console.error('Error fetching lessons:', error);
      throw error;
    }
  },

  // Real-time listener for lessons
  subscribeLessons: (workspaceId, currentUserId, callback) => {
    if (!workspaceId) return () => {};

    const q = query(collection(db, 'lessons'), where('workspace_id', '==', workspaceId));
    return onSnapshot(
      q,
      (snap) => {
        const lessons = [];
        snap.forEach((docSnap) => {
          const data = docSnap.data();
          const completedBy = data.completed_by || [];
          const isCompletedForMe = currentUserId ? completedBy.includes(currentUserId) : false;

          lessons.push({
            _id: docSnap.id,
            id: docSnap.id,
            completed_by: completedBy,
            isCompletedForMe,
            ...data
          });
        });

        lessons.sort((a, b) => {
          const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt || 0).getTime();
          const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt || 0).getTime();
          return timeB - timeA;
        });

        callback(lessons);
      },
      (error) => {
        console.error('Error subscribing to lessons:', error);
      }
    );
  },

  // Create a new training lesson
  createLesson: async (data, createdById) => {
    if (!data.title || !data.title.trim()) throw new Error('Lesson title is required');
    if (!data.workspace_id) throw new Error('Workspace ID is required');

    const lessonData = {
      title: data.title.trim(),
      folder: data.folder || 'New joiner',
      body: data.body || '',
      minutes: Number(data.minutes) || 5,
      youtubeUrl: data.youtubeUrl || '',
      fileName: data.fileName || '',
      fileUrl: data.fileUrl || '',
      workspace_id: data.workspace_id,
      created_by: createdById,
      completed_by: [],
      createdAt: serverTimestamp()
    };

    const docRef = await addDoc(collection(db, 'lessons'), lessonData);
    return {
      _id: docRef.id,
      id: docRef.id,
      ...lessonData
    };
  },

  // Toggle lesson complete for user, and recompute training progress percentage on user profile
  toggleComplete: async (lessonId, currentUserId) => {
    if (!lessonId) throw new Error('Lesson ID is required');
    if (!currentUserId) throw new Error('User ID is required');

    const docRef = doc(db, 'lessons', lessonId);
    const snap = await getDoc(docRef);

    if (!snap.exists()) throw new Error('Lesson not found');

    const lessonData = snap.data();
    const completedBy = lessonData.completed_by || [];
    const isCompleted = completedBy.includes(currentUserId);
    const workspaceId = lessonData.workspace_id;

    if (isCompleted) {
      await updateDoc(docRef, {
        completed_by: arrayRemove(currentUserId)
      });
    } else {
      await updateDoc(docRef, {
        completed_by: arrayUnion(currentUserId)
      });
    }

    // Sync member training percentage in Firestore users collection
    if (workspaceId) {
      try {
        const q = query(collection(db, 'lessons'), where('workspace_id', '==', workspaceId));
        const allLessonsSnap = await getDocs(q);
        const total = allLessonsSnap.size;
        if (total > 0) {
          let count = 0;
          allLessonsSnap.forEach((d) => {
            const list = d.id === lessonId
              ? (isCompleted ? completedBy.filter(u => u !== currentUserId) : [...completedBy, currentUserId])
              : (d.data().completed_by || []);
            if (list.includes(currentUserId)) count++;
          });
          const percentage = Math.round((count / total) * 100);
          await setDoc(doc(db, 'users', currentUserId), {
            training: percentage
          }, { merge: true });
        }
      } catch (err) {
        console.warn('Failed to update member training % in profile:', err);
      }
    }

    return !isCompleted;
  },

  // Delete lesson
  deleteLesson: async (id) => {
    if (!id) throw new Error('Lesson ID is required');
    const docRef = doc(db, 'lessons', id);
    await deleteDoc(docRef);
    return { success: true, id };
  }
};

export default lessonService;
