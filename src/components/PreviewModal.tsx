import React, { useEffect, useState } from 'react';
import { Download, FileText, X } from 'lucide-react';
import { auth } from '../lib/firebase';

export interface PreviewTarget {
  title: string;
  subtitle: string;
  fileUrl: string;
  fileName: string;
  fileType: string;
  isPublished: boolean;
  onDownload: () => void;
}

interface PreviewModalProps {
  target: PreviewTarget | null;
  onClose: () => void;
}

export const PreviewModal: React.FC<PreviewModalProps> = ({ target, onClose }) => {
  const [resolvedUrl, setResolvedUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    async function prepareUrl() {
      if (!target) {
        setResolvedUrl('');
        return;
      }
      if (!target.isPublished && target.fileUrl.startsWith('/api/files/') && auth.currentUser) {
        const token = await auth.currentUser.getIdToken();
        if (active) {
          setResolvedUrl(`${target.fileUrl}?token=${encodeURIComponent(token)}`);
        }
      } else if (active) {
        setResolvedUrl(target.fileUrl);
      }
    }
    prepareUrl();
    return () => {
      active = false;
    };
  }, [target]);

  if (!target) return null;

  const isPdf =
    target.fileType.toUpperCase() === 'PDF' ||
    target.fileName.toLowerCase().endsWith('.pdf');
  const isImage =
    target.fileType.toUpperCase() === 'IMAGE' ||
    /\.(png|jpe?g|webp)$/i.test(target.fileName);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-5xl w-full h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900 truncate">
              {target.title}
            </h3>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {target.subtitle} · {target.fileName}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={target.onDownload}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download {target.fileType}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/70 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-slate-100 overflow-hidden flex items-center justify-center">
          {resolvedUrl && isPdf ? (
            <iframe
              src={resolvedUrl}
              title={target.title}
              className="w-full h-full border-0 bg-white"
            />
          ) : resolvedUrl && isImage ? (
            <img
              src={resolvedUrl}
              alt={target.title}
              referrerPolicy="no-referrer"
              className="max-h-full max-w-full object-contain p-4"
            />
          ) : (
            <div className="text-center p-8 max-w-md">
              <FileText className="w-12 h-12 text-blue-700 mx-auto mb-3" />
              <p className="text-base font-semibold text-slate-900 mb-1">
                {target.fileType} Document Ready
              </p>
              <p className="text-sm text-slate-600 mb-5">
                Inline browser rendering is available for PDFs and scanned images. Download this {target.fileType} file to view it locally.
              </p>
              <button
                type="button"
                onClick={target.onDownload}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg inline-flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download {target.fileName}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
