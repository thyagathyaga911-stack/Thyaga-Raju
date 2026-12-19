// Security verification harness for CampusVault Dirty Dozen payloads
// Run with Firebase Rules Unit Testing when emulator is active.
export const dirtyDozenPayloads = [
  {
    name: '1. Self-Promotion on Registration',
    path: '/users/student_1',
    operation: 'create',
    auth: { uid: 'student_1', email: 'student@college.edu', email_verified: true },
    payload: { uid: 'student_1', role: 'admin', requestedRole: 'student' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '2. Role Mutation on Profile Update',
    path: '/users/student_1',
    operation: 'update',
    auth: { uid: 'student_1', email: 'student@college.edu', email_verified: true },
    payload: { role: 'teacher' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '3. PII Scraping',
    path: '/users/other_uid',
    operation: 'get',
    auth: { uid: 'student_1', email: 'student@college.edu', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '4. Publishing Rejected Material',
    path: '/materials/mat_bad_1',
    operation: 'create',
    auth: { uid: 'teacher_1', email: 'prof@college.edu', email_verified: true },
    payload: { verificationStatus: 'rejected', isPublished: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '5. Unpublished Material Scraping',
    path: '/materials/mat_quarantined',
    operation: 'get',
    auth: { uid: 'student_2', email: 'other@college.edu', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '6. Shadow Field Injection',
    path: '/materials/mat_shadow',
    operation: 'create',
    auth: { uid: 'teacher_1', email: 'prof@college.edu', email_verified: true },
    payload: { isOfficialExamLeak: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '7. Email Spoofing (unverified)',
    path: '/departments/DEPT_X',
    operation: 'create',
    auth: { uid: 'spoof_1', email: 'thyagathyaga911@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '8. Teacher Impersonation on Question Papers',
    path: '/questionPapers/qp_1',
    operation: 'create',
    auth: { uid: 'student_1', email: 'student@college.edu', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '9. Verification Log Tampering',
    path: '/verificationLogs/log_1',
    operation: 'update',
    auth: { uid: 'student_1', email: 'student@college.edu', email_verified: true },
    payload: { finalStatus: 'admin_approved' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '10. Download Count Manipulation',
    path: '/materials/mat_pub',
    operation: 'update',
    auth: { uid: 'student_1', email: 'student@college.edu', email_verified: true },
    payload: { downloadCount: 99999 },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '11. Oversized ID Poisoning',
    path: `/materials/${'a'.repeat(150)}`,
    operation: 'create',
    auth: { uid: 'teacher_1', email: 'prof@college.edu', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '12. Client Timestamp Forgery',
    path: '/announcements/ann_1',
    operation: 'create',
    auth: { uid: 'teacher_1', email: 'prof@college.edu', email_verified: true },
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED'
  }
];
