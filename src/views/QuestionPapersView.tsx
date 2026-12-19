import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  Filter,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  BookmarkItem,
  DepartmentItem,
  QuestionPaperItem,
  RegulationItem,
  SubjectItem,
} from '../types/academic';
import {
  ACADEMIC_YEARS,
  COLLEGE_INFO,
  EXAM_TYPES,
  EXAM_YEARS,
  SEMESTERS,
} from '../data/catalogDefaults';
import { formatBytes, formatDateShort } from '../components/MaterialCard';

interface QuestionPapersViewProps {
  regulations: RegulationItem[];
  departments: DepartmentItem[];
  subjects: SubjectItem[];
  papers: QuestionPaperItem[];
  bookmarks: BookmarkItem[];
  initialDepartmentCode?: string;
  canUploadPaper: boolean;
  isAdmin: boolean;
  currentUserId?: string;
  onToggleBookmark: (item: {
    itemType: 'material' | 'questionPaper';
    itemId: string;
    title: string;
    departmentCode: string;
    subjectName: string;
    categoryOrExamType: string;
  }) => void;
  onPreviewPaper: (p: QuestionPaperItem) => void;
  onDownloadPaper: (p: QuestionPaperItem) => void;
  onOpenUploadPaper: () => void;
  onEditPaper: (p: QuestionPaperItem) => void;
  onDeletePaper: (p: QuestionPaperItem) => void;
}

