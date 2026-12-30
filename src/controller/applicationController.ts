import { Request, Response, NextFunction } from 'express';
import { sendApplicationReceived, sendDriverApplication } from '../utils/mailer';

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// POST /api/applications  (public)
export const createApplication = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Hidden form field that people never see; only bots fill it in
    if (req.body?.faxNumber) {
      res.status(201).json({ success: true });
      return;
    }

    const application = {
      name: text(req.body?.name, 80),
      email: text(req.body?.email, 120),
      phone: text(req.body?.phone, 20),
      company: text(req.body?.company, 120),
      vehicle: text(req.body?.vehicle, 120),
      message: text(req.body?.message, 2000),
    };

    if (!application.name || !application.phone || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(application.email)) {
      res.status(400).json({ success: false, message: 'name, email, phone required' });
      return;
    }

    // Applications are only emailed, not stored — so report failure if the mail does not go out
    const sent = await sendDriverApplication(application);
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
