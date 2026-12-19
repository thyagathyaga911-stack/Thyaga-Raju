import React, { useEffect, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { X } from 'lucide-react';
import { DepartmentItem, UserProfile } from '../types/academic';
import { ACADEMIC_YEARS, COLLEGE_INFO, DEFAULT_SECTIONS } from '../data/catalogDefaults';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  firebaseUser: FirebaseUser | null;
  userProfile: UserProfile | null;
  departments: DepartmentItem[];
  onGoogleSignIn: () => Promise<void>;
  onSaveProfile: (data: {
    name: string;
    department: string;
    year: string;
    section: string;
    rollOrEmployeeId: string;
    requestedRole: 'student' | 'teacher' | 'reviewer';
  }) => Promise<void>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  firebaseUser,
  userProfile,
  departments,
  onGoogleSignIn,
  onSaveProfile,
}) => {
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('CSE');
  const [year, setYear] = useState('1st Year');
  const [section, setSection] = useState('Section A');
  const [rollOrEmployeeId, setRollOrEmployeeId] = useState('');
  const [requestedRole, setRequestedRole] = useState<'student' | 'teacher' | 'reviewer'>('student');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (userProfile) {
      setName(userProfile.name);
      setDepartment(userProfile.department);
      setYear(userProfile.year);
      setSection(userProfile.section);
      setRollOrEmployeeId(userProfile.rollOrEmployeeId);
      setRequestedRole(userProfile.requestedRole);
    } else if (firebaseUser) {
      setName(firebaseUser.displayName || '');
    }
  }, [firebaseUser, userProfile]);

  if (!open) return null;

  const handleGoogleClick = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await onGoogleSignIn();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      await onSaveProfile({
        name: name.trim(),
        department,
        year: requestedRole === 'student' ? year : requestedRole === 'teacher' ? 'Faculty' : 'Reviewer',
        section: requestedRole === 'student' ? section : requestedRole === 'teacher' ? 'Faculty' : 'Review Panel',
        rollOrEmployeeId: rollOrEmployeeId.trim(),
        requestedRole,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save academic profile.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 sm:p-8 relative shadow-xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {!firebaseUser ? (
          <div>
            <div className="flex items-center gap-3 mb-4">
              <img
                src="/aits-logo.png"
                alt="AITS Kadapa Emblem"
                className="w-10 h-10 object-contain shrink-0"
              />
              <div>
                <p className="text-[11px] font-mono text-[#15803d] uppercase tracking-wider font-semibold">
                  {COLLEGE_INFO.shortName} · Autonomous
                </p>
                <h2 className="text-xl font-bold text-slate-900">
                  AITS Digital Campus Login
                </h2>
              </div>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              Sign in with your Google account to access your Student, Faculty, or Authorized Reviewer dashboard, save bookmarks, and contribute study materials.
            </p>

            {errorMsg && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {errorMsg}
              </div>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleClick}
              className="w-full py-3 px-4 bg-[#0f3d7a] hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-3 cursor-pointer"
            >
              {busy ? 'Connecting...' : 'Continue with Google Account'}
            </button>

            <div className="mt-6 pt-5 border-t border-slate-100 text-xs text-slate-500 space-y-1.5">
              <p>
                Students gain immediate Student Dashboard, bookmarking, and peer upload access.
              </p>
              <p>
                Faculty and Authorized Reviewers can request elevated privileges during profile setup for Admin approval.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div>
              <p className="text-xs font-mono text-[#0f3d7a] uppercase tracking-wider font-semibold mb-1">
                {userProfile ? 'Academic Profile' : 'Complete Registration'}
              </p>
              <h2 className="text-xl font-bold text-slate-900">
                {userProfile ? 'Update AITS Academic Details' : 'Set Up Your AITS Profile'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Signed in as {firebaseUser.email}
                {userProfile ? ` · Current Role: ${userProfile.role.toUpperCase()}` : ''}
              </p>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {errorMsg}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Karthik Reddy"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Account Type
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'student', label: 'Student' },
                    { id: 'teacher', label: 'Faculty' },
                    { id: 'reviewer', label: 'Reviewer' },
                  ] as const
                ).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRequestedRole(r.id)}
                    className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      requestedRole === r.id
                        ? 'bg-blue-50 border-[#0f3d7a] text-[#0f3d7a]'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
              {requestedRole !== 'student' &&
                userProfile?.role !== requestedRole &&
                userProfile?.role !== 'admin' && (
                  <p className="text-xs text-amber-700 mt-1">
                    {requestedRole === 'teacher' ? 'Faculty' : 'Authorized Reviewer'} privileges are activated once verified in the College Admin Console.
                  </p>
                )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Department
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {departments.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.code} – {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {requestedRole === 'student' ? 'Roll Number' : 'Employee / Reviewer ID'}
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={rollOrEmployeeId}
                  onChange={(e) => setRollOrEmployeeId(e.target.value)}
                  placeholder={requestedRole === 'student' ? '23701A0512' : 'AITS-FAC-104'}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            {requestedRole === 'student' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Academic Year
                  </label>
                  <select
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                    Section
                  </label>
                  <select
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {DEFAULT_SECTIONS.filter((s) => s !== 'All Sections').map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2 text-sm font-semibold text-white bg-[#0f3d7a] hover:bg-blue-800 rounded-lg disabled:opacity-60 cursor-pointer"
              >
                {busy ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
