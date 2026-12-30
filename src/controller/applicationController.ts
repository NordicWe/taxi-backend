import { Request, Response, NextFunction } from 'express';
import { sendApplicationReceived, sendDriverApplication } from '../utils/mailer';

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// Keep in sync with the limit in DriverPage.tsx. Vercel rejects request bodies over 4.5 MB.
const MAX_CV_BYTES = 3 * 1024 * 1024;

// The first bytes must match the extension, so a renamed file is not forwarded to the inbox
const CV_SIGNATURES: Record<string, number[]> = {
  pdf: [0x25, 0x50, 0x44, 0x46],
  doc: [0xd0, 0xcf, 0x11, 0xe0],
  docx: [0x50, 0x4b, 0x03, 0x04],
};

// Returns null when the file is not an acceptable CV
function parseCv(cv: unknown): { name: string; content: string } | null {
  const { name, content } = (cv ?? {}) as { name?: unknown; content?: unknown };
  if (typeof name !== 'string' || typeof content !== 'string') return null;

  const extension = name.split('.').pop()?.toLowerCase() ?? '';
  const signature = Object.prototype.hasOwnProperty.call(CV_SIGNATURES, extension) ? CV_SIGNATURES[extension] : undefined;
  if (!signature || content.length > Math.ceil(MAX_CV_BYTES / 3) * 4) return null;

  const bytes = Buffer.from(content, 'base64');
  if (bytes.length > MAX_CV_BYTES || !signature.every((byte, i) => bytes[i] === byte)) return null;

  const base = name.slice(0, -(extension.length + 1)).replace(/[^\p{L}\p{N} ._-]/gu, '').slice(0, 60);
  return { name: `${base || 'cv'}.${extension}`, content: bytes.toString('base64') };
}

// POST /api/applications  (public)
export const createApplication = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Hidden form field that people never see; only bots fill it in
    if (req.body?.faxNumber) {
      res.status(201).json({ success: true });
      return;
    }

    const role = req.body?.role === 'forare' ? ('forare' as const) : ('akare' as const);

    const application = {
      role,
      name: text(req.body?.name, 80),
      email: text(req.body?.email, 120),
      phone: text(req.body?.phone, 20),
      city: text(req.body?.city, 80),
      experience: text(req.body?.experience, 200),
      hours: text(req.body?.hours, 200),
      startDate: text(req.body?.startDate, 10),
      message: text(req.body?.message, 2000),
      // åkare
      company: text(req.body?.company, 120),
      orgNumber: text(req.body?.orgNumber, 20),
      permit: req.body?.permit === true,
      vehicleCount: text(req.body?.vehicleCount, 5),
      vehicle: text(req.body?.vehicle, 120),
      fuel: text(req.body?.fuel, 40),
      // förare
      license: req.body?.license === true,
      regionCert: req.body?.regionCert === true,
      cpr: req.body?.cpr === true,
    };

    if (!application.name || !application.phone || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(application.email)) {
      res.status(400).json({ success: false, message: 'name, email, phone required' });
      return;
    }

    let cv: { name: string; content: string } | undefined;
    if (role === 'forare' && req.body?.cv) {
      const parsed = parseCv(req.body.cv);
      if (!parsed) {
        res.status(400).json({ success: false, message: 'CV must be a PDF or Word file, at most 3 MB' });
        return;
      }
      cv = parsed;
    }

    // Applications are only emailed, not stored — so report failure if the mail does not go out
    const sent = await sendDriverApplication(application, cv);
    if (!sent) {
      res.status(502).json({ success: false, message: 'Could not send the application' });
      return;
    }

    // The application has arrived even if this auto-reply fails
    const confirmationSent = await sendApplicationReceived(application.email);

    res.status(201).json({ success: true, confirmationSent });
  } catch (err) {
    next(err);
  }
};
