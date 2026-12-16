const B = (import.meta.env.VITE_API_URL || (import.meta.env.PROD ? 'https://chiamara-be.vercel.app' : '')).replace(/\/$/, '');
export const adminTok = () => sessionStorage.getItem('adm') || '';
export async function api(p, { method = 'GET', body, admin = false, form = false } = {}) {
  const h = {};
  if (admin) h['x-admin-token'] = adminTok();
  const gp = sessionStorage.getItem('gp'); if (gp) h['x-gallery-pass'] = gp;
  if (body && !form) h['Content-Type'] = 'application/json';
  const r = await fetch(B + '/api' + p, { method, headers: h, body: form ? body : body && JSON.stringify(body) });
  if (!r.ok) { const e = new Error((await r.json().catch(() => ({}))).error || r.statusText); e.status = r.status; throw e; }
  return r.json();
}
