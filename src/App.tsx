import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { deleteDoc, doc } from 'firebase/firestore';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar, NavTab } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { PreviewModal, PreviewTarget } from './components/PreviewModal';
import { useCampusData } from './hooks/useCampusData';
import { auth, db } from './lib/firebase';
import { handleFirestoreError, OperationType } from './lib/firestoreError';
import { HomeView } from './views/HomeView';
import { DepartmentsView } from './views/DepartmentsView';
import { LibraryBrowserView } from './views/LibraryBrowserView';
import { QuestionPapersView } from './views/QuestionPapersView';
import { AboutAitsView } from './views/AboutAitsView';
import { DashboardView } from './views/DashboardView';
import { SearchResultsView } from './views/SearchResultsView';
import { UploadPrefill, UploadView } from './views/UploadView';
import { VerificationDashboardView } from './views/VerificationDashboardView';
import {
  AnnouncementsView,
  BookmarksView,
  ContactFeedbackView,
} from './views/AnnouncementsAndCommunityView';
import { AdminConsoleView } from './views/AdminConsoleView';
import { COLLEGE_INFO } from './data/catalogDefaults';
import { AcademicYear, MaterialItem, QuestionPaperItem } from './types/academic';

function AitsDigitalCampusApp() {
  const {
    authReady,
    firebaseUser,
    userProfile,
    effectiveRole,
    isAdmin,
    isTeacher,
    isReviewer,
    needsRegistration,
    regulations,
    allRegulationsForAdmin,
    departments,
    allDepartmentsForAdmin,
    subjects,
    allSubjectsForAdmin,
    publishedMaterials,
    myMaterials,
    adminMaterials,
    publishedPapers,
    myPapers,
    adminPapers,
    announcements,
    bookmarks,
    verificationLogs,
    allUsers,
    feedbackList,
    publicSettings,
    firestoreStats,
    syncCatalogToFirestore,
    loadingPublic,
    publicError,
    signInWithGoogle,
    logout,
    saveUserRegistration,
    toggleBookmark,
    recordDownload,
    refreshAll,
  } = useCampusData();

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [selectedRegForLibrary, setSelectedRegForLibrary] = useState<string>('R23');
  const [selectedDeptForLibrary, setSelectedDeptForLibrary] = useState<string>('CSE');
  const [selectedYearForLibrary, setSelectedYearForLibrary] = useState<AcademicYear | undefined>(
    undefined
  );
  const [selectedDeptForPapers, setSelectedDeptForPapers] = useState<string | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState('');
  const [uploadPrefill, setUploadPrefill] = useState<UploadPrefill | null>(null);
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (authReady && firebaseUser && needsRegistration) {
      setAuthModalOpen(true);
    }
  }, [authReady, firebaseUser, needsRegistration]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const navigateTo = (tab: NavTab) => {
    if (tab !== 'upload') {
      setUploadPrefill(null);
    }
    if (tab !== 'papers') {
      setSelectedDeptForPapers(undefined);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const triggerDownload = async (
    collectionName: 'materials' | 'questionPapers',
    item: MaterialItem | QuestionPaperItem
  ) => {
    let url = item.fileUrl;
    if (!item.isPublished && url.startsWith('/api/files/') && auth.currentUser) {
      const token = await auth.currentUser.getIdToken();
      url = `${url}?download=1&token=${encodeURIComponent(token)}`;
    } else if (url.startsWith('/api/files/')) {
      url = `${url}?download=1`;
    }

    const a = document.createElement('a');
    a.href = url;
    a.download = item.fileName || 'aits-academic-document.pdf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    if (item.isPublished) {
      await recordDownload(collectionName, item.id);
    }
  };

  const handleBookmarkAction = async (item: {
    itemType: 'material' | 'questionPaper';
    itemId: string;
    title: string;
    departmentCode: string;
    subjectName: string;
    categoryOrExamType: string;
  }) => {
    if (!firebaseUser) {
      setAuthModalOpen(true);
      return;
    }
    await toggleBookmark(item);
  };

  const handleDeleteMaterial = async (m: MaterialItem) => {
    try {
      await deleteDoc(doc(db, 'materials', m.id));
      showToast(`Deleted "${m.title}"`);
      await refreshAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `materials/${m.id}`);
    }
  };

  const handleDeletePaper = async (p: QuestionPaperItem) => {
    try {
      await deleteDoc(doc(db, 'questionPapers', p.id));
      showToast(`Deleted "${p.title}"`);
      await refreshAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `questionPapers/${p.id}`);
    }
  };

  const mergedReviewerMaterials = isAdmin || isReviewer ? adminMaterials : myMaterials;
  const mergedReviewerPapers = isAdmin || isReviewer ? adminPapers : myPapers;

  const displayName =
    userProfile?.name || firebaseUser?.displayName || firebaseUser?.email || 'Account';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar
        activeTab={activeTab}
        onNavigate={navigateTo}
        isSignedIn={Boolean(firebaseUser)}
        userName={displayName}
        userRole={effectiveRole}
        userProfile={userProfile}
        onOpenAuth={() => setAuthModalOpen(true)}
        onSignOut={async () => {
          await logout();
          navigateTo('home');
          showToast('Signed out of AITS Digital Campus.');
        }}
      />

      {publicError && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 w-full">
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
            Database connection notice: {publicError}
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeTab === 'home' && (
          <HomeView
            regulations={regulations}
            departments={departments}
            subjects={subjects}
            materials={publishedMaterials}
            papers={publishedPapers}
            announcements={announcements}
            bookmarks={bookmarks}
            isAdmin={isAdmin}
            isSignedIn={Boolean(firebaseUser)}
            userRole={effectiveRole}
            currentUserId={firebaseUser?.uid}
            loading={loadingPublic}
            onSearchSubmit={(q) => {
              setSearchQuery(q);
              navigateTo('search');
            }}
            onSelectLibraryTarget={(deptCode, regulationCode, year) => {
              setSelectedDeptForLibrary(deptCode);
              if (regulationCode) setSelectedRegForLibrary(regulationCode);
              setSelectedYearForLibrary(year);
              navigateTo('library');
            }}
            onNavigate={navigateTo}
            onOpenAuth={() => setAuthModalOpen(true)}
            onToggleBookmark={handleBookmarkAction}
            onPreviewMaterial={(m) =>
              setPreviewTarget({
                title: m.title,
                subtitle: `${m.regulation || 'R23'} · ${m.subjectCode} · ${m.subjectName} · ${m.category}`,
                fileUrl: m.fileUrl,
                fileName: m.fileName,
                fileType: m.fileType,
                isPublished: m.isPublished,
                onDownload: () => triggerDownload('materials', m),
              })
            }
            onDownloadMaterial={(m) => triggerDownload('materials', m)}
            onPreviewPaper={(p) =>
              setPreviewTarget({
                title: p.title,
                subtitle: `${p.regulation || 'R23'} · ${p.subjectCode} · ${p.examType} (${p.examYear})`,
                fileUrl: p.fileUrl,
                fileName: p.fileName,
                fileType: 'PDF',
                isPublished: p.isPublished,
                onDownload: () => triggerDownload('questionPapers', p),
              })
            }
            onDownloadPaper={(p) => triggerDownload('questionPapers', p)}
          />
        )}

        {activeTab === 'departments' && (
          <DepartmentsView
            departments={departments}
            regulations={regulations}
            subjects={subjects}
            materials={publishedMaterials}
            papers={publishedPapers}
            isAdmin={isAdmin}
            onOpenDepartment={(deptCode, regulationCode, year) => {
              setSelectedDeptForLibrary(deptCode);
              if (regulationCode) setSelectedRegForLibrary(regulationCode);
              setSelectedYearForLibrary(year);
              navigateTo('library');
            }}
            onOpenPapersForDept={(deptCode) => {
              setSelectedDeptForPapers(deptCode);
              setActiveTab('papers');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenAdminDepartments={() => navigateTo('admin')}
          />
        )}

        {activeTab === 'library' && (
          <LibraryBrowserView
            regulations={regulations}
            departments={departments}
            subjects={subjects}
            materials={publishedMaterials}
            bookmarks={bookmarks}
            initialRegulationCode={selectedRegForLibrary}
            initialDepartmentCode={selectedDeptForLibrary}
            initialYear={selectedYearForLibrary}
            isAdmin={isAdmin}
            currentUserId={firebaseUser?.uid}
            onToggleBookmark={handleBookmarkAction}
            onPreviewMaterial={(m) =>
              setPreviewTarget({
                title: m.title,
                subtitle: `${m.regulation || 'R23'} · ${m.subjectCode} · ${m.subjectName} · ${m.category}`,
                fileUrl: m.fileUrl,
                fileName: m.fileName,
                fileType: m.fileType,
                isPublished: m.isPublished,
                onDownload: () => triggerDownload('materials', m),
              })
            }
            onDownloadMaterial={(m) => triggerDownload('materials', m)}
            onEditMaterial={(m) => {
              setUploadPrefill({ editMaterial: m });
              navigateTo('upload');
            }}
            onDeleteMaterial={handleDeleteMaterial}
            onOpenUploadForContext={(ctx) => {
              setUploadPrefill({
                mode: 'material',
                ...ctx,
              });
              navigateTo('upload');
            }}
            onOpenAdminSubjects={() => navigateTo('admin')}
          />
        )}

        {activeTab === 'papers' && (
          <QuestionPapersView
            regulations={regulations}
            departments={departments}
            subjects={subjects}
            papers={publishedPapers}
            bookmarks={bookmarks}
            initialDepartmentCode={selectedDeptForPapers}
            canUploadPaper={isAdmin || isTeacher || isReviewer}
            isAdmin={isAdmin}
            currentUserId={firebaseUser?.uid}
            onToggleBookmark={handleBookmarkAction}
            onPreviewPaper={(p) =>
              setPreviewTarget({
                title: p.title,
                subtitle: `${p.regulation || 'R23'} · ${p.subjectCode} · ${p.examType} (${p.examYear})`,
                fileUrl: p.fileUrl,
                fileName: p.fileName,
                fileType: 'PDF',
                isPublished: p.isPublished,
                onDownload: () => triggerDownload('questionPapers', p),
              })
            }
            onDownloadPaper={(p) => triggerDownload('questionPapers', p)}
            onOpenUploadPaper={() => {
              setUploadPrefill({ mode: 'questionPaper' });
              navigateTo('upload');
            }}
            onEditPaper={(p) => {
              setUploadPrefill({ editPaper: p });
              navigateTo('upload');
            }}
            onDeletePaper={handleDeletePaper}
          />
        )}

        {activeTab === 'about' && (
          <AboutAitsView
            departmentCount={departments.length}
            subjectCount={subjects.length}
            onNavigate={navigateTo}
          />
        )}

        {activeTab === 'dashboard' && (
          <DashboardView
            isSignedIn={Boolean(firebaseUser)}
            userRole={effectiveRole}
            userProfile={userProfile}
            departments={departments}
            subjects={subjects}
            myMaterials={myMaterials}
            myPapers={myPapers}
            allMaterials={mergedReviewerMaterials}
            allPapers={mergedReviewerPapers}
            verificationLogs={verificationLogs}
            bookmarks={bookmarks}
            announcements={announcements}
            feedbackList={feedbackList}
            onOpenAuth={() => setAuthModalOpen(true)}
            onNavigate={navigateTo}
            onOpenLibraryForDeptYear={(deptCode, year) => {
              setSelectedDeptForLibrary(deptCode);
              setSelectedYearForLibrary(year);
              navigateTo('library');
            }}
            onOpenUploadPaper={() => {
              setUploadPrefill({ mode: 'questionPaper' });
              navigateTo('upload');
            }}
            onPreviewMaterial={(m) =>
              setPreviewTarget({
                title: m.title,
                subtitle: `${m.regulation || 'R23'} · ${m.subjectCode} · ${m.subjectName}`,
                fileUrl: m.fileUrl,
                fileName: m.fileName,
                fileType: m.fileType,
                isPublished: m.isPublished,
                onDownload: () => triggerDownload('materials', m),
              })
            }
            onPreviewPaper={(p) =>
              setPreviewTarget({
                title: p.title,
                subtitle: `${p.regulation || 'R23'} · ${p.subjectCode} · ${p.examType} (${p.examYear})`,
                fileUrl: p.fileUrl,
                fileName: p.fileName,
                fileType: 'PDF',
                isPublished: p.isPublished,
                onDownload: () => triggerDownload('questionPapers', p),
              })
            }
          />
        )}

        {activeTab === 'search' && (
          <SearchResultsView
            initialQuery={searchQuery}
            regulations={regulations}
            departments={departments}
            materials={publishedMaterials}
            papers={publishedPapers}
            bookmarks={bookmarks}
            isAdmin={isAdmin}
            currentUserId={firebaseUser?.uid}
            onToggleBookmark={handleBookmarkAction}
            onPreviewMaterial={(m) =>
              setPreviewTarget({
                title: m.title,
                subtitle: `${m.regulation || 'R23'} · ${m.subjectCode} · ${m.subjectName} · ${m.category}`,
                fileUrl: m.fileUrl,
                fileName: m.fileName,
                fileType: m.fileType,
                isPublished: m.isPublished,
                onDownload: () => triggerDownload('materials', m),
              })
            }
            onDownloadMaterial={(m) => triggerDownload('materials', m)}
            onPreviewPaper={(p) =>
              setPreviewTarget({
                title: p.title,
                subtitle: `${p.regulation || 'R23'} · ${p.subjectCode} · ${p.examType} (${p.examYear})`,
                fileUrl: p.fileUrl,
                fileName: p.fileName,
                fileType: 'PDF',
                isPublished: p.isPublished,
                onDownload: () => triggerDownload('questionPapers', p),
              })
            }
            onDownloadPaper={(p) => triggerDownload('questionPapers', p)}
          />
        )}

        {activeTab === 'upload' && (
          <UploadView
            isSignedIn={Boolean(firebaseUser)}
            userRole={effectiveRole}
            userProfile={userProfile}
            regulations={regulations}
            departments={departments}
            subjects={subjects}
            existingMaterials={publishedMaterials}
            existingPapers={publishedPapers}
            publicSettings={publicSettings}
            prefill={uploadPrefill}
            onOpenAuth={() => setAuthModalOpen(true)}
            onUploadComplete={refreshAll}
            onGoToVerification={() => navigateTo('verification')}
          />
        )}

        {activeTab === 'verification' && (
          <VerificationDashboardView
            isSignedIn={Boolean(firebaseUser)}
            canReview={isAdmin || isReviewer}
            currentUserId={firebaseUser?.uid}
            logs={verificationLogs}
            allMaterials={
              mergedReviewerMaterials.length > 0
                ? mergedReviewerMaterials
                : publishedMaterials
            }
            allPapers={
              mergedReviewerPapers.length > 0
                ? mergedReviewerPapers
                : publishedPapers
            }
            onOpenAuth={() => setAuthModalOpen(true)}
            onRefresh={refreshAll}
            onPreviewItem={(target) =>
              setPreviewTarget({
                ...target,
                onDownload: async () => {
                  let url = target.fileUrl;
                  if (!target.isPublished && url.startsWith('/api/files/') && auth.currentUser) {
                    const token = await auth.currentUser.getIdToken();
                    url = `${url}?download=1&token=${encodeURIComponent(token)}`;
                  } else if (url.startsWith('/api/files/')) {
                    url = `${url}?download=1`;
                  }
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = target.fileName || 'aits-document.pdf';
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                },
              })
            }
            onResubmitMaterial={(m) => {
              setUploadPrefill({ editMaterial: m });
              navigateTo('upload');
            }}
            onResubmitPaper={(p) => {
              setUploadPrefill({ editPaper: p });
              navigateTo('upload');
            }}
          />
        )}

        {activeTab === 'announcements' && (
          <AnnouncementsView
            announcements={announcements}
            departments={departments}
            canPost={isAdmin || isTeacher}
            isAdmin={isAdmin}
            currentUserId={firebaseUser?.uid}
            userName={displayName}
            onRefresh={refreshAll}
          />
        )}

        {activeTab === 'bookmarks' && (
          <BookmarksView
            isSignedIn={Boolean(firebaseUser)}
            bookmarks={bookmarks}
            materials={publishedMaterials}
            papers={publishedPapers}
            onOpenAuth={() => setAuthModalOpen(true)}
            onRemoveBookmark={(bm) =>
              toggleBookmark({
                itemType: bm.itemType,
                itemId: bm.itemId,
                title: bm.title,
                departmentCode: bm.departmentCode,
                subjectName: bm.subjectName,
                categoryOrExamType: bm.categoryOrExamType,
              })
            }
            onPreviewMaterial={(m) =>
              setPreviewTarget({
                title: m.title,
                subtitle: `${m.regulation || 'R23'} · ${m.subjectCode} · ${m.subjectName}`,
                fileUrl: m.fileUrl,
                fileName: m.fileName,
                fileType: m.fileType,
                isPublished: m.isPublished,
                onDownload: () => triggerDownload('materials', m),
              })
            }
            onDownloadMaterial={(m) => triggerDownload('materials', m)}
            onPreviewPaper={(p) =>
              setPreviewTarget({
                title: p.title,
                subtitle: `${p.regulation || 'R23'} · ${p.subjectCode} · ${p.examType} (${p.examYear})`,
                fileUrl: p.fileUrl,
                fileName: p.fileName,
                fileType: 'PDF',
                isPublished: p.isPublished,
                onDownload: () => triggerDownload('questionPapers', p),
              })
            }
            onDownloadPaper={(p) => triggerDownload('questionPapers', p)}
          />
        )}

        {activeTab === 'contact' && (
          <ContactFeedbackView
            isSignedIn={Boolean(firebaseUser)}
            userProfile={userProfile}
            feedbackList={feedbackList}
            onOpenAuth={() => setAuthModalOpen(true)}
            onRefresh={refreshAll}
          />
        )}

        {activeTab === 'admin' && (
          <AdminConsoleView
            isAdmin={isAdmin}
            regulations={allRegulationsForAdmin}
            departments={allDepartmentsForAdmin}
            subjects={allSubjectsForAdmin}
            allUsers={allUsers}
            feedbackList={feedbackList}
            publicSettings={publicSettings}
            firestoreStats={firestoreStats}
            onSyncDatabase={syncCatalogToFirestore}
            onRefresh={refreshAll}
          />
        )}
      </main>

      {/* Official AITS Kadapa Institutional Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 text-xs text-slate-600">
          <div className="flex items-start gap-3.5">
            <img
              src="/aits-logo.png"
              alt="AITS Kadapa Crest"
              className="w-11 h-11 object-contain shrink-0"
            />
            <div>
              <p className="font-bold text-[#0f3d7a] text-sm">
                {COLLEGE_INFO.fullName}
              </p>
              <p className="text-[11px] font-semibold text-[#15803d] tracking-wide uppercase mt-0.5">
                {COLLEGE_INFO.portalName} · {COLLEGE_INFO.subtitle}
              </p>
              <p className="text-slate-500 mt-1">
                {COLLEGE_INFO.address} · {COLLEGE_INFO.accreditation} · {COLLEGE_INFO.affiliation}
              </p>
              <a
                href={COLLEGE_INFO.officialWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#0f3d7a] hover:underline font-semibold mt-1.5"
              >
                {COLLEGE_INFO.officialWebsite}
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-medium text-slate-700">
            <button
              type="button"
              onClick={() => navigateTo('departments')}
              className="hover:text-[#0f3d7a] cursor-pointer"
            >
              Departments
            </button>
            <button
              type="button"
              onClick={() => navigateTo('library')}
              className="hover:text-[#0f3d7a] cursor-pointer"
            >
              Study Materials
            </button>
            <button
              type="button"
              onClick={() => navigateTo('papers')}
              className="hover:text-[#0f3d7a] cursor-pointer"
            >
              Previous Papers
            </button>
            <button
              type="button"
              onClick={() => navigateTo('about')}
              className="hover:text-[#0f3d7a] cursor-pointer"
            >
              About AITS
            </button>
            <button
              type="button"
              onClick={() => navigateTo('verification')}
              className="hover:text-[#0f3d7a] cursor-pointer"
            >
              AI Verification
            </button>
            <button
              type="button"
              onClick={() => navigateTo('contact')}
              className="hover:text-[#0f3d7a] cursor-pointer"
            >
              Requests &amp; Feedback
            </button>
          </div>
        </div>
      </footer>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        firebaseUser={firebaseUser}
        userProfile={userProfile}
        departments={departments}
        onGoogleSignIn={signInWithGoogle}
        onSaveProfile={saveUserRegistration}
      />

      <PreviewModal
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0f3d7a] text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AitsDigitalCampusApp />
    </ErrorBoundary>
  );
}
