import React from 'react';
import {
  Award,
  BookOpen,
  Building2,
  ExternalLink,
  GraduationCap,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { COLLEGE_INFO } from '../data/catalogDefaults';
import { NavTab } from '../components/Navbar';

interface AboutAitsViewProps {
  departmentCount: number;
  subjectCount: number;
  onNavigate: (tab: NavTab) => void;
}

export const AboutAitsView: React.FC<AboutAitsViewProps> = ({
  departmentCount,
  subjectCount,
  onNavigate,
}) => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Institutional Hero */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-4">
            <img
              src="/aits-logo.png"
              alt="AITS Kadapa Official Crest"
              className="w-12 h-12 object-contain shrink-0"
            />
            <div>
              <p className="text-xs font-mono font-bold text-[#15803d] uppercase tracking-wider">
                {COLLEGE_INFO.motto}
              </p>
              <p className="text-xs font-semibold text-[#0f3d7a]">
                {COLLEGE_INFO.affiliation}
              </p>
            </div>
          </div>

          <h1
            className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight mb-3"
            style={{ textWrap: 'balance' }}
          >
            {COLLEGE_INFO.fullName}
          </h1>
          <p className="text-sm font-bold tracking-widest text-[#15803d] uppercase mb-4">
            {COLLEGE_INFO.subtitle}
          </p>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-6">
            Annamacharya Institute of Technology &amp; Sciences (Autonomous), Kadapa is committed to technical excellence, autonomous curriculum innovation, and open scholarly access. AITS Digital Campus serves as our centralized academic repository—organizing department-specific syllabus units, faculty lecture notes, laboratory records, and previous examination papers for every student and faculty member.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={COLLEGE_INFO.officialWebsite}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0f3d7a] hover:bg-blue-800 rounded-xl inline-flex items-center gap-2 transition-colors"
            >
              Visit Official AITS Kadapa Website
              <ExternalLink className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={() => onNavigate('departments')}
              className="px-5 py-2.5 text-sm font-semibold text-[#0f3d7a] bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors cursor-pointer"
            >
              Explore {departmentCount} Departments
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 min-h-[260px] bg-slate-100 relative">
          <img
            src="/src/assets/images/aits_kadapa_campus_1797604417499.jpg"
            alt="Annamacharya Institute of Technology and Sciences Kadapa Campus"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Institutional Credentials */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <Award className="w-5 h-5 text-[#15803d] mb-2.5" />
          <h2 className="text-sm font-bold text-slate-900">Autonomous Status</h2>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Conferred UGC Autonomous status with industry-aligned R23 &amp; HM23 academic regulations.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <GraduationCap className="w-5 h-5 text-[#0f3d7a] mb-2.5" />
          <h2 className="text-sm font-bold text-slate-900">NAAC &amp; NBA Accredited</h2>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            {COLLEGE_INFO.accreditation}, recognized for engineering quality and outcomes.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <BookOpen className="w-5 h-5 text-[#0f3d7a] mb-2.5" />
          <h2 className="text-sm font-bold text-slate-900">Structured Repository</h2>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            <span className="font-mono tabular-nums font-semibold">{subjectCount}</span> official subjects indexed across{' '}
            <span className="font-mono tabular-nums font-semibold">{departmentCount}</span> academic departments.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <ShieldCheck className="w-5 h-5 text-[#15803d] mb-2.5" />
          <h2 className="text-sm font-bold text-slate-900">AI &amp; Reviewer Quality Gate</h2>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Gemini AI checks subject codes, content alignment, and duplicates before any study file goes live.
          </p>
        </div>
      </section>

      {/* Digital Library & Campus Details */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[240px]">
          <img
            src="/src/assets/images/aits_academic_library_1797604415153.jpg"
            alt="AITS Kadapa Digital Library Reading Hall"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-mono font-semibold text-[#15803d] uppercase tracking-wider">
              Campus Location &amp; Academic Governance
            </p>
            <h2 className="text-2xl font-bold text-slate-900">
              Dedicated to AITS Kadapa Students, Faculty &amp; Reviewers
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Unlike generic note-sharing sites, AITS Digital Campus enforces our college&apos;s autonomous department curricula—keeping Computer Science, AI &amp; ML, AI &amp; DS, ECE, EEE, Mechanical, Civil, and Humanities &amp; Sciences organized with distinct course structures and verified exam archives.
            </p>
          </div>

          <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#0f3d7a] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-900">Campus Address</p>
                <p className="mt-0.5 leading-relaxed">{COLLEGE_INFO.address}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Building2 className="w-4 h-4 text-[#15803d] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-900">Academic Structure</p>
                <p className="mt-0.5 leading-relaxed">
                  Department → Regulation → Year → Semester → Section → Subject → Subject Code → Materials
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
