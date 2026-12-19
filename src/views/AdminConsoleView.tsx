import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Building2,
  CheckCircle2,
  Database,
  GraduationCap,
  HardDrive,
  Loader2,
  MessageSquare,
  RefreshCw,
  Settings,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import {
  AcademicYear,
  CurriculumSection,
  DepartmentItem,
  FeedbackItem,
  PublicSettings,
  RegulationItem,
  SemesterType,
  SubjectItem,
  SubjectType,
  UserProfile,
  UserRole,
} from '../types/academic';
import {
  ACADEMIC_YEARS,
  CURRICULUM_SECTIONS,
  SEMESTERS,
  SUBJECT_TYPES,
} from '../data/catalogDefaults';

export interface FirestoreStats {
  regulations: number;
  departments: number;
  subjects: number;
  materials: number;
  questionPapers: number;
  verificationLogs: number;
  announcements: number;
  users: number;
  feedback: number;
  hasPublicSettings: boolean;
}

interface AdminConsoleViewProps {
  isAdmin: boolean;
  regulations: RegulationItem[];
  departments: DepartmentItem[];
  subjects: SubjectItem[];
  allUsers: UserProfile[];
  feedbackList: FeedbackItem[];
  publicSettings: PublicSettings;
  firestoreStats: FirestoreStats;
  onSyncDatabase: () => Promise<{ syncedCount: number } | undefined>;
  onRefresh: () => Promise<void>;
}

