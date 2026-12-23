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

export const taskService = {
  // Fetch tasks for a workspace (one-time)
  getTasks: async (workspaceId) => {
    if (!workspaceId) return [];

    try {
      const q = query(collection(db, 'tasks'), where('workspace_id', '==', workspaceId));
      const snap = await getDocs(q);
      const tasks = [];

      snap.forEach((docSnap) => {
        const data = docSnap.data();
        tasks.push({
          _id: docSnap.id,
          id: docSnap.id,
          title: data.title || '',
          description: data.description || '',
          status: data.status || 'Todo',
          workspace_id: data.workspace_id,
          assigned_to: data.assigned_to !== undefined ? data.assigned_to : null,
          created_by: data.created_by || null,
          due_date: data.due_date || null,
          createdAt: data.createdAt,
          ...data
        });
      });

      // Sort newest first in memory
      return tasks.sort((a, b) => {
        const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : (new Date(a.createdAt || 0)).getTime();
        const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : (new Date(b.createdAt || 0)).getTime();
        return timeB - timeA;
      });
    } catch (error) {
      console.error('Error fetching tasks from Firestore:', error);
      throw error;
    }
  },

  // Real-time listener for tasks in a workspace
  subscribeTasks: (workspaceId, callback) => {
    if (!workspaceId) return () => {};

    const q = query(collection(db, 'tasks'), where('workspace_id', '==', workspaceId));
    return onSnapshot(
      q,
      (snap) => {
        const tasks = [];
        snap.forEach((docSnap) => {
          const data = docSnap.data();
          tasks.push({
            _id: docSnap.id,
            id: docSnap.id,
            title: data.title || '',
            description: data.description || '',
            status: data.status || 'Todo',
            workspace_id: data.workspace_id,
            assigned_to: data.assigned_to !== undefined ? data.assigned_to : null,
            created_by: data.created_by || null,
            due_date: data.due_date || null,
            createdAt: data.createdAt,
            ...data
          });
        });

        // Sort newest first
        tasks.sort((a, b) => {
          const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : (new Date(a.createdAt || 0)).getTime();
          const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : (new Date(b.createdAt || 0)).getTime();
          return timeB - timeA;
        });

        callback(tasks);
      },
      (error) => {
        console.error('Error subscribing to tasks:', error);
      }
    );
  },

  // Check if a task applies to a specific user (supports everyone, single assignee, or downline group)
  isTaskAssignedToUser: (task, userId) => {
    if (!task) return false;
    const uid = userId?.toString();
    if (Array.isArray(task.assigned_to_ids) && task.assigned_to_ids.length > 0) {
      return Boolean(uid && task.assigned_to_ids.map(String).includes(uid));
    }
    if (!task.assigned_to) return true; // Everyone
    const assignedId = typeof task.assigned_to === 'object' ? (task.assigned_to._id || task.assigned_to.id) : task.assigned_to;
    return assignedId?.toString() === uid;
  },

  // Create a new task (assigned_to: null indicates "everyone", or assigned_to_ids for member/downline groups)
  createTask: async (
    {
      title,
      description = '',
      workspace_id,
      assigned_to = null,
      assigned_to_ids = null,
      assigned_scope = 'everyone',
      assigned_root_id = null,
      assigned_root_name = null,
      due_date = null
    },
    currentUserId
  ) => {
    if (!title || !title.trim()) throw new Error('Task title is required');
    if (!workspace_id) throw new Error('Workspace ID is required');

    const taskData = {
      title: title.trim(),
      description: (description || '').trim(),
      workspace_id,
      assigned_to: assigned_to !== undefined ? assigned_to : null,
      assigned_to_ids: Array.isArray(assigned_to_ids) && assigned_to_ids.length > 0 ? assigned_to_ids : null,
      assigned_scope: assigned_scope || 'everyone',
      assigned_root_id: assigned_root_id || null,
      assigned_root_name: assigned_root_name || null,
      created_by: currentUserId || null,
      status: 'Todo',
      due_date: due_date || null,
      createdAt: serverTimestamp()
    };

    const docRef = await addDoc(collection(db, 'tasks'), taskData);

    return {
      _id: docRef.id,
      id: docRef.id,
      ...taskData
    };
  },

  // Update a task (e.g. status, title, description, assigned_to)
  updateTask: async (taskId, updates) => {
    if (!taskId) throw new Error('Task ID is required');
    const docRef = doc(db, 'tasks', taskId);
    await updateDoc(docRef, updates);
    return { _id: taskId, id: taskId, ...updates };
  },

  // Delete a task
  deleteTask: async (taskId) => {
    if (!taskId) throw new Error('Task ID is required');
    const docRef = doc(db, 'tasks', taskId);
    await deleteDoc(docRef);
    return { success: true, id: taskId };
  }
};

export default taskService;
