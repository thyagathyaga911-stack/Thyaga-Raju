import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronRight,
  FolderOpen,
  Layers,
  Plus,
  Upload,
} from 'lucide-react';
import {
  AcademicYear,
  BookmarkItem,
  CurriculumSection,
  DepartmentItem,
  MaterialCategory,
  MaterialItem,
  RegulationItem,
  SemesterType,
  SubjectItem,
} from '../types/academic';
import {
  ACADEMIC_YEARS,
  COLLEGE_INFO,
  CURRICULUM_SECTIONS,
  DEFAULT_SECTIONS,
  LAB_SECTIONS,
  MATERIAL_CATEGORIES,
  SEMESTERS,
  THEORY_UNITS,
} from '../data/catalogDefaults';
import { MaterialCard } from '../components/MaterialCard';

interface LibraryBrowserViewProps {
  regulations: RegulationItem[];
  departments: DepartmentItem[];
  subjects: SubjectItem[];
  materials: MaterialItem[];
  bookmarks: BookmarkItem[];
  initialRegulationCode?: string;
  initialDepartmentCode?: string;
  initialYear?: AcademicYear;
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
  onEditMaterial: (m: MaterialItem) => void;
  onDeleteMaterial: (m: MaterialItem) => void;
  onOpenUploadForContext: (ctx: {
    regulation: string;
    departmentCode: string;
    year: AcademicYear;
    semester: SemesterType;
    section: string;
    subjectId: string;
    subjectCode: string;
    category?: MaterialCategory;
    unitOrLabSection?: string;
  }) => void;
  onOpenAdminSubjects: () => void;
}

