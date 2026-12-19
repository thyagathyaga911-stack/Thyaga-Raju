import {
  AcademicYear,
  CurriculumSection,
  DepartmentItem,
  ExamType,
  MaterialCategory,
  RegulationItem,
  SemesterType,
  SubjectItem,
  SubjectType,
} from '../types/academic';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'thyagathyaga911@gmail.com';

export const COLLEGE_INFO = {
  fullName: 'ANNAMACHARYA INSTITUTE OF TECHNOLOGY & SCIENCES',
  subtitle: 'KADAPA – AUTONOMOUS',
  shortName: 'AITS Kadapa',
  portalName: 'AITS Digital Campus',
  motto: 'Vidvan Sarvatra Pujyathe',
  officialWebsite: 'https://www.aitskadapa.ac.in/',
  address: 'Thallapaka Panchayath, New Boyanapalli / Utukur, Rayachoty Road, Kadapa – 516003, YSR District, Andhra Pradesh',
  affiliation: 'Autonomous (UGC) · Affiliated to JNTUA, Anantapur · Approved by AICTE',
  accreditation: "NAAC 'A' Grade · NBA Accredited (CSE, ECE, EEE)",
};

export const ACADEMIC_YEARS: AcademicYear[] = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
];

export const SEMESTERS: SemesterType[] = ['Semester 1', 'Semester 2'];

export const DEFAULT_SECTIONS: string[] = [
  'Section A',
  'Section B',
  'Section C',
  'All Sections',
];

export const SUBJECT_TYPES: SubjectType[] = [
  'Theory',
  'Practical',
  'Laboratory',
  'Elective',
  'Audit',
  'Internship',
  'Project',
];

export const CURRICULUM_SECTIONS: CurriculumSection[] = [
  'Core',
  'Professional Elective',
  'Open Elective',
  'Skill Enhancement',
  'Audit Course',
  'Honours',
  'Minor',
  'Internship & Project',
];

export const MATERIAL_CATEGORIES: MaterialCategory[] = [
  'Official Syllabus',
  'Teacher Notes',
  'Unit-wise Notes',
  'Previous Year Question Papers',
  'Important Questions',
  'PPT Presentations',
  'Assignments',
  'Lab Manuals',
  'Lab Programs and Records',
  'Model Question Papers',
  'Reference Materials',
  'Video Lectures',
  'Student Contributions',
];

export const THEORY_UNITS: string[] = [
  'Unit I',
  'Unit II',
  'Unit III',
  'Unit IV',
  'Unit V',
];

export const LAB_SECTIONS: string[] = [
  'Lab Syllabus',
  'Experiments',
  'Programs',
  'Practical Records',
  'Viva Questions',
  'Lab Examination Materials',
];

export const EXAM_TYPES: ExamType[] = [
  'Mid 1',
  'Mid 2',
  'Semester End',
  'Supplementary',
  'Model Examination',
];

export const EXAM_YEARS: string[] = ['2026', '2025', '2024', '2023', '2022', '2021'];

export const DEFAULT_REGULATIONS: RegulationItem[] = [
  {
    id: 'reg_r23',
    code: 'R23',
    name: 'AITS Kadapa R23 Autonomous B.Tech',
    description:
      'Annamacharya Institute of Technology & Sciences (Autonomous), Kadapa R23 4-Year B.Tech Choice Based Credit System.',
    isActive: true,
    isDefault: true,
  },
  {
    id: 'reg_hm23',
    code: 'HM23',
    name: 'AITS HM23 Honours & Minors Track',
    description:
      'Autonomous Honours & Minor Degree specialization tracks offered for eligible 3rd and 4th year B.Tech students at AITS Kadapa.',
    isActive: true,
    isDefault: true,
  },
];

