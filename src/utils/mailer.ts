import { config } from '../config';
import type { Book } from '../model/Book';
import { button, detailsTable, esc, layout, paragraph } from './emailTemplate';

const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';

interface BrevoContact {
  email: string;
  name?: string;
}

interface SendEmailParams {
  to: BrevoContact[];
  subject: string;
  htmlContent: string;
  textContent?: string;
  replyTo?: BrevoContact;
  attachment?: { name: string; content: string }[]; // content: base64
}

// Brevo transactional email API руу мэйл илгээх суурь функц
async function sendEmail({ to, subject, htmlContent, textContent, replyTo, attachment }: SendEmailParams): Promise<boolean> {
  if (!config.BREVO_API_KEY || !config.MAIL_FROM_EMAIL) {
    console.warn('[mailer] BREVO_API_KEY эсвэл MAIL_FROM_EMAIL тохируулаагүй — мэйл илгээгдсэнгүй');
    return false;
  }

  try {
    const res = await fetch(BREVO_ENDPOINT, {
      method: 'POST',
      headers: {
        'api-key': config.BREVO_API_KEY,
        'Content-Type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { email: config.MAIL_FROM_EMAIL, name: config.MAIL_FROM_NAME },
        to,
        subject,
        htmlContent,
        ...(textContent ? { textContent } : {}),
        ...(replyTo ? { replyTo } : {}),
        ...(attachment ? { attachment } : {}),
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      console.error(`[mailer] Brevo алдаа ${res.status}: ${body}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[mailer] Мэйл илгээхэд алдаа гарлаа:', err);
    return false;
  }
}

// Захиалга баталгаажсан үед захиалагч руу илгээх мэйл (швед хэлээр)
export async function sendBookingConfirmation(booking: Book): Promise<boolean> {
  if (!booking.email) return false;

  const html = layout({
    badge: '✓ Bekräftad bokning / Booking confirmed',
    title: `Hej ${booking.name}, / Hi ${booking.name},`,
    body:
      paragraph(`Din bokning är nu <strong>bekräftad</strong>. Tack för att du valde ${esc(config.MAIL_FROM_NAME)}! Nedan ser du detaljerna för din resa.`) +
      paragraph(`Your booking is now <strong>confirmed</strong>. Thank you for choosing ${esc(config.MAIL_FROM_NAME)}! Below are the details of your trip.`, true) +
      detailsTable([
        ['Från / From', booking.from],
        ['Till / To', booking.to],
        ['Tid / Time', booking.when],
        ['Passagerare / Passengers', booking.passengerCount],
        ['Fordon / Vehicle', booking.carSize],
        ['Pris / Price', booking.price > 0 ? `${booking.price} SEK` : ''],
      ]) +
      `<div style="height:18px;"></div>` +
      paragraph("Har du frågor? Svara på detta mejl så hjälper vi dig.<br>Have questions? Just reply to this email and we'll help you.", true),
  });

  const text =
    `Hej ${booking.name}, / Hi ${booking.name},\n\n` +
    `Din bokning är nu bekräftad. Tack för att du valde ${config.MAIL_FROM_NAME}!\n` +
    `Your booking is now confirmed. Thank you for choosing ${config.MAIL_FROM_NAME}!\n\n` +
    `Från / From: ${booking.from}\n` +
    `Till / To: ${booking.to}\n` +
    `Tid / Time: ${booking.when}\n` +
    `Passagerare / Passengers: ${booking.passengerCount}\n` +
    (booking.carSize ? `Fordon / Vehicle: ${booking.carSize}\n` : '') +
    (booking.price > 0 ? `Pris / Price: ${booking.price} SEK\n` : '') +
    `\nHar du frågor? Svara på detta mejl. / Have questions? Just reply to this email.`;

  return sendEmail({
    to: [{ email: booking.email, name: booking.name }],
    subject: 'Din bokning är bekräftad / Your booking is confirmed',
    htmlContent: html,
    textContent: text,
  });
}

// Шинэ захиалга үүсэх үед admin (NOTIFY_EMAIL) руу илгээх мэдэгдэл
export async function sendNewBookingNotification(booking: Book): Promise<boolean> {
  if (!config.NOTIFY_EMAIL) {
    console.warn('[mailer] NOTIFY_EMAIL тохируулаагүй — admin мэдэгдэл илгээгдсэнгүй');
    return false;
  }

  const html = layout({
    badge: '🔔 Ny bokning / New booking',
    title: `${booking.from} → ${booking.to}`,
    body:
      paragraph('En ny bokning har kommit in. / A new booking has arrived.') +
      detailsTable([
        ['Namn / Name', booking.name],
        ['Telefon / Phone', booking.phone],
        ['E-post / Email', booking.email],
        ['Från / From', booking.from],
        ['Till / To', booking.to],
        ['Tid / Time', booking.when],
        ['Passagerare / Passengers', booking.passengerCount],
        ['Fordon / Vehicle', booking.carSize],
        ['Husdjur / Pet', booking.havePet ? 'Ja / Yes' : ''],
        ['Barnstol / Child seat', booking.childSeat ? 'Ja / Yes' : ''],
        ['Pris / Price', booking.price > 0 ? `${booking.price} SEK` : ''],
        ['Anteckning / Notes', booking.notes],
      ]) +
      `<div style="height:18px;"></div>` +
      paragraph('Logga in i adminpanelen för att bekräfta bokningen.<br>Log in to the admin panel to confirm the booking.', true) +
      button('Öppna adminpanelen / Open admin', 'https://nordicuppsalataxi.se/admin'),
  });

  const text =
    `Ny bokning / New booking\n\n` +
    `Namn / Name: ${booking.name}\n` +
    `Telefon / Phone: ${booking.phone}\n` +
    (booking.email ? `E-post / Email: ${booking.email}\n` : '') +
    `Från / From: ${booking.from}\n` +
    `Till / To: ${booking.to}\n` +
    `Tid / Time: ${booking.when}\n` +
    `Passagerare / Passengers: ${booking.passengerCount}\n` +
    (booking.carSize ? `Fordon / Vehicle: ${booking.carSize}\n` : '') +
    (booking.price > 0 ? `Pris / Price: ${booking.price} SEK\n` : '') +
    (booking.notes ? `Anteckning / Notes: ${booking.notes}\n` : '');

  return sendEmail({
    to: [{ email: config.NOTIFY_EMAIL }],
    subject: `Ny bokning: ${booking.name} (${booking.from} → ${booking.to})`,
    htmlContent: html,
    textContent: text,
  });
}


export interface DriverApplication {
  role: 'akare' | 'forare';
  name: string;
  email: string;
  phone: string;
  city: string;
  experience: string;
  hours: string;
  startDate: string;
  message: string;
  company: string;
  orgNumber: string;
  permit: boolean;
  vehicleCount: string;
  vehicle: string;
  fuel: string;
  license: boolean;
  regionCert: boolean;
  cpr: boolean;
}

// "Bli en del av oss" ansökan (åkare eller förare) → admin (NOTIFY_EMAIL)
export async function sendDriverApplication(a: DriverApplication, cv?: { name: string; content: string }): Promise<boolean> {
  if (!config.NOTIFY_EMAIL) {
    console.warn('[mailer] NOTIFY_EMAIL тохируулаагүй — өргөдөл илгээгдсэнгүй');
    return false;
  }

  const isOwner = a.role === 'akare';
  const kind = isOwner ? 'Ny åkaransökan / New taxi owner application' : 'Ny föraransökan / New driver application';
  const yesNo = (v: boolean) => (v ? 'Ja / Yes' : 'Nej / No');
  const roleLines: [string, string][] = isOwner
    ? [
        ['Företagsnamn / Company', a.company],
        ['Organisationsnummer / Company reg. no.', a.orgNumber],
        ['Taxitrafiktillstånd / Taxi traffic licence', yesNo(a.permit)],
        ['Antal fordon / Number of vehicles', a.vehicleCount],
        ['Bilmodell och årsmodell / Car model and year', a.vehicle],
        ['Drivmedel / Fuel', a.fuel],
      ]
    : [
        ['Taxiförarlegitimation / Taxi driver licence', yesNo(a.license)],
        ['Regionens förarcertifiering / Regional driver certification', yesNo(a.regionCert)],
        ['HLR-utbildning / CPR training', yesNo(a.cpr)],
        ['CV', cv ? `Bifogat / Attached: ${cv.name}` : 'Inte bifogat / Not attached'],
      ];

  const lines: [string, string][] = [
    ['Namn / Name', a.name],
    ['E-post / Email', a.email],
    ['Telefon / Phone', a.phone],
    ['Bostadsort / Home town', a.city],
    ...roleLines,
    ['Erfarenhet inom taxi / Taxi experience', a.experience],
    ['Önskade arbetstider / Preferred hours', a.hours],
    ['Möjligt startdatum / Possible start date', a.startDate],
    ['Meddelande / Message', a.message],
  ];
  const filled = lines.filter(([, value]) => value);

  return sendEmail({
    to: [{ email: config.NOTIFY_EMAIL }],
    replyTo: { email: a.email, name: a.name }, // "Reply" goes straight to the applicant
    subject: `${kind}: ${a.name}`,
    ...(cv ? { attachment: [cv] } : {}),
    htmlContent: layout({
      badge: `🚕 ${kind}`,
      title: a.name,
      body:
        paragraph('En ny intresseanmälan har kommit in via hemsidan. / A new application has arrived from the website.') +
        detailsTable(lines) +
        `<div style="height:18px;"></div>` +
        button('✉ Svara / Reply', `mailto:${encodeURIComponent(a.email).replace('%40', '@')}`) +
        button('📞 Ring / Call', `tel:${a.phone.replace(/[^\d+]/g, '')}`, true),
    }),
    textContent: filled.map(([label, value]) => `${label}: ${value}`).join('\n'),
  });
}

// Auto-reply to the applicant. Contains nothing they typed, so the public form
// cannot be used to send someone else a custom message.
export async function sendApplicationReceived(email: string): Promise<boolean> {
  const sv = 'Tack för din ansökan! Vi har tagit emot den och hör av oss så snart vi kan.';
  const en = 'Thank you for your application! We have received it and will be in touch as soon as we can.';
  const contact = 'Frågor? / Questions? 018 800 50 50 · bokning@nordicuppsalataxi.se';
  const html = layout({
    badge: '✓ Ansökan mottagen / Application received',
    title: 'Tack för din ansökan! / Thank you for your application!',
    body:
      paragraph(sv) +
      paragraph(en, true) +
      button('Läs mer / Read more', 'https://nordicuppsalataxi.se/bli-akare'),
  });

  return sendEmail({
    to: [{ email }],
    subject: 'Vi har tagit emot din ansökan / We received your application',
    htmlContent: html,
    textContent: `${sv}\n\n${en}\n\n${contact}\n${config.MAIL_FROM_NAME}`,
  });
}
