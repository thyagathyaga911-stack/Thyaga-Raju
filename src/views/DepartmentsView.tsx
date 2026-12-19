import React from 'react';
import {
  ArrowRight,
  Building2,
  FileSpreadsheet,
  FolderOpen,
  Plus,
} from 'lucide-react';
import {
  AcademicYear,
  DepartmentItem,
  MaterialItem,
  QuestionPaperItem,
  RegulationItem,
  SubjectItem,
} from '../types/academic';
import { ACADEMIC_YEARS, COLLEGE_INFO } from '../data/catalogDefaults';

interface DepartmentsViewProps {
  departments: DepartmentItem[];
  regulations: RegulationItem[];
  subjects: SubjectItem[];
  materials: MaterialItem[];
  papers: QuestionPaperItem[];
  isAdmin: boolean;
  onOpenDepartment: (deptCode: string, regulationCode?: string, year?: AcademicYear) => void;
  onOpenPapersForDept: (deptCode: string) => void;
  onOpenAdminDepartments: () => void;
}

export const DepartmentsView: React.FC<DepartmentsViewProps> = ({
  departments,
  regulations,
  subjects,
  materials,
  papers,
  isAdmin,
  onOpenDepartment,
  onOpenPapersForDept,
  onOpenAdminDepartments,
}) => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-mono text-[#15803d] uppercase tracking-wider font-semibold">
            {COLLEGE_INFO.shortName} · Autonomous Curricula
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Academic Departments
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Select an engineering or science department to browse its AITS-approved autonomous regulations, years, sections, official subjects, study materials, and examination papers.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={onOpenAdminDepartments}
            className="px-4 py-2.5 text-xs font-semibold text-white bg-[#0f3d7a] hover:bg-blue-800 rounded-xl inline-flex items-center gap-1.5 self-start cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add or Modify Departments
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {departments.map((dept) => {
          const deptSubjects = subjects.filter((s) => s.departmentCode === dept.code);
          const deptMaterials = materials.filter(
            (m) =>
              m.departmentCode === dept.code ||
              (dept.code === 'AIML' && m.departmentCode === 'CSE-AIML')
          );
          const deptPapers = papers.filter(
            (p) =>
              p.departmentCode === dept.code ||
              (dept.code === 'AIML' && p.departmentCode === 'CSE-AIML')
          );
          const deptRegs = Array.from(
            new Set(
              deptSubjects.length > 0
                ? deptSubjects.map((s) => s.regulation)
                : regulations.map((r) => r.code)
            )
          );

          return (
            <div
              key={dept.code}
              className="bg-white border border-slate-200 hover:border-blue-300 rounded-2xl p-6 transition-colors flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <span className="font-mono text-xs font-bold text-[#0f3d7a]">
                      {dept.code} · {deptRegs.join(' / ')}
                    </span>
                    <h2 className="text-lg font-bold text-slate-900 mt-1">
                      {dept.name}
                    </h2>
                  </div>
                  <Building2 className="w-5 h-5 text-[#15803d] shrink-0" />
                </div>

                <p className="text-sm text-slate-600 leading-relaxed mb-4">
                  {dept.shortDescription}
                </p>

                <div className="flex flex-wrap gap-3 text-xs text-slate-600 pb-4 border-b border-slate-100">
                  <span className="font-mono tabular-nums">
                    <strong className="text-slate-900">{deptSubjects.length}</strong> Subjects
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    <strong className="text-slate-900">{deptMaterials.length}</strong> Study Files
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    <strong className="text-slate-900">{deptPapers.length}</strong> Exam Papers
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Sections: {dept.sections.join(', ')}</span>
                </div>

                {/* Quick Year Jump inside Department */}
                <div className="pt-3">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Quick Year Navigation
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {ACADEMIC_YEARS.map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => onOpenDepartment(dept.code, deptRegs[0] || 'R23', yr)}
                        className="py-1.5 px-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-blue-50 hover:text-[#0f3d7a] border border-slate-200 rounded-lg transition-colors cursor-pointer"
                      >
                        {yr}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onOpenPapersForDept(dept.code)}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#15803d]" />
                  Previous Papers
                </button>
                <button
                  type="button"
                  onClick={() => onOpenDepartment(dept.code, deptRegs[0] || 'R23', '1st Year')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0f3d7a] hover:bg-blue-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  Browse Study Materials
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
