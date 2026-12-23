import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';

export const workspaceService = {
  // Generate random human-friendly invite code e.g. "GL-7X9K2M"
  generateInviteCode: () => {
    const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let code = 'GL-';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  },

  // Ensure a user has an active invite code in Firestore users and invites collections
  ensureUserInviteCode: async (user, workspaceId, workspaceName = '') => {
    if (!user) return null;
    const userId = user.uid || user.id || user._id;
    if (!userId) return null;

    let code = user.invite_code;

    if (!code) {
      code = workspaceService.generateInviteCode();
      try {
        await setDoc(doc(db, 'users', userId), { invite_code: code }, { merge: true });
      } catch (err) {
        console.warn('Could not update user with invite_code:', err);
      }
    }

    // Ensure invites document exists for this code
    if (code && workspaceId) {
      try {
        const inviteDocRef = doc(db, 'invites', code);
        const snap = await getDoc(inviteDocRef);
        if (!snap.exists()) {
          await setDoc(inviteDocRef, {
            code,
            workspace_id: workspaceId,
            workspace_name: workspaceName || 'Workspace',
            sponsor_id: userId,
            sponsor_name: user.name || 'Member',
            sponsor_role: user.role || 'Member',
            created_by: userId,
            createdAt: serverTimestamp()
          });
        }
      } catch (err) {
        console.warn('Could not ensure invites doc:', err);
      }
    }

    return code;
  },

  // Retrieve and validate invite details from /invites/{code}
  getInviteDetails: async (code) => {
    if (!code || !code.trim()) return { valid: false, error: 'No code provided' };
    const cleanedCode = code.trim().toUpperCase();

    try {
      const inviteRef = doc(db, 'invites', cleanedCode);
      const snap = await getDoc(inviteRef);

      if (snap.exists()) {
        const data = snap.data();
        return {
          valid: true,
          code: cleanedCode,
          workspace_id: data.workspace_id,
          workspace_name: data.workspace_name || 'Workspace',
          sponsor_id: data.sponsor_id || null,
          sponsor_name: data.sponsor_name || 'Member',
          sponsor_role: data.sponsor_role || 'Member'
        };
      }

      // Fallback: check users collection by invite_code
      const q = query(collection(db, 'users'), where('invite_code', '==', cleanedCode));
      const userSnap = await getDocs(q);
      if (!userSnap.empty) {
        const u = userSnap.docs[0].data();
        return {
          valid: true,
          code: cleanedCode,
          workspace_id: u.workspace_id,
          workspace_name: 'Workspace',
          sponsor_id: userSnap.docs[0].id,
          sponsor_name: u.name || 'Member',
          sponsor_role: u.role || 'Member'
        };
      }

      return { valid: false, error: 'Invite code not found or expired' };
    } catch (err) {
      console.error('Error fetching invite details:', err);
      return { valid: false, error: err.message || 'Failed to validate invite code' };
    }
  },

  // Leader placement invite creation:
  // Leader selects a sponsor from the team roster and gets a shareable invite code/link for that sponsor
  getOrCreatePlacementInvite: async (workspaceId, workspaceName, sponsorUser, currentUserId) => {
    if (!workspaceId || !sponsorUser) throw new Error('Workspace and sponsor are required');
    const sponsorId = sponsorUser._id || sponsorUser.id || sponsorUser.uid;
    const sponsorName = sponsorUser.name || 'Member';
    const sponsorRole = sponsorUser.role || 'Member';

    // 1. If sponsor already has an invite code, ensure it exists in `invites` collection
    let code = sponsorUser.invite_code;
    if (code) {
      try {
        const inviteDocRef = doc(db, 'invites', code);
        const snap = await getDoc(inviteDocRef);
        if (!snap.exists()) {
          await setDoc(inviteDocRef, {
            code,
            workspace_id: workspaceId,
            workspace_name: workspaceName || 'Workspace',
            sponsor_id: sponsorId,
            sponsor_name: sponsorName,
            sponsor_role: sponsorRole,
            created_by: currentUserId,
            createdAt: serverTimestamp()
          });
        }
        return { code, sponsor_id: sponsorId, sponsor_name: sponsorName };
      } catch (e) {
        console.warn('Error checking existing code doc:', e);
      }
    }

    // 2. Otherwise generate a new invite code and save to sponsor user doc & invites collection
    code = workspaceService.generateInviteCode();
    try {
      await setDoc(doc(db, 'users', sponsorId), { invite_code: code }, { merge: true });
      await setDoc(doc(db, 'invites', code), {
        code,
        workspace_id: workspaceId,
        workspace_name: workspaceName || 'Workspace',
        sponsor_id: sponsorId,
        sponsor_name: sponsorName,
        sponsor_role: sponsorRole,
        created_by: currentUserId,
        createdAt: serverTimestamp()
      });
    } catch (e) {
      console.warn('Error creating placement invite:', e);
    }

    return { code, sponsor_id: sponsorId, sponsor_name: sponsorName };
  },

  // Get all workspaces the user owns or belongs to
  getWorkspaces: async (userId, userWorkspaceId = null) => {
    if (!userId) return [];
    const workspaces = [];
    const seenIds = new Set();

    try {
      // 1. Fetch workspaces owned by user
      const ownedQuery = query(collection(db, 'workspaces'), where('owner_id', '==', userId));
      const ownedSnap = await getDocs(ownedQuery);

      ownedSnap.forEach((docSnap) => {
        if (!seenIds.has(docSnap.id)) {
          seenIds.add(docSnap.id);
          workspaces.push({
            _id: docSnap.id,
            id: docSnap.id,
            plan: 'Start',
            status: 'Active',
            ...docSnap.data()
          });
        }
      });

      // 2. Fetch workspace user is assigned to (if different from owned)
      if (userWorkspaceId && !seenIds.has(userWorkspaceId)) {
        try {
          const assignedDoc = await getDoc(doc(db, 'workspaces', userWorkspaceId));
          if (assignedDoc.exists()) {
            seenIds.add(assignedDoc.id);
            workspaces.push({
              _id: assignedDoc.id,
              id: assignedDoc.id,
              plan: 'Start',
              status: 'Active',
              ...assignedDoc.data()
            });
          }
        } catch (e) {
          console.warn('Could not fetch assigned workspace doc:', e);
        }
      }

      return workspaces;
    } catch (error) {
      console.error('Error fetching workspaces from Firestore:', error);
      throw error;
    }
  },

  // Get a single workspace by ID
  getWorkspaceById: async (workspaceId) => {
    if (!workspaceId) throw new Error('Workspace ID is required');
    const docRef = doc(db, 'workspaces', workspaceId);
    const snap = await getDoc(docRef);

    if (!snap.exists()) {
      throw new Error('Workspace not found');
    }

    return {
      _id: snap.id,
      id: snap.id,
      plan: 'Start',
      status: 'Active',
      ...snap.data()
    };
  },

  // Real-time listener for a single workspace
  subscribeWorkspace: (workspaceId, callback) => {
    if (!workspaceId) return () => {};
    const docRef = doc(db, 'workspaces', workspaceId);
    return onSnapshot(docRef, (snap) => {
      if (snap.exists()) {
        callback({
          _id: snap.id,
          id: snap.id,
          plan: 'Start',
          status: 'Active',
          ...snap.data()
        });
      } else {
        callback(null);
      }
    }, (err) => {
      console.error('Error in workspace subscription:', err);
    });
  },

  // Create a new workspace and link to current user
  createWorkspace: async (name, userId) => {
    if (!name || !name.trim()) throw new Error('Workspace name is required');

    const newWorkspaceData = {
      name: name.trim(),
      owner_id: userId,
      plan: 'Start',
      status: 'Active',
      createdAt: serverTimestamp()
    };

    const docRef = await addDoc(collection(db, 'workspaces'), newWorkspaceData);

    // Update user's workspace_id if available
    if (userId) {
      try {
        await setDoc(doc(db, 'users', userId), {
          workspace_id: docRef.id
        }, { merge: true });
      } catch (err) {
        console.warn('Could not update user workspace_id link:', err);
      }
    }

    return {
      _id: docRef.id,
      id: docRef.id,
      ...newWorkspaceData
    };
  },

  // Helper to normalize member object
  _formatMemberData: (docId, data) => {
    let lastOpenText = 'Never';
    let isSilent = false;

    if (data.last_login) {
      const loginTime = typeof data.last_login.toDate === 'function' 
        ? data.last_login.toDate().getTime() 
        : new Date(data.last_login).getTime();
      const diffDays = Math.floor((Date.now() - loginTime) / (1000 * 60 * 60 * 24));
      if (diffDays <= 0) lastOpenText = 'Today';
      else if (diffDays === 1) lastOpenText = 'Yesterday';
      else lastOpenText = `${diffDays} days ago`;
      if (diffDays >= 14) isSilent = true;
    } else {
      isSilent = true;
    }

    return {
      _id: docId,
      id: docId,
      name: data.name || 'Member',
      email: data.email || '',
      mobile: data.mobile || '',
      city: data.city || '',
      role: data.role || 'Member',
      lastOpen: lastOpenText,
      isSilent,
      training: data.training || 0,
      streak_days: data.streak_days || 0,
      invite_code: data.invite_code || null,
      sponsor_id: data.sponsor_id || null,
      sponsor_name: data.sponsor_name || null,
      ...data
    };
  },

  // Get team members belonging to a workspace (one-time fetch)
  getWorkspaceTeam: async (workspaceId) => {
    if (!workspaceId) return [];

    try {
      const q = query(collection(db, 'users'), where('workspace_id', '==', workspaceId));
      const snap = await getDocs(q);
      const team = [];

      snap.forEach((docSnap) => {
        team.push(workspaceService._formatMemberData(docSnap.id, docSnap.data()));
      });

      return team;
    } catch (error) {
      console.error('Error fetching workspace team:', error);
      return [];
    }
  },

  // Real-time listener for workspace team roster
  subscribeWorkspaceTeam: (workspaceId, callback) => {
    if (!workspaceId) return () => {};

    const q = query(collection(db, 'users'), where('workspace_id', '==', workspaceId));
    return onSnapshot(q, (snap) => {
      const team = [];
      snap.forEach((docSnap) => {
        team.push(workspaceService._formatMemberData(docSnap.id, docSnap.data()));
      });
      callback(team);
    }, (err) => {
      console.error('Error subscribing to team roster:', err);
    });
  },

  // Invite/add a member manually to a workspace
  inviteMember: async (workspaceId, memberData, currentUserId = null, currentUserName = 'Leader') => {
    if (!workspaceId) throw new Error('Workspace ID is required');
    const { email, name, role = 'Member', mobile = '', city = '', sponsor_id = null, sponsor_name = null } = memberData;

    if (!name || !email) throw new Error('Name and email are required');

    const newMemberInviteCode = workspaceService.generateInviteCode();

    // Check if user already exists with this email
    const userQuery = query(collection(db, 'users'), where('email', '==', email.trim().toLowerCase()));
    const existingSnap = await getDocs(userQuery);

    if (!existingSnap.empty) {
      const existingDoc = existingSnap.docs[0];
      const existingData = existingDoc.data();
      const codeToUse = existingData.invite_code || newMemberInviteCode;

      await setDoc(doc(db, 'users', existingDoc.id), {
        workspace_id: workspaceId,
        role,
        mobile: mobile || existingData.mobile || '',
        city: city || existingData.city || '',
        sponsor_id: sponsor_id !== undefined ? sponsor_id : (existingData.sponsor_id || currentUserId || null),
        sponsor_name: sponsor_name !== undefined ? sponsor_name : (existingData.sponsor_name || currentUserName || 'Leader'),
        invite_code: codeToUse
      }, { merge: true });

      // Create or update invite doc
      try {
        await setDoc(doc(db, 'invites', codeToUse), {
          code: codeToUse,
          workspace_id: workspaceId,
          workspace_name: memberData.workspace_name || 'Workspace',
          sponsor_id: existingDoc.id,
          sponsor_name: name.trim(),
          sponsor_role: role,
          created_by: currentUserId || existingDoc.id,
          createdAt: serverTimestamp()
        }, { merge: true });
      } catch (e) {
        console.warn('Could not set invite doc for existing user:', e);
      }

      return {
        _id: existingDoc.id,
        id: existingDoc.id,
        name,
        email,
        role,
        mobile,
        city,
        sponsor_id: sponsor_id || existingData.sponsor_id,
        sponsor_name: sponsor_name || existingData.sponsor_name,
        invite_code: codeToUse
      };
    } else {
      // Create new profile record in users collection
      const newUserData = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        mobile,
        city,
        role,
        workspace_id: workspaceId,
        sponsor_id: sponsor_id || currentUserId || null,
        sponsor_name: sponsor_name || currentUserName || 'Leader',
        invite_code: newMemberInviteCode,
        training: 0,
        streak_days: 0,
        createdAt: serverTimestamp()
      };

      const newDocRef = await addDoc(collection(db, 'users'), newUserData);

      // Create personal invite doc for this new member
      try {
        await setDoc(doc(db, 'invites', newMemberInviteCode), {
          code: newMemberInviteCode,
          workspace_id: workspaceId,
          workspace_name: memberData.workspace_name || 'Workspace',
          sponsor_id: newDocRef.id,
          sponsor_name: name.trim(),
          sponsor_role: role,
          created_by: currentUserId || newDocRef.id,
          createdAt: serverTimestamp()
        });
      } catch (e) {
        console.warn('Could not set invite doc for new user:', e);
      }

      return {
        _id: newDocRef.id,
        id: newDocRef.id,
        ...newUserData
      };
    }
  },

  // Update a member's role (e.g. Member to Co-leader)
  updateMemberRole: async (userId, newRole) => {
    if (!userId) throw new Error('User ID is required');
    await setDoc(doc(db, 'users', userId), { role: newRole }, { merge: true });
    return { success: true, role: newRole };
  },

  // Remove a member from the workspace
  removeMemberFromWorkspace: async (userId) => {
    if (!userId) throw new Error('User ID is required');
    await setDoc(doc(db, 'users', userId), { workspace_id: null }, { merge: true });
    return { success: true };
  },

  // Get leader progress metrics for dashboard calculated from live Firestore collections
  getWorkspaceProgress: async (workspaceId) => {
    if (!workspaceId) return null;

    try {
      const team = await workspaceService.getWorkspaceTeam(workspaceId);

      // 1. Fetch workspace tasks
      const tasksQuery = query(collection(db, 'tasks'), where('workspace_id', '==', workspaceId));
      const tasksSnap = await getDocs(tasksQuery);
      const tasks = [];
      tasksSnap.forEach((d) => tasks.push(d.data()));

      // 2. Fetch workspace prospects
      const prospectsQuery = query(collection(db, 'prospects'), where('workspace_id', '==', workspaceId));
      const prospectsSnap = await getDocs(prospectsQuery);
      const prospects = [];
      prospectsSnap.forEach((d) => prospects.push(d.data()));

      // 3. Fetch workspace lessons
      const lessonsQuery = query(collection(db, 'lessons'), where('workspace_id', '==', workspaceId));
      const lessonsSnap = await getDocs(lessonsQuery);
      const lessons = [];
      lessonsSnap.forEach((d) => lessons.push(d.data()));

      let totalScore = 0;
      let silentCount = 0;
      let totalLessonCompletions = 0;

      // Count total lesson completions across all lessons
      lessons.forEach((l) => {
        if (Array.isArray(l.completed_by)) {
          totalLessonCompletions += l.completed_by.length;
        }
      });

      // Total active prospects in workspace (not Lost)
      const liveProspectsCount = prospects.filter((p) => p.stage !== 'Lost').length;

      const membersProgress = team.map((member) => {
        const memberId = member._id || member.id;

        // Tasks assigned to this specific member or assigned to everyone
        const memberTasks = tasks.filter((t) => {
          const assigned = typeof t.assigned_to === 'object' ? (t.assigned_to?.id || t.assigned_to?._id) : t.assigned_to;
          return assigned === memberId || assigned === null || assigned === undefined;
        });

        const tasksAssigned = memberTasks.length;
        const tasksDone = memberTasks.filter((t) => t.status === 'Done').length;

        // Calculate member live leads (prospects owned by this member that are not Lost)
        const memberProspects = prospects.filter((p) => {
          const ownerId = typeof p.owner === 'object' ? (p.owner?._id || p.owner?.id) : p.owner;
          return ownerId === memberId && p.stage !== 'Lost';
        });
        const liveLeads = memberProspects.length;

        // Calculate training completed from lessons if member.training is 0
        let trainingPercent = member.training || 0;
        if (lessons.length > 0) {
          const completedCount = lessons.filter((l) => Array.isArray(l.completed_by) && l.completed_by.includes(memberId)).length;
          trainingPercent = Math.round((completedCount / lessons.length) * 100);
        }

        if (member.isSilent) silentCount++;

        // Activity score calculation (out of 100)
        const trainingScore = trainingPercent * 0.35;
        const taskScore = tasksAssigned > 0 ? (tasksDone / tasksAssigned) * 30 : 15;
        const prospectScore = Math.min(20, liveLeads * 5);
        const streakScore = Math.min(15, (member.streak_days || 0) * 3);
        const score = Math.min(100, Math.round(trainingScore + taskScore + prospectScore + streakScore));
        totalScore += score;

        return {
          id: memberId,
          _id: memberId,
          name: member.name,
          email: member.email,
          mobile: member.mobile || '',
          training: trainingPercent,
          tasksDone,
          tasksAssigned,
          liveLeads,
          lastOpen: member.lastOpen || 'Never',
          streak: member.streak_days || 0,
          score,
          isSilent: member.isSilent
        };
      });

      const avgScore = team.length > 0 ? Math.round(totalScore / team.length) : 0;

      return {
        teamAverages: {
          score: avgScore,
          silentCount,
          lessonCount: totalLessonCompletions,
          liveProspects: liveProspectsCount
        },
        membersProgress
      };
    } catch (error) {
      console.error('Error calculating workspace progress:', error);
      return {
        teamAverages: { score: 0, silentCount: 0, lessonCount: 0, liveProspects: 0 },
        membersProgress: []
      };
    }
  }
};

export default workspaceService;
