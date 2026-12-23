import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  onSnapshot,
  arrayUnion,
  increment,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';

export const feedService = {
  // Get all feed posts for a workspace
  getPosts: async (workspaceId) => {
    if (!workspaceId) return [];

    try {
      const q = query(collection(db, 'posts'), where('workspace_id', '==', workspaceId));
      const snap = await getDocs(q);
      const posts = [];

      snap.forEach((docSnap) => {
        posts.push({
          _id: docSnap.id,
          id: docSnap.id,
          downloads: 0,
          downloaded_by: [],
          ...docSnap.data()
        });
      });

      return posts.sort((a, b) => {
        const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt || 0).getTime();
        const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt || 0).getTime();
        return timeB - timeA;
      });
    } catch (error) {
      console.error('Error fetching posts:', error);
      throw error;
    }
  },

  // Real-time listener for posts (capped to maxItems for fast initial load)
  subscribePosts: (workspaceId, callback, maxItems = 50) => {
    if (!workspaceId) return () => {};

    const q = query(collection(db, 'posts'), where('workspace_id', '==', workspaceId), limit(maxItems));
    return onSnapshot(
      q,
      (snap) => {
        const posts = [];
        snap.forEach((docSnap) => {
          posts.push({
            _id: docSnap.id,
            id: docSnap.id,
            downloads: 0,
            downloaded_by: [],
            ...docSnap.data()
          });
        });

        posts.sort((a, b) => {
          const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt || 0).getTime();
          const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt || 0).getTime();
          return timeB - timeA;
        });

        callback(posts);
      },
      (error) => {
        console.error('Error subscribing to posts:', error);
      }
    );
  },

  // Create new post / flyer
  createPost: async (data, authorId, authorName = 'Leader') => {
    if (!data.text || !data.text.trim()) throw new Error('Post text is required');
    if (!data.workspace_id) throw new Error('Workspace ID is required');

    const postData = {
      text: data.text.trim(),
      imageUrl: data.imageUrl || null,
      workspace_id: data.workspace_id,
      author: authorId,
      author_name: authorName,
      downloads: 0,
      downloaded_by: [],
      createdAt: serverTimestamp()
    };

    const docRef = await addDoc(collection(db, 'posts'), postData);
    return {
      _id: docRef.id,
      id: docRef.id,
      ...postData
    };
  },

  // Record a download of a post
  recordDownload: async (postId, userId, userName = 'Member') => {
    if (!postId) throw new Error('Post ID is required');
    const docRef = doc(db, 'posts', postId);

    await updateDoc(docRef, {
      downloads: increment(1),
      downloaded_by: arrayUnion({
        userId,
        userName,
        downloadedAt: new Date().toISOString()
      })
    });

    return { success: true };
  },

  // Delete a post
  deletePost: async (id) => {
    if (!id) throw new Error('Post ID is required');
    const docRef = doc(db, 'posts', id);
    await deleteDoc(docRef);
    return { success: true, id };
  }
};

export default feedService;