export const DEFAULT_DEPARTMENTS: DepartmentItem[] = [
  {
    id: 'dept_cse',
    code: 'CSE',
    name: 'Computer Science & Engineering (CSE)',
    shortDescription:
      'NBA-accredited computing program covering algorithms, systems architecture, databases, networks, and cloud engineering.',
    sections: ['Section A', 'Section B', 'Section C'],
    isActive: true,
    isDefault: true,
  },
  {
    id: 'dept_aiml',
    code: 'AIML',
    name: 'Artificial Intelligence & Machine Learning (AI & ML)',
    shortDescription:
      'Autonomous R23 B.Tech AI & ML curriculum spanning neural architectures, NLP, computer vision, and generative AI.',
    sections: ['Section A', 'Section B', 'Section C'],
    isActive: true,
    isDefault: true,
  },
  {
    id: 'dept_aids',
    code: 'AIDS',
    name: 'Artificial Intelligence & Data Science (AI & DS)',
    shortDescription:
      'AITS R23 Data Science & AI curriculum covering statistical modeling, data warehousing, mining, and multi-agent systems.',
    sections: ['Section A', 'Section B'],
    isActive: true,
    isDefault: true,
  },
  {
    id: 'dept_ece',
    code: 'ECE',
    name: 'Electronics & Communication Engineering (ECE)',
    shortDescription:
      'NBA-accredited program in VLSI design, embedded systems, signals & systems, and RF communications.',
    sections: ['Section A', 'Section B', 'Section C'],
    isActive: true,
    isDefault: true,
  },
  {
    id: 'dept_eee',
    code: 'EEE',
    name: 'Electrical & Electronics Engineering (EEE)',
    shortDescription:
      'NBA-accredited department focused on power systems, electrical machines, control engineering, and smart grids.',
    sections: ['Section A', 'Section B'],
    isActive: true,
    isDefault: true,
  },
  {
    id: 'dept_mech',
    code: 'MECH',
    name: 'Mechanical Engineering',
    shortDescription:
      'Thermodynamics, mechanics of solids, metallurgy, fluid machinery, and CAD/CAM manufacturing systems.',
    sections: ['Section A', 'Section B'],
    isActive: true,
    isDefault: true,
  },
  {
    id: 'dept_civil',
    code: 'CIVIL',
    name: 'Civil Engineering',
    shortDescription:
      'Structural analysis, concrete technology, geotechnical investigation, surveying, and water resources.',
    sections: ['Section A', 'Section B'],
    isActive: true,
    isDefault: true,
  },
  {
    id: 'dept_hs',
    code: 'HS',
    name: 'Humanities & Sciences',
    shortDescription:
      'First-year engineering mathematics, applied physics, chemistry, English communication, and human values.',
    sections: ['Section A', 'Section B', 'Section C'],
    isActive: true,
    isDefault: true,
  },
];

function mkSub(
  id: string,
  code: string,
  name: string,
  regulation: string,
  departmentCode: string,
  year: AcademicYear,
  semester: SemesterType,
  subjectType: SubjectType,
  curriculumSection: CurriculumSection,
  credits: number,
  electiveGroup = ''
): SubjectItem {
  return {
    id,
    code,
    name,
    regulation,
    departmentCode,
    year,
    semester,
    subjectType,
    curriculumSection,
    electiveGroup,
    isOfferedByCollege: true,
    credits,
    isActive: true,
    isDefault: true,
  };
}

