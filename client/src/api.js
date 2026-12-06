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
  if (!res.ok) { const e = new Error(data.error || 'Something went wrong'); e.status = res.status; throw e; }
  return data;
}
export const api = {
  articles: (p = {}) => req('/articles?' + new URLSearchParams(p)),
  article: (slug) => req(`/articles/${slug}`),
  categories: () => req('/categories'),
  comments: (slug) => req(`/articles/${slug}/comments`),
  addComment: (slug, b) => req(`/articles/${slug}/comments`, { method: 'POST', body: b, user: true }),
  signup: (b) => req('/users/signup', { method: 'POST', body: b }),
  userLogin: (b) => req('/users/login', { method: 'POST', body: b }),
  me: () => req('/users/me', { user: true }),
  feedback: (b) => req('/feedback', { method: 'POST', body: b, user: true }),
  contact: (b) => req('/contact', { method: 'POST', body: b }),
  login: (b) => req('/auth/login', { method: 'POST', body: b }),
  admin: {
    articles: () => req('/admin/articles', { admin: true }),
    article: (id) => req(`/admin/articles/${id}`, { admin: true }),
    save: (id, b) => req(id ? `/admin/articles/${id}` : '/admin/articles', { method: id ? 'PUT' : 'POST', body: b, admin: true }),
    remove: (id) => req(`/admin/articles/${id}`, { method: 'DELETE', admin: true }),
    comments: () => req('/admin/comments', { admin: true }),
    approve: (id, approved) => req(`/admin/comments/${id}`, { method: 'PATCH', body: { approved }, admin: true }),
    delComment: (id) => req(`/admin/comments/${id}`, { method: 'DELETE', admin: true }),
    feedback: () => req('/admin/feedback', { admin: true }),
    delFeedback: (id) => req(`/admin/feedback/${id}`, { method: 'DELETE', admin: true }),
    messages: () => req('/admin/messages', { admin: true }),
    delMessage: (id) => req(`/admin/messages/${id}`, { method: 'DELETE', admin: true })
  }
};

export const fmtDate = (s) =>
  new Date(s.replace(' ', 'T') + 'Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
