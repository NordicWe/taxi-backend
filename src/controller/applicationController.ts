import { Request, Response, NextFunction } from 'express';
import { sendDriverApplication } from '../utils/mailer';

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// POST /api/applications  (public)
export const createApplication = async (req: Request, res: Response, next: NextFunction) => {
  try {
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

    res.status(201).json({ success: true });
  } catch (err) {
    next(err);
  }
};
