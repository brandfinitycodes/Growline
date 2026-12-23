import { createContext, useContext, useState, useEffect } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  updateProfile
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  collection,
  addDoc,
  serverTimestamp
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { workspaceService } from '../services/workspaceService';

const AuthContext = createContext();

export const useAuth = () => {
  return useContext(AuthContext);
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Helper to construct normalized user object with MongoDB/Firebase field compatibility
  const buildUserProfile = (firebaseUser, profileData = {}) => {
    if (!firebaseUser) return null;
    return {
      uid: firebaseUser.uid,
      id: firebaseUser.uid,
      _id: firebaseUser.uid,
      email: firebaseUser.email,
      name: profileData.name || firebaseUser.displayName || 'User',
      role: profileData.role || 'Leader',
      city: profileData.city || '',
      mobile: profileData.mobile || '',
      bio: profileData.bio || '',
      workspace_id: profileData.workspace_id || null,
      training: profileData.training || 0,
      streak_days: profileData.streak_days || 1,
      invite_code: profileData.invite_code || null,
      sponsor_id: profileData.sponsor_id || null,
      sponsor_name: profileData.sponsor_name || null,
      ...profileData
    };
  };

  useEffect(() => {
    // Listen to Firebase Auth state changes
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          // Fetch profile data from Firestore
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userSnap = await getDoc(userDocRef);

          if (userSnap.exists()) {
            const data = userSnap.data();
            let profile = buildUserProfile(firebaseUser, data);

            // Auto-generate personal invite code if missing for existing user
            if (!profile.invite_code && profile.workspace_id) {
              try {
                const generatedCode = await workspaceService.ensureUserInviteCode(
                  profile,
                  profile.workspace_id,
                  'Workspace'
                );
                if (generatedCode) {
                  profile.invite_code = generatedCode;
                }
              } catch (e) {
                console.warn('Could not auto-generate invite code on login:', e);
              }
            }

            setUser(profile);
            localStorage.setItem('user', JSON.stringify(profile));
          } else {
            // User authenticated but doc not yet present
            const fallbackProfile = buildUserProfile(firebaseUser);
            setUser(fallbackProfile);
          }
        } catch (error) {
          console.error('Error fetching user profile from Firestore:', error);
          setUser(buildUserProfile(firebaseUser));
        }
      } else {
        setUser(null);
        localStorage.removeItem('user');
        localStorage.removeItem('token');
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Sign in existing user with Firebase
  const signIn = async (email, password) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const userDocRef = doc(db, 'users', cred.user.uid);
    const userSnap = await getDoc(userDocRef);
    const data = userSnap.exists() ? userSnap.data() : {};

    // Compute daily login streak
    const toLocalDayKey = (d) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const todayKey = toLocalDayKey(today);
    const yesterdayKey = toLocalDayKey(yesterday);
    const lastLoginDate = data.last_login?.toDate
      ? data.last_login.toDate()
      : (data.last_login ? new Date(data.last_login) : null);
    const lastLoginKey = lastLoginDate && !Number.isNaN(lastLoginDate.getTime())
      ? toLocalDayKey(lastLoginDate)
      : null;

    let nextStreak = Number(data.streak_days) || 1;
    if (lastLoginKey === yesterdayKey) {
      nextStreak += 1;
    } else if (lastLoginKey !== todayKey) {
      nextStreak = 1;
    }

    // Update last_login and streak_days in Firestore
    try {
      await setDoc(
        userDocRef,
        {
          last_login: serverTimestamp(),
          streak_days: nextStreak
        },
        { merge: true }
      );
    } catch (e) {
      console.warn('Failed to update last_login / streak_days:', e);
    }

    let profile = buildUserProfile(cred.user, { ...data, streak_days: nextStreak });

    // Ensure personal invite code exists
    if (!profile.invite_code && profile.workspace_id) {
      try {
        const generatedCode = await workspaceService.ensureUserInviteCode(
          profile,
          profile.workspace_id,
          'Workspace'
        );
        if (generatedCode) {
          profile.invite_code = generatedCode;
        }
      } catch (e) {
        console.warn('Could not ensure invite code on sign in:', e);
      }
    }

    setUser(profile);
    localStorage.setItem('user', JSON.stringify(profile));
    return profile;
  };

  // Register leader + create workspace in Firestore
  const registerLeader = async ({ name, email, password, workspaceName, city }) => {
    // 1. Create Firebase Auth user
    const cred = await createUserWithEmailAndPassword(auth, email, password);

    // 2. Set Firebase displayName
    await updateProfile(cred.user, { displayName: name });

    // 3. Create Workspace document in Firestore
    const workspaceRef = await addDoc(collection(db, 'workspaces'), {
      name: workspaceName,
      owner_id: cred.user.uid,
      plan: 'Start',
      status: 'Active',
      createdAt: serverTimestamp()
    });

    // 4. Generate Leader's personal invite code
    const leaderInviteCode = workspaceService.generateInviteCode();

    // 5. Create User document in Firestore
    const userData = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      city: city || '',
      role: 'Leader',
      workspace_id: workspaceRef.id,
      training: 0,
      streak_days: 1,
      invite_code: leaderInviteCode,
      sponsor_id: null,
      sponsor_name: null,
      last_login: serverTimestamp(),
      createdAt: serverTimestamp()
    };
    await setDoc(doc(db, 'users', cred.user.uid), userData);

    // 6. Create personal invite document in invites collection
    try {
      await setDoc(doc(db, 'invites', leaderInviteCode), {
        code: leaderInviteCode,
        workspace_id: workspaceRef.id,
        workspace_name: workspaceName,
        sponsor_id: cred.user.uid,
        sponsor_name: name.trim(),
        sponsor_role: 'Leader',
        created_by: cred.user.uid,
        createdAt: serverTimestamp()
      });
    } catch (e) {
      console.warn('Could not create leader invite doc:', e);
    }

    // 7. Build and set local state
    const profile = buildUserProfile(cred.user, userData);
    setUser(profile);
    localStorage.setItem('user', JSON.stringify(profile));
    return profile;
  };

  // Register a Member via Invite Code (attaches automatically to sponsor & workspace)
  const registerMemberWithInvite = async ({ name, email, password, city, mobile, inviteCode }) => {
    // 1. Validate the invite code
    const invite = await workspaceService.getInviteDetails(inviteCode);
    if (!invite || !invite.valid) {
      throw new Error(invite?.error || 'Invalid or expired invite code');
    }

    // 2. Create Firebase Auth user
    const cred = await createUserWithEmailAndPassword(auth, email, password);

    // 3. Update displayName in Firebase Auth
    await updateProfile(cred.user, { displayName: name.trim() });

    // 4. Generate this new member's personal invite code
    const memberInviteCode = workspaceService.generateInviteCode();

    // 5. Create User document in Firestore
    const userData = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      city: city ? city.trim() : '',
      mobile: mobile ? mobile.trim() : '',
      role: 'Member',
      workspace_id: invite.workspace_id,
      sponsor_id: invite.sponsor_id || null,
      sponsor_name: invite.sponsor_name || 'Leader',
      invite_code: memberInviteCode,
      training: 0,
      streak_days: 1,
      last_login: serverTimestamp(),
      createdAt: serverTimestamp()
    };
    await setDoc(doc(db, 'users', cred.user.uid), userData);

    // 6. Create personal invite document for the new member
    try {
      await setDoc(doc(db, 'invites', memberInviteCode), {
        code: memberInviteCode,
        workspace_id: invite.workspace_id,
        workspace_name: invite.workspace_name || 'Workspace',
        sponsor_id: cred.user.uid,
        sponsor_name: name.trim(),
        sponsor_role: 'Member',
        created_by: cred.user.uid,
        createdAt: serverTimestamp()
      });
    } catch (e) {
      console.warn('Could not create member invite doc:', e);
    }

    // 7. Build and set local state
    const profile = buildUserProfile(cred.user, userData);
    setUser(profile);
    localStorage.setItem('user', JSON.stringify(profile));
    return { profile, workspace_id: invite.workspace_id };
  };

  // Sign out user
  const logout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error('Error signing out of Firebase:', e);
    } finally {
      setUser(null);
      localStorage.removeItem('user');
      localStorage.removeItem('token');
    }
  };

  // Update user profile in Firestore
  const updateUserProfile = async (updates) => {
    if (!auth.currentUser) throw new Error('No authenticated user');
    const userDocRef = doc(db, 'users', auth.currentUser.uid);
    await setDoc(userDocRef, updates, { merge: true });

    if (updates.name) {
      await updateProfile(auth.currentUser, { displayName: updates.name });
    }

    const updatedProfile = {
      ...user,
      ...updates
    };
    setUser(updatedProfile);
    localStorage.setItem('user', JSON.stringify(updatedProfile));
    return updatedProfile;
  };

  // Send Firebase password reset email
  const resetPassword = async (email) => {
    if (!email || !email.trim()) {
      throw new Error('Please enter your email address.');
    }
    await sendPasswordResetEmail(auth, email.trim());
  };

  // Backwards-compatible login handler for components updating state directly
  const login = (userData) => {
    setUser((prev) => ({ ...prev, ...userData }));
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const value = {
    user,
    loading,
    signIn,
    registerLeader,
    registerMemberWithInvite,
    resetPassword,
    logout,
    updateUserProfile,
    login
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
