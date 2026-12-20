import type { PaymentRecord } from '../shared/types';

// In-memory JWT token storage (never persisted in localStorage/sessionStorage)
let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('X-Requested-With', 'FixMate');
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data?.error || `Request failed (${res.status})`, res.status);
  }
  return data as T;
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read selected file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadImageFile(file: File): Promise<string> {
  const allowed = ['image/png', 'image/jpeg', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('Please upload a PNG, JPG, or WebP image.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image must be smaller than 5 MB.');
  }
  const dataUrl = await fileToDataUrl(file);
  const res = await apiFetch<{ url: string }>('/api/upload', {
    method: 'POST',
    body: JSON.stringify({ dataUrl }),
  });
  return res.url;
}

export function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatMonthDay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates and downloads a crisp self-contained FixMate Invoice HTML/Print document
 * without using window.open (iframe-safe).
 */
export function downloadPaymentInvoice(payment: PaymentRecord): void {
  const paidDate = formatShortDate(payment.paidAt);
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>FixMate Invoice ${escapeHtml(payment.ticketCode || payment._id)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; margin: 0; padding: 40px; background: #f8f9f7; }
  .sheet { max-width: 680px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden; }
  .head { background: #0d5c54; color: #ffffff; padding: 28px 32px; display: flex; justify-content: space-between; align-items: center; }
  .brand { font-size: 22px; font-weight: 800; letter-spacing: -0.02em; }
  .badge { background: rgba(255,255,255,0.16); padding: 6px 12px; border-radius: 6px; font-size: 12px; font-weight: 600; }
  .body { padding: 32px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 28px; font-size: 14px; }
  .label { color: #64748b; font-size: 12px; margin-bottom: 4px; }
  .val { font-weight: 600; color: #0f172a; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; }
  th { text-align: left; font-size: 12px; color: #64748b; border-bottom: 1px solid #e2e8f0; padding: 10px 0; }
  td { padding: 14px 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
  .right { text-align: right; font-family: ui-monospace, monospace; }
  .total-row td { font-weight: 800; font-size: 16px; border-bottom: none; padding-top: 18px; }
  .foot { padding: 20px 32px; background: #f8fafc; font-size: 12px; color: #64748b; display: flex; justify-content: space-between; }
</style>
</head>
<body>
  <div class="sheet">
    <div class="head">
      <div>
        <div class="brand">FixMate</div>
        <div style="font-size:12px;opacity:.85;margin-top:4px;">Smart Device &amp; Home Appliance Repair Receipt</div>
      </div>
      <div class="badge">PAID &middot; ${escapeHtml(payment.ticketCode || payment._id)}</div>
    </div>
    <div class="body">
      <div class="grid">
        <div>
          <div class="label">Billed To</div>
          <div class="val">${escapeHtml(payment.customerName)}</div>
          <div style="color:#475569;margin-top:2px;">${escapeHtml(payment.customerEmail)}</div>
        </div>
        <div>
          <div class="label">Service Technician</div>
          <div class="val">${escapeHtml(payment.technicianName)}</div>
          <div style="color:#475569;margin-top:2px;">${escapeHtml(payment.technicianEmail)}</div>
        </div>
        <div>
          <div class="label">Transaction ID</div>
          <div class="val" style="font-family:ui-monospace,monospace;">${escapeHtml(payment.transactionId)}</div>
        </div>
        <div>
          <div class="label">Payment Date</div>
          <div class="val">${escapeHtml(paidDate)}</div>
        </div>
      </div>
      <table>
        <thead>
          <tr><th>Description</th><th class="right">Amount (USD)</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>${escapeHtml(payment.serviceTitle)}</td>
            <td class="right">${formatCurrency(payment.amount)}</td>
          </tr>
          <tr class="total-row">
            <td>Total Paid</td>
            <td class="right">${formatCurrency(payment.amount)}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="foot">
      <span>Pay-after-service guarantee verified via Stripe</span>
      <span>FixMate Support &middot; support@fixmate.com</span>
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `FixMate-Invoice-${(payment.ticketCode || payment._id).replace(/[^a-zA-Z0-9-]/g, '')}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
