import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import {
  AnnouncementItem,
  BookmarkItem,
  DepartmentItem,
  FeedbackItem,
  MaterialItem,
  PublicSettings,
  QuestionPaperItem,
  RegulationItem,
  SubjectItem,
  UserProfile,
  VerificationLogItem,
} from '../types/academic';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  DEFAULT_DEPARTMENTS,
  DEFAULT_REGULATIONS,
  DEFAULT_SUBJECTS,
} from '../data/catalogDefaults';

export function useCampusData() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [needsRegistration, setNeedsRegistration] = useState(false);

  const [customRegulations, setCustomRegulations] = useState<RegulationItem[]>([]);
  const [customDepartments, setCustomDepartments] = useState<DepartmentItem[]>([]);
  const [customSubjects, setCustomSubjects] = useState<SubjectItem[]>([]);
  const [adminRegulations, setAdminRegulations] = useState<RegulationItem[]>([]);
  const [adminDepartments, setAdminDepartments] = useState<DepartmentItem[]>([]);
  const [adminSubjects, setAdminSubjects] = useState<SubjectItem[]>([]);

  const [publishedMaterials, setPublishedMaterials] = useState<MaterialItem[]>([]);
  const [myMaterials, setMyMaterials] = useState<MaterialItem[]>([]);
  const [adminMaterials, setAdminMaterials] = useState<MaterialItem[]>([]);

  const [publishedPapers, setPublishedPapers] = useState<QuestionPaperItem[]>([]);
  const [myPapers, setMyPapers] = useState<QuestionPaperItem[]>([]);
  const [adminPapers, setAdminPapers] = useState<QuestionPaperItem[]>([]);

  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [verificationLogs, setVerificationLogs] = useState<VerificationLogItem[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [feedbackList, setFeedbackList] = useState<FeedbackItem[]>([]);
  const [publicSettings, setPublicSettings] = useState<PublicSettings>({
    studentUploadsEnabled: true,
    autoPublishVerifiedStudents: false,
  });
  const [hasPublicSettings, setHasPublicSettings] = useState(false);

  const [loadingPublic, setLoadingPublic] = useState(true);
  const [publicError, setPublicError] = useState<string | null>(null);

  const isBootstrappedAdmin =
    Boolean(firebaseUser?.emailVerified) &&
    firebaseUser?.email === BOOTSTRAPPED_ADMIN_EMAIL;
  const effectiveRole =
    isBootstrappedAdmin
      ? 'admin'
      : userProfile?.role || 'student';

  const loadPublicData = useCallback(async () => {
    setLoadingPublic(true);
    setPublicError(null);
    try {
      const [
        regSnap,
        deptSnap,
        subSnap,
        matSnap,
        paperSnap,
        annSnap,
        settingsSnap,
      ] = await Promise.all([
        getDocs(query(collection(db, 'regulations'), where('isActive', '==', true), limit(50))),
        getDocs(query(collection(db, 'departments'), where('isActive', '==', true), limit(50))),
        getDocs(query(collection(db, 'subjects'), where('isActive', '==', true), limit(500))),
        getDocs(query(collection(db, 'materials'), where('isPublished', '==', true), limit(200))),
        getDocs(query(collection(db, 'questionPapers'), where('isPublished', '==', true), limit(200))),
        getDocs(query(collection(db, 'announcements'), where('isActive', '==', true), limit(40))),
        getDoc(doc(db, 'settings', 'public_config')),
      ]);

      setCustomRegulations(
        regSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RegulationItem, 'id'>) }))
      );
      setCustomDepartments(
        deptSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DepartmentItem, 'id'>) }))
      );
      setCustomSubjects(
        subSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SubjectItem, 'id'>) }))
      );
      setPublishedMaterials(
        matSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MaterialItem, 'id'>) }))
      );
      setPublishedPapers(
        paperSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<QuestionPaperItem, 'id'>) }))
      );
      setAnnouncements(
        annSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnnouncementItem, 'id'>) }))
      );
      setHasPublicSettings(settingsSnap.exists());
      if (settingsSnap.exists()) {
        const s = settingsSnap.data() as Partial<PublicSettings>;
        setPublicSettings({
          studentUploadsEnabled: s.studentUploadsEnabled ?? true,
          autoPublishVerifiedStudents: s.autoPublishVerifiedStudents ?? false,
        });
      }
    } catch (err) {
      setPublicError(err instanceof Error ? err.message : 'Unable to load library catalog.');
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  const loadUserScopedData = useCallback(
    async (user: FirebaseUser, profile: UserProfile | null) => {
      const uid = user.uid;
      const adminUser =
        (user.emailVerified && user.email === BOOTSTRAPPED_ADMIN_EMAIL) ||
        profile?.role === 'admin';
      const reviewerOrAdmin = adminUser || profile?.role === 'reviewer';

      try {
        const [myMatSnap, myPaperSnap, bmSnap, logSnap, fbSnap] = await Promise.all([
          getDocs(query(collection(db, 'materials'), where('uploaderId', '==', uid), limit(100))),
          getDocs(query(collection(db, 'questionPapers'), where('uploaderId', '==', uid), limit(100))),
          getDocs(query(collection(db, 'bookmarks'), where('userId', '==', uid), limit(100))),
          reviewerOrAdmin
            ? getDocs(query(collection(db, 'verificationLogs'), limit(150)))
            : getDocs(query(collection(db, 'verificationLogs'), where('uploaderId', '==', uid), limit(100))),
          adminUser
            ? getDocs(query(collection(db, 'feedback'), limit(100)))
            : getDocs(query(collection(db, 'feedback'), where('userId', '==', uid), limit(50))),
        ]);

        setMyMaterials(
          myMatSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MaterialItem, 'id'>) }))
        );
        setMyPapers(
          myPaperSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<QuestionPaperItem, 'id'>) }))
        );
        setBookmarks(
          bmSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BookmarkItem, 'id'>) }))
        );
        setVerificationLogs(
          logSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VerificationLogItem, 'id'>) }))
        );
        setFeedbackList(
          fbSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FeedbackItem, 'id'>) }))
        );

        if (reviewerOrAdmin) {
          const [allMatSnap, allPaperSnap] = await Promise.all([
            getDocs(query(collection(db, 'materials'), limit(200))),
            getDocs(query(collection(db, 'questionPapers'), limit(200))),
          ]);
          setAdminMaterials(
            allMatSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MaterialItem, 'id'>) }))
          );
          setAdminPapers(
            allPaperSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<QuestionPaperItem, 'id'>) }))
          );
        } else {
          setAdminMaterials([]);
          setAdminPapers([]);
        }

        if (adminUser) {
          const [usersSnap, allRegSnap, allDeptSnap, allSubSnap] =
            await Promise.all([
              getDocs(query(collection(db, 'users'), limit(150))),
              getDocs(query(collection(db, 'regulations'), limit(50))),
              getDocs(query(collection(db, 'departments'), limit(50))),
              getDocs(query(collection(db, 'subjects'), limit(500))),
            ]);
          setAllUsers(usersSnap.docs.map((d) => d.data() as UserProfile));
          setAdminRegulations(
            allRegSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RegulationItem, 'id'>) }))
          );
          setAdminDepartments(
            allDeptSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DepartmentItem, 'id'>) }))
          );
          setAdminSubjects(
            allSubSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SubjectItem, 'id'>) }))
          );
        } else {
          setAllUsers([]);
          setAdminRegulations([]);
          setAdminDepartments([]);
          setAdminSubjects([]);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'user_scoped_collections');
      }
    },
    []
  );

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setUserProfile(null);
        setNeedsRegistration(false);
        setMyMaterials([]);
        setMyPapers([]);
        setBookmarks([]);
        setVerificationLogs([]);
        setAllUsers([]);
        setAdminMaterials([]);
        setAdminPapers([]);
        setAdminRegulations([]);
        setAdminDepartments([]);
        setAdminSubjects([]);
        setFeedbackList([]);
        setAuthReady(true);
        return;
      }

      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const prof = snap.data() as UserProfile;
          setUserProfile(prof);
          setNeedsRegistration(false);
          await loadUserScopedData(user, prof);
        } else {
          setUserProfile(null);
          setNeedsRegistration(true);
          await loadUserScopedData(user, null);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, [loadUserScopedData]);

  const refreshAll = useCallback(async () => {
    await loadPublicData();
    if (firebaseUser) {
      await loadUserScopedData(firebaseUser, userProfile);
    }
  }, [firebaseUser, loadPublicData, loadUserScopedData, userProfile]);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const saveUserRegistration = useCallback(
    async (data: {
      name: string;
      department: string;
      year: string;
      section: string;
      rollOrEmployeeId: string;
      requestedRole: 'student' | 'teacher' | 'reviewer';
    }) => {
      if (!firebaseUser) return;
      const roleToSet =
        firebaseUser.emailVerified && firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL
          ? 'admin'
          : userProfile?.role || 'student';

      const payload: Record<string, unknown> = {
        uid: firebaseUser.uid,
        name: data.name.trim().slice(0, 100),
        email: (firebaseUser.email || '').slice(0, 200),
        role: roleToSet,
        requestedRole: data.requestedRole,
        department: data.department.slice(0, 80),
        year: data.year.slice(0, 20),
        section: data.section.slice(0, 30),
        rollOrEmployeeId: data.rollOrEmployeeId.trim().slice(0, 40),
        updatedAt: serverTimestamp(),
      };

      const userRef = doc(db, 'users', firebaseUser.uid);
      try {
        if (!userProfile) {
          await setDoc(userRef, {
            ...payload,
            createdAt: serverTimestamp(),
          });
        } else {
          await updateDoc(userRef, payload);
        }
        const refreshed = await getDoc(userRef);
        if (refreshed.exists()) {
          const prof = refreshed.data() as UserProfile;
          setUserProfile(prof);
          setNeedsRegistration(false);
          await loadUserScopedData(firebaseUser, prof);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${firebaseUser.uid}`);
      }
    },
    [firebaseUser, loadUserScopedData, userProfile]
  );

  const toggleBookmark = useCallback(
    async (item: {
      itemType: 'material' | 'questionPaper';
      itemId: string;
      title: string;
      departmentCode: string;
      subjectName: string;
      categoryOrExamType: string;
    }) => {
      if (!firebaseUser) return false;
      const bmId = `${firebaseUser.uid}_${item.itemId}`.slice(0, 128);
      const existing = bookmarks.find((b) => b.id === bmId);
      const bmRef = doc(db, 'bookmarks', bmId);
      try {
        if (existing) {
          await deleteDoc(bmRef);
          setBookmarks((prev) => prev.filter((b) => b.id !== bmId));
        } else {
          const newBm: BookmarkItem = {
            id: bmId,
            userId: firebaseUser.uid,
            itemType: item.itemType,
            itemId: item.itemId,
            title: item.title.slice(0, 160),
            departmentCode: item.departmentCode.slice(0, 24),
            subjectName: item.subjectName.slice(0, 140),
            categoryOrExamType: item.categoryOrExamType.slice(0, 80),
          };
          await setDoc(bmRef, {
            ...newBm,
            createdAt: serverTimestamp(),
          });
          setBookmarks((prev) => [newBm, ...prev]);
        }
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `bookmarks/${bmId}`);
      }
    },
    [bookmarks, firebaseUser]
  );

  const recordDownload = useCallback(
    async (collectionName: 'materials' | 'questionPapers', itemId: string) => {
      if (!firebaseUser) return;
      try {
        await updateDoc(doc(db, collectionName, itemId), {
          downloadCount: increment(1),
          updatedAt: serverTimestamp(),
        });
        if (collectionName === 'materials') {
          setPublishedMaterials((prev) =>
            prev.map((m) => (m.id === itemId ? { ...m, downloadCount: m.downloadCount + 1 } : m))
          );
        } else {
          setPublishedPapers((prev) =>
            prev.map((p) => (p.id === itemId ? { ...p, downloadCount: p.downloadCount + 1 } : p))
          );
        }
      } catch {
        // Non-blocking
      }
    },
    [firebaseUser]
  );

  const regulations = useMemo(() => {
    const map = new Map<string, RegulationItem>();
    DEFAULT_REGULATIONS.forEach((r) => map.set(r.code.toUpperCase(), r));
    customRegulations.forEach((r) => map.set(r.code.toUpperCase(), r));
    return Array.from(map.values()).filter((r) => r.isActive);
  }, [customRegulations]);

  const allRegulationsForAdmin = useMemo(() => {
    const map = new Map<string, RegulationItem>();
    DEFAULT_REGULATIONS.forEach((r) => map.set(r.code.toUpperCase(), r));
    adminRegulations.forEach((r) => map.set(r.code.toUpperCase(), r));
    return Array.from(map.values());
  }, [adminRegulations]);

  const departments = useMemo(() => {
    const map = new Map<string, DepartmentItem>();
    DEFAULT_DEPARTMENTS.forEach((d) => map.set(d.code.toUpperCase(), d));
    customDepartments.forEach((d) => map.set(d.code.toUpperCase(), d));
    return Array.from(map.values()).filter((d) => d.isActive);
  }, [customDepartments]);

  const allDepartmentsForAdmin = useMemo(() => {
    const map = new Map<string, DepartmentItem>();
    DEFAULT_DEPARTMENTS.forEach((d) => map.set(d.code.toUpperCase(), d));
    adminDepartments.forEach((d) => map.set(d.code.toUpperCase(), d));
    return Array.from(map.values());
  }, [adminDepartments]);

  // Deduplicated active subject catalog linked by immutable subjectId
  const subjects = useMemo(() => {
    const map = new Map<string, SubjectItem>();
    const makeKey = (s: SubjectItem) =>
      `${s.regulation.toUpperCase()}__${s.departmentCode.toUpperCase()}__${s.code.toUpperCase()}`;
    DEFAULT_SUBJECTS.forEach((s) => map.set(makeKey(s), s));
    customSubjects.forEach((s) => {
      const k = makeKey(s);
      const base = map.get(k);
      map.set(k, base ? { ...s, isDefault: base.isDefault } : s);
    });
    return Array.from(map.values()).filter((s) => s.isActive);
  }, [customSubjects]);

  const allSubjectsForAdmin = useMemo(() => {
    const map = new Map<string, SubjectItem>();
    const makeKey = (s: SubjectItem) =>
      `${s.regulation.toUpperCase()}__${s.departmentCode.toUpperCase()}__${s.code.toUpperCase()}`;
    DEFAULT_SUBJECTS.forEach((s) => map.set(makeKey(s), s));
    adminSubjects.forEach((s) => {
      const k = makeKey(s);
      const base = map.get(k);
      map.set(k, base ? { ...s, isDefault: base.isDefault } : s);
    });
    return Array.from(map.values());
  }, [adminSubjects]);

  const getSubjectById = useCallback(
    (subjectId: string) =>
      allSubjectsForAdmin.find((s) => s.id === subjectId) ||
      subjects.find((s) => s.id === subjectId),
    [allSubjectsForAdmin, subjects]
  );

  const firestoreStats = useMemo(
    () => ({
      regulations: adminRegulations.length > 0 ? adminRegulations.length : customRegulations.length,
      departments: adminDepartments.length > 0 ? adminDepartments.length : customDepartments.length,
      subjects: adminSubjects.length > 0 ? adminSubjects.length : customSubjects.length,
      materials: adminMaterials.length > 0 ? adminMaterials.length : publishedMaterials.length,
      questionPapers: adminPapers.length > 0 ? adminPapers.length : publishedPapers.length,
      verificationLogs: verificationLogs.length,
      announcements: announcements.length,
      users: allUsers.length,
      feedback: feedbackList.length,
      hasPublicSettings,
    }),
    [
      adminRegulations.length,
      customRegulations.length,
      adminDepartments.length,
      customDepartments.length,
      adminSubjects.length,
      customSubjects.length,
      adminMaterials.length,
      publishedMaterials.length,
      adminPapers.length,
      publishedPapers.length,
      verificationLogs.length,
      announcements.length,
      allUsers.length,
      feedbackList.length,
      hasPublicSettings,
    ]
  );

  const syncCatalogToFirestore = useCallback(async () => {
    if (!firebaseUser) {
      throw new Error('Sign in as Administrator to sync the database.');
    }
    const uid = firebaseUser.uid;
    const ops: Array<{ collectionName: string; id: string; data: Record<string, unknown> }> = [];

    for (const r of DEFAULT_REGULATIONS) {
      ops.push({
        collectionName: 'regulations',
        id: r.id,
        data: {
          id: r.id,
          code: r.code.slice(0, 24),
          name: r.name.slice(0, 120),
          description: r.description.slice(0, 240),
          isActive: r.isActive,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
    }

    for (const d of DEFAULT_DEPARTMENTS) {
      ops.push({
        collectionName: 'departments',
        id: d.id,
        data: {
          id: d.id,
          code: d.code.slice(0, 24),
          name: d.name.slice(0, 100),
          shortDescription: d.shortDescription.slice(0, 240),
          sections: d.sections.slice(0, 12),
          isActive: d.isActive,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
    }

    for (const s of DEFAULT_SUBJECTS) {
      ops.push({
        collectionName: 'subjects',
        id: s.id,
        data: {
          id: s.id,
          code: s.code.slice(0, 24),
          name: s.name.slice(0, 140),
          regulation: s.regulation.slice(0, 24),
          departmentCode: s.departmentCode.slice(0, 24),
          year: s.year,
          semester: s.semester,
          subjectType: s.subjectType,
          curriculumSection: s.curriculumSection,
          electiveGroup: (s.electiveGroup || '').slice(0, 30),
          isOfferedByCollege: s.isOfferedByCollege,
          credits: s.credits,
          isActive: s.isActive,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
    }

    ops.push({
      collectionName: 'settings',
      id: 'public_config',
      data: {
        studentUploadsEnabled: publicSettings.studentUploadsEnabled,
        autoPublishVerifiedStudents: publicSettings.autoPublishVerifiedStudents,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      },
    });

    const CHUNK_SIZE = 350;
    try {
      for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
        const batch = writeBatch(db);
        const slice = ops.slice(i, i + CHUNK_SIZE);
        for (const item of slice) {
          batch.set(doc(db, item.collectionName, item.id), item.data, { merge: false });
        }
        await batch.commit();
      }
      await refreshAll();
      return { syncedCount: ops.length };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'catalog_database_sync');
    }
  }, [firebaseUser, publicSettings.autoPublishVerifiedStudents, publicSettings.studentUploadsEnabled, refreshAll]);

  return {
    authReady,
    firebaseUser,
    userProfile,
    effectiveRole,
    isAdmin: effectiveRole === 'admin',
    isTeacher: effectiveRole === 'teacher',
    isReviewer: effectiveRole === 'reviewer',
    needsRegistration,
    setNeedsRegistration,
    regulations,
    allRegulationsForAdmin,
    departments,
    allDepartmentsForAdmin,
    subjects,
    allSubjectsForAdmin,
    getSubjectById,
    publishedMaterials,
    myMaterials,
    adminMaterials,
    publishedPapers,
    myPapers,
    adminPapers,
    announcements,
    bookmarks,
    verificationLogs,
    allUsers,
    feedbackList,
    publicSettings,
    firestoreStats,
    syncCatalogToFirestore,
    loadingPublic,
    publicError,
    signInWithGoogle,
    logout,
    saveUserRegistration,
    toggleBookmark,
    recordDownload,
    refreshAll,
  };
}
