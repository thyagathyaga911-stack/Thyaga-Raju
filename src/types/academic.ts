export type UserRole = 'student' | 'teacher' | 'reviewer' | 'admin';

export type AcademicYear = '1st Year' | '2nd Year' | '3rd Year' | '4th Year';
export type SemesterType = 'Semester 1' | 'Semester 2';

export type SubjectType =
  | 'Theory'
  | 'Practical'
  | 'Laboratory'
  | 'Elective'
  | 'Audit'
  | 'Internship'
  | 'Project';

export type CurriculumSection =
  | 'Core'
  | 'Professional Elective'
  | 'Open Elective'
  | 'Skill Enhancement'
  | 'Audit Course'
  | 'Honours'
  | 'Minor'
  | 'Internship & Project';

export type MaterialCategory =
  | 'Official Syllabus'
  | 'Teacher Notes'
  | 'Unit-wise Notes'
  | 'Previous Year Question Papers'
  | 'Important Questions'
  | 'PPT Presentations'
  | 'Assignments'
  | 'Lab Manuals'
  | 'Lab Programs and Records'
  | 'Model Question Papers'
  | 'Reference Materials'
  | 'Video Lectures'
  | 'Student Contributions';

export type ExamType =
  | 'Mid 1'
  | 'Mid 2'
  | 'Semester End'
  | 'Supplementary'
  | 'Model Examination';

export type VerificationStatus = 'ai_verified' | 'needs_review' | 'rejected';
export type FinalVerificationStatus =
  | 'ai_verified'
  | 'needs_review'
  | 'rejected'
  | 'admin_approved'
  | 'admin_rejected';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  requestedRole: 'student' | 'teacher' | 'reviewer';
  department: string;
  year: string;
  section: string;
  rollOrEmployeeId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RegulationItem {
  id: string;
  code: string;
  name: string;
  description: string;
  isActive: boolean;
  isDefault?: boolean;
  createdBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DepartmentItem {
  id: string;
  code: string;
  name: string;
  shortDescription: string;
  sections: string[];
  isActive: boolean;
  isDefault?: boolean;
  createdBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SubjectItem {
  id: string;
  code: string;
  name: string;
  regulation: string;
  departmentCode: string;
  year: AcademicYear;
  semester: SemesterType;
  subjectType: SubjectType;
  curriculumSection: CurriculumSection;
  electiveGroup: string;
  isOfferedByCollege: boolean;
  credits: number;
  isActive: boolean;
  isDefault?: boolean;
  createdBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MaterialItem {
  id: string;
  title: string;
  description: string;
  regulation: string;
  departmentCode: string;
  year: AcademicYear;
  semester: SemesterType;
  section: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  category: MaterialCategory;
  unitOrLabSection: string;
  fileType: string;
  fileName: string;
  fileSizeBytes: number;
  fileId: string;
  fileUrl: string;
  sha256: string;
  uploaderId: string;
  uploaderName: string;
  uploaderRole: UserRole;
  verificationStatus: VerificationStatus;
  verificationExplanation: string;
  duplicateCheckResult: string;
  teacherVerified: boolean;
  isPublished: boolean;
  downloadCount: number;
  verifiedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface QuestionPaperItem {
  id: string;
  title: string;
  regulation: string;
  departmentCode: string;
  year: AcademicYear;
  semester: SemesterType;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  examType: ExamType;
  examYear: string;
  fileName: string;
  fileSizeBytes: number;
  fileId: string;
  fileUrl: string;
  sha256: string;
  uploaderId: string;
  uploaderName: string;
  verificationStatus: VerificationStatus;
  verificationExplanation: string;
  duplicateCheckResult: string;
  isPublished: boolean;
  downloadCount: number;
  verifiedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VerificationLogItem {
  id: string;
  targetCollection: 'materials' | 'questionPapers';
  targetId: string;
  documentName: string;
  materialTitle: string;
  uploaderId: string;
  uploaderName: string;
  uploaderEmail: string;
  uploaderRole: UserRole;
  regulation: string;
  departmentCode: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  aiStatus: VerificationStatus;
  finalStatus: FinalVerificationStatus;
  explanation: string;
  duplicateResult: string;
  extractedSummary: string;
  overriddenBy: string;
  overrideNote: string;
  verifiedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BookmarkItem {
  id: string;
  userId: string;
  itemType: 'material' | 'questionPaper';
  itemId: string;
  title: string;
  departmentCode: string;
  subjectName: string;
  categoryOrExamType: string;
  createdAt?: unknown;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  departmentCode: string;
  priority: 'Normal' | 'Important' | 'Examination';
  isActive: boolean;
  authorId: string;
  authorName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FeedbackItem {
  id: string;
  userId: string;
  name: string;
  email: string;
  topic: 'Missing Material' | 'Technical Issue' | 'Question Paper Request' | 'General Feedback';
  message: string;
  status: 'open' | 'resolved';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicSettings {
  studentUploadsEnabled: boolean;
  autoPublishVerifiedStudents: boolean;
}
