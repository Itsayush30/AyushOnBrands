const BASE = import.meta.env.VITE_API_URL || '/api';
export const auth = {
  get: () => localStorage.getItem('iub-token'),
  set: (t) => localStorage.setItem('iub-token', t),
  clear: () => localStorage.removeItem('iub-token')
};

async function req(path, { method = 'GET', body, admin } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (admin && auth.get()) headers.Authorization = `Bearer ${auth.get()}`;
  const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && admin) auth.clear();
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}
export const api = {
  articles: (p = {}) => req('/articles?' + new URLSearchParams(p)),
  article: (slug) => req(`/articles/${slug}`),
  categories: () => req('/categories'),
  comments: (slug) => req(`/articles/${slug}/comments`),
  addComment: (slug, b) => req(`/articles/${slug}/comments`, { method: 'POST', body: b }),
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
    messages: () => req('/admin/messages', { admin: true }),
    delMessage: (id) => req(`/admin/messages/${id}`, { method: 'DELETE', admin: true })
  }
};

export const fmtDate = (s) =>
  new Date(s.replace(' ', 'T') + 'Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
