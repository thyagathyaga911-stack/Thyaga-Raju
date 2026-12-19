import React, { useMemo, useState } from 'react';
import { Bookmark, Download, Eye, Search } from 'lucide-react';
import {
  BookmarkItem,
  DepartmentItem,
  MaterialItem,
  QuestionPaperItem,
  RegulationItem,
} from '../types/academic';
import { MATERIAL_CATEGORIES } from '../data/catalogDefaults';
import { MaterialCard, formatBytes, formatDateShort } from '../components/MaterialCard';

interface SearchResultsViewProps {
  initialQuery: string;
  regulations: RegulationItem[];
  departments: DepartmentItem[];
  materials: MaterialItem[];
  papers: QuestionPaperItem[];
  bookmarks: BookmarkItem[];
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
  onPreviewMaterial: (m: MaterialItem) => void;
  onDownloadMaterial: (m: MaterialItem) => void;
  onPreviewPaper: (p: QuestionPaperItem) => void;
  onDownloadPaper: (p: QuestionPaperItem) => void;
}

export const SearchResultsView: React.FC<SearchResultsViewProps> = ({
  initialQuery,
  regulations,
  departments,
  materials,
  papers,
  bookmarks,
  isAdmin,
  currentUserId,
  onToggleBookmark,
  onPreviewMaterial,
  onDownloadMaterial,
  onPreviewPaper,
  onDownloadPaper,
}) => {
  const [queryText, setQueryText] = useState(initialQuery);
  const [typeFilter, setTypeFilter] = useState<'all' | 'materials' | 'papers'>('all');
  const [regFilter, setRegFilter] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'recent' | 'downloads'>('downloads');

  const normalized = queryText.trim().toLowerCase();

  const matchingMaterials = useMemo(() => {
    if (typeFilter === 'papers') return [];
    const res = materials.filter((m) => {
      if (regFilter !== 'ALL' && (m.regulation || 'R23') !== regFilter) return false;
      if (
        deptFilter !== 'ALL' &&
        m.departmentCode !== deptFilter &&
        !(deptFilter === 'AIML' && m.departmentCode === 'CSE-AIML')
      ) {
        return false;
      }
      if (categoryFilter !== 'ALL' && m.category !== categoryFilter) return false;
      if (!normalized) return true;
      const haystack = [
        m.title,
        m.description,
        m.subjectName,
        m.subjectCode,
        m.regulation || 'R23',
        m.departmentCode,
        m.category,
        m.unitOrLabSection,
        m.uploaderName,
        m.year,
        m.semester,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalized);
    });
    if (sortBy === 'downloads') {
      return [...res].sort((a, b) => (b.downloadCount || 0) - (a.downloadCount || 0));
    }
    return res;
  }, [materials, typeFilter, regFilter, deptFilter, categoryFilter, normalized, sortBy]);

  const matchingPapers = useMemo(() => {
    if (typeFilter === 'materials' || categoryFilter !== 'ALL') return [];
    const res = papers.filter((p) => {
      if (regFilter !== 'ALL' && (p.regulation || 'R23') !== regFilter) return false;
      if (
        deptFilter !== 'ALL' &&
        p.departmentCode !== deptFilter &&
        !(deptFilter === 'AIML' && p.departmentCode === 'CSE-AIML')
      ) {
        return false;
      }
      if (!normalized) return true;
      const haystack = [
        p.title,
        p.subjectName,
        p.subjectCode,
        p.regulation || 'R23',
        p.departmentCode,
        p.examType,
        p.examYear,
        p.uploaderName,
        p.year,
        p.semester,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalized);
    });
    if (sortBy === 'downloads') {
      return [...res].sort((a, b) => (b.downloadCount || 0) - (a.downloadCount || 0));
    }
    return res;
  }, [papers, typeFilter, regFilter, deptFilter, categoryFilter, normalized, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div>
          <p className="text-xs font-mono text-blue-700 uppercase tracking-wider font-semibold">
            Smart Academic Search
          </p>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">
            Search by Subject Name, Subject Code, Unit, Topic, Exam Year, Material Type &amp; Faculty
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="e.g. 23APC0501, Machine Learning, Unit II, 2025..."
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0f3d7a]"
            />
          </div>
          <div className="md:col-span-2">
            <select
              value={regFilter}
              onChange={(e) => setRegFilter(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-slate-50"
            >
              <option value="ALL">All Regulations</option>
              {regulations.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.code}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | 'materials' | 'papers')}
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-slate-50"
            >
              <option value="all">All Types</option>
              <option value="materials">Study Materials</option>
              <option value="papers">Question Papers</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-slate-50"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.code}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2 flex gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-slate-50"
            >
              <option value="ALL">All Categories</option>
              {MATERIAL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'downloads')}
              className="px-2.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-slate-50"
            >
              <option value="downloads">Popular</option>
              <option value="recent">Recent</option>
            </select>
          </div>
        </div>

        <p className="text-xs text-slate-500 font-mono tabular-nums">
          Found {matchingMaterials.length} study materials and {matchingPapers.length} question papers
          {normalized ? ` for "${queryText}"` : ''}
        </p>
      </div>

      {matchingMaterials.length === 0 && matchingPapers.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <p className="text-base font-bold text-slate-900">No matching uploaded files found</p>
          <p className="text-sm text-slate-500 mt-1">
            Try clearing filters or searching by AITS subject code (e.g., 23APC0501, 23APC3101, 23APC0402).
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {matchingMaterials.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900">
                Study Materials ({matchingMaterials.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {matchingMaterials.map((mat) => (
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
            </section>
          )}

          {matchingPapers.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900">
                Previous Year Question Papers ({matchingPapers.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {matchingPapers.map((p) => {
                  const isBm = bookmarks.some((b) => b.itemId === p.id);
                  return (
                    <div
                      key={p.id}
                      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
                          <span className="font-mono font-bold text-blue-700">
                            {p.regulation || 'R23'} · {p.subjectCode} · {p.departmentCode} · {p.examYear}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onToggleBookmark({
                                itemType: 'questionPaper',
                                itemId: p.id,
                                title: p.title,
                                departmentCode: p.departmentCode,
                                subjectName: p.subjectName,
                                categoryOrExamType: `${p.examType} (${p.examYear})`,
                              })
                            }
                            className={`p-1.5 rounded-lg border cursor-pointer ${
                              isBm
                                ? 'bg-blue-50 border-blue-200 text-blue-700'
                                : 'border-slate-200 text-slate-400'
                            }`}
                          >
                            <Bookmark className={`w-3.5 h-3.5 ${isBm ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                        <h3 className="text-base font-bold text-slate-900">
                          {p.title}
                        </h3>
                        <p className="text-xs text-slate-600 mt-1">
                          {p.subjectName} · {p.examType} · Uploaded {formatDateShort(p.verifiedAt || p.createdAt)} · {formatBytes(p.fileSizeBytes)}
                        </p>
                      </div>
                      <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => onPreviewPaper(p)}
                          className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Preview PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => onDownloadPaper(p)}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
