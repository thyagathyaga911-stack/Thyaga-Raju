import React, { useState } from 'react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  Download,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  Search,
  Upload,
} from 'lucide-react';
import {
  AcademicYear,
  AnnouncementItem,
  BookmarkItem,
  DepartmentItem,
  MaterialItem,
  QuestionPaperItem,
  RegulationItem,
  SubjectItem,
  UserRole,
} from '../types/academic';
import { ACADEMIC_YEARS, COLLEGE_INFO } from '../data/catalogDefaults';
import { MaterialCard, formatDateShort } from '../components/MaterialCard';
import { NavTab } from '../components/Navbar';

interface HomeViewProps {
  regulations: RegulationItem[];
  departments: DepartmentItem[];
  subjects: SubjectItem[];
  materials: MaterialItem[];
  papers: QuestionPaperItem[];
  announcements: AnnouncementItem[];
  bookmarks: BookmarkItem[];
  isAdmin: boolean;
  isSignedIn: boolean;
  userRole: UserRole;
  currentUserId?: string;
  loading: boolean;
  onSearchSubmit: (q: string) => void;
  onSelectLibraryTarget: (deptCode: string, regulationCode?: string, year?: AcademicYear) => void;
  onNavigate: (tab: NavTab) => void;
  onOpenAuth: () => void;
  onToggleBookmark: (item: {
    itemType: 'material' | 'questionPaper';
    itemId: string;
    title: string;
    departmentCode: string;
    subjectName: string;
    categoryOrExamType: string;
  }) => void;
  onPreviewMaterial: (m: MaterialItem) => void;
  onDownloadMaterial: (m: MaterialItem) => void;
  onPreviewPaper: (p: QuestionPaperItem) => void;
  onDownloadPaper: (p: QuestionPaperItem) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  regulations,
  departments,
  subjects,
  materials,
  papers,
  announcements,
  bookmarks,
  isAdmin,
  isSignedIn,
  userRole,
  currentUserId,
  loading,
  onSearchSubmit,
  onSelectLibraryTarget,
  onNavigate,
  onOpenAuth,
  onToggleBookmark,
  onPreviewMaterial,
  onDownloadMaterial,
  onPreviewPaper,
  onDownloadPaper,
}) => {
  const [searchInput, setSearchInput] = useState('');
  const [quickYearDept, setQuickYearDept] = useState<string>(departments[0]?.code || 'CSE');

  const recentMaterials = [...materials].slice(0, 4);
  const recentPapers = [...papers].slice(0, 4);
  const popularDownloads = [...materials]
    .sort((a, b) => (b.downloadCount || 0) - (a.downloadCount || 0))
    .slice(0, 4);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      onSearchSubmit(searchInput.trim());
    } else {
      onNavigate('search');
    }
  };

  const dashboardLabel = !isSignedIn
    ? 'Student Dashboard Access'
    : userRole === 'reviewer'
      ? 'Open Reviewer Dashboard'
      : userRole === 'teacher'
        ? 'Open Faculty Dashboard'
        : userRole === 'admin'
          ? 'Open Admin Dashboard'
          : 'Open Student Dashboard';

  return (
    <div className="space-y-14 pb-16">
      {/* Institutional Hero Section with AITS Kadapa Campus Photograph */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <div className="flex items-center gap-2.5 text-xs font-mono uppercase tracking-widest text-[#15803d] font-bold mb-3">
                <span>{COLLEGE_INFO.fullName}</span>
                <span aria-hidden="true">·</span>
                <span>{COLLEGE_INFO.subtitle}</span>
              </div>

              <h1
                className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#0f3d7a] tracking-tight leading-[1.1] mb-4"
                style={{ textWrap: 'balance' }}
              >
                Welcome to AITS Digital Campus
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mb-7">
                Your Academic Resources, Notes, Question Papers and Learning Materials – All in One Place.
              </p>

              {/* Smart Search Form */}
              <form
                onSubmit={handleSearch}
                className="flex flex-col sm:flex-row gap-2.5 max-w-2xl mb-6"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search notes, subjects, codes (e.g. 23HPC0503), or question papers..."
                    className="w-full pl-10 pr-4 py-3 text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0f3d7a] focus:border-[#0f3d7a]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-3 text-sm font-semibold text-white bg-[#0f3d7a] hover:bg-blue-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Search Resources
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('library')}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#15803d] hover:bg-emerald-800 rounded-xl inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  Browse Study Materials
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('papers')}
                  className="px-5 py-2.5 text-sm font-semibold text-[#0f3d7a] bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  Previous Papers
                </button>
                <button
                  type="button"
                  onClick={() => (isSignedIn ? onNavigate('dashboard') : onOpenAuth())}
                  className="px-4 py-2.5 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <LayoutDashboard className="w-4 h-4 text-[#0f3d7a]" />
                  {dashboardLabel}
                </button>
              </div>
            </div>

            {/* Campus Photograph */}
            <div className="lg:col-span-5">
              <div className="h-64 sm:h-80 lg:h-full min-h-[300px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 relative">
                <img
                  src="/src/assets/images/aits_kadapa_campus_1797604417499.jpg"
                  alt="Annamacharya Institute of Technology and Sciences Kadapa main academic campus building"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent p-5">
                  <p className="text-xs font-mono text-emerald-300 uppercase tracking-wider font-semibold">
                    {COLLEGE_INFO.accreditation}
                  </p>
                  <p className="text-sm font-bold text-white mt-0.5">
                    {departments.length} Departments · {subjects.length} Autonomous &amp; R23 Subjects
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column Institutional KPI Strip */}
          <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-xs text-slate-500 font-medium">AITS Autonomous Departments</p>
              <p className="text-2xl font-bold text-[#0f3d7a] tabular-nums mt-1">
                {departments.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Curriculum Subjects Indexed</p>
              <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
                {subjects.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Verified Study Materials</p>
              <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
                {materials.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Archived Question Papers</p>
              <p className="text-2xl font-bold text-[#15803d] tabular-nums mt-1">
                {papers.length}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-14">
        {/* Academic Year Selection Bar + Student Dashboard Access */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-mono font-semibold text-[#15803d] uppercase tracking-wider">
                  Academic Year Selection
                </p>
                <h2 className="text-lg font-bold text-slate-900 mt-0.5 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#0f3d7a]" />
                  Jump Directly to Your B.Tech Year
                </h2>
              </div>
              <select
                aria-label="Select department for quick year access"
                value={quickYearDept}
                onChange={(e) => setQuickYearDept(e.target.value)}
                className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0f3d7a]"
              >
                {departments.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.code} – {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {ACADEMIC_YEARS.map((year, index) => (
                <button
                  key={year}
                  type="button"
                  onClick={() => onSelectLibraryTarget(quickYearDept, regulations[0]?.code || 'R23', year)}
                  className="text-left p-4 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-blue-50 hover:border-[#0f3d7a] transition-colors group cursor-pointer"
                >
                  <p className="text-[11px] font-mono text-slate-500 uppercase">
                    B.Tech Level 0{index + 1}
                  </p>
                  <p className="text-base font-bold text-slate-900 group-hover:text-[#0f3d7a] mt-1">
                    {year}
                  </p>
                  <p className="text-xs text-[#15803d] font-medium mt-1 inline-flex items-center gap-1">
                    Sem 1 &amp; Sem 2
                    <ArrowRight className="w-3 h-3" />
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Student / Role Dashboard Access Card */}
          <div className="lg:col-span-4 bg-[#0f3d7a] text-white rounded-2xl p-6 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-emerald-300 font-semibold">
                Role-Specific Workspaces
              </p>
              <h2 className="text-xl font-bold mt-1.5">
                Student, Faculty &amp; Reviewer Dashboards
              </h2>
              <p className="text-xs sm:text-sm text-blue-100 leading-relaxed mt-2">
                {isSignedIn
                  ? 'Open your personalized dashboard for saved bookmarks, upload verification tracking, and department shortcuts.'
                  : 'Sign in with your college account to open your personalized Student Dashboard, Faculty Portal, or Authorized Reviewer Queue.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => (isSignedIn ? onNavigate('dashboard') : onOpenAuth())}
                className="px-4 py-2.5 text-xs sm:text-sm font-semibold bg-white text-[#0f3d7a] hover:bg-blue-50 rounded-xl inline-flex items-center gap-2 cursor-pointer"
              >
                <LayoutDashboard className="w-4 h-4" />
                {dashboardLabel}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="px-4 py-2.5 text-xs sm:text-sm font-semibold bg-[#15803d] text-white hover:bg-emerald-700 rounded-xl inline-flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Upload File
              </button>
            </div>
          </div>
        </section>

        {/* Official AITS Department Selection Cards */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-mono text-[#15803d] uppercase tracking-wider font-semibold">
                Autonomous Academic Structure
              </p>
              <h2 className="text-2xl font-bold text-slate-900 mt-1">
                AITS Kadapa Departments
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('departments')}
              className="text-sm font-semibold text-[#0f3d7a] hover:text-blue-900 inline-flex items-center gap-1.5 cursor-pointer"
            >
              View All Departments
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {departments.map((dept) => {
              const deptSubjectsCount = subjects.filter(
                (s) => s.departmentCode === dept.code
              ).length;
              const deptMaterialsCount = materials.filter(
                (m) =>
                  m.departmentCode === dept.code ||
                  (dept.code === 'AIML' && m.departmentCode === 'CSE-AIML')
              ).length;

              return (
                <button
                  key={dept.code}
                  type="button"
                  onClick={() => onSelectLibraryTarget(dept.code, 'R23')}
                  className="text-left bg-white border border-slate-200 hover:border-[#0f3d7a] rounded-xl p-5 transition-colors group cursor-pointer flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="font-mono text-xs font-bold text-[#0f3d7a]">
                        {dept.code}
                      </span>
                      <Building2 className="w-4 h-4 text-slate-400 group-hover:text-[#15803d] transition-colors" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-[#0f3d7a] transition-colors leading-snug mb-1.5">
                      {dept.name}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {dept.shortDescription}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="tabular-nums">
                      {deptSubjectsCount} Subjects · {deptMaterialsCount} Files
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#15803d] group-hover:translate-x-0.5 transition-all" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Latest Study Material Uploads */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-mono text-[#15803d] uppercase tracking-wider font-semibold">
                AI-Verified Repository
              </p>
              <h2 className="text-2xl font-bold text-slate-900 mt-1">
                Latest Study Material Uploads
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="text-sm font-semibold text-[#0f3d7a] hover:text-blue-900 inline-flex items-center gap-1.5 cursor-pointer"
            >
              Open Study Materials Explorer
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-44 rounded-xl bg-white border border-slate-200 animate-pulse p-5"
                />
              ))}
            </div>
          ) : recentMaterials.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
              <BookOpen className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-800">
                No study materials uploaded yet
              </p>
              <p className="text-xs text-slate-500 mt-1 mb-4 max-w-lg mx-auto">
                All official AITS Kadapa department and subject folders are ready. Upload verified class notes, unit handouts, PPTs, or lab manuals—every file is checked by Gemini AI before publication.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0f3d7a] rounded-lg hover:bg-blue-800 cursor-pointer"
              >
                Upload First Study Material
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {recentMaterials.map((mat) => (
                <MaterialCard
                  key={mat.id}
                  material={mat}
                  isBookmarked={bookmarks.some((b) => b.itemId === mat.id)}
                  canModify={Boolean(isAdmin || (currentUserId && mat.uploaderId === currentUserId))}
                  onToggleBookmark={() =>
                    onToggleBookmark({
                      itemType: 'material',
                      itemId: mat.id,
                      title: mat.title,
                      departmentCode: mat.departmentCode,
                      subjectName: mat.subjectName,
                      categoryOrExamType: mat.category,
                    })
                  }
                  onPreview={() => onPreviewMaterial(mat)}
                  onDownload={() => onDownloadMaterial(mat)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Previous Examination Papers + Important Announcements Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-[#15803d] uppercase tracking-wider font-semibold">
                  Examination Archive
                </p>
                <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                  Previous Examination Papers
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('papers')}
                className="text-xs font-semibold text-[#0f3d7a] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                Filter All Question Papers
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              {recentPapers.length === 0 ? (
                <div className="p-6 text-sm text-slate-500 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <FileSpreadsheet className="w-5 h-5 text-slate-400 shrink-0" />
                    <span>
                      Mid 1, Mid 2, Semester End, and Supplementary question papers uploaded by AITS faculty appear here.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('papers')}
                    className="px-3 py-1.5 text-xs font-semibold text-[#0f3d7a] bg-blue-50 rounded-lg shrink-0 cursor-pointer"
                  >
                    Open Archive
                  </button>
                </div>
              ) : (
                recentPapers.map((paper) => (
                  <div
                    key={paper.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-mono text-[#0f3d7a] font-semibold">
                        {paper.departmentCode} · {paper.regulation} · {paper.subjectCode} · {paper.examType} ({paper.examYear})
                      </p>
                      <p className="text-sm font-bold text-slate-900 truncate mt-0.5">
                        {paper.subjectName}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {paper.year} · {paper.semester} · {paper.title}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onPreviewPaper(paper)}
                        className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => onDownloadPaper(paper)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0f3d7a] hover:bg-blue-800 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        PDF
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {popularDownloads.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
                <p className="text-xs font-mono uppercase tracking-wider font-semibold text-slate-500">
                  Most Downloaded Notes
                </p>
                <div className="divide-y divide-slate-100">
                  {popularDownloads.slice(0, 3).map((item, idx) => (
                    <div key={item.id} className="py-2 flex items-center justify-between gap-3">
                      <div className="min-w-0 flex items-center gap-2.5">
                        <span className="font-mono text-xs text-slate-400 tabular-nums">
                          0{idx + 1}
                        </span>
                        <p className="text-xs font-semibold text-slate-800 truncate">
                          {item.subjectCode} – {item.title}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDownloadMaterial(item)}
                        className="text-xs font-semibold text-[#0f3d7a] hover:underline shrink-0 cursor-pointer"
                      >
                        Download
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-[#15803d] uppercase tracking-wider font-semibold">
                  AITS Circulars &amp; Alerts
                </p>
                <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                  Important Announcements
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('announcements')}
                className="text-xs font-semibold text-[#0f3d7a] hover:underline cursor-pointer"
              >
                All Notices
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              {announcements.length === 0 ? (
                <div className="p-6 text-sm text-slate-500 flex items-center gap-3">
                  <Bell className="w-4 h-4 text-slate-400 shrink-0" />
                  No active college announcements posted yet.
                </div>
              ) : (
                announcements.slice(0, 5).map((ann) => (
                  <div key={ann.id} className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          ann.priority === 'Examination'
                            ? 'text-red-700'
                            : ann.priority === 'Important'
                              ? 'text-[#15803d]'
                              : 'text-[#0f3d7a]'
                        }`}
                      >
                        {ann.priority} · {ann.departmentCode}
                      </span>
                      <span className="text-slate-400 font-mono">
                        {formatDateShort(ann.createdAt)}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {ann.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {ann.body}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* AI Verification & AITS Digital Library Banner */}
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
            <p className="text-xs font-mono text-[#15803d] uppercase tracking-wider font-semibold mb-2">
              Automated Gemini Verification &amp; Academic Integrity
            </p>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">
              Verified Notes &amp; Papers Built Around AITS Kadapa Curricula
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              Every uploaded PDF, PPTX, DOCX, or scanned study sheet is automatically checked for subject relevance, AITS subject code matching, duplicate hashes, and material category before publishing. Uncertain uploads wait safely for Authorized Reviewers.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0f3d7a] hover:bg-blue-800 rounded-xl inline-flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Upload Material
              </button>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl inline-flex items-center gap-2 cursor-pointer"
              >
                <GraduationCap className="w-4 h-4 text-[#15803d]" />
                About AITS Kadapa
              </button>
              {isSignedIn && (
                <button
                  type="button"
                  onClick={() => onNavigate('verification')}
                  className="px-4 py-2.5 text-sm font-semibold text-[#15803d] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl inline-flex items-center gap-2 cursor-pointer"
                >
                  <FileCheck2 className="w-4 h-4" />
                  Verification Queue
                </button>
              )}
            </div>
          </div>
          <div className="lg:col-span-5 h-56 lg:h-auto bg-slate-100">
            <img
              src="/src/assets/images/aits_academic_library_1797604415153.jpg"
              alt="AITS Digital Library study tables and academic collection"
              className="w-full h-full object-cover"
            />
          </div>
        </section>
      </div>
    </div>
  );
};