export const LibraryBrowserView: React.FC<LibraryBrowserViewProps> = ({
  regulations,
  departments,
  subjects,
  materials,
  bookmarks,
  initialRegulationCode,
  initialDepartmentCode,
  initialYear,
  isAdmin,
  currentUserId,
  onToggleBookmark,
  onPreviewMaterial,
  onDownloadMaterial,
  onEditMaterial,
  onDeleteMaterial,
  onOpenUploadForContext,
  onOpenAdminSubjects,
}) => {
  const [selectedDept, setSelectedDept] = useState<string>(
    initialDepartmentCode || departments[0]?.code || 'CSE'
  );
  const [selectedRegulation, setSelectedRegulation] = useState<string>(
    initialRegulationCode || regulations[0]?.code || 'R23'
  );
  const [selectedYear, setSelectedYear] = useState<AcademicYear>(initialYear || '1st Year');
  const [selectedSemester, setSelectedSemester] = useState<SemesterType>('Semester 1');
  const [selectedSection, setSelectedSection] = useState<string>('All Sections');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<MaterialCategory | 'All'>('All');
  const [selectedUnitOrLab, setSelectedUnitOrLab] = useState<string>('All');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'teacher' | 'student'>('all');
  const [showUnofferedElectives, setShowUnofferedElectives] = useState(false);

  useEffect(() => {
    if (initialDepartmentCode) {
      setSelectedDept(initialDepartmentCode);
      setSelectedSubjectId('');
    }
  }, [initialDepartmentCode]);

  useEffect(() => {
    if (initialRegulationCode) {
      setSelectedRegulation(initialRegulationCode);
      if (initialRegulationCode === 'HM23' && !initialYear) {
        setSelectedYear('3rd Year');
      }
      setSelectedSubjectId('');
    }
  }, [initialRegulationCode, initialYear]);

  useEffect(() => {
    if (initialYear) {
      setSelectedYear(initialYear);
      setSelectedSubjectId('');
    }
  }, [initialYear]);

  const activeDept = departments.find((d) => d.code === selectedDept) || departments[0];
  const deptSections = useMemo(() => {
    const base = activeDept?.sections?.length ? activeDept.sections : DEFAULT_SECTIONS;
    return Array.from(new Set([...base, 'All Sections']));
  }, [activeDept]);

  const semesterSubjectsAll = useMemo(() => {
    return subjects.filter(
      (s) =>
        s.departmentCode === selectedDept &&
        s.regulation === selectedRegulation &&
        s.year === selectedYear &&
        s.semester === selectedSemester
    );
  }, [subjects, selectedDept, selectedRegulation, selectedYear, selectedSemester]);

  const unofferedCount = useMemo(
    () => semesterSubjectsAll.filter((s) => !s.isOfferedByCollege).length,
    [semesterSubjectsAll]
  );

  const visibleSubjects = useMemo(() => {
    if (showUnofferedElectives) return semesterSubjectsAll;
    return semesterSubjectsAll.filter((s) => s.isOfferedByCollege);
  }, [semesterSubjectsAll, showUnofferedElectives]);

  const groupedSubjects = useMemo(() => {
    const groups: Array<{ section: CurriculumSection; items: SubjectItem[] }> = [];
    for (const sec of CURRICULUM_SECTIONS) {
      const items = visibleSubjects.filter((s) => s.curriculumSection === sec);
      if (items.length > 0) {
        groups.push({ section: sec, items });
      }
    }
    return groups;
  }, [visibleSubjects]);

  const effectiveSubject = useMemo(() => {
    if (selectedSubjectId) {
      const match = visibleSubjects.find((s) => s.id === selectedSubjectId);
      if (match) return match;
    }
    return visibleSubjects[0] || null;
  }, [visibleSubjects, selectedSubjectId]);

  const isLabOrPractical =
    effectiveSubject?.subjectType === 'Laboratory' ||
    effectiveSubject?.subjectType === 'Practical';

  const isTheoryLike =
    effectiveSubject?.subjectType === 'Theory' ||
    effectiveSubject?.subjectType === 'Elective';

  const subjectAllMaterials = useMemo(() => {
    if (!effectiveSubject) return [];
    return materials.filter((m) => {
      const deptMatch =
        m.departmentCode === effectiveSubject.departmentCode ||
        (effectiveSubject.departmentCode === 'AIML' && m.departmentCode === 'CSE-AIML');
      const matchesSubject =
        m.subjectId === effectiveSubject.id ||
        (m.subjectCode === effectiveSubject.code &&
          deptMatch &&
          (m.regulation || 'R23') === effectiveSubject.regulation);
      if (!matchesSubject) return false;
      if (
        selectedSection !== 'All Sections' &&
        m.section !== 'All Sections' &&
        m.section !== selectedSection
      ) {
        return false;
      }
      if (sourceFilter === 'teacher' && !m.teacherVerified) return false;
      if (sourceFilter === 'student' && m.uploaderRole !== 'student') return false;
      return true;
    });
  }, [materials, effectiveSubject, selectedSection, sourceFilter]);

  const displayedMaterials = useMemo(() => {
    return subjectAllMaterials.filter((m) => {
      if (selectedCategory !== 'All' && m.category !== selectedCategory) return false;
      if (selectedUnitOrLab !== 'All' && m.unitOrLabSection !== selectedUnitOrLab) return false;
      return true;
    });
  }, [subjectAllMaterials, selectedCategory, selectedUnitOrLab]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Breadcrumb & Page Header: Department -> Regulation -> Year -> Semester -> Section -> Subject -> Subject Code -> Materials */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 font-medium mb-2">
            <span className="text-[#0f3d7a] font-bold">{selectedDept}</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="font-mono font-bold text-slate-800">{selectedRegulation}</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>{selectedYear}</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>{selectedSemester}</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>{selectedSection}</span>
            {effectiveSubject && (
              <>
                <ChevronRight className="w-3.5 h-3.5" />
                <span className="font-semibold text-slate-900">{effectiveSubject.name}</span>
                <ChevronRight className="w-3.5 h-3.5" />
                <span className="font-mono font-bold text-[#15803d]">
                  {effectiveSubject.code}
                </span>
              </>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {activeDept?.name || 'Study Materials Repository'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {COLLEGE_INFO.shortName} · Department → Regulation → Year → Semester → Section → Subject → Subject Code → Materials
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onOpenUploadForContext({
              regulation: selectedRegulation,
              departmentCode: selectedDept,
              year: selectedYear,
              semester: selectedSemester,
              section: selectedSection,
              subjectId: effectiveSubject?.id || '',
              subjectCode: effectiveSubject?.code || '',
              category: selectedCategory !== 'All' ? selectedCategory : undefined,
              unitOrLabSection: selectedUnitOrLab !== 'All' ? selectedUnitOrLab : undefined,
            })
          }
          className="px-4 py-2.5 text-sm font-semibold text-white bg-[#0f3d7a] hover:bg-blue-800 rounded-xl inline-flex items-center gap-2 shrink-0 cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          Upload for This Subject
        </button>
      </div>

      {/* Step 1-5 Hierarchy Selectors: Department -> Regulation -> Year -> Semester -> Section */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* 1. Department */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              1. Department
            </label>
            <select
              value={selectedDept}
              onChange={(e) => {
                setSelectedDept(e.target.value);
                setSelectedSubjectId('');
                setSelectedUnitOrLab('All');
              }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f3d7a]"
            >
              {departments.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.code} – {d.name}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Regulation */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              2. Regulation
            </label>
            <select
              value={selectedRegulation}
              onChange={(e) => {
                const nextReg = e.target.value;
                setSelectedRegulation(nextReg);
                if (nextReg === 'HM23' && (selectedYear === '1st Year' || selectedYear === '2nd Year')) {
                  setSelectedYear('3rd Year');
                }
                setSelectedSubjectId('');
                setSelectedUnitOrLab('All');
              }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f3d7a]"
            >
              {regulations.map((reg) => (
                <option key={reg.code} value={reg.code}>
                  {reg.code} – {reg.name}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Academic Year */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              3. Academic Year
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {ACADEMIC_YEARS.map((y) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => {
                    setSelectedYear(y);
                    setSelectedSubjectId('');
                    setSelectedUnitOrLab('All');
                  }}
                  className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    selectedYear === y
                      ? 'bg-[#0f3d7a] border-[#0f3d7a] text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {y}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Semester */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              4. Semester
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {SEMESTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setSelectedSemester(s);
                    setSelectedSubjectId('');
                    setSelectedUnitOrLab('All');
                  }}
                  className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    selectedSemester === s
                      ? 'bg-[#15803d] border-[#15803d] text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* 5. Section */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              5. Section
            </label>
            <select
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f3d7a]"
            >
              {deptSections.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Step 6: Subjects & Subject Codes Grouped by Curriculum Section */}
        <div className="pt-4 border-t border-slate-100 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="text-xs font-semibold text-slate-700">
              6. Subject &amp; Subject Code ({visibleSubjects.length} in {selectedDept} · {selectedRegulation} · {selectedYear} · {selectedSemester})
            </label>
            <div className="flex items-center gap-4">
              {unofferedCount > 0 && (
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showUnofferedElectives}
                    onChange={(e) => setShowUnofferedElectives(e.target.checked)}
                    className="accent-[#0f3d7a]"
                  />
                  Show {unofferedCount} non-offered electives
                </label>
              )}
              {isAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdminSubjects}
                  className="text-xs font-semibold text-[#0f3d7a] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Manage Curriculum
                </button>
              )}
            </div>
          </div>

          {groupedSubjects.length === 0 ? (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
              No subjects registered yet for {selectedDept} · {selectedRegulation} · {selectedYear} · {selectedSemester}.
              {selectedRegulation === 'HM23'
                ? ' Note: HM23 Honours & Minors courses begin in 3rd Year Semester 1.'
                : ' Select another Department, Regulation, Year, or Semester above—or ask an Administrator to add custom autonomous electives.'}
            </div>
          ) : (
            <div className="space-y-4">
              {groupedSubjects.map((group) => (
                <div key={group.section} className="space-y-2">
                  <p className="text-xs font-mono uppercase tracking-wider font-semibold text-slate-500 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#15803d]" />
                    {group.section} ({group.items.length})
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {group.items.map((subj) => {
                      const active = effectiveSubject?.id === subj.id;
                      const count = materials.filter(
                        (m) =>
                          m.subjectId === subj.id ||
                          (m.subjectCode === subj.code &&
                            (m.departmentCode === subj.departmentCode ||
                              (subj.departmentCode === 'AIML' && m.departmentCode === 'CSE-AIML')) &&
                            (m.regulation || 'R23') === subj.regulation)
                      ).length;

                      return (
                        <button
                          key={subj.id}
                          type="button"
                          onClick={() => {
                            setSelectedSubjectId(subj.id);
                            setSelectedCategory('All');
                            setSelectedUnitOrLab('All');
                          }}
                          className={`px-3.5 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-blue-50 border-[#0f3d7a] text-slate-950'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-bold text-[#0f3d7a]">
                              {subj.code}
                              {subj.electiveGroup ? ` · ${subj.electiveGroup}` : ''}
                            </span>
                            <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                              {subj.subjectType} · {subj.credits} Cr · {count} files
                            </span>
                          </div>
                          <span className="text-xs font-semibold block mt-1 leading-snug">
                            {subj.name}
                          </span>
                          {!subj.isOfferedByCollege && (
                            <span className="text-[11px] text-amber-700 font-medium block mt-0.5">
                              Not currently offered by college
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Step 7: Subject Detail, 13 Material Category Folders & Unit / Lab Breakdown */}
      {effectiveSubject && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-mono text-[#15803d] font-semibold">
                  {effectiveSubject.departmentCode} · {effectiveSubject.regulation} · {effectiveSubject.code} · {effectiveSubject.curriculumSection} · {effectiveSubject.subjectType} · {effectiveSubject.credits} Credits
                </p>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                  {effectiveSubject.name}
                </h2>
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg self-start">
                {(
                  [
                    { id: 'all', label: 'All Uploads' },
                    { id: 'teacher', label: 'Faculty Verified' },
                    { id: 'student', label: 'Student Contributions' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSourceFilter(tab.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      sourceFilter === tab.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 13 Standard Material Folders */}
            <div>
              <p className="text-xs font-semibold text-slate-700 mb-2">
                7. Materials (13 Standard Folders)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('All')}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    selectedCategory === 'All'
                      ? 'bg-[#0f3d7a] border-[#0f3d7a] text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="truncate">All 13 Folders</span>
                  <span className="font-mono tabular-nums text-[11px] opacity-85">
                    {subjectAllMaterials.length}
                  </span>
                </button>
                {MATERIAL_CATEGORIES.map((cat, idx) => {
                  const folderCount = subjectAllMaterials.filter((m) => m.category === cat).length;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-2 text-xs font-semibold rounded-lg border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        selectedCategory === cat
                          ? 'bg-[#0f3d7a] border-[#0f3d7a] text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="truncate">
                        {idx + 1}. {cat}
                      </span>
                      <span className="font-mono tabular-nums text-[11px] opacity-85">
                        {folderCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Theory Units I-V OR Laboratory Sections */}
            {(isTheoryLike || isLabOrPractical) && (
              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-700 mb-2">
                  {isLabOrPractical
                    ? 'Laboratory & Practical Sections'
                    : 'Syllabus Unit Folders (Units I – V)'}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedUnitOrLab('All')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      selectedUnitOrLab === 'All'
                        ? 'bg-[#15803d] border-[#15803d] text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    All {isLabOrPractical ? 'Lab Sections' : 'Units'} ({subjectAllMaterials.length})
                  </button>
                  {(isLabOrPractical ? LAB_SECTIONS : THEORY_UNITS).map((subSec) => {
                    const secCount = subjectAllMaterials.filter(
                      (m) => m.unitOrLabSection === subSec
                    ).length;
                    return (
                      <button
                        key={subSec}
                        type="button"
                        onClick={() => setSelectedUnitOrLab(subSec)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                          selectedUnitOrLab === subSec
                            ? 'bg-[#15803d] border-[#15803d] text-white'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {subSec} <span className="font-mono tabular-nums opacity-75">({secCount})</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Empty Folder vs Populated Material Cards */}
          {displayedMaterials.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
              <FolderOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-900 mb-1">
                Folder Ready: {effectiveSubject.code} ·{' '}
                {selectedCategory === 'All' ? 'All Categories' : selectedCategory}
                {selectedUnitOrLab !== 'All' ? ` · ${selectedUnitOrLab}` : ''}
              </h3>
              <p className="text-sm text-slate-500 max-w-lg mx-auto mb-5">
                This folder has no published files yet. Upload genuine lecture notes, PPTs, lab manuals, or handouts—Gemini AI verifies every document against {effectiveSubject.code} ({effectiveSubject.name}) before publishing.
              </p>
              <button
                type="button"
                onClick={() =>
                  onOpenUploadForContext({
                    regulation: selectedRegulation,
                    departmentCode: selectedDept,
                    year: selectedYear,
                    semester: selectedSemester,
                    section: selectedSection,
                    subjectId: effectiveSubject.id,
                    subjectCode: effectiveSubject.code,
                    category: selectedCategory !== 'All' ? selectedCategory : undefined,
                    unitOrLabSection: selectedUnitOrLab !== 'All' ? selectedUnitOrLab : undefined,
                  })
                }
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0f3d7a] hover:bg-blue-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Upload to This Folder
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {displayedMaterials.map((mat) => (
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
                  onEdit={() => onEditMaterial(mat)}
                  onDelete={() => onDeleteMaterial(mat)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
