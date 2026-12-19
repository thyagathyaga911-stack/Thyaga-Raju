import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import JSZip from 'jszip';
import mammoth from 'mammoth';
import { PDFDocument } from 'pdf-lib';
import { GoogleGenAI } from '@google/genai';
import { initializeApp as initializeAdminApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { createServer as createViteServer } from 'vite';

const firebaseConfigPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig = fs.existsSync(firebaseConfigPath)
  ? JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8'))
  : { projectId: process.env.GOOGLE_CLOUD_PROJECT || 'campusvault' };

const adminApp = getApps().length
  ? getApp()
  : initializeAdminApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAdminAuth(adminApp);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const BOOTSTRAPPED_ADMIN_EMAIL = 'thyagathyaga911@gmail.com';
const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB (aligned with firestore.rules)
const MAX_GEMINI_MULTIMODAL_BYTES = Math.floor(3.5 * 1024 * 1024); // 3.5 MB cap for inline AI inspection

const STORAGE_ROOT = path.resolve(process.cwd(), 'storage');
const QUARANTINE_DIR = path.join(STORAGE_ROOT, 'quarantine');
const PUBLISHED_DIR = path.join(STORAGE_ROOT, 'published');
const REGISTRY_FILE = path.join(STORAGE_ROOT, 'file_registry.json');

fs.mkdirSync(QUARANTINE_DIR, { recursive: true });
fs.mkdirSync(PUBLISHED_DIR, { recursive: true });

interface StoredFileRecord {
  fileId: string;
  originalName: string;
  storedExtension: string;
  mimeType: string;
  sha256: string;
  fileSizeBytes: number;
  uploaderId: string;
  title: string;
  regulation: string;
  departmentCode: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  verificationStatus: 'ai_verified' | 'needs_review' | 'rejected';
  isPublished: boolean;
  createdAt: string;
}

function loadRegistry(): Record<string, StoredFileRecord> {
  try {
    if (!fs.existsSync(REGISTRY_FILE)) return {};
    return JSON.parse(fs.readFileSync(REGISTRY_FILE, 'utf-8'));
  } catch {
    return {};
  }
}

function saveRegistry(reg: Record<string, StoredFileRecord>): void {
  fs.writeFileSync(REGISTRY_FILE, JSON.stringify(reg, null, 2), 'utf-8');
}

function isSafeId(id: string): boolean {
  return /^[a-zA-Z0-9_\-]+$/.test(id) && id.length <= 128;
}

function resolveConfinedPath(baseDir: string, fileName: string): string | null {
  const resolved = path.resolve(baseDir, fileName);
  if (!resolved.startsWith(baseDir + path.sep)) return null;
  return resolved;
}

async function verifyBearerUser(req: express.Request): Promise<{
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string;
  rawToken: string;
} | null> {
  const authHeader = req.headers.authorization;
  const queryToken = typeof req.query.token === 'string' ? req.query.token : '';
  const rawToken = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : queryToken.trim();
  if (!rawToken) return null;
  try {
    const decoded = await adminAuth.verifyIdToken(rawToken);
    return {
      uid: decoded.uid,
      email: decoded.email || '',
      emailVerified: Boolean(decoded.email_verified),
      name: decoded.name || decoded.email || 'AITS Campus Member',
      rawToken,
    };
  } catch {
    return null;
  }
}

async function fetchVerifiedUserRole(
  caller: { uid: string; email: string; emailVerified: boolean; rawToken: string }
): Promise<'student' | 'teacher' | 'reviewer' | 'admin'> {
  if (caller.emailVerified && caller.email === BOOTSTRAPPED_ADMIN_EMAIL) {
    return 'admin';
  }
  const databaseId = (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId || '(default)';
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/databases/${encodeURIComponent(databaseId)}/documents/users/${encodeURIComponent(caller.uid)}`;
  try {
    const resp = await fetch(url, {
      headers: { Authorization: `Bearer ${caller.rawToken}` },
    });
    if (!resp.ok) return 'student';
    const docData = (await resp.json()) as {
      fields?: { role?: { stringValue?: string } };
    };
    const roleVal = docData?.fields?.role?.stringValue;
    if (roleVal === 'admin' || roleVal === 'reviewer' || roleVal === 'teacher') {
      return roleVal;
    }
  } catch {
    // Default safely to student on lookup error
  }
  return 'student';
}

type DetectedFileKind =
  | { kind: 'pdf'; ext: '.pdf'; mime: 'application/pdf'; label: 'PDF' }
  | { kind: 'docx'; ext: '.docx'; mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'; label: 'DOCX' }
  | { kind: 'pptx'; ext: '.pptx'; mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation'; label: 'PPTX' }
  | { kind: 'legacy_office'; ext: '.doc' | '.ppt'; mime: string; label: 'DOC' | 'PPT' }
  | { kind: 'image'; ext: '.png' | '.jpg' | '.webp'; mime: 'image/png' | 'image/jpeg' | 'image/webp'; label: 'IMAGE' }
  | { kind: 'text'; ext: '.txt'; mime: 'text/plain'; label: 'TXT' };

function startsWithBytes(buf: Buffer, bytes: number[]): boolean {
  if (buf.length < bytes.length) return false;
  return bytes.every((b, idx) => buf[idx] === b);
}

async function inspectAndExtractFile(
  buffer: Buffer,
  originalName: string
): Promise<{
  valid: boolean;
  detected?: DetectedFileKind;
  extractedText: string;
  pageOrSlideCount: number;
  corruptionReason?: string;
  useMultimodalBuffer?: Buffer;
}> {
  if (buffer.length < 32) {
    return {
      valid: false,
      extractedText: '',
      pageOrSlideCount: 0,
      corruptionReason: 'Uploaded file is empty or too small to contain genuine academic content.',
    };
  }

  // Block dangerous executable signatures immediately
  if (
    startsWithBytes(buffer, [0x4d, 0x5a]) || // MZ (.exe / .dll)
    startsWithBytes(buffer, [0x7f, 0x45, 0x4c, 0x46]) || // ELF binary
    buffer.subarray(0, 64).toString('utf-8').trimStart().startsWith('#!')
  ) {
    return {
      valid: false,
      extractedText: '',
      pageOrSlideCount: 0,
      corruptionReason: 'Security violation: executable or script payloads are prohibited.',
    };
  }

  const lowerName = originalName.toLowerCase();

  // 1. PDF inspection via magic header (first 1024 bytes per PDF spec) + pdf-lib parsing
  const pdfHeaderIdx = buffer.subarray(0, Math.min(buffer.length, 1024)).indexOf('%PDF-');
  if (pdfHeaderIdx !== -1) {
    const cleanPdfBuffer = pdfHeaderIdx > 0 ? buffer.subarray(pdfHeaderIdx) : buffer;
    try {
      const pdfDoc = await PDFDocument.load(cleanPdfBuffer, {
        ignoreEncryption: true,
        throwOnInvalidObject: false,
      });
      const pageCount = pdfDoc.getPageCount();
      if (pageCount === 0) {
        return {
          valid: false,
          extractedText: '',
          pageOrSlideCount: 0,
          corruptionReason: 'PDF document contains zero pages.',
        };
      }

      // Slice large PDFs to first 3 pages for fast multimodal Gemini inspection (full file is always stored intact)
      let analysisBuffer: Buffer | undefined = cleanPdfBuffer;
      if (pageCount > 3 && cleanPdfBuffer.length > 1024 * 1024) {
        try {
          const subsetDoc = await PDFDocument.create();
          const indices = Array.from({ length: Math.min(3, pageCount) }, (_, idx) => idx);
          const copied = await subsetDoc.copyPages(pdfDoc, indices);
          copied.forEach((p) => subsetDoc.addPage(p));
          const bytes = await subsetDoc.save();
          analysisBuffer = Buffer.from(bytes);
        } catch {
          // Keep original buffer check below if page copying fails on non-standard PDFs
        }
      }

      const canAttachBinary = Boolean(analysisBuffer && analysisBuffer.length <= MAX_GEMINI_MULTIMODAL_BYTES);

      return {
        valid: true,
        detected: { kind: 'pdf', ext: '.pdf', mime: 'application/pdf', label: 'PDF' },
        extractedText: canAttachBinary
          ? `PDF document verified structurally (${pageCount} pages). Inspect document pages directly via multimodal vision/OCR.`
          : `Large PDF document verified structurally (${pageCount} pages, ${(buffer.length / (1024 * 1024)).toFixed(2)} MB). Binary preview skipped for speed; verify via declared subject metadata or route to review.`,
        pageOrSlideCount: pageCount,
        useMultimodalBuffer: canAttachBinary ? analysisBuffer : undefined,
      };
    } catch {
      // Many valid scanned/protected college PDFs have non-standard xref tables that pdf-lib cannot parse;
      // accept if %PDF- header is present and size is valid, attaching binary only if under limit.
      const canAttachBinary = cleanPdfBuffer.length <= MAX_GEMINI_MULTIMODAL_BYTES;
      return {
        valid: true,
        detected: { kind: 'pdf', ext: '.pdf', mime: 'application/pdf', label: 'PDF' },
        extractedText:
          'PDF document header verified (%PDF-). Structure uses non-standard formatting; inspect content or queue for human review.',
        pageOrSlideCount: 1,
        useMultimodalBuffer: canAttachBinary ? cleanPdfBuffer : undefined,
      };
    }
  }

  // 2. ZIP-based OpenXML (DOCX / PPTX)
  if (startsWithBytes(buffer, [0x50, 0x4b, 0x03, 0x04])) {
    try {
      const zip = await JSZip.loadAsync(buffer);
      if (zip.file('word/document.xml')) {
        let text = '';
        try {
          const res = await mammoth.extractRawText({ buffer });
          text = (res.value || '').trim();
        } catch {
          text = '';
        }
        return {
          valid: true,
          detected: {
            kind: 'docx',
            ext: '.docx',
            mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            label: 'DOCX',
          },
          extractedText:
            text.length > 0
              ? text.slice(0, 16000)
              : 'Word (.docx) document verified structurally. Content appears to consist of embedded diagrams, formulas, or scanned images.',
          pageOrSlideCount: Math.max(1, Math.ceil(Math.max(text.length, 600) / 1800)),
        };
      }

      const slideFiles = Object.keys(zip.files)
        .filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f))
        .sort();
      if (slideFiles.length > 0) {
        const slideTexts: string[] = [];
        for (const slidePath of slideFiles.slice(0, 40)) {
          const xml = await zip.files[slidePath].async('string');
          const matches = xml.match(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g) || [];
          const clean = matches
            .map((m) => m.replace(/<[^>]+>/g, '').trim())
            .filter(Boolean)
            .join(' ');
          if (clean) slideTexts.push(`[${slidePath.split('/').pop()}] ${clean}`);
        }
        return {
          valid: true,
          detected: {
            kind: 'pptx',
            ext: '.pptx',
            mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            label: 'PPTX',
          },
          extractedText: slideTexts.join('\n').slice(0, 16000),
          pageOrSlideCount: slideFiles.length,
        };
      }

      return {
        valid: false,
        extractedText: '',
        pageOrSlideCount: 0,
        corruptionReason: 'Archive is not a valid Word (.docx) or PowerPoint (.pptx) academic file.',
      };
    } catch {
      return {
        valid: false,
        extractedText: '',
        pageOrSlideCount: 0,
        corruptionReason: 'Corrupted Office OpenXML archive.',
      };
    }
  }

  // 3. Legacy OLE2 (.doc / .ppt)
  if (startsWithBytes(buffer, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])) {
    const isPpt = lowerName.endsWith('.ppt');
    const rawAscii = buffer
      .toString('latin1')
      .replace(/[^\x20-\x7E\n\r]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return {
      valid: true,
      detected: isPpt
        ? { kind: 'legacy_office', ext: '.ppt', mime: 'application/vnd.ms-powerpoint', label: 'PPT' }
        : { kind: 'legacy_office', ext: '.doc', mime: 'application/msword', label: 'DOC' },
      extractedText: rawAscii.slice(0, 12000),
      pageOrSlideCount: 1,
    };
  }

  // 4. Scanned document images (PNG / JPEG / WEBP) for OCR
  if (startsWithBytes(buffer, [0x89, 0x50, 0x4e, 0x47])) {
    return {
      valid: true,
      detected: { kind: 'image', ext: '.png', mime: 'image/png', label: 'IMAGE' },
      extractedText: 'PNG scanned document image ready for Gemini OCR.',
      pageOrSlideCount: 1,
      useMultimodalBuffer: buffer,
    };
  }
  if (startsWithBytes(buffer, [0xff, 0xd8, 0xff])) {
    return {
      valid: true,
      detected: { kind: 'image', ext: '.jpg', mime: 'image/jpeg', label: 'IMAGE' },
      extractedText: 'JPEG scanned document image ready for Gemini OCR.',
      pageOrSlideCount: 1,
      useMultimodalBuffer: buffer,
    };
  }
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return {
      valid: true,
      detected: { kind: 'image', ext: '.webp', mime: 'image/webp', label: 'IMAGE' },
      extractedText: 'WEBP scanned document image ready for Gemini OCR.',
      pageOrSlideCount: 1,
      useMultimodalBuffer: buffer,
    };
  }

  // 5. Plain text / Markdown study notes
  if (lowerName.endsWith('.txt') || lowerName.endsWith('.md')) {
    const sample = buffer.subarray(0, Math.min(buffer.length, 4096));
    const hasNull = sample.includes(0);
    if (!hasNull) {
      const text = buffer.toString('utf-8').trim();
      if (text.length < 1 || /<script[\s>]/i.test(text)) {
        return {
          valid: false,
          extractedText: '',
          pageOrSlideCount: 0,
          corruptionReason: 'Text file is either empty or contains unsafe script markup.',
        };
      }
      return {
        valid: true,
        detected: { kind: 'text', ext: '.txt', mime: 'text/plain', label: 'TXT' },
        extractedText: text.slice(0, 16000),
        pageOrSlideCount: 1,
      };
    }
  }

  return {
    valid: false,
    extractedText: '',
    pageOrSlideCount: 0,
    corruptionReason:
      'Unsupported or mismatched file signature. Only genuine PDF, PPT/PPTX, DOC/DOCX, TXT, or scanned PNG/JPG academic documents are accepted.',
  };
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'campusvault' });
  });

  app.get('/api/files/stats', (_req, res) => {
    const registry = loadRegistry();
    const records = Object.values(registry);
    const publishedCount = records.filter((r) => r.isPublished).length;
    const quarantineCount = records.filter((r) => !r.isPublished).length;
    const totalBytes = records.reduce((acc, r) => acc + (r.fileSizeBytes || 0), 0);
    res.json({
      totalFiles: records.length,
      publishedCount,
      quarantineCount,
      totalBytes,
    });
  });

  // AI-Powered Material Verification & Secure Quarantined Upload
  app.post('/api/materials/verify-upload', (req, res, next) => {
    upload.single('file')(req, res, (uploadErr: unknown) => {
      if (uploadErr) {
        if (uploadErr instanceof multer.MulterError) {
          if (uploadErr.code === 'LIMIT_FILE_SIZE') {
            res.status(413).json({ error: 'File exceeds the 20 MB maximum upload limit.' });
            return;
          }
          res.status(400).json({ error: `Upload error: ${uploadErr.message}` });
          return;
        }
        res.status(400).json({
          error: uploadErr instanceof Error ? uploadErr.message : 'Unable to parse uploaded file.',
        });
        return;
      }
      next();
    });
  }, async (req, res) => {
    const caller = await verifyBearerUser(req);
    if (!caller) {
      res.status(401).json({ error: 'Please sign in with your Google account before uploading documents.' });
      return;
    }
    if (!caller.emailVerified) {
      res.status(403).json({ error: 'A verified Google account email is required to upload documents.' });
      return;
    }

    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No academic document file was received by the server.' });
      return;
    }

    let title = String(req.body.title || '').trim();
    if (title.length < 2) {
      title = (file.originalname || 'Academic Document').slice(0, 160);
      if (title.length < 2) title = `${title} Document`;
    }
    const description = String(req.body.description || '').trim();
    const regulation = String(req.body.regulation || 'R23').trim();
    const departmentCode = String(req.body.departmentCode || '').trim();
    const year = String(req.body.year || '').trim();
    const semester = String(req.body.semester || '').trim();
    const section = String(req.body.section || '').trim();
    const subjectId = String(req.body.subjectId || '').trim();
    const subjectCode = String(req.body.subjectCode || '').trim();
    const subjectName = String(req.body.subjectName || '').trim();
    const categoryOrExamType = String(req.body.categoryOrExamType || '').trim();
    const unitOrLabSection = String(req.body.unitOrLabSection || '').trim();
    const uploadKind = req.body.uploadKind === 'questionPaper' ? 'questionPaper' : 'material';
    const userRole = await fetchVerifiedUserRole(caller);
    const autoPublishStudent = req.body.autoPublishVerifiedStudents === 'true';

    let existingHashes: Array<{ id: string; title: string; sha256: string; subjectCode: string }> = [];
    try {
      if (typeof req.body.existingCatalog === 'string' && req.body.existingCatalog.length > 0) {
        const parsed = JSON.parse(req.body.existingCatalog);
        if (Array.isArray(parsed)) {
          existingHashes = parsed.slice(0, 200);
        }
      }
    } catch {
      existingHashes = [];
    }

    if (!title || !regulation || !departmentCode || !subjectId || !subjectCode || !subjectName || !categoryOrExamType) {
      res.status(400).json({
        error: 'Missing required academic curriculum metadata (regulation, department, subject ID/code/name, category, or title).',
      });
      return;
    }

    const fileId = `cvf_${Date.now()}_${crypto.randomBytes(5).toString('hex')}`;
    const sha256 = crypto.createHash('sha256').update(file.buffer).digest('hex');
    const verifiedAt = new Date().toISOString();

    // Step 1: Deep file structure & magic-byte validation + text/content extraction
    const inspection = await inspectAndExtractFile(file.buffer, file.originalname);
    if (!inspection.valid || !inspection.detected) {
      const rawExt = path.extname(file.originalname).replace('.', '').toUpperCase();
      const safeFileType = rawExt.length >= 2 && rawExt.length <= 20 ? rawExt : 'FILE';
      res.json({
        fileId,
        fileUrl: `/api/files/${fileId}`,
        fileType: safeFileType,
        fileSizeBytes: file.size,
        sha256,
        verificationStatus: 'rejected',
        verificationExplanation:
          inspection.corruptionReason ||
          'File failed structural validation and cannot be published.',
        duplicateCheckResult: 'Not evaluated (file rejected during integrity check)',
        extractedSummary: 'No valid academic text could be extracted.',
        detectedSubjectCode: '',
        detectedSubjectName: '',
        isPublished: false,
        verifiedAt,
      });
      return;
    }

    // Step 2: Duplicate detection against both server registry and Firestore catalog hashes
    const registry = loadRegistry();
    const serverDuplicate = Object.values(registry).find(
      (rec) => rec.sha256 === sha256 && rec.verificationStatus !== 'rejected'
    );
    const catalogDuplicate = existingHashes.find(
      (item) => item.sha256 && item.sha256 === sha256
    );
    const titleDuplicate = existingHashes.find(
      (item) =>
        item.subjectCode === subjectCode &&
        item.title.trim().toLowerCase() === title.trim().toLowerCase()
    );

    let duplicateCheckResult = 'No exact or structural duplicates found.';
    let hasDuplicateConflict = false;
    if (serverDuplicate || catalogDuplicate) {
      hasDuplicateConflict = true;
      const dupTitle = serverDuplicate?.title || catalogDuplicate?.title || 'existing resource';
      duplicateCheckResult = `Exact file checksum match detected with "${dupTitle}".`;
    } else if (titleDuplicate) {
      duplicateCheckResult = `Similar title already exists in ${subjectCode}: "${titleDuplicate.title}".`;
    }

    // Step 3: Gemini API real document analysis, OCR, subject & category matching (with safe quarantine fallback)
    if (!process.env.GEMINI_API_KEY) {
      const safeFileName = `${fileId}${inspection.detected.ext}`;
      const targetPath = resolveConfinedPath(QUARANTINE_DIR, safeFileName);
      if (!targetPath) {
        res.status(400).json({ error: 'Invalid storage path.' });
        return;
      }
      fs.writeFileSync(targetPath, file.buffer);

      const fallbackStatus: 'needs_review' = 'needs_review';
      const fallbackExplanation = hasDuplicateConflict
        ? `File saved safely. ${duplicateCheckResult} Automatic AI check is unavailable; queued for reviewer/admin approval.`
        : `File structural check passed (${inspection.pageOrSlideCount} pages/slides). Automatic AI verification is unavailable, so the document is saved in the review queue.`;

      registry[fileId] = {
        fileId,
        originalName: file.originalname,
        storedExtension: inspection.detected.ext,
        mimeType: inspection.detected.mime,
        sha256,
        fileSizeBytes: file.size,
        uploaderId: caller.uid,
        title,
        regulation,
        departmentCode,
        subjectId,
        subjectCode,
        subjectName,
        verificationStatus: fallbackStatus,
        isPublished: false,
        createdAt: verifiedAt,
      };
      saveRegistry(registry);

      res.json({
        fileId,
        fileUrl: `/api/files/${fileId}`,
        fileType: inspection.detected.label,
        fileSizeBytes: file.size,
        sha256,
        verificationStatus: fallbackStatus,
        verificationExplanation: fallbackExplanation.slice(0, 590),
        duplicateCheckResult: duplicateCheckResult.slice(0, 230),
        extractedSummary: inspection.extractedText.slice(0, 490),
        detectedSubjectCode: subjectCode.slice(0, 30),
        detectedSubjectName: subjectName.slice(0, 120),
        isPublished: false,
        verifiedAt,
      });
      return;
    }

    try {
      const promptText = `You are the Academic Curriculum & Quality Verifier for Annamacharya Institute of Technology & Sciences (Autonomous), Kadapa – AITS Digital Campus (${regulation} Autonomous / JNTUA Curriculum).
Analyze the ACTUAL content of the attached document (using OCR if scanned/image-based), identify the true academic subject & subject code inside the document, and compare it strictly against the uploader's declared metadata:

Declared Metadata:
- Upload Kind: ${uploadKind === 'questionPaper' ? 'Previous Year / Model Examination Question Paper' : 'Academic Study Material'}
- Regulation: ${regulation}
- Department: ${departmentCode}
- Academic Year & Semester: ${year} / ${semester}
- Section: ${section || 'All Sections'}
- Selected Subject Code & Name: ${subjectCode} – ${subjectName} (ID: ${subjectId})
- Selected Material Category / Exam Type: ${categoryOrExamType}
- Selected Unit / Lab Subsection: ${unitOrLabSection || 'General / Not Specified'}
- Declared Document Title: "${title}"
- Declared Description: "${description || 'None provided'}"
- Extracted Page/Slide Count: ${inspection.pageOrSlideCount}
- Duplicate Check Finding: ${duplicateCheckResult}
${!inspection.useMultimodalBuffer ? `\nExtracted Document Text:\n"""\n${inspection.extractedText}\n"""` : ''}

Perform ALL of the following verification checks:
1. Extract and read the document text/pages and identify the actual subject name ("detectedSubjectName") and any subject code ("detectedSubjectCode") visible in the document.
2. Compare the document's topics against the selected subject (${subjectCode} – ${subjectName}).
3. Check whether the document actually belongs to the selected material category / examination type ("${categoryOrExamType}") and unit/lab subsection ("${unitOrLabSection || 'General'}"). For example: reject or flag if a lab manual is uploaded as a question paper, or if unrelated notes are uploaded under the wrong subject.
4. Detect empty, gibberish, corrupted, spam, promotional, offensive, or completely unrelated non-academic documents.
5. Assign strict verdict:
   - "ai_verified": Genuine educational content that clearly matches the selected subject (${subjectCode} – ${subjectName}), department, and selected material category/exam type, with no corruption or integrity issues.
   - "needs_review": Genuine educational content, but ambiguous subject/code match, partial readability, category/unit ambiguity, or potential duplicate requiring human review. Do NOT auto-approve uncertain matches.
   - "rejected": Unrelated non-academic content, completely wrong subject mismatch (e.g., Civil Engineering uploaded under Deep Learning), empty/blank/gibberish pages, corrupted text, spam, or suspicious/misleading file.

Keep explanation concise (2-3 clear sentences citing the detected subject/topics observed inside the document).`;

      const inputContent: Array<Record<string, unknown>> = [];
      if (inspection.useMultimodalBuffer) {
        if (inspection.detected.kind === 'pdf') {
          inputContent.push({
            type: 'document',
            mime_type: 'application/pdf',
            data: inspection.useMultimodalBuffer.toString('base64'),
          });
        } else {
          inputContent.push({
            type: 'image',
            mime_type: inspection.detected.mime,
            data: inspection.useMultimodalBuffer.toString('base64'),
          });
        }
      }
      inputContent.push({ type: 'text', text: promptText });

      const verificationSchema = {
        type: 'text' as const,
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              enum: ['ai_verified', 'needs_review', 'rejected'],
            },
            detectedSubjectCode: { type: 'string' },
            detectedSubjectName: { type: 'string' },
            isAcademicContent: { type: 'boolean' },
            matchesDepartmentAndSubject: { type: 'boolean' },
            matchesTitleAndCategory: { type: 'boolean' },
            isCorruptedOrEmpty: { type: 'boolean' },
            isSuspiciousOrMisleading: { type: 'boolean' },
            explanation: { type: 'string' },
            extractedSummary: { type: 'string' },
          },
          required: [
            'status',
            'detectedSubjectCode',
            'detectedSubjectName',
            'isAcademicContent',
            'matchesDepartmentAndSubject',
            'matchesTitleAndCategory',
            'isCorruptedOrEmpty',
            'isSuspiciousOrMisleading',
            'explanation',
            'extractedSummary',
          ],
        },
      };

      const callModelWithTimeout = async (modelId: string, timeoutMs: number) => {
        let timer: NodeJS.Timeout | null = null;
        try {
          return await Promise.race([
            ai.interactions.create({
              model: modelId,
              input: inputContent as never,
              system_instruction:
                'You are a strict autonomous engineering college curriculum auditor for Annamacharya Institute of Technology & Sciences (Autonomous), Kadapa. Never publish uncertain, unrelated, mismatched, empty, or corrupted documents. Always extract the actual subject and compare it with the selected subject code and material category.',
              store: false,
              response_format: verificationSchema,
            }),
            new Promise<never>((_, reject) => {
              timer = setTimeout(() => reject(new Error(`Verification timed out on ${modelId}`)), timeoutMs);
            }),
          ]);
        } finally {
          if (timer) clearTimeout(timer);
        }
      };

      let interaction;
      try {
        interaction = await callModelWithTimeout('gemini-4-hydrogen', 10000);
      } catch (primaryErr) {
        console.warn(
          'Primary verification model unavailable, falling back to gemini-3.5-flash-lite:',
          primaryErr instanceof Error ? primaryErr.message : primaryErr
        );
        interaction = await callModelWithTimeout('gemini-3.5-flash-lite', 22000);
      }

      const rawJson = (interaction.output_text || '{}')
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/```$/i, '')
        .trim();
      const parsed = JSON.parse(rawJson || '{}') as {
        status: 'ai_verified' | 'needs_review' | 'rejected';
        detectedSubjectCode: string;
        detectedSubjectName: string;
        isAcademicContent: boolean;
        matchesDepartmentAndSubject: boolean;
        matchesTitleAndCategory: boolean;
        isCorruptedOrEmpty: boolean;
        isSuspiciousOrMisleading: boolean;
        explanation: string;
        extractedSummary: string;
      };

      let finalStatus: 'ai_verified' | 'needs_review' | 'rejected' = parsed.status || 'needs_review';
      const detectedLabel = [parsed.detectedSubjectCode, parsed.detectedSubjectName]
        .filter(Boolean)
        .join(' – ');
      let explanation = parsed.explanation || 'AI verification completed.';
      if (detectedLabel && !explanation.toLowerCase().includes(detectedLabel.toLowerCase())) {
        explanation = `Detected content: ${detectedLabel}. ${explanation}`;
      }

      if (parsed.isCorruptedOrEmpty || parsed.isSuspiciousOrMisleading || !parsed.isAcademicContent) {
        finalStatus = 'rejected';
      } else if (!parsed.matchesDepartmentAndSubject || !parsed.matchesTitleAndCategory) {
        if (finalStatus === 'ai_verified') {
          finalStatus = 'needs_review';
          explanation = `${explanation} Held for human review because subject or category alignment is uncertain.`;
        }
      } else if (hasDuplicateConflict && finalStatus === 'ai_verified') {
        finalStatus = 'needs_review';
        explanation = `${explanation} Flagged for human review due to checksum duplicate match.`;
      }

      // Uncertain or rejected documents are NEVER published automatically
      const canAutoPublish =
        finalStatus === 'ai_verified' &&
        (userRole === 'admin' ||
          userRole === 'reviewer' ||
          userRole === 'teacher' ||
          (userRole === 'student' && autoPublishStudent));

      const safeFileName = `${fileId}${inspection.detected.ext}`;
      const targetDir = canAutoPublish ? PUBLISHED_DIR : QUARANTINE_DIR;
      const targetPath = resolveConfinedPath(targetDir, safeFileName);
      if (!targetPath) {
        res.status(400).json({ error: 'Invalid storage path.' });
        return;
      }
      fs.writeFileSync(targetPath, file.buffer);

      registry[fileId] = {
        fileId,
        originalName: file.originalname,
        storedExtension: inspection.detected.ext,
        mimeType: inspection.detected.mime,
        sha256,
        fileSizeBytes: file.size,
        uploaderId: caller.uid,
        title,
        regulation,
        departmentCode,
        subjectId,
        subjectCode,
        subjectName,
        verificationStatus: finalStatus,
        isPublished: canAutoPublish,
        createdAt: verifiedAt,
      };
      saveRegistry(registry);

      res.json({
        fileId,
        fileUrl: `/api/files/${fileId}`,
        fileType: inspection.detected.label,
        fileSizeBytes: file.size,
        sha256,
        verificationStatus: finalStatus,
        verificationExplanation: explanation.slice(0, 590),
        duplicateCheckResult: duplicateCheckResult.slice(0, 230),
        extractedSummary: (parsed.extractedSummary || '').slice(0, 490),
        detectedSubjectCode: (parsed.detectedSubjectCode || '').slice(0, 30),
        detectedSubjectName: (parsed.detectedSubjectName || '').slice(0, 120),
        isPublished: canAutoPublish,
        verifiedAt,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gemini AI verification unavailable.';
      console.error('AI verification fallback to review queue:', err);

      const safeFileName = `${fileId}${inspection.detected.ext}`;
      const targetPath = resolveConfinedPath(QUARANTINE_DIR, safeFileName);
      if (!targetPath) {
        res.status(400).json({ error: 'Invalid storage path.' });
        return;
      }
      fs.writeFileSync(targetPath, file.buffer);

      const fallbackStatus: 'needs_review' = 'needs_review';
      const fallbackExplanation =
        `File saved to storage (${inspection.pageOrSlideCount} pages/slides). Held for human review because automated AI verification encountered an issue: ${msg}`.slice(
          0,
          590
        );

      registry[fileId] = {
        fileId,
        originalName: file.originalname,
        storedExtension: inspection.detected.ext,
        mimeType: inspection.detected.mime,
        sha256,
        fileSizeBytes: file.size,
        uploaderId: caller.uid,
        title,
        regulation,
        departmentCode,
        subjectId,
        subjectCode,
        subjectName,
        verificationStatus: fallbackStatus,
        isPublished: false,
        createdAt: verifiedAt,
      };
      saveRegistry(registry);

      res.json({
        fileId,
        fileUrl: `/api/files/${fileId}`,
        fileType: inspection.detected.label,
        fileSizeBytes: file.size,
        sha256,
        verificationStatus: fallbackStatus,
        verificationExplanation: fallbackExplanation,
        duplicateCheckResult: duplicateCheckResult.slice(0, 230),
        extractedSummary: inspection.extractedText.slice(0, 490),
        detectedSubjectCode: '',
        detectedSubjectName: '',
        isPublished: false,
        verifiedAt,
      });
    }
  });

  // Sync quarantine/published state when Admin approves or rejects an item
  app.post('/api/files/:fileId/publish-state', async (req, res) => {
    const caller = await verifyBearerUser(req);
    if (!caller || !caller.emailVerified) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const { fileId } = req.params;
    if (!isSafeId(fileId)) {
      res.status(400).json({ error: 'Invalid file ID.' });
      return;
    }

    const registry = loadRegistry();
    const record = registry[fileId];
    if (!record) {
      res.json({ ok: true, note: 'External file record.' });
      return;
    }

    const callerRole = await fetchVerifiedUserRole(caller);
    const isReviewerOrAdminUser = callerRole === 'admin' || callerRole === 'reviewer';
    if (!isReviewerOrAdminUser && record.uploaderId !== caller.uid) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const nextPublished = Boolean(req.body.isPublished) && isReviewerOrAdminUser;
    const fileName = `${fileId}${record.storedExtension}`;
    const qPath = resolveConfinedPath(QUARANTINE_DIR, fileName);
    const pPath = resolveConfinedPath(PUBLISHED_DIR, fileName);

    if (qPath && pPath) {
      if (nextPublished && fs.existsSync(qPath)) {
        fs.renameSync(qPath, pPath);
      } else if (!nextPublished && fs.existsSync(pPath)) {
        fs.renameSync(pPath, qPath);
      }
    }

    record.isPublished = nextPublished;
    if (req.body.verificationStatus) {
      record.verificationStatus = req.body.verificationStatus;
    }
    saveRegistry(registry);
    res.json({ ok: true, isPublished: record.isPublished });
  });

  // Secure file download & preview route (quarantined files are never public)
  app.get('/api/files/:fileId', async (req, res) => {
    const { fileId } = req.params;
    if (!isSafeId(fileId)) {
      res.status(400).json({ error: 'Invalid file identifier.' });
      return;
    }

    const registry = loadRegistry();
    const record = registry[fileId];
    if (!record) {
      res.status(404).json({ error: 'Document not found in storage.' });
      return;
    }

    const fileName = `${fileId}${record.storedExtension}`;
    if (record.isPublished) {
      const pubPath = resolveConfinedPath(PUBLISHED_DIR, fileName);
      if (!pubPath || !fs.existsSync(pubPath)) {
        res.status(404).json({ error: 'Published document file missing.' });
        return;
      }
      const downloadMode = req.query.download === '1' ? 'attachment' : 'inline';
      res.setHeader('Content-Type', record.mimeType);
      res.setHeader(
        'Content-Disposition',
        `${downloadMode}; filename="${record.originalName.replace(/[^a-zA-Z0-9._\- ]/g, '_')}"`
      );
      res.sendFile(pubPath);
      return;
    }

    // Unpublished or rejected files are strictly private to uploader and Admin
    const caller = await verifyBearerUser(req);
    if (!caller || !caller.emailVerified) {
      res.status(403).json({
        error: 'Access denied: this document has not passed verification and remains quarantined.',
      });
      return;
    }

    const isUploader = caller.uid === record.uploaderId;
    const callerRole = await fetchVerifiedUserRole(caller);
    const isReviewerOrAdminUser = callerRole === 'admin' || callerRole === 'reviewer';
    if (!isUploader && !isReviewerOrAdminUser) {
      res.status(403).json({
        error: 'Access denied: quarantined documents cannot be accessed by unauthorized users.',
      });
      return;
    }

    const qPath = resolveConfinedPath(QUARANTINE_DIR, fileName);
    if (!qPath || !fs.existsSync(qPath)) {
      res.status(404).json({ error: 'Quarantined file not available.' });
      return;
    }
    res.setHeader('Content-Type', record.mimeType);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${record.originalName.replace(/[^a-zA-Z0-9._\- ]/g, '_')}"`
    );
    res.sendFile(qPath);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CampusVault server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CampusVault server:', err);
  process.exit(1);
});