export const QuestionPapersView: React.FC<QuestionPapersViewProps> = ({
  regulations,
  departments,
  subjects,
  papers,
  bookmarks,
  initialDepartmentCode,
  canUploadPaper,
  isAdmin,
  currentUserId,
  onToggleBookmark,
  onPreviewPaper,
  onDownloadPaper,
  onOpenUploadPaper,
  onEditPaper,
  onDeletePaper,
}) => {
  const [deptFilter, setDeptFilter] = useState(initialDepartmentCode || 'ALL');
  const [regFilter, setRegFilter] = useState('ALL');
  const [yearFilter, setYearFilter] = useState('ALL');
  const [semFilter, setSemFilter] = useState('ALL');
  const [subjectNameFilter, setSubjectNameFilter] = useState('ALL');
  const [subjectCodeFilter, setSubjectCodeFilter] = useState('ALL');
  const [examTypeFilter, setExamTypeFilter] = useState('ALL');
  const [examYearFilter, setExamYearFilter] = useState('ALL');

  useEffect(() => {
    if (initialDepartmentCode) {
      setDeptFilter(initialDepartmentCode);
      setSubjectNameFilter('ALL');
      setSubjectCodeFilter('ALL');
    }
  }, [initialDepartmentCode]);

  const availableSubjects = useMemo(() => {
    return subjects.filter((s) => {
      if (deptFilter !== 'ALL' && s.departmentCode !== deptFilter) return false;
      if (regFilter !== 'ALL' && s.regulation !== regFilter) return false;
      if (yearFilter !== 'ALL' && s.year !== yearFilter) return false;
      if (semFilter !== 'ALL' && s.semester !== semFilter) return false;
      return true;
    });
  }, [subjects, regFilter, deptFilter, yearFilter, semFilter]);

  const uniqueSubjectNames = useMemo(
    () => Array.from(new Set(availableSubjects.map((s) => s.name))).sort(),
    [availableSubjects]
  );

  const uniqueSubjectCodes = useMemo(
    () => Array.from(new Set(availableSubjects.map((s) => s.code))).sort(),
    [availableSubjects]
  );

  const filteredPapers = useMemo(() => {
    return papers.filter((p) => {
      const deptMatch =
        deptFilter === 'ALL' ||
        p.departmentCode === deptFilter ||
        (deptFilter === 'AIML' && p.departmentCode === 'CSE-AIML');
      if (!deptMatch) return false;
      if (regFilter !== 'ALL' && (p.regulation || 'R23') !== regFilter) return false;
      if (yearFilter !== 'ALL' && p.year !== yearFilter) return false;
      if (semFilter !== 'ALL' && p.semester !== semFilter) return false;
      if (subjectNameFilter !== 'ALL' && p.subjectName !== subjectNameFilter) return false;
      if (subjectCodeFilter !== 'ALL' && p.subjectCode !== subjectCodeFilter) return false;
      if (examTypeFilter !== 'ALL' && p.examType !== examTypeFilter) return false;
      if (examYearFilter !== 'ALL' && p.examYear !== examYearFilter) return false;
      return true;
    });
  }, [
    papers,
    regFilter,
    deptFilter,
    yearFilter,
    semFilter,
    subjectNameFilter,
    subjectCodeFilter,
    examTypeFilter,
    examYearFilter,
  ]);

  const resetFilters = () => {
    setDeptFilter('ALL');
    setRegFilter('ALL');
    setYearFilter('ALL');
    setSemFilter('ALL');
    setSubjectNameFilter('ALL');
    setSubjectCodeFilter('ALL');
    setExamTypeFilter('ALL');
    setExamYearFilter('ALL');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Editorial Banner Header */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          <p className="text-xs font-mono text-[#15803d] uppercase tracking-wider font-semibold mb-2">
            {COLLEGE_INFO.shortName} · Autonomous Examination Archive
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0f3d7a] mb-2 tracking-tight">
            Previous Year Question Papers
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-5 max-w-xl">
            Filter AITS Kadapa examination papers by Department, Regulation, Year &amp; Semester, Subject &amp; Subject Code, Examination Year, and Exam Type (Mid 1, Mid 2, Semester End, Supplementary, and Model Papers).
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {canUploadPaper && (
              <button
                type="button"
                onClick={onOpenUploadPaper}
                className="px-4 py-2.5 text-sm font-semibold text-white bg-[#0f3d7a] hover:bg-blue-800 rounded-xl inline-flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Upload Question Paper
              </button>
            )}
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {filteredPapers.length} of {papers.length} papers matching filters
            </span>
          </div>
        </div>
        <div className="lg:col-span-5 h-48 lg:h-auto bg-slate-100">
          <img
            src="/src/assets/images/archive_exam_desk_1797602005338.jpg"
            alt="AITS Kadapa examination papers and study desk"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Filter className="w-4 h-4 text-[#0f3d7a]" />
            Filter Question Papers
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-[#0f3d7a] hover:underline cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Department
            </label>
            <select
              value={deptFilter}
              onChange={(e) => {
                setDeptFilter(e.target.value);
                setSubjectNameFilter('ALL');
                setSubjectCodeFilter('ALL');
              }}
              className="w-full px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f3d7a]"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.code} – {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Regulation
            </label>
            <select
              value={regFilter}
              onChange={(e) => {
                setRegFilter(e.target.value);
                setSubjectNameFilter('ALL');
                setSubjectCodeFilter('ALL');
              }}
              className="w-full px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f3d7a]"
            >
              <option value="ALL">All Regulations</option>
              {regulations.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.code}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Academic Year
            </label>
            <select
              value={yearFilter}
              onChange={(e) => {
                setYearFilter(e.target.value);
                setSubjectNameFilter('ALL');
                setSubjectCodeFilter('ALL');
              }}
              className="w-full px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f3d7a]"
            >
              <option value="ALL">All Years</option>
              {ACADEMIC_YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Semester
            </label>
            <select
              value={semFilter}
              onChange={(e) => {
                setSemFilter(e.target.value);
                setSubjectNameFilter('ALL');
                setSubjectCodeFilter('ALL');
              }}
              className="w-full px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f3d7a]"
            >
              <option value="ALL">All Semesters</option>
              {SEMESTERS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Subject Name
            </label>
            <select
              value={subjectNameFilter}
              onChange={(e) => setSubjectNameFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f3d7a]"
            >
              <option value="ALL">All Subject Names</option>
              {uniqueSubjectNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Subject Code
            </label>
            <select
              value={subjectCodeFilter}
              onChange={(e) => setSubjectCodeFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f3d7a]"
            >
              <option value="ALL">All Subject Codes</option>
              {uniqueSubjectCodes.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Examination Type
            </label>
            <select
              value={examTypeFilter}
              onChange={(e) => setExamTypeFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f3d7a]"
            >
              <option value="ALL">All Exam Types</option>
              {EXAM_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Examination Year
            </label>
            <select
              value={examYearFilter}
              onChange={(e) => setExamYearFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f3d7a]"
            >
              <option value="ALL">All Exam Years</option>
              {EXAM_YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Question Papers List / Grid */}
      {filteredPapers.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <FileSpreadsheet className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900 mb-1">
            No question papers found for the selected filters
          </h3>
          <p className="text-sm text-slate-500 mb-4 max-w-md mx-auto">
            AITS faculty, authorized reviewers, and administrators can upload official Mid 1, Mid 2, Semester End, Supplementary, and Model papers verified by Gemini AI.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 text-xs font-semibold text-[#0f3d7a] bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
            >
              Reset Filters
            </button>
            {canUploadPaper && (
              <button
                type="button"
                onClick={onOpenUploadPaper}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0f3d7a] hover:bg-blue-800 rounded-lg cursor-pointer"
              >
                Upload Question Paper
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPapers.map((paper) => {
            const isBookmarked = bookmarks.some((b) => b.itemId === paper.id);
            const canModify = Boolean(
              isAdmin || (currentUserId && paper.uploaderId === currentUserId)
            );
            const statusView =
              paper.verificationStatus === 'ai_verified'
                ? {
                    label: 'AI Verified',
                    cls: 'text-[#15803d]',
                    icon: <CheckCircle2 className="w-3.5 h-3.5" />,
                  }
                : paper.verificationStatus === 'needs_review'
                  ? {
                      label: 'Needs Human Review',
                      cls: 'text-amber-700',
                      icon: <AlertTriangle className="w-3.5 h-3.5" />,
                    }
                  : {
                      label: 'Rejected',
                      cls: 'text-red-700',
                      icon: <XCircle className="w-3.5 h-3.5" />,
                    };

            return (
              <article
                key={paper.id}
                className="bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-5 transition-colors flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span className="font-semibold text-[#0f3d7a]">{paper.departmentCode}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-bold text-slate-800">
                        {paper.regulation || 'R23'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-bold text-[#15803d]">
                        {paper.subjectCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{paper.year}</span>
                      <span aria-hidden="true">·</span>
                      <span>{paper.semester}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleBookmark({
                          itemType: 'questionPaper',
                          itemId: paper.id,
                          title: paper.title,
                          departmentCode: paper.departmentCode,
                          subjectName: paper.subjectName,
                          categoryOrExamType: `${paper.examType} (${paper.examYear})`,
                        })
                      }
                      aria-label="Bookmark question paper"
                      className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                        isBookmarked
                          ? 'bg-blue-50 border-blue-200 text-[#0f3d7a]'
                          : 'bg-white border-slate-200 text-slate-400 hover:text-slate-700'
                      }`}
                    >
                      <Bookmark
                        className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`}
                      />
                    </button>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 mb-1">
                    {paper.subjectName}
                  </h3>
                  <p className="text-sm font-medium text-slate-700 mb-2">
                    {paper.examType} · <span className="font-mono tabular-nums">{paper.examYear}</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {paper.title} · Uploaded {formatDateShort(paper.verifiedAt || paper.createdAt)} ·{' '}
                    <span className="font-mono tabular-nums">{formatBytes(paper.fileSizeBytes)}</span> ·{' '}
                    <span className="font-mono tabular-nums">{paper.downloadCount} downloads</span>
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${statusView.cls}`}>
                    {statusView.icon}
                    {statusView.label}
                  </span>

                  <div className="flex items-center gap-2">
                    {canModify && (
                      <>
                        <button
                          type="button"
                          onClick={() => onEditPaper(paper)}
                          title="Edit / Resubmit"
                          className="p-2 text-slate-600 hover:text-[#0f3d7a] border border-slate-200 rounded-lg cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePaper(paper)}
                          title="Delete paper"
                          className="p-2 text-slate-600 hover:text-red-700 border border-slate-200 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => onPreviewPaper(paper)}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Preview PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => onDownloadPaper(paper)}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0f3d7a] hover:bg-blue-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download PDF
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
