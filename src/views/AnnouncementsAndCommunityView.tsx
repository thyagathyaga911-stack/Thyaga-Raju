import React, { useState } from 'react';
import {
  Bell,
  Bookmark,
  CheckCircle2,
  Download,
  Eye,
  MessageSquare,
  Plus,
  Trash2,
} from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import {
  AnnouncementItem,
  BookmarkItem,
  DepartmentItem,
  FeedbackItem,
  MaterialItem,
  QuestionPaperItem,
  UserProfile,
} from '../types/academic';
import { formatDateShort } from '../components/MaterialCard';

interface AnnouncementsViewProps {
  announcements: AnnouncementItem[];
  departments: DepartmentItem[];
  canPost: boolean;
  isAdmin: boolean;
  currentUserId?: string;
  userName: string;
  onRefresh: () => Promise<void>;
}

export const AnnouncementsView: React.FC<AnnouncementsViewProps> = ({
  announcements,
  departments,
  canPost,
  isAdmin,
  currentUserId,
  userName,
  onRefresh,
}) => {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [dept, setDept] = useState('ALL');
  const [priority, setPriority] = useState<'Normal' | 'Important' | 'Examination'>('Normal');
  const [posting, setPosting] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !title.trim() || !body.trim()) return;
    setPosting(true);
    const id = `ann_${Date.now()}`;
    try {
      await setDoc(doc(db, 'announcements', id), {
        id,
        title: title.trim().slice(0, 140),
        body: body.trim().slice(0, 1000),
        departmentCode: dept,
        priority,
        isActive: true,
        authorId: auth.currentUser.uid,
        authorName: userName.slice(0, 100),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setTitle('');
      setBody('');
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `announcements/${id}`);
    } finally {
      setPosting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'announcements', id));
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `announcements/${id}`);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <p className="text-xs font-mono text-[#15803d] uppercase tracking-wider font-semibold">
          AITS Kadapa · Campus Notifications
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
          College Announcements &amp; Academic Notices
        </h1>
      </div>

      {canPost && (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Plus className="w-4 h-4 text-blue-700" />
            Publish New Announcement
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Announcement title"
              className="sm:col-span-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <select
              value={dept}
              onChange={(e) => setDept(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.code}
                </option>
              ))}
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as 'Normal' | 'Important' | 'Examination')}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50"
            >
              <option value="Normal">Normal Notice</option>
              <option value="Important">Important</option>
              <option value="Examination">Examination Alert</option>
            </select>
          </div>
          <textarea
            rows={3}
            required
            maxLength={1000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write announcement details for students and faculty..."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <button
            type="submit"
            disabled={posting}
            className="px-5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
          >
            {posting ? 'Publishing...' : 'Publish Announcement'}
          </button>
        </form>
      )}

      {announcements.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <Bell className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">No announcements posted yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {announcements.map((ann) => (
            <div
              key={ann.id}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-2"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span
                    className={
                      ann.priority === 'Examination'
                        ? 'text-red-700'
                        : ann.priority === 'Important'
                          ? 'text-blue-700'
                          : 'text-slate-600'
                    }
                  >
                    {ann.priority}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-500">{ann.departmentCode}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-500">{formatDateShort(ann.createdAt)}</span>
                </div>
                {(isAdmin || (currentUserId && ann.authorId === currentUserId)) && (
                  <button
                    type="button"
                    onClick={() => handleDelete(ann.id)}
                    className="p-1.5 text-slate-400 hover:text-red-700 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <h3 className="text-base font-bold text-slate-900">{ann.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{ann.body}</p>
              <p className="text-xs text-slate-400">Posted by {ann.authorName}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface BookmarksViewProps {
  isSignedIn: boolean;
  bookmarks: BookmarkItem[];
  materials: MaterialItem[];
  papers: QuestionPaperItem[];
  onOpenAuth: () => void;
  onRemoveBookmark: (bm: BookmarkItem) => void;
  onPreviewMaterial: (m: MaterialItem) => void;
  onDownloadMaterial: (m: MaterialItem) => void;
  onPreviewPaper: (p: QuestionPaperItem) => void;
  onDownloadPaper: (p: QuestionPaperItem) => void;
}

export const BookmarksView: React.FC<BookmarksViewProps> = ({
  isSignedIn,
  bookmarks,
  materials,
  papers,
  onOpenAuth,
  onRemoveBookmark,
  onPreviewMaterial,
  onDownloadMaterial,
  onPreviewPaper,
  onDownloadPaper,
}) => {
  if (!isSignedIn) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <Bookmark className="w-10 h-10 text-blue-700 mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-slate-900 mb-2">
            My Saved Bookmarks
          </h1>
          <p className="text-sm text-slate-600 mb-6">
            Sign in to save favourite notes, lab manuals, and previous year question papers for quick exam revision.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-xl cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <p className="text-xs font-mono text-blue-700 uppercase tracking-wider font-semibold">
          Personal Revision Shelf
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
          Bookmarked Materials & Question Papers
        </h1>
      </div>

      {bookmarks.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <Bookmark className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">No bookmarks saved yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Click the bookmark icon on any study material or question paper to pin it here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {bookmarks.map((bm) => {
            const mat =
              bm.itemType === 'material'
                ? materials.find((m) => m.id === bm.itemId)
                : undefined;
            const paper =
              bm.itemType === 'questionPaper'
                ? papers.find((p) => p.id === bm.itemId)
                : undefined;

            return (
              <div
                key={bm.id}
                className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-mono text-blue-700 font-semibold">
                    {bm.departmentCode} · {bm.subjectName} · {bm.categoryOrExamType}
                  </p>
                  <h3 className="text-sm font-bold text-slate-900 mt-0.5">{bm.title}</h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {(mat || paper) && (
                    <>
                      <button
                        type="button"
                        onClick={() => (mat ? onPreviewMaterial(mat) : onPreviewPaper(paper!))}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => (mat ? onDownloadMaterial(mat) : onDownloadPaper(paper!))}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(bm)}
                    className="p-2 text-slate-400 hover:text-red-700 border border-slate-200 rounded-lg cursor-pointer"
                    title="Remove bookmark"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface ContactFeedbackViewProps {
  isSignedIn: boolean;
  userProfile: UserProfile | null;
  feedbackList: FeedbackItem[];
  onOpenAuth: () => void;
  onRefresh: () => Promise<void>;
}

export const ContactFeedbackView: React.FC<ContactFeedbackViewProps> = ({
  isSignedIn,
  userProfile,
  feedbackList,
  onOpenAuth,
  onRefresh,
}) => {
  const [topic, setTopic] = useState<FeedbackItem['topic']>('Missing Material');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || message.trim().length < 5) return;
    setSubmitting(true);
    const id = `fb_${Date.now()}`;
    try {
      await setDoc(doc(db, 'feedback', id), {
        id,
        userId: auth.currentUser.uid,
        name: (userProfile?.name || auth.currentUser.displayName || 'Student').slice(0, 100),
        email: (auth.currentUser.email || '').slice(0, 200),
        topic,
        message: message.trim().slice(0, 1000),
        status: 'open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setMessage('');
      setSent(true);
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `feedback/${id}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <p className="text-xs font-mono text-blue-700 uppercase tracking-wider font-semibold">
          Library Support & Requests
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
          Contact & Material Requests
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Request missing subject notes, previous year question papers, or report a technical issue.
        </p>
      </div>

      {!isSignedIn ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <MessageSquare className="w-8 h-8 text-blue-700 mx-auto mb-2" />
          <p className="text-sm text-slate-600 mb-4">
            Sign in to submit a material request or feedback message.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 rounded-xl cursor-pointer"
          >
            Sign In
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">Send Request or Feedback</h2>
            {sent && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Submitted successfully! Library administrators will review your request.
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Topic</label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value as FeedbackItem['topic'])}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50"
              >
                <option value="Missing Material">Missing Material</option>
                <option value="Question Paper Request">Question Paper Request</option>
                <option value="Technical Issue">Technical Issue</option>
                <option value="General Feedback">General Feedback</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Details (include Department, Year, and Subject Code)
              </label>
              <textarea
                rows={4}
                required
                minLength={5}
                maxLength={1000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Please add 2024 Semester-End question papers for 23APC0504 Computer Networks..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </form>

          <div className="lg:col-span-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900">Your Recent Submissions</h2>
            {feedbackList.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-5 text-xs text-slate-500">
                No requests submitted yet.
              </div>
            ) : (
              feedbackList.slice(0, 6).map((fb) => (
                <div key={fb.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-blue-700">{fb.topic}</span>
                    <span className="font-mono text-slate-500 uppercase">{fb.status}</span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{fb.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