export const DEFAULT_SUBJECTS: SubjectItem[] = [
  // =========================================================================
  // 1. Artificial Intelligence & Machine Learning (AIML) — R23 8 Semesters
  // =========================================================================
  // 1-1
  mkSub('sub_r23_aiml_23a52101t', '23A52101T', 'Communicative English', 'R23', 'AIML', '1st Year', 'Semester 1', 'Theory', 'Core', 2),
  mkSub('sub_r23_aiml_23a54101', '23A54101', 'Linear Algebra & Calculus', 'R23', 'AIML', '1st Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a56101t', '23A56101T', 'Engineering Physics', 'R23', 'AIML', '1st Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a01101t', '23A01101T', 'Basic Civil & Mechanical Engineering', 'R23', 'AIML', '1st Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a05101t', '23A05101T', 'Introduction to Programming', 'R23', 'AIML', '1st Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a52101p', '23A52101P', 'Communicative English Lab', 'R23', 'AIML', '1st Year', 'Semester 1', 'Laboratory', 'Core', 1),
  mkSub('sub_r23_aiml_23a56101p', '23A56101P', 'Engineering Physics Lab', 'R23', 'AIML', '1st Year', 'Semester 1', 'Laboratory', 'Core', 1),
  mkSub('sub_r23_aiml_23a03101p', '23A03101P', 'Engineering Workshop', 'R23', 'AIML', '1st Year', 'Semester 1', 'Practical', 'Core', 1.5),
  mkSub('sub_r23_aiml_23a05102', '23A05102', 'IT Workshop', 'R23', 'AIML', '1st Year', 'Semester 1', 'Practical', 'Core', 1),
  mkSub('sub_r23_aiml_23a05101p', '23A05101P', 'Computer Programming Lab', 'R23', 'AIML', '1st Year', 'Semester 1', 'Laboratory', 'Core', 1.5),
  mkSub('sub_r23_aiml_23a99101', '23A99101', 'Health and Wellness, Yoga and Sports', 'R23', 'AIML', '1st Year', 'Semester 1', 'Audit', 'Audit Course', 0.5),

  // 1-2
  mkSub('sub_r23_aiml_23a54201', '23A54201', 'Differential Equations & Vector Calculus', 'R23', 'AIML', '1st Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a51202t', '23A51202T', 'Chemistry', 'R23', 'AIML', '1st Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a03101t', '23A03101T', 'Engineering Graphics', 'R23', 'AIML', '1st Year', 'Semester 2', 'Practical', 'Core', 3),
  mkSub('sub_r23_aiml_23a02101t', '23A02101T', 'Basic Electrical & Electronics Engineering', 'R23', 'AIML', '1st Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a05201t', '23A05201T', 'Data Structures', 'R23', 'AIML', '1st Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a51202p', '23A51202P', 'Chemistry Lab', 'R23', 'AIML', '1st Year', 'Semester 2', 'Laboratory', 'Core', 1),
  mkSub('sub_r23_aiml_23a02101p', '23A02101P', 'Electrical & Electronics Engineering Workshop', 'R23', 'AIML', '1st Year', 'Semester 2', 'Laboratory', 'Core', 1.5),
  mkSub('sub_r23_aiml_23a05201p', '23A05201P', 'Data Structures Lab', 'R23', 'AIML', '1st Year', 'Semester 2', 'Laboratory', 'Core', 1.5),
  mkSub('sub_r23_aiml_23a99201', '23A99201', 'NSS / NCC / Scouts & Guides / Community Service', 'R23', 'AIML', '1st Year', 'Semester 2', 'Audit', 'Audit Course', 0.5),

  // 2-1
  mkSub('sub_r23_aiml_23a54301', '23A54301', 'Discrete Mathematics & Graph Theory', 'R23', 'AIML', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a52301', '23A52301', 'Universal Human Values: Understanding Harmony and Ethical Human Conduct', 'R23', 'AIML', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a31301t', '23A31301T', 'Artificial Intelligence', 'R23', 'AIML', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a05302t', '23A05302T', 'Advanced Data Structures & Algorithm Analysis', 'R23', 'AIML', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a05303t', '23A05303T', 'Object-Oriented Programming Through JAVA', 'R23', 'AIML', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a05302p', '23A05302P', 'Advanced Data Structures and Algorithms Analysis Lab', 'R23', 'AIML', '2nd Year', 'Semester 1', 'Laboratory', 'Core', 1.5),
  mkSub('sub_r23_aiml_23a05303p', '23A05303P', 'Object-Oriented Programming Through JAVA Lab', 'R23', 'AIML', '2nd Year', 'Semester 1', 'Laboratory', 'Core', 1.5),
  mkSub('sub_r23_aiml_23a05304', '23A05304', 'Python Programming', 'R23', 'AIML', '2nd Year', 'Semester 1', 'Practical', 'Skill Enhancement', 2),
  mkSub('sub_r23_aiml_23a99301', '23A99301', 'Environmental Science', 'R23', 'AIML', '2nd Year', 'Semester 1', 'Audit', 'Audit Course', 0),

  // 2-2
  mkSub('sub_r23_aiml_23a52402', '23A52402', 'Optimization Techniques', 'R23', 'AIML', '2nd Year', 'Semester 2', 'Theory', 'Core', 2),
  mkSub('sub_r23_aiml_23a54401', '23A54401', 'Probability & Statistics', 'R23', 'AIML', '2nd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a31401t', '23A31401T', 'Machine Learning', 'R23', 'AIML', '2nd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a05402t', '23A05402T', 'Database Management Systems', 'R23', 'AIML', '2nd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a30402', '23A30402', 'Digital Logic and Computer Organization', 'R23', 'AIML', '2nd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a31403', '23A31403', 'AI & ML Lab', 'R23', 'AIML', '2nd Year', 'Semester 2', 'Laboratory', 'Core', 1.5),
  mkSub('sub_r23_aiml_23a05402p', '23A05402P', 'Database Management Systems Lab', 'R23', 'AIML', '2nd Year', 'Semester 2', 'Laboratory', 'Core', 1.5),
  mkSub('sub_r23_aiml_23a52401', '23A52401', 'Full Stack Development-1', 'R23', 'AIML', '2nd Year', 'Semester 2', 'Practical', 'Skill Enhancement', 2),
  mkSub('sub_r23_aiml_23a99401', '23A99401', 'Design Thinking & Innovation', 'R23', 'AIML', '2nd Year', 'Semester 2', 'Practical', 'Skill Enhancement', 2),

  // 3-1
  mkSub('sub_r23_aiml_23a33501', '23A33501', 'Natural Language Processing', 'R23', 'AIML', '3rd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a33502', '23A33502', 'Operating Systems & System Programming', 'R23', 'AIML', '3rd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a33503', '23A33503', 'Computer Vision & Image Processing', 'R23', 'AIML', '3rd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a30504a', '23A30504a', 'Data Visualization', 'R23', 'AIML', '3rd Year', 'Semester 1', 'Elective', 'Professional Elective', 3, 'PE-I'),
  mkSub('sub_r23_aiml_23a05503b', '23A05503b', 'Soft Computing', 'R23', 'AIML', '3rd Year', 'Semester 1', 'Elective', 'Professional Elective', 3, 'PE-I'),
  mkSub('sub_r23_aiml_23a30504c', '23A30504c', 'Exploratory Data Analysis with Python', 'R23', 'AIML', '3rd Year', 'Semester 1', 'Elective', 'Professional Elective', 3, 'PE-I'),
  mkSub('sub_r23_aiml_23a33504', '23A33504', 'Computational Intelligence', 'R23', 'AIML', '3rd Year', 'Semester 1', 'Elective', 'Professional Elective', 3, 'PE-I'),
  mkSub('sub_r23_aiml_23a54501', '23A54501', 'Mathematics for Machine Learning and AI', 'R23', 'AIML', '3rd Year', 'Semester 1', 'Elective', 'Open Elective', 3, 'OE-I'),
  mkSub('sub_r23_aiml_23a33505', '23A33505', 'Computer Vision & Machine Learning Lab', 'R23', 'AIML', '3rd Year', 'Semester 1', 'Laboratory', 'Core', 1.5),
  mkSub('sub_r23_aiml_23a33506', '23A33506', 'AI & System Programming Lab', 'R23', 'AIML', '3rd Year', 'Semester 1', 'Laboratory', 'Core', 1.5),
  mkSub('sub_r23_aiml_23a05505', '23A05505', 'Full Stack Development-II', 'R23', 'AIML', '3rd Year', 'Semester 1', 'Practical', 'Skill Enhancement', 2),
  mkSub('sub_r23_aiml_23a03508', '23A03508', 'Tinkering Lab', 'R23', 'AIML', '3rd Year', 'Semester 1', 'Laboratory', 'Skill Enhancement', 1),
  mkSub('sub_r23_aiml_23a33507', '23A33507', 'Evaluation of Community Service Internship', 'R23', 'AIML', '3rd Year', 'Semester 1', 'Internship', 'Internship & Project', 2),

  // 3-2
  mkSub('sub_r23_aiml_23a31601', '23A31601', 'Big Data Analytics & AI Applications', 'R23', 'AIML', '3rd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a33602', '23A33602', 'Full Stack AI Development', 'R23', 'AIML', '3rd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a05601t', '23A05601T', 'Cryptography & Network Security', 'R23', 'AIML', '3rd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a05602a', '23A05602a', 'Software Testing Methodologies', 'R23', 'AIML', '3rd Year', 'Semester 2', 'Elective', 'Professional Elective', 3, 'PE-II'),
  mkSub('sub_r23_aiml_23a05602b', '23A05602b', 'DevOps & Cloud Deployment', 'R23', 'AIML', '3rd Year', 'Semester 2', 'Elective', 'Professional Elective', 3, 'PE-II'),
  mkSub('sub_r23_aiml_23a05603a', '23A05603a', 'Software Project Management', 'R23', 'AIML', '3rd Year', 'Semester 2', 'Elective', 'Professional Elective', 3, 'PE-III'),
  mkSub('sub_r23_aiml_23a05603b', '23A05603b', 'Distributed Systems', 'R23', 'AIML', '3rd Year', 'Semester 2', 'Elective', 'Professional Elective', 3, 'PE-III'),
  mkSub('sub_r23_aiml_23a99601', '23A99601', 'Open Elective – II', 'R23', 'AIML', '3rd Year', 'Semester 2', 'Elective', 'Open Elective', 3, 'OE-II'),
  mkSub('sub_r23_aiml_23a31601p', '23A31601P', 'Big Data & AI Applications Lab', 'R23', 'AIML', '3rd Year', 'Semester 2', 'Laboratory', 'Core', 1.5),
  mkSub('sub_r23_aiml_23a33602p', '23A33602P', 'Full Stack AI Development Lab', 'R23', 'AIML', '3rd Year', 'Semester 2', 'Laboratory', 'Core', 1.5),
  mkSub('sub_r23_aiml_23a99602', '23A99602', 'Technical Paper Writing & IPR', 'R23', 'AIML', '3rd Year', 'Semester 2', 'Audit', 'Audit Course', 0),

  // 4-1
  mkSub('sub_r23_aiml_23a33702t', '23A33702T', 'Deep Learning & Generative AI', 'R23', 'AIML', '4th Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a52701', '23A52701', 'Human Resource & Project Management', 'R23', 'AIML', '4th Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aiml_23a33701', '23A33701', 'Explainable AI & Model Interpretability', 'R23', 'AIML', '4th Year', 'Semester 1', 'Elective', 'Professional Elective', 3, 'PE-IV'),
  mkSub('sub_r23_aiml_23a33703a', '23A33703a', 'Responsible AI & Governance', 'R23', 'AIML', '4th Year', 'Semester 1', 'Elective', 'Professional Elective', 3, 'PE-IV'),
  mkSub('sub_r23_aiml_23a33704a', '23A33704a', 'Reinforcement Learning', 'R23', 'AIML', '4th Year', 'Semester 1', 'Elective', 'Professional Elective', 3, 'PE-V'),
  mkSub('sub_r23_aiml_23a33704b', '23A33704b', 'High-Performance Computing', 'R23', 'AIML', '4th Year', 'Semester 1', 'Elective', 'Professional Elective', 3, 'PE-V'),
  mkSub('sub_r23_aiml_23a99701', '23A99701', 'Open Elective – III', 'R23', 'AIML', '4th Year', 'Semester 1', 'Elective', 'Open Elective', 3, 'OE-III'),
  mkSub('sub_r23_aiml_23a99702', '23A99702', 'Open Elective – IV', 'R23', 'AIML', '4th Year', 'Semester 1', 'Elective', 'Open Elective', 3, 'OE-IV'),
  mkSub('sub_r23_aiml_23a33705', '23A33705', 'Prompt Engineering & Generative AI Tools', 'R23', 'AIML', '4th Year', 'Semester 1', 'Practical', 'Skill Enhancement', 2),
  mkSub('sub_r23_aiml_23a99703', '23A99703', 'Constitution of India', 'R23', 'AIML', '4th Year', 'Semester 1', 'Audit', 'Audit Course', 0),
  mkSub('sub_r23_aiml_23a33706', '23A33706', 'Industry Internship / Mini Project Evaluation', 'R23', 'AIML', '4th Year', 'Semester 1', 'Internship', 'Internship & Project', 2),

  // 4-2
  mkSub('sub_r23_aiml_23a33801', '23A33801', 'Major Project Work & Industry Internship', 'R23', 'AIML', '4th Year', 'Semester 2', 'Project', 'Internship & Project', 12),
  mkSub('sub_r23_aiml_23a33802', '23A33802', 'Comprehensive Viva-Voce & Technical Seminar', 'R23', 'AIML', '4th Year', 'Semester 2', 'Practical', 'Internship & Project', 2),

  // HM23 Honours & Minors (AI & ML)
  mkSub('sub_hm23_aiml_23a33h01', '23A33H01', 'Advanced Machine Learning & AI Systems', 'HM23', 'AIML', '3rd Year', 'Semester 1', 'Theory', 'Honours', 3, 'Honours-I'),
  mkSub('sub_hm23_aiml_23a33h02', '23A33H02', 'Deep Learning & Neural Networks Architectures', 'HM23', 'AIML', '3rd Year', 'Semester 1', 'Theory', 'Honours', 3, 'Honours-II'),
  mkSub('sub_hm23_aiml_23a33h06', '23A33H06', 'AI & Machine Learning Lab', 'HM23', 'AIML', '3rd Year', 'Semester 1', 'Laboratory', 'Honours', 1.5, 'Honours-Lab-I'),
  mkSub('sub_hm23_aiml_23a33m01', '23A33M01', 'Minor Track: Data Science Foundations', 'HM23', 'AIML', '3rd Year', 'Semester 1', 'Elective', 'Minor', 3, 'Minor-I'),
  mkSub('sub_hm23_aiml_23a33h03', '23A33H03', 'Reinforcement Learning & Decision Making', 'HM23', 'AIML', '3rd Year', 'Semester 2', 'Theory', 'Honours', 3, 'Honours-III'),
  mkSub('sub_hm23_aiml_23a33h04', '23A33H04', 'AI for Robotics & Automation', 'HM23', 'AIML', '3rd Year', 'Semester 2', 'Theory', 'Honours', 3, 'Honours-IV'),
  mkSub('sub_hm23_aiml_23a33h07', '23A33H07', 'Robotics & Autonomous Systems Lab', 'HM23', 'AIML', '3rd Year', 'Semester 2', 'Laboratory', 'Honours', 1.5, 'Honours-Lab-II'),
  mkSub('sub_hm23_aiml_23a33m02', '23A33M02', 'Minor Track: Applied Machine Learning & Analytics', 'HM23', 'AIML', '3rd Year', 'Semester 2', 'Elective', 'Minor', 3, 'Minor-II'),
  mkSub('sub_hm23_aiml_23a33h05', '23A33H05', 'AI Ethics, Fairness & Explainability', 'HM23', 'AIML', '4th Year', 'Semester 1', 'Theory', 'Honours', 3, 'Honours-V'),

  // =========================================================================
  // 2. Artificial Intelligence & Data Science (AIDS) — Distinct AITS R23 Codes
  // =========================================================================
  mkSub('sub_r23_aids_23hhm9901', '23HHM9901', 'Communicative English', 'R23', 'AIDS', '1st Year', 'Semester 1', 'Theory', 'Core', 2),
  mkSub('sub_r23_aids_23hbs9901', '23HBS9901', 'Linear Algebra & Calculus', 'R23', 'AIDS', '1st Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aids_23hes0501', '23HES0501', 'Introduction to Programming', 'R23', 'AIDS', '1st Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aids_23hbs9904', '23HBS9904', 'Differential Equations & Vector Calculus', 'R23', 'AIDS', '1st Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_aids_23hes0502', '23HES0502', 'Data Structures', 'R23', 'AIDS', '1st Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_aids_23hes0502p', '23HES0502P', 'Data Structures Lab', 'R23', 'AIDS', '1st Year', 'Semester 2', 'Laboratory', 'Core', 1.5),
  mkSub('sub_r23_aids_23hbs9913', '23HBS9913', 'Discrete Mathematics & Graph Theory', 'R23', 'AIDS', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aids_23hhs9901', '23HHS9901', 'Universal Human Values', 'R23', 'AIDS', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aids_23hes0504', '23HES0504', 'Database Management Systems', 'R23', 'AIDS', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aids_23hpc0503', '23HPC0503', 'Advanced Data Structures and Algorithms Analysis', 'R23', 'AIDS', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aids_23hpc0504', '23HPC0504', 'Object Oriented Programming Through Java', 'R23', 'AIDS', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aids_23hsc0502', '23HSC0502', 'Python Programming', 'R23', 'AIDS', '2nd Year', 'Semester 1', 'Practical', 'Skill Enhancement', 2),
  mkSub('sub_r23_aids_23hbs9914', '23HBS9914', 'Statistical Methods for Data Science', 'R23', 'AIDS', '2nd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_aids_23hpc3201', '23HPC3201', 'Introduction to Data Science', 'R23', 'AIDS', '2nd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_aids_23hes3001', '23HES3001', 'Digital Logic & Computer Organization', 'R23', 'AIDS', '2nd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_aids_23hpc3202', '23HPC3202', 'Data Science using Python Lab', 'R23', 'AIDS', '2nd Year', 'Semester 2', 'Laboratory', 'Core', 1.5),
  mkSub('sub_r23_aids_23hpc3203', '23HPC3203', 'Data Warehousing and Data Mining', 'R23', 'AIDS', '3rd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aids_23hpc3204', '23HPC3204', 'Introduction to Machine Learning', 'R23', 'AIDS', '3rd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aids_23hpc3205', '23HPC3205', 'Multi-Agent Systems', 'R23', 'AIDS', '3rd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aids_23hpe3201a', '23HPE3201a', 'Data Visualization', 'R23', 'AIDS', '3rd Year', 'Semester 1', 'Elective', 'Professional Elective', 3, 'PE-I'),
  mkSub('sub_r23_aids_23hpe3201c', '23HPE3201c', 'IoT for AI Applications', 'R23', 'AIDS', '3rd Year', 'Semester 1', 'Elective', 'Professional Elective', 3, 'PE-I'),
  mkSub('sub_r23_aids_23hpe3201d', '23HPE3201d', 'Exploratory Data Analysis with Python', 'R23', 'AIDS', '3rd Year', 'Semester 1', 'Elective', 'Professional Elective', 3, 'PE-I'),
  mkSub('sub_r23_aids_23hpc3206', '23HPC3206', 'Machine Learning Lab', 'R23', 'AIDS', '3rd Year', 'Semester 1', 'Laboratory', 'Core', 1.5),
  mkSub('sub_r23_aids_23hpc3207', '23HPC3207', 'Data Warehousing Lab', 'R23', 'AIDS', '3rd Year', 'Semester 1', 'Laboratory', 'Core', 1.5),
  mkSub('sub_r23_aids_23hpc3208', '23HPC3208', 'Big Data Analytics & Cloud Engineering', 'R23', 'AIDS', '3rd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_aids_23hpc3210', '23HPC3210', 'Deep Learning & Predictive Modeling', 'R23', 'AIDS', '4th Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_aids_23hpc3212', '23HPC3212', 'Major Project & Industry Internship', 'R23', 'AIDS', '4th Year', 'Semester 2', 'Project', 'Internship & Project', 12),

  // =========================================================================
  // 3. Computer Science & Engineering (CSE) — AITS Autonomous R23
  // =========================================================================
  mkSub('sub_r23_cse_23hes0501', '23HES0501', 'Introduction to Programming', 'R23', 'CSE', '1st Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_cse_23hbs9901', '23HBS9901', 'Linear Algebra & Calculus', 'R23', 'CSE', '1st Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_cse_23hes0502', '23HES0502', 'Data Structures', 'R23', 'CSE', '1st Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_cse_23hes0502p', '23HES0502P', 'Data Structures Lab', 'R23', 'CSE', '1st Year', 'Semester 2', 'Laboratory', 'Core', 1.5),
  mkSub('sub_r23_cse_23hbs9913', '23HBS9913', 'Discrete Mathematics & Graph Theory', 'R23', 'CSE', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_cse_23hpc0503', '23HPC0503', 'Advanced Data Structures & Algorithm Analysis', 'R23', 'CSE', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_cse_23hpc0504', '23HPC0504', 'Object Oriented Programming Through Java', 'R23', 'CSE', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_cse_23hpc0505', '23HPC0505', 'Operating Systems', 'R23', 'CSE', '2nd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_cse_23hes0504', '23HES0504', 'Database Management Systems', 'R23', 'CSE', '2nd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_cse_23hes0504p', '23HES0504P', 'Database Management Systems Lab', 'R23', 'CSE', '2nd Year', 'Semester 2', 'Laboratory', 'Core', 1.5),
  mkSub('sub_r23_cse_23hpc0506', '23HPC0506', 'Computer Networks', 'R23', 'CSE', '3rd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_cse_23hpc0507', '23HPC0507', 'Formal Languages & Automata Theory', 'R23', 'CSE', '3rd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_cse_23hpc0508', '23HPC0508', 'Compiler Design & Software Engineering', 'R23', 'CSE', '3rd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_cse_23hpc0509', '23HPC0509', 'Cryptography & Network Security', 'R23', 'CSE', '3rd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_cse_23hpc0510', '23HPC0510', 'Cloud Computing & Distributed Systems', 'R23', 'CSE', '4th Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_cse_23hpc0512', '23HPC0512', 'Major Project & Internship', 'R23', 'CSE', '4th Year', 'Semester 2', 'Project', 'Internship & Project', 12),

  // =========================================================================
  // 4. Electronics & Communication Engineering (ECE) — AITS Autonomous R23
  // =========================================================================
  mkSub('sub_r23_ece_23hes0402', '23HES0402', 'Network Analysis & Synthesis', 'R23', 'ECE', '1st Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_ece_23hbs9912', '23HBS9912', 'Probability Theory & Stochastic Processes', 'R23', 'ECE', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_ece_23hes0401', '23HES0401', 'Signals & Systems', 'R23', 'ECE', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_ece_23hpc0403', '23HPC0403', 'Electronic Devices & Circuits', 'R23', 'ECE', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_ece_23hpc0404', '23HPC0404', 'Digital Circuits & Logic Design', 'R23', 'ECE', '2nd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_ece_23hpc0405', '23HPC0405', 'Analog & Digital Communications', 'R23', 'ECE', '3rd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_ece_23hpc0406', '23HPC0406', 'Digital Signal Processing', 'R23', 'ECE', '3rd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_ece_23hpc0407', '23HPC0407', 'CMOS VLSI Design', 'R23', 'ECE', '4th Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_ece_23hpc0409', '23HPC0409', 'Major Project & Seminar', 'R23', 'ECE', '4th Year', 'Semester 2', 'Project', 'Internship & Project', 12),

  // =========================================================================
  // 5. Electrical & Electronics Engineering (EEE) — AITS Autonomous R23
  // =========================================================================
  mkSub('sub_r23_eee_23hes0201', '23HES0201', 'Basic Electrical & Electronics Engineering', 'R23', 'EEE', '1st Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_eee_23hpc0202', '23HPC0202', 'Electrical Circuit Analysis', 'R23', 'EEE', '1st Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_eee_23hpc0203', '23HPC0203', 'Electrical Machines – I', 'R23', 'EEE', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_eee_23hpc0204', '23HPC0204', 'Power Electronics', 'R23', 'EEE', '2nd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_eee_23hpc0205', '23HPC0205', 'Power Systems Analysis', 'R23', 'EEE', '3rd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_eee_23hpc0206', '23HPC0206', 'Control Systems Engineering', 'R23', 'EEE', '3rd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_eee_23hpc0207', '23HPC0207', 'High Voltage Engineering & Smart Grids', 'R23', 'EEE', '4th Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_eee_23hpc0209', '23HPC0209', 'Major Project & Industry Training', 'R23', 'EEE', '4th Year', 'Semester 2', 'Project', 'Internship & Project', 12),

  // =========================================================================
  // 6. Mechanical Engineering (MECH) — AITS Autonomous R23
  // =========================================================================
  mkSub('sub_r23_mech_23hes0301', '23HES0301', 'Engineering Graphics', 'R23', 'MECH', '1st Year', 'Semester 1', 'Practical', 'Core', 3),
  mkSub('sub_r23_mech_23hes0302', '23HES0302', 'Engineering Mechanics', 'R23', 'MECH', '1st Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_mech_23hes0303', '23HES0303', 'Thermodynamics', 'R23', 'MECH', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_mech_23hpc0303', '23HPC0303', 'Mechanics of Solids', 'R23', 'MECH', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_mech_23hpc0304', '23HPC0304', 'Material Science and Metallurgy', 'R23', 'MECH', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_mech_23hpc0308', '23HPC0308', 'Fluid Mechanics & Hydraulic Machines', 'R23', 'MECH', '2nd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_mech_23hpc0310', '23HPC0310', 'Heat & Mass Transfer', 'R23', 'MECH', '3rd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_mech_23hpc0312', '23HPC0312', 'Finite Element Analysis & CAD/CAM', 'R23', 'MECH', '4th Year', 'Semester 1', 'Theory', 'Core', 3),

  // =========================================================================
  // 7. Civil Engineering (CIVIL) — AITS Autonomous R23
  // =========================================================================
  mkSub('sub_r23_civil_23hes0101', '23HES0101', 'Basic Civil & Mechanical Engineering', 'R23', 'CIVIL', '1st Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_civil_23hpc0102', '23HPC0102', 'Engineering Geology & Building Materials', 'R23', 'CIVIL', '1st Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_civil_23hpc0103', '23HPC0103', 'Strength of Materials', 'R23', 'CIVIL', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_civil_23hpc0104', '23HPC0104', 'Surveying & Geomatics', 'R23', 'CIVIL', '2nd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_civil_23hpc0105', '23HPC0105', 'Structural Analysis', 'R23', 'CIVIL', '3rd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_civil_23hpc0106', '23HPC0106', 'Geotechnical Engineering', 'R23', 'CIVIL', '3rd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_civil_23hpc0107', '23HPC0107', 'Reinforced Concrete Design', 'R23', 'CIVIL', '4th Year', 'Semester 1', 'Theory', 'Core', 3),

  // =========================================================================
  // 8. Humanities & Sciences (HS) — AITS First Year & Basic Sciences
  // =========================================================================
  mkSub('sub_r23_hs_23hhm9901', '23HHM9901', 'Communicative English', 'R23', 'HS', '1st Year', 'Semester 1', 'Theory', 'Core', 2),
  mkSub('sub_r23_hs_23hhm9901p', '23HHM9901P', 'Communicative English Lab', 'R23', 'HS', '1st Year', 'Semester 1', 'Laboratory', 'Core', 1),
  mkSub('sub_r23_hs_23hbs9901', '23HBS9901', 'Linear Algebra & Calculus', 'R23', 'HS', '1st Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_hs_23hbs9902', '23HBS9902', 'Engineering Physics', 'R23', 'HS', '1st Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_hs_23hbs9902p', '23HBS9902P', 'Engineering Physics Lab', 'R23', 'HS', '1st Year', 'Semester 1', 'Laboratory', 'Core', 1),
  mkSub('sub_r23_hs_23hbs9903', '23HBS9903', 'Engineering Chemistry', 'R23', 'HS', '1st Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_hs_23hbs9903p', '23HBS9903P', 'Engineering Chemistry Lab', 'R23', 'HS', '1st Year', 'Semester 2', 'Laboratory', 'Core', 1),
  mkSub('sub_r23_hs_23hbs9904', '23HBS9904', 'Differential Equations & Vector Calculus', 'R23', 'HS', '1st Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_hs_23hhs9901', '23HHS9901', 'Universal Human Values: Understanding Harmony', 'R23', 'HS', '2nd Year', 'Semester 1', 'Theory', 'Core', 3),
  mkSub('sub_r23_hs_23hac9901', '23HAC9901', 'Environmental Science', 'R23', 'HS', '2nd Year', 'Semester 1', 'Audit', 'Audit Course', 0),
  mkSub('sub_r23_hs_23hbs9912', '23HBS9912', 'Probability & Statistics', 'R23', 'HS', '2nd Year', 'Semester 2', 'Theory', 'Core', 3),
  mkSub('sub_r23_hs_23hac9902', '23HAC9902', 'Constitution of India', 'R23', 'HS', '4th Year', 'Semester 1', 'Audit', 'Audit Course', 0),
];
