// Shared look for every email. Tables and inline styles, because email apps ignore most CSS.

const SITE_URL = 'https://nordicuppsalataxi.se';
const LOGO_URL = `${SITE_URL}/email-logo.png`; // file: taxiFront/public/email-logo.png
const PHONE = '018 800 50 50';
const EMAIL = 'bokning@nordicuppsalataxi.se';
const FONT = 'Arial,Helvetica,sans-serif';

export const esc = (v: unknown) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

// Label / value list. Empty values are left out.
export function detailsTable(rows: [string, unknown][]): string {
  const filled = rows.filter(([, value]) => value !== undefined && value !== null && value !== '');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;border-radius:12px;border-collapse:separate;">
    ${filled
      .map(
        ([label, value], i) => `<tr>
      <td style="padding:12px 16px;${i < filled.length - 1 ? 'border-bottom:1px solid #f3f4f6;' : ''}">
        <div style="font-family:${FONT};font-size:11px;font-weight:bold;letter-spacing:0.6px;text-transform:uppercase;color:#9ca3af;">${esc(label)}</div>
        <div style="font-family:${FONT};font-size:15px;font-weight:bold;color:#111827;line-height:1.5;padding-top:2px;word-break:break-word;white-space:pre-line;">${esc(value)}</div>
      </td>
    </tr>`,
      )
      .join('')}
  </table>`;
}

export function button(label: string, href: string, dark = false): string {
  return `<a href="${esc(href)}" style="display:inline-block;margin:0 8px 8px 0;padding:12px 22px;border-radius:999px;background:${dark ? '#111827' : '#efbf04'};color:${dark ? '#ffffff' : '#111827'};font-family:${FONT};font-size:14px;font-weight:bold;text-decoration:none;">${esc(label)}</a>`;
}

export function paragraph(html: string, muted = false): string {
  return `<p style="margin:0 0 14px;font-family:${FONT};font-size:${muted ? 13 : 15}px;line-height:1.6;color:${muted ? '#6b7280' : '#374151'};">${html}</p>`;
}

interface LayoutParams {
  title: string;
  badge: string;
  body: string; // trusted HTML: escape user values before passing them in
}

export function layout({ title, badge, body }: LayoutParams): string {
  return `<!DOCTYPE html>
<html lang="sv">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background:#f3f4f6;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;">
    <tr>
      <td align="center" style="padding:24px 12px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden;">
          <tr>
            <td align="center" bgcolor="#efbf04" style="background:#efbf04;padding:24px 24px 20px;border-bottom:6px solid #111827;">
              <a href="${SITE_URL}" style="text-decoration:none;">
                <img src="${LOGO_URL}" width="200" alt="Nordic Uppsala Taxi" style="display:block;border:0;width:200px;max-width:100%;height:auto;font-family:${FONT};font-size:22px;font-weight:bold;color:#111827;">
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 28px 20px;">
              <div style="display:inline-block;background:#fef3c7;color:#92400e;font-family:${FONT};font-size:12px;font-weight:bold;padding:6px 14px;border-radius:999px;">${esc(badge)}</div>
              <h1 style="margin:14px 0 18px;font-family:${FONT};font-size:22px;line-height:1.35;color:#111827;">${esc(title)}</h1>
              ${body}
            </td>
          </tr>
          <tr>
            <td align="center" bgcolor="#111827" style="background:#111827;padding:22px 24px;font-family:${FONT};font-size:12px;line-height:1.9;color:#d1d5db;">
              <div style="font-size:14px;font-weight:bold;color:#efbf04;">Nordic Uppsala Taxi</div>
              <div>Strandbodkilen 1, 753 24 Uppsala</div>
              <div>
                <a href="tel:${PHONE.replace(/\s/g, '')}" style="color:#ffffff;text-decoration:none;">${PHONE}</a> &middot;
                <a href="mailto:${EMAIL}" style="color:#ffffff;text-decoration:none;">${EMAIL}</a>
              </div>
              <div><a href="${SITE_URL}" style="color:#efbf04;text-decoration:none;">nordicuppsalataxi.se</a></div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
