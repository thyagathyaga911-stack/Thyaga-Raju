import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  LayoutDashboard,
  MessageSquare,
  Shield,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  AcademicYear,
  AnnouncementItem,
  BookmarkItem,
  DepartmentItem,
  FeedbackItem,
  MaterialItem,
  QuestionPaperItem,
  SubjectItem,
  UserProfile,
  UserRole,
  VerificationLogItem,
} from '../types/academic';
import { COLLEGE_INFO } from '../data/catalogDefaults';
import { NavTab } from '../components/Navbar';
import { formatDateShort } from '../components/MaterialCard';

interface DashboardViewProps {
  isSignedIn: boolean;
  userRole: UserRole;
  userProfile: UserProfile | null;
  departments: DepartmentItem[];
  subjects: SubjectItem[];
  myMaterials: MaterialItem[];
  myPapers: QuestionPaperItem[];
  allMaterials: MaterialItem[];
  allPapers: QuestionPaperItem[];
  verificationLogs: VerificationLogItem[];
  bookmarks: BookmarkItem[];
  announcements: AnnouncementItem[];
  feedbackList: FeedbackItem[];
  onOpenAuth: () => void;
  onNavigate: (tab: NavTab) => void;
  onOpenLibraryForDeptYear: (deptCode: string, year?: AcademicYear) => void;
  onOpenUploadPaper: () => void;
  onPreviewMaterial: (m: MaterialItem) => void;
  onPreviewPaper: (p: QuestionPaperItem) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  isSignedIn,
  userRole,
  userProfile,
  departments,
  subjects,
  myMaterials,
  myPapers,
  allMaterials,
  allPapers,
  verificationLogs,
  bookmarks,
  announcements,
  feedbackList,
  onOpenAuth,
  onNavigate,
  onOpenLibraryForDeptYear,
  onOpenUploadPaper,
  onPreviewMaterial,
  onPreviewPaper,
}) => {
  const userDept = userProfile?.department || departments[0]?.code || 'CSE';
  const userYear = (
    userProfile?.year === '1st Year' ||
    userProfile?.year === '2nd Year' ||
    userProfile?.year === '3rd Year' ||
    userProfile?.year === '4th Year'
      ? userProfile.year
      : '1st Year'
  ) as AcademicYear;

  const deptSubjects = useMemo(
    () => subjects.filter((s) => s.departmentCode === userDept),
    [subjects, userDept]
  );

  const pendingReviewLogs = useMemo(
    () =>
      verificationLogs.filter(
        (l) => l.finalStatus === 'needs_review' || l.finalStatus === 'rejected'
      ),
    [verificationLogs]
  );

  if (!isSignedIn) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <LayoutDashboard className="w-10 h-10 text-[#0f3d7a] mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-slate-900 mb-2">
            AITS Role-Based Academic Dashboards
          </h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
            Sign in to access your dedicated Student Dashboard, Faculty Portal, or Authorized Reviewer Workspace.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#0f3d7a] hover:bg-blue-800 rounded-xl cursor-pointer"
          >
            Login / Register
          </button>
        </div>
      </div>
    );
  }

  const roleHeader =
    userRole === 'reviewer'
      ? {
          kicker: 'Authorized Reviewer Workspace',
          title: 'Academic Review & Verification Dashboard',
          desc: 'Inspect documents flagged by Gemini AI, audit subject alignment, and approve or reject quarantined submissions.',
        }
      : userRole === 'teacher'
        ? {
            kicker: 'Faculty Academic Portal',
            title: 'Teacher Resource & Examination Dashboard',
            desc: 'Publish lecture notes, laboratory manuals, and official previous year question papers for AITS Kadapa departments.',
          }
        : userRole === 'admin'
          ? {
              kicker: 'College Administrator Portal',
              title: 'AITS Digital Campus Control Dashboard',
              desc: 'Oversee department curricula, role approvals, AI verification logs, and academic governance across all branches.',
            }
          : {
              kicker: 'Student Academic Portal',
              title: 'My Student Learning Dashboard',
              desc: 'Quickly open your branch materials, track AI verification on your peer uploads, and manage saved exam revision bookmarks.',
            };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Role Header Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-mono text-[#15803d] uppercase tracking-wider font-semibold">
            {COLLEGE_INFO.shortName} · {roleHeader.kicker}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0f3d7a] mt-1">
            {roleHeader.title}
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            {roleHeader.desc}
          </p>
          {userProfile && (
            <p className="text-xs font-mono text-slate-500 mt-3">
              {userProfile.name} · {userProfile.department} · {userProfile.year} ·{' '}
              {userProfile.section} · ID: {userProfile.rollOrEmployeeId || 'Registered'}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {userRole === 'student' && (
            <>
              <button
                type="button"
                onClick={() => onOpenLibraryForDeptYear(userDept, userYear)}
                className="px-4 py-2.5 text-xs font-semibold text-white bg-[#0f3d7a] hover:bg-blue-800 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                My {userDept} ({userYear}) Notes
              </button>
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="px-4 py-2.5 text-xs font-semibold text-white bg-[#15803d] hover:bg-emerald-800 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Contribute Notes
              </button>
            </>
          )}

          {userRole === 'teacher' && (
            <>
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="px-4 py-2.5 text-xs font-semibold text-white bg-[#0f3d7a] hover:bg-blue-800 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Upload Class Material
              </button>
              <button
                type="button"
                onClick={onOpenUploadPaper}
                className="px-4 py-2.5 text-xs font-semibold text-white bg-[#15803d] hover:bg-emerald-800 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Upload Question Paper
              </button>
            </>
          )}

          {(userRole === 'reviewer' || userRole === 'admin') && (
            <>
              <button
                type="button"
                onClick={() => onNavigate('verification')}
                className="px-4 py-2.5 text-xs font-semibold text-white bg-[#15803d] hover:bg-emerald-800 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                Open Full Review Queue ({pendingReviewLogs.length})
              </button>
              {userRole === 'admin' && (
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="px-4 py-2.5 text-xs font-semibold text-white bg-[#0f3d7a] hover:bg-blue-800 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Shield className="w-4 h-4" />
                  College Admin Console
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Role-Specific Metrics */}
      {userRole === 'student' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">My Department Subjects</p>
            <p className="text-2xl font-bold text-[#0f3d7a] tabular-nums mt-1">
              {deptSubjects.length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">Saved Bookmarks</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {bookmarks.length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">My Uploaded Notes</p>
            <p className="text-2xl font-bold text-[#15803d] tabular-nums mt-1">
              {myMaterials.length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">Submitted Requests</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {feedbackList.length}
            </p>
          </div>
        </div>
      )}

      {userRole === 'teacher' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">My Published Study Files</p>
            <p className="text-2xl font-bold text-[#0f3d7a] tabular-nums mt-1">
              {myMaterials.length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">My Uploaded Exam Papers</p>
            <p className="text-2xl font-bold text-[#15803d] tabular-nums mt-1">
              {myPapers.length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">Total Material Downloads</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {[...myMaterials, ...myPapers].reduce((sum, x) => sum + (x.downloadCount || 0), 0)}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">{userDept} Curriculum Subjects</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {deptSubjects.length}
            </p>
          </div>
        </div>
      )}

      {(userRole === 'reviewer' || userRole === 'admin') && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-amber-700 font-medium">Awaiting Human Review</p>
            <p className="text-2xl font-bold text-amber-700 tabular-nums mt-1">
              {verificationLogs.filter((l) => l.finalStatus === 'needs_review').length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-[#15803d] font-medium">AI / Reviewer Published</p>
            <p className="text-2xl font-bold text-[#15803d] tabular-nums mt-1">
              {
                verificationLogs.filter(
                  (l) => l.finalStatus === 'ai_verified' || l.finalStatus === 'admin_approved'
                ).length
              }
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-red-700 font-medium">Rejected Submissions</p>
            <p className="text-2xl font-bold text-red-700 tabular-nums mt-1">
              {
                verificationLogs.filter(
                  (l) => l.finalStatus === 'rejected' || l.finalStatus === 'admin_rejected'
                ).length
              }
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">Total Repository Files</p>
            <p className="text-2xl font-bold text-[#0f3d7a] tabular-nums mt-1">
              {allMaterials.length + allPapers.length}
            </p>
          </div>
        </div>
      )}

      {/* Main Role-Specific Content Panels */}
      {(userRole === 'reviewer' || userRole === 'admin') && (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Pending &amp; Flagged Review Queue ({pendingReviewLogs.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Documents flagged as Needs Human Review or Rejected by Gemini AI remain quarantined until approved.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('verification')}
              className="text-xs font-semibold text-[#0f3d7a] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Moderate Queue
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {pendingReviewLogs.length === 0 ? (
            <div className="p-6 text-sm text-slate-500 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#15803d]" />
              All flagged submissions have been reviewed.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingReviewLogs.slice(0, 6).map((log) => (
                <div
                  key={log.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-[#0f3d7a] font-semibold">
                      {log.departmentCode} · {log.subjectCode} · {log.uploaderName}
                    </p>
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {log.materialTitle}
                    </p>
                    <p className="text-xs text-slate-600 line-clamp-1 mt-0.5">
                      {log.explanation}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        log.finalStatus === 'needs_review' ? 'text-amber-700' : 'text-red-700'
                      }`}
                    >
                      {log.finalStatus === 'needs_review' ? (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      {log.finalStatus === 'needs_review' ? 'Needs Review' : 'Rejected'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('verification')}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0f3d7a] hover:bg-blue-800 rounded-lg cursor-pointer"
                    >
                      Review Item
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 7 Columns: Personal Uploads (Student / Teacher) or Department Announcements */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-[#0f3d7a]" />
                {userRole === 'teacher'
                  ? 'My Uploaded Study Materials & Exam Papers'
                  : 'My Uploads & Verification Status'}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('verification')}
                className="text-xs font-semibold text-[#0f3d7a] hover:underline cursor-pointer"
              >
                View AI Logs
              </button>
            </div>

            {myMaterials.length === 0 && myPapers.length === 0 ? (
              <div className="p-6 text-sm text-slate-500 space-y-3">
                <p>You have not uploaded any study materials or question papers yet.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('upload')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0f3d7a] rounded-lg cursor-pointer"
                >
                  Upload Document
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {myMaterials.slice(0, 5).map((m) => (
                  <div key={m.id} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-mono text-[#0f3d7a] font-semibold">
                        {m.subjectCode} · {m.category}
                      </p>
                      <p className="text-sm font-bold text-slate-900 truncate">{m.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {m.isPublished ? 'Published' : 'Quarantined / Review'} ·{' '}
                        {formatDateShort(m.verifiedAt || m.createdAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onPreviewMaterial(m)}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Preview
                    </button>
                  </div>
                ))}
                {myPapers.slice(0, 4).map((p) => (
                  <div key={p.id} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-mono text-[#15803d] font-semibold">
                        {p.subjectCode} · {p.examType} ({p.examYear})
                      </p>
                      <p className="text-sm font-bold text-slate-900 truncate">{p.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {p.isPublished ? 'Published' : 'Quarantined / Review'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onPreviewPaper(p)}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Preview
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {userRole === 'teacher' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  {userDept} Department Quick Shortcuts
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('announcements')}
                  className="text-xs font-semibold text-[#15803d] hover:underline cursor-pointer"
                >
                  Post Announcement
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {(['1st Year', '2nd Year', '3rd Year', '4th Year'] as AcademicYear[]).map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => onOpenLibraryForDeptYear(userDept, yr)}
                    className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-blue-50 hover:text-[#0f3d7a] border border-slate-200 rounded-lg cursor-pointer"
                  >
                    {userDept} · {yr}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right 5 Columns: Bookmarks & Announcements */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-[#0f3d7a]" />
                Saved Revision Bookmarks
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('bookmarks')}
                className="text-xs font-semibold text-[#0f3d7a] hover:underline cursor-pointer"
              >
                View All
              </button>
            </div>
            {bookmarks.length === 0 ? (
              <div className="p-5 text-xs text-slate-500">
                Bookmark any lecture note or previous paper while studying for quick access here.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {bookmarks.slice(0, 4).map((bm) => (
                  <div key={bm.id} className="p-4">
                    <p className="text-xs font-mono text-[#15803d] font-semibold">
                      {bm.departmentCode} · {bm.subjectName}
                    </p>
                    <p className="text-sm font-bold text-slate-900 mt-0.5 truncate">{bm.title}</p>
                    <p className="text-xs text-slate-500">{bm.categoryOrExamType}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#15803d]" />
                AITS Noticeboard
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="text-xs font-semibold text-[#0f3d7a] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Request Material
              </button>
            </div>
            {announcements.length === 0 ? (
              <div className="p-5 text-xs text-slate-500">
                No active college notices right now.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {announcements.slice(0, 3).map((ann) => (
                  <div key={ann.id} className="p-4">
                    <p className="text-xs font-semibold text-[#0f3d7a]">
                      {ann.priority} · {ann.departmentCode}
                    </p>
                    <p className="text-sm font-bold text-slate-900 mt-0.5">{ann.title}</p>
                    <p className="text-xs text-slate-600 line-clamp-2 mt-1">{ann.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
