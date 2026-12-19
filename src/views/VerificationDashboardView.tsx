import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import {
  MaterialItem,
  QuestionPaperItem,
  VerificationLogItem,
} from '../types/academic';
import { formatDateShort } from '../components/MaterialCard';

interface VerificationDashboardViewProps {
  isSignedIn: boolean;
  canReview: boolean;
  currentUserId?: string;
  logs: VerificationLogItem[];
  allMaterials: MaterialItem[];
  allPapers: QuestionPaperItem[];
  onOpenAuth: () => void;
  onRefresh: () => Promise<void>;
  onPreviewItem: (target: {
    title: string;
    subtitle: string;
    fileUrl: string;
    fileName: string;
    fileType: string;
    isPublished: boolean;
  }) => void;
  onResubmitMaterial: (m: MaterialItem) => void;
  onResubmitPaper: (p: QuestionPaperItem) => void;
}

export const VerificationDashboardView: React.FC<VerificationDashboardViewProps> = ({
  isSignedIn,
  canReview,
  currentUserId,
  logs,
  allMaterials,
  allPapers,
  onOpenAuth,
  onRefresh,
  onPreviewItem,
  onResubmitMaterial,
  onResubmitPaper,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'ai_verified' | 'needs_review' | 'rejected'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [overrideNotes, setOverrideNotes] = useState<Record<string, string>>({});

  const sortedLogs = useMemo(() => {
    return [...logs]
      .sort((a, b) => (b.verifiedAt || '').localeCompare(a.verifiedAt || ''))
      .filter((l) => {
        if (statusFilter === 'all') return true;
        return l.aiStatus === statusFilter;
      });
  }, [logs, statusFilter]);

  const counts = useMemo(() => {
    return {
      total: logs.length,
      verified: logs.filter((l) => l.aiStatus === 'ai_verified').length,
      review: logs.filter((l) => l.aiStatus === 'needs_review').length,
      rejected: logs.filter((l) => l.aiStatus === 'rejected').length,
    };
  }, [logs]);

  const handleReviewerOverride = async (
    log: VerificationLogItem,
    decision: 'admin_approved' | 'admin_rejected'
  ) => {
    if (!canReview || !auth.currentUser) return;
    setBusyId(log.id);
    const approve = decision === 'admin_approved';
    const note = (overrideNotes[log.id] || '').trim().slice(0, 300);

    try {
      const targetDoc =
        log.targetCollection === 'materials'
          ? allMaterials.find((m) => m.id === log.targetId)
          : allPapers.find((p) => p.id === log.targetId);

      if (targetDoc?.fileId) {
        const token = await auth.currentUser.getIdToken();
        await fetch(`/api/files/${targetDoc.fileId}/publish-state`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            isPublished: approve,
            verificationStatus: approve ? 'ai_verified' : 'rejected',
          }),
        });
      }

      try {
        await updateDoc(doc(db, log.targetCollection, log.targetId), {
          verificationStatus: approve ? 'ai_verified' : 'rejected',
          isPublished: approve,
          ...(log.targetCollection === 'materials' ? { teacherVerified: approve } : {}),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `${log.targetCollection}/${log.targetId}`);
      }

      try {
        await updateDoc(doc(db, 'verificationLogs', log.id), {
          finalStatus: decision,
          overriddenBy: auth.currentUser.uid,
          overrideNote:
            note ||
            (approve
              ? 'Approved by Reviewer / Administrator'
              : 'Rejected by Reviewer / Administrator'),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `verificationLogs/${log.id}`);
      }

      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  if (!isSignedIn) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <ShieldCheck className="w-10 h-10 text-blue-700 mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-slate-900 mb-2">
            AI Verification Dashboard
          </h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
            Sign in to view the verification status of your uploaded study materials or manage pending AI verification reviews.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl cursor-pointer"
          >
            Sign In to View Logs
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-mono text-[#0f3d7a] uppercase tracking-wider font-semibold">
            AITS Kadapa · Gemini Content &amp; OCR Inspection
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            AITS AI Verification &amp; Authorized Reviewer Queue
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {canReview
              ? 'Audit uploaded AITS academic documents, inspect quarantined items, and approve or reject AI review verdicts.'
              : 'Track AI verification verdicts, subject code alignment, duplicate checks, and explanations for your uploads.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Logs
        </button>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Documents Analyzed</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">{counts.total}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-emerald-700">AI Verified</p>
          <p className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">{counts.verified}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-amber-700">Needs Human Review</p>
          <p className="text-2xl font-bold text-amber-700 tabular-nums mt-1">{counts.review}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-red-700">Rejected</p>
          <p className="text-2xl font-bold text-red-700 tabular-nums mt-1">{counts.rejected}</p>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl w-fit">
        {(
          [
            { id: 'all', label: 'All Checks' },
            { id: 'ai_verified', label: 'AI Verified' },
            { id: 'needs_review', label: 'Needs Human Review' },
            { id: 'rejected', label: 'Rejected' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              statusFilter === tab.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Verification Logs List */}
      {sortedLogs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <p className="text-sm font-semibold text-slate-800">
            No verification records found
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Upload a study material or question paper to see real-time Gemini document analysis logs here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedLogs.map((log) => {
            const targetDoc =
              log.targetCollection === 'materials'
                ? allMaterials.find((m) => m.id === log.targetId)
                : allPapers.find((p) => p.id === log.targetId);

            const canResubmit =
              currentUserId &&
              log.uploaderId === currentUserId &&
              (log.finalStatus === 'rejected' || log.finalStatus === 'needs_review');

            const statusBadge =
              log.finalStatus === 'ai_verified' || log.finalStatus === 'admin_approved'
                ? {
                    text:
                      log.finalStatus === 'admin_approved'
                        ? 'Reviewer / Admin Approved (Published)'
                        : 'AI Verified',
                    cls: 'text-emerald-700',
                    icon: <CheckCircle2 className="w-4 h-4" />,
                  }
                : log.finalStatus === 'needs_review'
                  ? {
                      text: 'Needs Human Review',
                      cls: 'text-amber-700',
                      icon: <AlertTriangle className="w-4 h-4" />,
                    }
                  : {
                      text:
                        log.finalStatus === 'admin_rejected'
                          ? 'Reviewer / Admin Rejected'
                          : 'Rejected',
                      cls: 'text-red-700',
                      icon: <XCircle className="w-4 h-4" />,
                    };

            return (
              <div
                key={log.id}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-bold text-slate-800">
                        {log.regulation || 'R23'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-semibold text-blue-700">
                        {log.subjectCode || log.departmentCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{log.departmentCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>{log.subjectName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{log.documentName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDateShort(log.verifiedAt)} {new Date(log.verifiedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {log.materialTitle}
                    </h3>
                    <p className="text-xs text-slate-600">
                      Uploaded by <span className="font-semibold">{log.uploaderName}</span> ({log.uploaderEmail} · {log.uploaderRole})
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${statusBadge.cls}`}>
                      {statusBadge.icon}
                      {statusBadge.text}
                    </span>

                    {targetDoc && (
                      <button
                        type="button"
                        onClick={() =>
                          onPreviewItem({
                            title: log.materialTitle,
                            subtitle: `${log.regulation || 'R23'} · ${log.subjectCode || ''} · ${log.subjectName}`,
                            fileUrl: targetDoc.fileUrl,
                            fileName: targetDoc.fileName,
                            fileType: 'fileType' in targetDoc ? targetDoc.fileType : 'PDF',
                            isPublished: targetDoc.isPublished,
                          })
                        }
                        className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Inspect File
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-100 text-xs">
                  <div className="md:col-span-2">
                    <p className="font-semibold text-slate-800 mb-1">
                      AI Verification Explanation
                    </p>
                    <p className="text-slate-600 leading-relaxed">{log.explanation}</p>
                    {log.extractedSummary && (
                      <p className="text-slate-500 mt-1.5">
                        <span className="font-semibold text-slate-700">Observed Content: </span>
                        {log.extractedSummary}
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800 mb-1">
                      Duplicate Detection Result
                    </p>
                    <p className="text-slate-600 leading-relaxed">{log.duplicateResult}</p>
                    {log.overrideNote && (
                      <p className="text-[#0f3d7a] mt-2 font-medium">
                        Review Note: {log.overrideNote}
                      </p>
                    )}
                  </div>
                </div>

                {(canReview || canResubmit) && (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    {canReview && (
                      <div className="flex flex-wrap items-center gap-2 flex-1">
                        <input
                          type="text"
                          maxLength={250}
                          value={overrideNotes[log.id] || ''}
                          onChange={(e) =>
                            setOverrideNotes((prev) => ({
                              ...prev,
                              [log.id]: e.target.value,
                            }))
                          }
                          placeholder="Optional reviewer or admin note..."
                          className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg flex-1 min-w-[200px]"
                        />
                        <button
                          type="button"
                          disabled={busyId === log.id}
                          onClick={() => handleReviewerOverride(log, 'admin_approved')}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg disabled:opacity-60 cursor-pointer"
                        >
                          Approve &amp; Publish
                        </button>
                        <button
                          type="button"
                          disabled={busyId === log.id}
                          onClick={() => handleReviewerOverride(log, 'admin_rejected')}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg disabled:opacity-60 cursor-pointer"
                        >
                          Keep Rejected
                        </button>
                      </div>
                    )}

                    {canResubmit && targetDoc && (
                      <button
                        type="button"
                        onClick={() => {
                          if (log.targetCollection === 'materials') {
                            onResubmitMaterial(targetDoc as MaterialItem);
                          } else {
                            onResubmitPaper(targetDoc as QuestionPaperItem);
                          }
                        }}
                        className="px-4 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg cursor-pointer"
                      >
                        Correct &amp; Resubmit Document
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
