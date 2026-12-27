const BASE = import.meta.env.VITE_API_URL || '/api';
export const auth = {
  get: () => localStorage.getItem('iub-token'),
  set: (t) => localStorage.setItem('iub-token', t),
  clear: () => localStorage.removeItem('iub-token')
};

// Reader (blog visitor) session, separate from the admin session above.
export const uauth = {
  get: () => localStorage.getItem('iub-user-token'),
  set: (t) => localStorage.setItem('iub-user-token', t),
  clear: () => localStorage.removeItem('iub-user-token')
};

async function req(path, { method = 'GET', body, admin, user } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (admin && auth.get()) headers.Authorization = `Bearer ${auth.get()}`;
  if (user && uauth.get()) headers.Authorization = `Bearer ${uauth.get()}`;
  const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && admin) auth.clear();
  if (res.status === 401 && user) { uauth.clear(); window.dispatchEvent(new Event('iub-logout')); }
  if (!res.ok) { const e = new Error(data.error || 'Something went wrong'); e.status = res.status; e.code = data.code; throw e; }
  return data;
}
// Uploaded images are stored as /api/images/<id>. If the API lives on another host, point them there.
export const imgSrc = (u) => {
  if (!u) return '';
  if (u.startsWith('/api/') && import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '') + u;
  return u;
};

// Shrinks big photos in the browser before upload (keeps the database light). GIFs are sent untouched.
async function shrink(file) {
  if (file.type === 'image/gif' || !/^image\//.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file);
    const max = 1600, k = Math.min(1, max / bmp.width);
    if (k === 1 && file.size < 1.5 * 1024 * 1024) return file;
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
    return blob || file;
  } catch { return file; }
}

export const api = {
  articles: (p = {}) => req('/articles?' + new URLSearchParams(p)),
  article: (slug) => req(`/articles/${slug}`),
  categories: () => req('/categories'),
  comments: (slug) => req(`/articles/${slug}/comments`),
  addComment: (slug, b) => req(`/articles/${slug}/comments`, { method: 'POST', body: b, user: true }),
  signup: (b) => req('/users/signup', { method: 'POST', body: b }),
  forgotPassword: (email) => req('/users/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: (token, password) => req('/users/reset-password', { method: 'POST', body: { token, password } }),
  userLogin: (b) => req('/users/login', { method: 'POST', body: b }),
  me: () => req('/users/me', { user: true }),
  feedback: (b) => req('/feedback', { method: 'POST', body: b, user: true }),
  contact: (b) => req('/contact', { method: 'POST', body: b }),
  login: (b) => req('/auth/login', { method: 'POST', body: b }),
  contrib: {
    list: () => req("/contributions", { user: true }),
    submit: b => req("/contributions", { method: "POST", body: b, user: true })
  },
  admin: {
    contributions: () => req("/admin/contributions", { admin: true }),
    updateContribution: (id, body) => req(`/admin/contributions/${id}`, { method: "PUT", body, admin: true }),
    review: (id, action, feedback = "") => req(`/admin/contributions/${id}/${action}`, { method: "POST", body: { feedback }, admin: true }),
    articles: () => req('/admin/articles', { admin: true }),
    article: (id) => req(`/admin/articles/${id}`, { admin: true }),
    save: (id, b) => req(id ? `/admin/articles/${id}` : '/admin/articles', { method: id ? 'PUT' : 'POST', body: b, admin: true }),
    style: () => req('/admin/settings/article-style', { admin: true }),
    saveStyle: (css) => req('/admin/settings/article-style', { method: 'PUT', body: { css }, admin: true }),
    uploadImage: async (file) => {
      const f = await shrink(file);
      const res = await fetch(BASE + '/admin/images', { method: 'POST', headers: { 'Content-Type': f.type, Authorization: `Bearer ${auth.get()}` }, body: f });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) auth.clear();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      return data; // { id, url }
    },
    remove: (id) => req(`/admin/articles/${id}`, { method: 'DELETE', admin: true }),
    comments: () => req('/admin/comments', { admin: true }),
    approve: (id, approved) => req(`/admin/comments/${id}`, { method: 'PATCH', body: { approved }, admin: true }),
    delComment: (id) => req(`/admin/comments/${id}`, { method: 'DELETE', admin: true }),
    feedback: () => req('/admin/feedback', { admin: true }),
    users: () => req('/admin/users', { admin: true }),
    subscribers: () => req('/admin/subscribers', { admin: true }),
    campaigns: () => req('/admin/campaigns', { admin: true }),
    retryCampaign: (id) => req(`/admin/campaigns/${id}/retry`, { method: 'POST', admin: true }),
    delFeedback: (id) => req(`/admin/feedback/${id}`, { method: 'DELETE', admin: true }),
    messages: () => req('/admin/messages', { admin: true }),
    delMessage: (id) => req(`/admin/messages/${id}`, { method: 'DELETE', admin: true })
  }
};

export const fmtDate = (s) =>
  new Date(s.replace(' ', 'T') + 'Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
