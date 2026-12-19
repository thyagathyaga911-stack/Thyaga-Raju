import React from 'react';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { MaterialItem } from '../types/academic';

interface MaterialCardProps {
  material: MaterialItem;
  isBookmarked: boolean;
  canModify: boolean;
  onToggleBookmark: () => void;
  onPreview: () => void;
  onDownload: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDateShort(isoOrTimestamp: unknown): string {
  if (!isoOrTimestamp) return 'Recent';
  if (typeof isoOrTimestamp === 'string') {
    const d = new Date(isoOrTimestamp);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
  }
  if (typeof isoOrTimestamp === 'object' && isoOrTimestamp !== null && 'toDate' in isoOrTimestamp) {
    const d = (isoOrTimestamp as { toDate: () => Date }).toDate();
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  return 'Recent';
}

export const MaterialCard: React.FC<MaterialCardProps> = ({
  material,
  isBookmarked,
  canModify,
  onToggleBookmark,
  onPreview,
  onDownload,
  onEdit,
  onDelete,
}) => {
  const statusInfo =
    material.verificationStatus === 'ai_verified'
      ? {
          label: 'AI Verified',
          cls: 'text-emerald-700',
          icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
        }
      : material.verificationStatus === 'needs_review'
        ? {
            label: 'Needs Human Review',
            cls: 'text-amber-700',
            icon: <AlertTriangle className="w-3.5 h-3.5 shrink-0" />,
          }
        : {
            label: 'Rejected',
            cls: 'text-red-700',
            icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
          };

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-5 hover:border-blue-300 transition-colors flex flex-col justify-between gap-4">
      <div>
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <span className="font-mono font-bold text-slate-800">
              {material.regulation || 'R23'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-semibold text-blue-700">
              {material.subjectCode}
            </span>
            <span aria-hidden="true">·</span>
            <span>{material.departmentCode}</span>
            <span aria-hidden="true">·</span>
            <span>{material.category}</span>
            {material.unitOrLabSection && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-slate-700">{material.unitOrLabSection}</span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleBookmark}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark material'}
            className={`p-1.5 rounded-lg border transition-colors shrink-0 cursor-pointer ${
              isBookmarked
                ? 'bg-blue-50 border-blue-200 text-blue-700'
                : 'bg-white border-slate-200 text-slate-400 hover:text-slate-700'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>
        </div>

        <h3 className="text-base font-bold text-slate-900 leading-snug mb-1.5">
          {material.title}
        </h3>

        <p className="text-xs font-medium text-slate-700 mb-2">
          {material.subjectName} · {material.year} · {material.semester} · {material.section}
        </p>

        {material.description && (
          <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed mb-3">
            {material.description}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          <span>By {material.uploaderName}</span>
          <span aria-hidden="true">·</span>
          <span>{formatDateShort(material.verifiedAt || material.createdAt)}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono uppercase">{material.fileType}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{formatBytes(material.fileSizeBytes)}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{material.downloadCount} downloads</span>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs font-medium">
          <span className={`inline-flex items-center gap-1.5 ${statusInfo.cls}`}>
            {statusInfo.icon}
            {statusInfo.label}
          </span>
          {material.teacherVerified && (
            <span className="inline-flex items-center gap-1 text-blue-700">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              Teacher Verified
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {canModify && onEdit && (
            <button
              type="button"
              onClick={onEdit}
              title="Edit / Resubmit"
              className="p-2 text-slate-600 hover:text-blue-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          )}
          {canModify && onDelete && (
            <button
              type="button"
              onClick={onDelete}
              title="Delete material"
              className="p-2 text-slate-600 hover:text-red-700 border border-slate-200 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onPreview}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            Preview
          </button>
          <button
            type="button"
            onClick={onDownload}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download
          </button>
        </div>
      </div>
    </article>
  );
};
