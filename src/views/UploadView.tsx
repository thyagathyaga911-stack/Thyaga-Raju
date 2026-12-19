import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  FileUp,
  Info,
  Loader2,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import {
  AcademicYear,
  DepartmentItem,
  ExamType,
  MaterialCategory,
  MaterialItem,
  PublicSettings,
  QuestionPaperItem,
  RegulationItem,
  SemesterType,
  SubjectItem,
  UserProfile,
  UserRole,
  VerificationStatus,
} from '../types/academic';
import {
  ACADEMIC_YEARS,
  DEFAULT_SECTIONS,
  EXAM_TYPES,
  EXAM_YEARS,
  LAB_SECTIONS,
  MATERIAL_CATEGORIES,
  SEMESTERS,
  THEORY_UNITS,
} from '../data/catalogDefaults';

export interface UploadPrefill {
  mode?: 'material' | 'questionPaper';
  regulation?: string;
  departmentCode?: string;
  year?: AcademicYear;
  semester?: SemesterType;
  section?: string;
  subjectId?: string;
  subjectCode?: string;
  category?: MaterialCategory;
  unitOrLabSection?: string;
  editMaterial?: MaterialItem;
  editPaper?: QuestionPaperItem;
}

interface UploadViewProps {
  isSignedIn: boolean;
  userRole: UserRole;
  userProfile: UserProfile | null;
  regulations: RegulationItem[];
  departments: DepartmentItem[];
  subjects: SubjectItem[];
  existingMaterials: MaterialItem[];
  existingPapers: QuestionPaperItem[];
  publicSettings: PublicSettings;
  prefill: UploadPrefill | null;
  onOpenAuth: () => void;
  onUploadComplete: () => Promise<void>;
  onGoToVerification: () => void;
}

interface QueuedFile {
  localId: string;
  file: File;
  title: string;
  status: 'queued' | 'uploading' | 'done' | 'error';
  error?: string;
}

interface VerificationOutcome {
  status: VerificationStatus;
  explanation: string;
  duplicateCheckResult: string;
  extractedSummary: string;
  detectedSubjectCode: string;
  detectedSubjectName: string;
  isPublished: boolean;
  fileName: string;
  title: string;
}

const MAX_MB = 20;
const ALLOWED_EXT_REGEX = /\.(pdf|ppt|pptx|doc|docx|txt|md|png|jpe?g|webp)$/i;