export const AdminConsoleView: React.FC<AdminConsoleViewProps> = ({
  isAdmin,
  regulations,
  departments,
  subjects,
  allUsers,
  feedbackList,
  publicSettings,
  firestoreStats,
  onSyncDatabase,
  onRefresh,
}) => {
  const [tab, setTab] = useState<'database' | 'subjects' | 'regulations' | 'departments' | 'users' | 'settings'>('subjects');
  const [syncingDb, setSyncingDb] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [storageStats, setStorageStats] = useState<{
    totalFiles: number;
    publishedCount: number;
    quarantineCount: number;
    totalBytes: number;
  } | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    fetch('/api/files/stats')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setStorageStats(d);
      })
      .catch(() => {});
  }, [isAdmin, tab]);

  // Regulation Form
  const [regCode, setRegCode] = useState('');
  const [regName, setRegName] = useState('');
  const [regDesc, setRegDesc] = useState('');

  // Department Form
  const [deptCode, setDeptCode] = useState('');
  const [deptName, setDeptName] = useState('');
  const [deptDesc, setDeptDesc] = useState('');
  const [deptSections, setDeptSections] = useState('Section A, Section B, Section C');

  // Subject Form
  const [subReg, setSubReg] = useState(regulations[0]?.code || 'R23');
  const [subDept, setSubDept] = useState(departments[0]?.code || 'CSE');
  const [subYear, setSubYear] = useState<AcademicYear>('1st Year');
  const [subSem, setSubSem] = useState<SemesterType>('Semester 1');
  const [subCode, setSubCode] = useState('');
  const [subName, setSubName] = useState('');
  const [subType, setSubType] = useState<SubjectType>('Theory');
  const [subSection, setSubSection] = useState<CurriculumSection>('Core');
  const [subElectiveGroup, setSubElectiveGroup] = useState('');
  const [subOffered, setSubOffered] = useState(true);
  const [subCredits, setSubCredits] = useState(3);
  const [subjectError, setSubjectError] = useState<string | null>(null);

  // Subject List Filters
  const [filterReg, setFilterReg] = useState('ALL');
  const [filterDept, setFilterDept] = useState(departments[0]?.code || 'CSE');
  const [filterSection, setFilterSection] = useState('ALL');

  const [busy, setBusy] = useState(false);

  const filteredSubjects = useMemo(() => {
    return subjects.filter((s) => {
      if (filterReg !== 'ALL' && s.regulation !== filterReg) return false;
      if (filterDept !== 'ALL' && s.departmentCode !== filterDept) return false;
      if (filterSection !== 'ALL' && s.curriculumSection !== filterSection) return false;
      return true;
    });
  }, [subjects, filterReg, filterDept, filterSection]);

  if (!isAdmin) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <Shield className="w-10 h-10 text-slate-400 mx-auto mb-3" />
        <h1 className="text-xl font-bold text-slate-900">Administrator Access Required</h1>
        <p className="text-sm text-slate-600 mt-1">
          Only AITS Digital Campus Administrators can manage regulations, departments, curriculum subjects, user roles, and platform policies.
        </p>
      </div>
    );
  }

  const handleAddRegulation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !regCode.trim() || !regName.trim()) return;
    setBusy(true);
    const cleanCode = regCode.trim().toUpperCase().replace(/[^A-Z0-9\-]/g, '');
    const id = `reg_${cleanCode.toLowerCase()}`;
    try {
      const ref = doc(db, 'regulations', id);
      const existing = await getDoc(ref);
      const payload = {
        id,
        code: cleanCode.slice(0, 24),
        name: regName.trim().slice(0, 120),
        description: (regDesc.trim() || `${cleanCode} Academic Curriculum Regulation`).slice(0, 240),
        isActive: true,
        updatedAt: serverTimestamp(),
      };
      if (existing.exists()) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, {
          ...payload,
          createdBy: auth.currentUser.uid,
          createdAt: serverTimestamp(),
        });
      }
      setRegCode('');
      setRegName('');
      setRegDesc('');
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `regulations/${id}`);
    } finally {
      setBusy(false);
    }
  };

  const handleAddDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !deptCode.trim() || !deptName.trim()) return;
    setBusy(true);
    const cleanCode = deptCode.trim().toUpperCase().replace(/[^A-Z0-9\-]/g, '');
    const id = `dept_${cleanCode.toLowerCase()}`;
    const sectionsList = deptSections
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);
    try {
      const ref = doc(db, 'departments', id);
      const existing = await getDoc(ref);
      const payload = {
        id,
        code: cleanCode.slice(0, 24),
        name: deptName.trim().slice(0, 100),
        shortDescription: (deptDesc.trim() || `${deptName.trim()} academic resources.`).slice(0, 240),
        sections: sectionsList.length > 0 ? sectionsList : ['Section A', 'Section B'],
        isActive: true,
        updatedAt: serverTimestamp(),
      };
      if (existing.exists()) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, {
          ...payload,
          createdBy: auth.currentUser.uid,
          createdAt: serverTimestamp(),
        });
      }
      setDeptCode('');
      setDeptName('');
      setDeptDesc('');
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `departments/${id}`);
    } finally {
      setBusy(false);
    }
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubjectError(null);
    if (!auth.currentUser || !subCode.trim() || !subName.trim()) return;

    const cleanCode = subCode.trim().replace(/[^a-zA-Z0-9\-]/g, '');
    const duplicate = subjects.find(
      (s) =>
        s.regulation.toUpperCase() === subReg.toUpperCase() &&
        s.departmentCode.toUpperCase() === subDept.toUpperCase() &&
        s.code.toUpperCase() === cleanCode.toUpperCase()
    );
    if (duplicate) {
      setSubjectError(
        `Duplicate prevented: ${cleanCode} (${duplicate.name}) already exists in ${subReg} · ${subDept}.`
      );
      return;
    }

    setBusy(true);
    const id = `sub_${subReg.toLowerCase()}_${subDept.toLowerCase()}_${cleanCode.toLowerCase()}`.replace(
      /[^a-z0-9_\-]/g,
      '_'
    );
    try {
      await setDoc(doc(db, 'subjects', id), {
        id,
        code: cleanCode.slice(0, 24),
        name: subName.trim().slice(0, 140),
        regulation: subReg,
        departmentCode: subDept,
        year: subYear,
        semester: subSem,
        subjectType: subType,
        curriculumSection: subSection,
        electiveGroup: subElectiveGroup.trim().slice(0, 30),
        isOfferedByCollege: subOffered,
        credits: Number(subCredits) || 0,
        isActive: true,
        createdBy: auth.currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSubCode('');
      setSubName('');
      setSubElectiveGroup('');
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `subjects/${id}`);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleSubjectFlag = async (
    subj: SubjectItem,
    field: 'isOfferedByCollege' | 'isActive'
  ) => {
    if (!auth.currentUser) return;
    setBusy(true);
    try {
      const ref = doc(db, 'subjects', subj.id);
      const snap = await getDoc(ref);
      const nextVal = field === 'isOfferedByCollege' ? !subj.isOfferedByCollege : !subj.isActive;
      if (snap.exists()) {
        await updateDoc(ref, {
          [field]: nextVal,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          id: subj.id,
          code: subj.code,
          name: subj.name,
          regulation: subj.regulation,
          departmentCode: subj.departmentCode,
          year: subj.year,
          semester: subj.semester,
          subjectType: subj.subjectType,
          curriculumSection: subj.curriculumSection,
          electiveGroup: subj.electiveGroup || '',
          isOfferedByCollege: field === 'isOfferedByCollege' ? nextVal : subj.isOfferedByCollege,
          credits: subj.credits,
          isActive: field === 'isActive' ? nextVal : subj.isActive,
          createdBy: auth.currentUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `subjects/${subj.id}`);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCustomSubject = async (subj: SubjectItem) => {
    if (subj.isDefault) return;
    try {
      await deleteDoc(doc(db, 'subjects', subj.id));
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `subjects/${subj.id}`);
    }
  };

  const handleRoleChange = async (uid: string, role: UserRole) => {
    try {
      await updateDoc(doc(db, 'users', uid), {
        role,
        updatedAt: serverTimestamp(),
      });
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const handleToggleSetting = async (
    key: 'studentUploadsEnabled' | 'autoPublishVerifiedStudents',
    val: boolean
  ) => {
    if (!auth.currentUser) return;
    try {
      await setDoc(doc(db, 'settings', 'public_config'), {
        studentUploadsEnabled:
          key === 'studentUploadsEnabled' ? val : publicSettings.studentUploadsEnabled,
        autoPublishVerifiedStudents:
          key === 'autoPublishVerifiedStudents'
            ? val
            : publicSettings.autoPublishVerifiedStudents,
        updatedBy: auth.currentUser.uid,
        updatedAt: serverTimestamp(),
      });
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/public_config');
    }
  };

  const handleResolveFeedback = async (fb: FeedbackItem) => {
    try {
      await updateDoc(doc(db, 'feedback', fb.id), {
        status: fb.status === 'open' ? 'resolved' : 'open',
        updatedAt: serverTimestamp(),
      });
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `feedback/${fb.id}`);
    }
  };

  const handleDatabaseSync = async () => {
    setSyncingDb(true);
    setSyncMessage(null);
    try {
      const res = await onSyncDatabase();
      setSyncMessage(
        `Synced ${res?.syncedCount || 0} AITS curriculum records, departments, regulations, and settings into Firestore.`
      );
    } catch (err) {
      setSyncMessage(err instanceof Error ? err.message : 'Database sync failed.');
    } finally {
      setSyncingDb(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-mono text-[#15803d] uppercase tracking-wider font-semibold">
            Administration &amp; Autonomous Curriculum Governance
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            AITS Kadapa Admin Console
          </h1>
        </div>

        {(firestoreStats.departments === 0 || firestoreStats.subjects === 0) && (
          <button
            type="button"
            disabled={syncingDb}
            onClick={handleDatabaseSync}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#15803d] hover:bg-emerald-800 disabled:opacity-60 rounded-xl inline-flex items-center gap-2 self-start cursor-pointer"
          >
            {syncingDb ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
            Sync AITS Curriculum to Firestore DB
          </button>
        )}
      </div>

      {syncMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#15803d] shrink-0" />
          <span>{syncMessage}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl w-fit">
        {(
          [
            { id: 'database', label: 'Database & Storage', icon: Database },
            { id: 'subjects', label: 'Subjects & Electives', icon: BookOpen },
            { id: 'regulations', label: 'Regulations', icon: GraduationCap },
            { id: 'departments', label: 'Departments', icon: Building2 },
            { id: 'users', label: 'Users & Roles', icon: Users },
            { id: 'settings', label: 'Policies & Feedback', icon: Settings },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-4 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'database' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-mono font-bold text-[#15803d] uppercase tracking-wider">
                    Firebase Firestore Connected
                  </p>
                  <h2 className="text-lg font-bold text-slate-900 mt-1">
                    Cloud Database Status &amp; Seed Control
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Project: <span className="font-mono font-semibold">{firebaseConfig.projectId}</span> · Database:{' '}
                    <span className="font-mono font-semibold">{firebaseConfig.firestoreDatabaseId}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Refresh Counts
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                {[
                  { label: 'Departments in DB', val: firestoreStats.departments },
                  { label: 'Regulations in DB', val: firestoreStats.regulations },
                  { label: 'Subjects in DB', val: firestoreStats.subjects },
                  { label: 'Study Materials', val: firestoreStats.materials },
                  { label: 'Question Papers', val: firestoreStats.questionPapers },
                  { label: 'Verification Logs', val: firestoreStats.verificationLogs },
                  { label: 'Registered Users', val: firestoreStats.users },
                  { label: 'Announcements', val: firestoreStats.announcements },
                  { label: 'Requests & Feedback', val: firestoreStats.feedback },
                ].map((stat) => (
                  <div key={stat.label} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[11px] font-medium text-slate-500">{stat.label}</p>
                    <p className="text-xl font-bold text-[#0f3d7a] tabular-nums mt-0.5">{stat.val}</p>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-600 max-w-md">
                  Persist all {regulations.length} regulations, {departments.length} departments, {subjects.length} AITS subjects, and public config into Firestore so every collection is stored in the cloud database.
                </p>
                <button
                  type="button"
                  disabled={syncingDb}
                  onClick={handleDatabaseSync}
                  className="px-5 py-2.5 text-xs font-semibold text-white bg-[#0f3d7a] hover:bg-blue-800 disabled:opacity-60 rounded-xl inline-flex items-center gap-2 cursor-pointer"
                >
                  {syncingDb ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
                  Sync Full AITS Database to Firestore
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <HardDrive className="w-5 h-5 text-[#0f3d7a]" />
                <h2 className="text-lg font-bold text-slate-900">Document File Storage</h2>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Uploaded PDFs, PPTs, DOCX files, and scanned exam papers are validated via SHA-256 and stored in the portal file vault alongside their Firestore metadata records.
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[11px] font-medium text-slate-500">Stored Documents</p>
                  <p className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                    {storageStats?.totalFiles ?? 0}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[11px] font-medium text-slate-500">Storage Used</p>
                  <p className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                    {storageStats ? `${(storageStats.totalBytes / (1024 * 1024)).toFixed(2)} MB` : '0.00 MB'}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <p className="text-[11px] font-medium text-emerald-800">Published Publicly</p>
                  <p className="text-xl font-bold text-emerald-800 tabular-nums mt-0.5">
                    {storageStats?.publishedCount ?? 0}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                  <p className="text-[11px] font-medium text-amber-800">Review Quarantine</p>
                  <p className="text-xl font-bold text-amber-800 tabular-nums mt-0.5">
                    {storageStats?.quarantineCount ?? 0}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'regulations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleAddRegulation}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 self-start"
          >
            <h2 className="text-base font-bold text-slate-900">Add Academic Regulation</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Regulation Code
              </label>
              <input
                type="text"
                required
                maxLength={24}
                value={regCode}
                onChange={(e) => setRegCode(e.target.value)}
                placeholder="e.g. R26"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Regulation Title
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="e.g. JNTUA R26 B.Tech Curriculum"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Description
              </label>
              <textarea
                rows={2}
                maxLength={240}
                value={regDesc}
                onChange={(e) => setRegDesc(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              {busy ? 'Saving...' : 'Add Regulation'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
            {regulations.map((r) => (
              <div key={r.code} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono font-bold text-blue-700">{r.code}</p>
                  <p className="text-sm font-bold text-slate-900">{r.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{r.description}</p>
                </div>
                <span className="text-xs font-mono text-slate-500">
                  {r.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'departments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleAddDepartment}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 self-start"
          >
            <h2 className="text-base font-bold text-slate-900">Add New Department</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Department Code
              </label>
              <input
                type="text"
                required
                maxLength={24}
                value={deptCode}
                onChange={(e) => setDeptCode(e.target.value)}
                placeholder="e.g. CSE-DS or IT"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Department Full Name
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                placeholder="e.g. CSE – Data Science"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sections (comma-separated)
              </label>
              <input
                type="text"
                value={deptSections}
                onChange={(e) => setDeptSections(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Short Description
              </label>
              <textarea
                rows={2}
                maxLength={240}
                value={deptDesc}
                onChange={(e) => setDeptDesc(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              {busy ? 'Adding...' : 'Add Department'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
            {departments.map((d) => (
              <div key={d.code} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono font-bold text-blue-700">{d.code}</p>
                  <p className="text-sm font-bold text-slate-900">{d.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Sections: {d.sections.join(', ')}
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-500">
                  {d.isDefault ? 'Core' : 'Custom'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'subjects' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleAddSubject}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 self-start"
          >
            <h2 className="text-base font-bold text-slate-900">Add Subject to Curriculum</h2>
            {subjectError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {subjectError}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Regulation
                </label>
                <select
                  value={subReg}
                  onChange={(e) => setSubReg(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50"
                >
                  {regulations.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.code}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Department
                </label>
                <select
                  value={subDept}
                  onChange={(e) => setSubDept(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50"
                >
                  {departments.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.code}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Official Subject Code
                </label>
                <input
                  type="text"
                  required
                  maxLength={24}
                  value={subCode}
                  onChange={(e) => setSubCode(e.target.value)}
                  placeholder="23A33701"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Credits
                </label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  step="0.5"
                  value={subCredits}
                  onChange={(e) => setSubCredits(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Official Subject Name
              </label>
              <input
                type="text"
                required
                maxLength={140}
                value={subName}
                onChange={(e) => setSubName(e.target.value)}
                placeholder="Explainable AI & Model Interpretability"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Academic Year
                </label>
                <select
                  value={subYear}
                  onChange={(e) => setSubYear(e.target.value as AcademicYear)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50"
                >
                  {ACADEMIC_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Semester
                </label>
                <select
                  value={subSem}
                  onChange={(e) => setSubSem(e.target.value as SemesterType)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50"
                >
                  {SEMESTERS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Subject Type
                </label>
                <select
                  value={subType}
                  onChange={(e) => setSubType(e.target.value as SubjectType)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50"
                >
                  {SUBJECT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Curriculum Section
                </label>
                <select
                  value={subSection}
                  onChange={(e) => setSubSection(e.target.value as CurriculumSection)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50"
                >
                  {CURRICULUM_SECTIONS.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 items-center">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Elective Group (Optional)
                </label>
                <input
                  type="text"
                  maxLength={30}
                  value={subElectiveGroup}
                  onChange={(e) => setSubElectiveGroup(e.target.value)}
                  placeholder="e.g. PE-I or OE-II"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 mt-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={subOffered}
                  onChange={(e) => setSubOffered(e.target.checked)}
                  className="accent-blue-700"
                />
                Offered by College
              </label>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              Add Subject
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={filterReg}
                onChange={(e) => setFilterReg(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50"
              >
                <option value="ALL">All Regulations</option>
                {regulations.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.code}
                  </option>
                ))}
              </select>
              <select
                value={filterDept}
                onChange={(e) => setFilterDept(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50"
              >
                <option value="ALL">All Departments</option>
                {departments.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.code}
                  </option>
                ))}
              </select>
              <select
                value={filterSection}
                onChange={(e) => setFilterSection(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50"
              >
                <option value="ALL">All Curriculum Sections</option>
                {CURRICULUM_SECTIONS.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
              {filteredSubjects.map((s) => (
                <div key={s.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-mono text-blue-700 font-semibold">
                      {s.regulation} · {s.code} · {s.departmentCode} · {s.year} · {s.semester}
                    </p>
                    <p className="text-sm font-bold text-slate-900">{s.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {s.curriculumSection} · {s.subjectType} · {s.credits} Credits
                      {s.electiveGroup ? ` · ${s.electiveGroup}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {(s.curriculumSection === 'Professional Elective' ||
                      s.curriculumSection === 'Open Elective' ||
                      s.curriculumSection === 'Honours' ||
                      s.curriculumSection === 'Minor') && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleToggleSubjectFlag(s, 'isOfferedByCollege')}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-lg border cursor-pointer ${
                          s.isOfferedByCollege
                            ? 'bg-blue-50 border-blue-200 text-blue-700'
                            : 'bg-slate-50 border-slate-200 text-slate-500'
                        }`}
                      >
                        {s.isOfferedByCollege ? 'Offered' : 'Not Offered'}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleSubjectFlag(s, 'isActive')}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-lg border cursor-pointer ${
                        s.isActive
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-red-50 border-red-200 text-red-700'
                      }`}
                    >
                      {s.isActive ? 'Active' : 'Inactive'}
                    </button>
                    {!s.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomSubject(s)}
                        className="p-1.5 text-slate-400 hover:text-red-700 cursor-pointer"
                        title="Remove custom subject"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">
              Registered Users &amp; Role Approvals ({allUsers.length})
            </h2>
          </div>
          {allUsers.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">
              No registered user profiles found yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {allUsers.map((u) => (
                <div
                  key={u.uid}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {u.name}{' '}
                      <span className="text-xs font-mono font-normal text-slate-500">
                        ({u.email})
                      </span>
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {u.department} · {u.year} · {u.section} · ID: {u.rollOrEmployeeId || '—'}
                      {u.requestedRole !== 'student' && u.role === 'student' && (
                        <span className="text-amber-700 font-semibold ml-2">
                          · {u.requestedRole === 'reviewer' ? 'Requested Authorized Reviewer Role' : 'Requested Teacher Role'}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {(['student', 'teacher', 'reviewer', 'admin'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => handleRoleChange(u.uid, r)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors capitalize cursor-pointer ${
                          u.role === r
                            ? 'bg-[#0f3d7a] border-[#0f3d7a] text-white'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5 self-start">
            <h2 className="text-base font-bold text-slate-900">
              Student Contribution Governance
            </h2>

            <label className="flex items-start justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Enable Student Note Uploads
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Allow verified students to contribute class notes and study resources.
                </p>
              </div>
              <input
                type="checkbox"
                checked={publicSettings.studentUploadsEnabled}
                onChange={(e) =>
                  handleToggleSetting('studentUploadsEnabled', e.target.checked)
                }
                className="w-4 h-4 mt-1 accent-blue-700"
              />
            </label>

            <label className="flex items-start justify-between gap-4 cursor-pointer pt-4 border-t border-slate-100">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Auto-Publish AI-Verified Student Uploads
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  When off, AI-verified student uploads still wait for Admin approval before publishing.
                </p>
              </div>
              <input
                type="checkbox"
                checked={publicSettings.autoPublishVerifiedStudents}
                onChange={(e) =>
                  handleToggleSetting('autoPublishVerifiedStudents', e.target.checked)
                }
                className="w-4 h-4 mt-1 accent-blue-700"
              />
            </label>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-blue-700" />
              <h2 className="text-base font-bold text-slate-900">
                Student &amp; Faculty Requests ({feedbackList.length})
              </h2>
            </div>
            {feedbackList.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">
                No feedback or material requests submitted yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {feedbackList.map((fb) => (
                  <div key={fb.id} className="p-4 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-blue-700">
                        {fb.topic} · {fb.name} ({fb.email})
                      </p>
                      <p className="text-sm text-slate-800">{fb.message}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleResolveFeedback(fb)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border inline-flex items-center gap-1 shrink-0 cursor-pointer ${
                        fb.status === 'resolved'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {fb.status === 'resolved' ? 'Resolved' : 'Mark Resolved'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