function cleanTitleFromFilename(name: string): string {
  const withoutExt = name.replace(/\.[^.]+$/, '');
  return withoutExt
    .replace(/[_\-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
}

export const UploadView: React.FC<UploadViewProps> = ({
  isSignedIn,
  userRole,
  userProfile,
  regulations,
  departments,
  subjects,
  existingMaterials,
  existingPapers,
  publicSettings,
  prefill,
  onOpenAuth,
  onUploadComplete,
  onGoToVerification,
}) => {
  const canUploadQuestionPaper =
    userRole === 'teacher' || userRole === 'reviewer' || userRole === 'admin';
  const studentBlocked = userRole === 'student' && !publicSettings.studentUploadsEnabled;

  const isEditing = Boolean(prefill?.editMaterial || prefill?.editPaper);

  const defaultDeptFromProfile = useMemo(() => {
    if (userProfile?.department && departments.some((d) => d.code === userProfile.department)) {
      return userProfile.department;
    }
    return departments[0]?.code || 'CSE';
  }, [departments, userProfile?.department]);

  const [uploadKind, setUploadKind] = useState<'material' | 'questionPaper'>('material');
  const [departmentCode, setDepartmentCode] = useState(defaultDeptFromProfile);
  const [regulation, setRegulation] = useState(regulations[0]?.code || 'R23');
  const [year, setYear] = useState<AcademicYear>(
    (ACADEMIC_YEARS.includes(userProfile?.year as AcademicYear)
      ? (userProfile?.year as AcademicYear)
      : '1st Year')
  );
  const [semester, setSemester] = useState<SemesterType>('Semester 1');
  const [section, setSection] = useState(userProfile?.section || 'Section A');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [category, setCategory] = useState<MaterialCategory>('Unit-wise Notes');
  const [unitOrLabSection, setUnitOrLabSection] = useState<string>('Unit I');
  const [examType, setExamType] = useState<ExamType>('Semester End');
  const [examYear, setExamYear] = useState<string>('2025');
  const [description, setDescription] = useState('');
  const [queuedFiles, setQueuedFiles] = useState<QueuedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [autoDetectHint, setAutoDetectHint] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [stageLabel, setStageLabel] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [outcomes, setOutcomes] = useState<VerificationOutcome[]>([]);

  useEffect(() => {
    if (!prefill) return;
    if (prefill.editMaterial) {
      const m = prefill.editMaterial;
      setUploadKind('material');
      setRegulation(m.regulation || 'R23');
      setDepartmentCode(m.departmentCode);
      setYear(m.year);
      setSemester(m.semester);
      setSection(m.section);
      setSelectedSubjectId(m.subjectId || '');
      setCategory(m.category);
      setUnitOrLabSection(m.unitOrLabSection || '');
      setDescription(m.description);
      setShowAdvanced(true);
    } else if (prefill.editPaper) {
      const p = prefill.editPaper;
      setUploadKind('questionPaper');
      setRegulation(p.regulation || 'R23');
      setDepartmentCode(p.departmentCode);
      setYear(p.year);
      setSemester(p.semester);
      setSelectedSubjectId(p.subjectId || '');
      setExamType(p.examType);
      setExamYear(p.examYear);
      setShowAdvanced(true);
    } else {
      if (prefill.mode === 'questionPaper' && canUploadQuestionPaper) {
        setUploadKind('questionPaper');
      }
      if (prefill.regulation) setRegulation(prefill.regulation);
      if (prefill.departmentCode) setDepartmentCode(prefill.departmentCode);
      if (prefill.year) setYear(prefill.year);
      if (prefill.semester) setSemester(prefill.semester);
      if (prefill.section) setSection(prefill.section);
      if (prefill.subjectId) setSelectedSubjectId(prefill.subjectId);
      if (prefill.category) setCategory(prefill.category);
      if (prefill.unitOrLabSection) setUnitOrLabSection(prefill.unitOrLabSection);
    }
  }, [prefill, canUploadQuestionPaper]);

  const activeDept = departments.find((d) => d.code === departmentCode) || departments[0];
  const deptSections = useMemo(() => {
    const base = activeDept?.sections?.length ? activeDept.sections : DEFAULT_SECTIONS;
    return Array.from(new Set([...base, 'All Sections']));
  }, [activeDept]);

  // Show all subjects for the chosen department (so users don't get stuck hunting Year/Sem first)
  const deptSubjects = useMemo(() => {
    return subjects.filter(
      (s) =>
        s.departmentCode === departmentCode ||
        (departmentCode === 'AIML' && s.departmentCode === 'CSE-AIML')
    );
  }, [subjects, departmentCode]);

  const syntheticGeneralSubject: SubjectItem = useMemo(
    () => ({
      id: `general_${departmentCode.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
      code: `${departmentCode}-GEN`.slice(0, 24),
      name: `${activeDept?.name || departmentCode} – General Academic Resource`.slice(0, 140),
      regulation,
      departmentCode,
      year,
      semester,
      subjectType: 'Theory',
      curriculumSection: 'Core',
      electiveGroup: '',
      isOfferedByCollege: true,
      credits: 0,
      isActive: true,
    }),
    [activeDept?.name, departmentCode, regulation, semester, year]
  );

  const activeSubject = useMemo(() => {
    if (selectedSubjectId === syntheticGeneralSubject.id) {
      return syntheticGeneralSubject;
    }
    if (selectedSubjectId) {
      const byId = deptSubjects.find((s) => s.id === selectedSubjectId);
      if (byId) return byId;
    }
    if (prefill?.subjectCode) {
      const byCode = deptSubjects.find((s) => s.code === prefill.subjectCode);
      if (byCode) return byCode;
    }
    return deptSubjects[0] || syntheticGeneralSubject;
  }, [deptSubjects, prefill?.subjectCode, selectedSubjectId, syntheticGeneralSubject]);

  // Keep Year/Semester synced when user picks a curriculum subject
  const handleSelectSubject = (subjectId: string) => {
    setSelectedSubjectId(subjectId);
    const matched = deptSubjects.find((s) => s.id === subjectId);
    if (matched) {
      setRegulation(matched.regulation);
      setYear(matched.year);
      setSemester(matched.semester);
    }
  };

  const isLabOrPractical =
    activeSubject.subjectType === 'Laboratory' || activeSubject.subjectType === 'Practical';

  const unitOrLabOptions = useMemo(() => {
    if (isLabOrPractical) {
      return [...LAB_SECTIONS, 'General Lab Material'];
    }
    return [...THEORY_UNITS, 'All Units'];
  }, [isLabOrPractical]);

  useEffect(() => {
    if (!unitOrLabOptions.includes(unitOrLabSection)) {
      setUnitOrLabSection(unitOrLabOptions[0]);
    }
  }, [unitOrLabOptions, unitOrLabSection]);

  // Smart instant auto-fill based on dropped file name & extension
  const autoDetectFromFile = (file: File) => {
    if (isEditing || prefill?.subjectId) return;

    const lower = file.name.toLowerCase();
    const hints: string[] = [];

    // 1. Match Subject Code or Subject Name
    const matchedSubject =
      subjects.find((s) => lower.includes(s.code.toLowerCase())) ||
      subjects.find((s) => {
        const cleanName = s.name.toLowerCase();
        return cleanName.length >= 6 && lower.includes(cleanName);
      });

    if (matchedSubject) {
      setDepartmentCode(matchedSubject.departmentCode);
      setRegulation(matchedSubject.regulation);
      setYear(matchedSubject.year);
      setSemester(matchedSubject.semester);
      setSelectedSubjectId(matchedSubject.id);
      hints.push(`Matched ${matchedSubject.code} (${matchedSubject.name})`);
    }

    // 2. Match Exam / Question Paper vs Study Material
    const isPaperKeyword = /\b(mid[\s_-]?1|mid[\s_-]?2|mid1|mid2|qp|question\s*paper|supp|supplementary|model\s*paper|end\s*sem|sem\s*exam)\b/i.test(
      file.name
    );
    if (isPaperKeyword) {
      if (canUploadQuestionPaper) {
        setUploadKind('questionPaper');
      } else {
        setCategory('Previous Year Question Papers');
      }
      if (/mid[\s_-]?1|mid1/i.test(lower)) setExamType('Mid 1');
      else if (/mid[\s_-]?2|mid2/i.test(lower)) setExamType('Mid 2');
      else if (/supp/i.test(lower)) setExamType('Supplementary');
      else if (/model/i.test(lower)) setExamType('Model Examination');
      else setExamType('Semester End');

      const yearMatch = lower.match(/\b(202[1-6])\b/);
      if (yearMatch) setExamYear(yearMatch[1]);
      hints.push('Detected examination paper');
    } else if (/\.pptx?$/i.test(lower) || /\bppt|slides|deck\b/i.test(lower)) {
      setUploadKind('material');
      setCategory('PPT Presentations');
      hints.push('Detected PPT presentation');
    } else if (/\blab|manual|experiment/i.test(lower)) {
      setUploadKind('material');
      setCategory('Lab Manuals');
      hints.push('Detected Lab Manual');
    } else if (/\brecord|viva|program/i.test(lower)) {
      setUploadKind('material');
      setCategory('Lab Programs and Records');
    } else if (/\bassign/i.test(lower)) {
      setUploadKind('material');
      setCategory('Assignments');
    } else if (/\bsyllabus/i.test(lower)) {
      setUploadKind('material');
      setCategory('Official Syllabus');
    } else if (/\bimportant|imp\b/i.test(lower)) {
      setUploadKind('material');
      setCategory('Important Questions');
    }

    // 3. Match Unit number
    const unitMatch = lower.match(/\b(?:unit|u)[\s_-]*([1-5]|i{1,3}|iv|v)\b/i);
    if (unitMatch) {
      const token = unitMatch[1].toLowerCase();
      const map: Record<string, string> = {
        '1': 'Unit I',
        i: 'Unit I',
        '2': 'Unit II',
        ii: 'Unit II',
        '3': 'Unit III',
        iii: 'Unit III',
        '4': 'Unit IV',
        iv: 'Unit IV',
        '5': 'Unit V',
        v: 'Unit V',
      };
      if (map[token]) setUnitOrLabSection(map[token]);
    }

    if (hints.length > 0) {
      setAutoDetectHint(hints.join(' · '));
    }
  };

  const handleFilesAdded = (fileList: FileList | File[]) => {
    setErrorMsg(null);
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    const validItems: QueuedFile[] = [];
    const errors: string[] = [];

    for (const file of incoming) {
      if (!ALLOWED_EXT_REGEX.test(file.name)) {
        errors.push(`${file.name}: unsupported extension`);
        continue;
      }
      if (file.size > MAX_MB * 1024 * 1024) {
        errors.push(`${file.name}: exceeds ${MAX_MB} MB limit`);
        continue;
      }
      if (file.size < 32) {
        errors.push(`${file.name}: file appears empty`);
        continue;
      }
      const presetTitle =
        isEditing && incoming.length === 1
          ? prefill?.editMaterial?.title || prefill?.editPaper?.title || cleanTitleFromFilename(file.name)
          : cleanTitleFromFilename(file.name);

      validItems.push({
        localId: `qf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        file,
        title: presetTitle || file.name,
        status: 'queued',
      });
    }

    if (errors.length > 0) {
      setErrorMsg(errors.join(' | '));
    }

    if (validItems.length > 0) {
      if (queuedFiles.length === 0) {
        autoDetectFromFile(validItems[0].file);
      }
      setQueuedFiles((prev) =>
        isEditing ? [validItems[0]] : [...prev, ...validItems].slice(0, 12)
      );
      setOutcomes([]);
    }
  };

  const updateQueuedTitle = (localId: string, nextTitle: string) => {
    setQueuedFiles((prev) =>
      prev.map((item) => (item.localId === localId ? { ...item, title: nextTitle } : item))
    );
  };

  const removeQueuedFile = (localId: string) => {
    setQueuedFiles((prev) => prev.filter((item) => item.localId !== localId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn || !auth.currentUser) {
      onOpenAuth();
      return;
    }
    if (queuedFiles.length === 0) {
      setErrorMsg('Please drop or choose at least one document file to upload.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setOutcomes([]);

    const collectedOutcomes: VerificationOutcome[] = [];
    const effectiveUnitOrLab = uploadKind === 'material' ? unitOrLabSection : '';
    const uploaderName =
      userProfile?.name ||
      auth.currentUser.displayName ||
      auth.currentUser.email ||
      'AITS Digital Campus User';
    const uploaderEmail = auth.currentUser.email || 'unknown@aitskadapa.ac.in';

    try {
      const idToken = await auth.currentUser.getIdToken();
      const catalogSummary = [
        ...existingMaterials.map((m) => ({
          id: m.id,
          title: m.title,
          sha256: m.sha256,
          subjectCode: m.subjectCode,
        })),
        ...existingPapers.map((p) => ({
          id: p.id,
          title: p.title,
          sha256: p.sha256,
          subjectCode: p.subjectCode,
        })),
      ];

      for (let i = 0; i < queuedFiles.length; i++) {
        const qItem = queuedFiles[i];
        let cleanTitle = (qItem.title.trim() || cleanTitleFromFilename(qItem.file.name) || qItem.file.name).slice(
          0,
          160
        );
        if (cleanTitle.length < 2) {
          cleanTitle = (qItem.file.name || `${cleanTitle} Document`).slice(0, 160);
        }
        if (cleanTitle.length < 2) {
          cleanTitle = `${cleanTitle} Doc`;
        }
        const safeSection = (section || 'All Sections').slice(0, 30);

        setQueuedFiles((prev) =>
          prev.map((x) => (x.localId === qItem.localId ? { ...x, status: 'uploading' } : x))
        );
        setStageLabel(
          `Uploading ${i + 1} of ${queuedFiles.length}: "${qItem.file.name}" — verifying & saving to database...`
        );

        try {
          const formData = new FormData();
          formData.append('file', qItem.file);
          formData.append('title', cleanTitle);
          formData.append('description', description.trim().slice(0, 600));
          formData.append('regulation', regulation);
          formData.append('departmentCode', departmentCode);
          formData.append('year', year);
          formData.append('semester', semester);
          formData.append('section', safeSection);
          formData.append('subjectId', activeSubject.id);
          formData.append('subjectCode', activeSubject.code);
          formData.append('subjectName', activeSubject.name);
          formData.append(
            'categoryOrExamType',
            uploadKind === 'questionPaper' ? examType : category
          );
          formData.append('unitOrLabSection', effectiveUnitOrLab);
          formData.append('uploadKind', uploadKind);
          formData.append('uploaderRole', userRole);
          formData.append(
            'autoPublishVerifiedStudents',
            String(Boolean(publicSettings.autoPublishVerifiedStudents))
          );
          formData.append('existingCatalog', JSON.stringify(catalogSummary.slice(0, 200)));

          const verifyRes = await fetch('/api/materials/verify-upload', {
            method: 'POST',
            headers: { Authorization: `Bearer ${idToken}` },
            body: formData,
          });

          const rawBody = await verifyRes.text();
          let verifyData: Record<string, unknown> = {};
          try {
            verifyData = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : {};
          } catch {
            throw new Error(
              verifyRes.ok
                ? 'Server returned an unexpected response format.'
                : `Upload failed (HTTP ${verifyRes.status}). Please check file size and try again.`
            );
          }

          if (!verifyRes.ok) {
            throw new Error(
              typeof verifyData?.error === 'string'
                ? verifyData.error
                : `Upload failed (HTTP ${verifyRes.status}).`
            );
          }

          const docId =
            (i === 0 && prefill?.editMaterial?.id) ||
            (i === 0 && prefill?.editPaper?.id) ||
            `${uploadKind === 'questionPaper' ? 'qp' : 'mat'}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

          const status = verifyData.verificationStatus as VerificationStatus;
          const safeIsPublished = status === 'ai_verified' && Boolean(verifyData.isPublished);
          const finalFileUrl = String(verifyData.fileUrl || `/api/files/${verifyData.fileId}`);
          const rawFileType = String(verifyData.fileType || 'PDF').trim();
          const safeFileType = (rawFileType.length >= 2 ? rawFileType : 'FILE').slice(0, 20);

          if (uploadKind === 'material') {
            const teacherVerifiedFlag =
              i === 0 && prefill?.editMaterial && userRole === 'student'
                ? prefill.editMaterial.teacherVerified
                : (userRole === 'teacher' || userRole === 'admin') && status === 'ai_verified';

            const materialPayload = {
              id: docId,
              title: cleanTitle,
              description: description.trim().slice(0, 600),
              regulation,
              departmentCode,
              year,
              semester,
              section: safeSection,
              subjectId: activeSubject.id,
              subjectCode: activeSubject.code,
              subjectName: activeSubject.name,
              category,
              unitOrLabSection: effectiveUnitOrLab.slice(0, 40),
              fileType: safeFileType,
              fileName: qItem.file.name.slice(0, 200),
              fileSizeBytes: Number(verifyData.fileSizeBytes || qItem.file.size),
              fileId: String(verifyData.fileId),
              fileUrl: finalFileUrl.slice(0, 500),
              sha256: String(verifyData.sha256 || '').slice(0, 64),
              uploaderId: auth.currentUser.uid,
              uploaderName: uploaderName.slice(0, 100),
              uploaderRole: userRole,
              verificationStatus: status,
              verificationExplanation: String(verifyData.verificationExplanation || '').slice(0, 600),
              duplicateCheckResult: String(verifyData.duplicateCheckResult || '').slice(0, 240),
              teacherVerified: teacherVerifiedFlag,
              isPublished: safeIsPublished,
              downloadCount:
                i === 0 && prefill?.editMaterial ? prefill.editMaterial.downloadCount : 0,
              verifiedAt: String(verifyData.verifiedAt || new Date().toISOString()),
              updatedAt: serverTimestamp(),
            };

            try {
              if (i === 0 && prefill?.editMaterial) {
                const {
                  id: _i,
                  uploaderId: _u,
                  uploaderName: _un,
                  uploaderRole: _ur,
                  downloadCount: _dc,
                  ...mutable
                } = materialPayload;
                await updateDoc(doc(db, 'materials', docId), mutable);
              } else {
                await setDoc(doc(db, 'materials', docId), {
                  ...materialPayload,
                  createdAt: serverTimestamp(),
                });
              }
            } catch (err) {
              handleFirestoreError(err, OperationType.WRITE, `materials/${docId}`);
            }
          } else {
            const paperPayload = {
              id: docId,
              title: cleanTitle,
              regulation,
              departmentCode,
              year,
              semester,
              subjectId: activeSubject.id,
              subjectCode: activeSubject.code,
              subjectName: activeSubject.name,
              examType,
              examYear,
              fileName: qItem.file.name.slice(0, 200),
              fileSizeBytes: Number(verifyData.fileSizeBytes || qItem.file.size),
              fileId: String(verifyData.fileId),
              fileUrl: finalFileUrl.slice(0, 500),
              sha256: String(verifyData.sha256 || '').slice(0, 64),
              uploaderId: auth.currentUser.uid,
              uploaderName: uploaderName.slice(0, 100),
              verificationStatus: status,
              verificationExplanation: String(verifyData.verificationExplanation || '').slice(0, 600),
              duplicateCheckResult: String(verifyData.duplicateCheckResult || '').slice(0, 240),
              isPublished: safeIsPublished,
              downloadCount: i === 0 && prefill?.editPaper ? prefill.editPaper.downloadCount : 0,
              verifiedAt: String(verifyData.verifiedAt || new Date().toISOString()),
              updatedAt: serverTimestamp(),
            };

            try {
              if (i === 0 && prefill?.editPaper) {
                const {
                  id: _i,
                  uploaderId: _u,
                  uploaderName: _un,
                  downloadCount: _dc,
                  ...mutable
                } = paperPayload;
                await updateDoc(doc(db, 'questionPapers', docId), mutable);
              } else {
                await setDoc(doc(db, 'questionPapers', docId), {
                  ...paperPayload,
                  createdAt: serverTimestamp(),
                });
              }
            } catch (err) {
              handleFirestoreError(err, OperationType.WRITE, `questionPapers/${docId}`);
            }
          }

          const logId = `log_${docId}`;
          try {
            await setDoc(doc(db, 'verificationLogs', logId), {
              id: logId,
              targetCollection: uploadKind === 'questionPaper' ? 'questionPapers' : 'materials',
              targetId: docId,
              documentName: qItem.file.name.slice(0, 200),
              materialTitle: cleanTitle,
              uploaderId: auth.currentUser.uid,
              uploaderName: uploaderName.slice(0, 100),
              uploaderEmail: uploaderEmail.slice(0, 200),
              uploaderRole: userRole,
              regulation,
              departmentCode,
              subjectId: activeSubject.id,
              subjectCode: activeSubject.code,
              subjectName: activeSubject.name,
              aiStatus: status,
              finalStatus: status,
              explanation: String(verifyData.verificationExplanation || '').slice(0, 800),
              duplicateResult: String(verifyData.duplicateCheckResult || '').slice(0, 240),
              extractedSummary: String(verifyData.extractedSummary || '').slice(0, 500),
              overriddenBy: '',
              overrideNote: '',
              verifiedAt: String(verifyData.verifiedAt || new Date().toISOString()),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, `verificationLogs/${logId}`);
          }

          if (verifyData.sha256) {
            catalogSummary.push({
              id: docId,
              title: cleanTitle,
              sha256: String(verifyData.sha256),
              subjectCode: activeSubject.code,
            });
          }

          setQueuedFiles((prev) =>
            prev.map((x) => (x.localId === qItem.localId ? { ...x, status: 'done' } : x))
          );

          collectedOutcomes.push({
            status,
            explanation: String(verifyData.verificationExplanation || ''),
            duplicateCheckResult: String(verifyData.duplicateCheckResult || ''),
            extractedSummary: String(verifyData.extractedSummary || ''),
            detectedSubjectCode: String(verifyData.detectedSubjectCode || ''),
            detectedSubjectName: String(verifyData.detectedSubjectName || ''),
            isPublished: safeIsPublished,
            fileName: qItem.file.name,
            title: cleanTitle,
          });
        } catch (fileErr) {
          const msg = fileErr instanceof Error ? fileErr.message : 'Upload failed.';
          setQueuedFiles((prev) =>
            prev.map((x) =>
              x.localId === qItem.localId ? { ...x, status: 'error', error: msg } : x
            )
          );
          setErrorMsg(msg);
        }
      }

      setOutcomes(collectedOutcomes);
      if (collectedOutcomes.length > 0) {
        setQueuedFiles((prev) => prev.filter((item) => item.status === 'error'));
        if (!isEditing) setDescription('');
        await onUploadComplete();
      }
    } finally {
      setSubmitting(false);
      setStageLabel('');
    }
  };

  if (!isSignedIn) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <FileUp className="w-10 h-10 text-[#0f3d7a] mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-slate-900 mb-2">
            Sign In to Upload Documents
          </h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
            Drop your PDFs, PPTs, Word documents, or scanned notes in one step. Sign in with Google to save your documents to the AITS Digital Campus database.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#0f3d7a] hover:bg-blue-800 rounded-xl cursor-pointer"
          >
            Sign In / Register
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="border-b border-slate-200 pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-mono text-[#15803d] uppercase tracking-wider font-semibold">
            {isEditing
              ? 'Correct & Resubmit Document'
              : 'AITS Digital Campus · Quick Document Upload'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Upload Files &amp; Academic Documents
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Drop one or multiple files below—titles, subjects, and categories auto-fill automatically.
          </p>
        </div>
        <span className="text-xs font-mono font-semibold text-[#0f3d7a] self-start sm:self-end">
          Role: {userRole.toUpperCase()}
        </span>
      </div>

      {studentBlocked ? (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-sm text-amber-900">
          Student material uploads are currently paused by the AITS Digital Campus Administrator. You can still browse, search, bookmark, and download all published resources.
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-6"
        >
          {/* Step 1: Drag & Drop File Zone FIRST */}
          <div className="space-y-3">
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer.files?.length) {
                  handleFilesAdded(e.dataTransfer.files);
                }
              }}
              className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-7 transition-colors cursor-pointer ${
                isDragging
                  ? 'border-[#15803d] bg-emerald-50/60'
                  : 'border-slate-300 hover:border-[#0f3d7a] bg-slate-50/80 hover:bg-blue-50/30'
              }`}
            >
              <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center mb-3">
                <FileUp className="w-6 h-6 text-[#0f3d7a]" />
              </div>
              <span className="text-sm sm:text-base font-bold text-slate-900 text-center">
                {queuedFiles.length > 0
                  ? 'Drop more files here or click to add'
                  : 'Drag & drop your files here, or click to browse'}
              </span>
              <span className="text-xs text-slate-500 mt-1 text-center">
                Supports PDF, PPT/PPTX, DOC/DOCX, TXT, or Scanned Images (up to 20 MB each · batch upload supported)
              </span>
              <input
                type="file"
                multiple={!isEditing}
                accept=".pdf,.ppt,.pptx,.doc,.docx,.txt,.md,.png,.jpg,.jpeg,.webp"
                onChange={(e) => {
                  if (e.target.files?.length) {
                    handleFilesAdded(e.target.files);
                  }
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>

            {autoDetectHint && (
              <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#15803d] shrink-0" />
                <span>
                  <span className="font-semibold">Auto-detected from filename:</span> {autoDetectHint}
                </span>
              </div>
            )}

            {/* Queued Files List with Inline Editable Title */}
            {queuedFiles.length > 0 && (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">
                    Selected Files ({queuedFiles.length})
                  </span>
                  {!isEditing && (
                    <label className="text-[#0f3d7a] hover:underline font-semibold inline-flex items-center gap-1 cursor-pointer">
                      <Plus className="w-3.5 h-3.5" />
                      Add More
                      <input
                        type="file"
                        multiple
                        accept=".pdf,.ppt,.pptx,.doc,.docx,.txt,.md,.png,.jpg,.jpeg,.webp"
                        onChange={(e) => {
                          if (e.target.files?.length) handleFilesAdded(e.target.files);
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {queuedFiles.map((qItem) => (
                  <div
                    key={qItem.localId}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 sm:w-56 shrink-0">
                      <FileText className="w-4 h-4 text-[#0f3d7a] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 truncate">
                          {qItem.file.name}
                        </p>
                        <p className="text-[11px] font-mono text-slate-500">
                          {(qItem.file.size / 1024).toFixed(1)} KB
                          {qItem.status === 'uploading' && ' · Saving...'}
                          {qItem.status === 'done' && ' · Saved'}
                          {qItem.status === 'error' && ' · Failed'}
                        </p>
                      </div>
                    </div>

                    <div className="flex-1">
                      <input
                        type="text"
                        required
                        maxLength={160}
                        value={qItem.title}
                        onChange={(e) => updateQueuedTitle(qItem.localId, e.target.value)}
                        placeholder="Document title (auto-filled from filename)"
                        className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f3d7a]"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => removeQueuedFile(qItem.localId)}
                      title="Remove file"
                      className="p-1.5 text-slate-400 hover:text-red-700 self-end sm:self-center cursor-pointer disabled:opacity-40"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5">
              <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Step 2: Essential Quick Selectors (only 2 clean rows!) */}
          <div className="space-y-4 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setUploadKind('material')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    uploadKind === 'material'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Study Material
                </button>
                {canUploadQuestionPaper && (
                  <button
                    type="button"
                    onClick={() => setUploadKind('questionPaper')}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      uploadKind === 'questionPaper'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Question Paper
                  </button>
                )}
              </div>

              <span className="text-xs font-mono text-slate-500">
                {departmentCode} · {regulation} · {year} · {semester}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Department
                </label>
                <select
                  value={departmentCode}
                  onChange={(e) => {
                    setDepartmentCode(e.target.value);
                    setSelectedSubjectId('');
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f3d7a]"
                >
                  {departments.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.code} – {d.name.split('(')[0].trim()}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-5">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Subject
                </label>
                <select
                  value={activeSubject.id}
                  onChange={(e) => handleSelectSubject(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f3d7a]"
                >
                  {deptSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} – {s.name} ({s.year} · {s.semester})
                    </option>
                  ))}
                  <option value={syntheticGeneralSubject.id}>
                    {syntheticGeneralSubject.code} – General / Other {departmentCode} Subject
                  </option>
                </select>
              </div>

              {uploadKind === 'material' ? (
                <div className="md:col-span-4">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as MaterialCategory)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f3d7a]"
                  >
                    {MATERIAL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="md:col-span-4 grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Exam Type
                    </label>
                    <select
                      value={examType}
                      onChange={(e) => setExamType(e.target.value as ExamType)}
                      className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50 focus:bg-white"
                    >
                      {EXAM_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Exam Year
                    </label>
                    <select
                      value={examYear}
                      onChange={(e) => setExamYear(e.target.value)}
                      className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50 focus:bg-white"
                    >
                      {EXAM_YEARS.map((ey) => (
                        <option key={ey} value={ey}>
                          {ey}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Collapsible Optional Academic Details */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="w-full px-4 py-2.5 bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <span>
                Optional Academic Details ({regulation} · {year} · {semester} ·{' '}
                {uploadKind === 'material' ? `${section} · ${unitOrLabSection}` : examYear})
              </span>
              {showAdvanced ? (
                <ChevronUp className="w-4 h-4 text-slate-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500" />
              )}
            </button>

            {showAdvanced && (
              <div className="p-4 bg-white space-y-4 border-t border-slate-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Regulation
                    </label>
                    <select
                      value={regulation}
                      onChange={(e) => setRegulation(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50"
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
                      Academic Year
                    </label>
                    <select
                      value={year}
                      onChange={(e) => setYear(e.target.value as AcademicYear)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50"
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
                      value={semester}
                      onChange={(e) => setSemester(e.target.value as SemesterType)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50"
                    >
                      {SEMESTERS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  {uploadKind === 'material' && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Section
                        </label>
                        <select
                          value={section}
                          onChange={(e) => setSection(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50"
                        >
                          {deptSections.map((sec) => (
                            <option key={sec} value={sec}>
                              {sec}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {isLabOrPractical ? 'Lab Section' : 'Unit Number'}
                        </label>
                        <select
                          value={unitOrLabSection}
                          onChange={(e) => setUnitOrLabSection(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50"
                        >
                          {unitOrLabOptions.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}
                </div>

                {uploadKind === 'material' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Short Description / Topics (Optional)
                    </label>
                    <input
                      type="text"
                      maxLength={600}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Topics covered, unit summary, or textbook reference..."
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {userRole === 'student' && !publicSettings.autoPublishVerifiedStudents && (
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-start gap-2">
              <Info className="w-4 h-4 text-[#0f3d7a] shrink-0 mt-0.5" />
              <span>
                Student uploads are saved directly to the database and verified before appearing publicly.
              </span>
            </div>
          )}

          {/* Submit Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-[#15803d]" />
              Saved to Firestore database &amp; verified automatically
            </div>
            <button
              type="submit"
              disabled={submitting || queuedFiles.length === 0}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-[#0f3d7a] hover:bg-blue-800 disabled:opacity-50 rounded-xl inline-flex items-center gap-2 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Uploading to Database...
                </>
              ) : queuedFiles.length > 1 ? (
                `Upload & Save ${queuedFiles.length} Documents`
              ) : (
                'Upload & Save Document'
              )}
            </button>
          </div>

          {submitting && stageLabel && (
            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-medium text-blue-900">
              {stageLabel}
            </div>
          )}
        </form>
      )}

      {/* Upload Results Summary */}
      {outcomes.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Upload Summary ({outcomes.length} {outcomes.length === 1 ? 'document' : 'documents'})
            </h2>
            <button
              type="button"
              onClick={onGoToVerification}
              className="px-4 py-2 text-xs font-semibold text-[#0f3d7a] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Open Verification Dashboard
            </button>
          </div>

          {outcomes.map((outcome, idx) => (
            <div
              key={`${outcome.fileName}-${idx}`}
              className={`rounded-2xl border p-5 space-y-3 ${
                outcome.status === 'ai_verified'
                  ? 'bg-emerald-50/70 border-emerald-200'
                  : outcome.status === 'needs_review'
                    ? 'bg-amber-50/70 border-amber-200'
                    : 'bg-red-50/70 border-red-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {outcome.status === 'ai_verified' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                  ) : outcome.status === 'needs_review' ? (
                    <AlertTriangle className="w-5 h-5 text-amber-700" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-700" />
                  )}
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {outcome.status === 'ai_verified'
                        ? 'Verified & Published'
                        : outcome.status === 'needs_review'
                          ? 'Saved in Review Queue'
                          : 'Rejected – Not Published'}
                    </h3>
                    <p className="text-xs text-slate-600">
                      {outcome.title} ({outcome.fileName})
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono font-semibold text-slate-700">
                  {outcome.isPublished ? 'Published Live' : 'Quarantined'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-700 bg-white/80 rounded-xl p-3.5 border border-slate-200/80">
                <div>
                  <p className="font-semibold text-slate-900 mb-0.5">Verification Details</p>
                  <p className="leading-relaxed">{outcome.explanation}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 mb-0.5">Duplicate &amp; Publishing Check</p>
                  <p>{outcome.duplicateCheckResult}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
