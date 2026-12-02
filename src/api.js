const TOKEN_KEY = 'fastapi_access_token'
const API_BASE_KEY = 'fastapi_api_base'

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || ''
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}

export function getApiBase() {
  return localStorage.getItem(API_BASE_KEY) || '/api'
}

export function setApiBase(url) {
  const cleaned = (url || '/api').trim().replace(/\/+$/, '') || '/api'
  localStorage.setItem(API_BASE_KEY, cleaned)
  return cleaned
}

export function decodeTokenUserId(token) {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(base64))
    return payload.user_id ?? null
  } catch {
    return null
  }
}

function formatErrorDetail(data, status) {
  if (!data) return `Request failed (${status})`
  if (typeof data.detail === 'string') return data.detail
  if (Array.isArray(data.detail)) {
    return data.detail
      .map((item) => {
        const loc = Array.isArray(item.loc) ? item.loc.slice(1).join('.') : ''
        return loc ? `${loc}: ${item.msg}` : item.msg
      })
      .join('; ')
  }
  return `Request failed (${status})`
}

let onUnauthorizedHandler = null
export function setUnauthorizedHandler(fn) {
  onUnauthorizedHandler = fn
}

async function request(path, options = {}) {
  const token = getStoredToken()
  const headers = new Headers(options.headers || {})

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(`${getApiBase()}${path}`, {
    ...options,
    headers,
  })

  if (res.status === 204) {
    return null
  }

  const contentType = res.headers.get('content-type') || ''
  const data = contentType.includes('application/json')
    ? await res.json().catch(() => null)
    : await res.text().catch(() => null)

  if (!res.ok) {
    if (res.status === 401 && onUnauthorizedHandler) {
      onUnauthorizedHandler()
    }
    const err = new Error(formatErrorDetail(data, res.status))
    err.status = res.status
    throw err
  }

  return data
}

export const api = {
  checkHealth: () => request('/'),

  registerUser: (email, password) =>
    request('/users/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }),

  loginUser: (email, password) => {
    const body = new URLSearchParams()
    body.set('username', email)
    body.set('password', password)
    return request('/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    })
  },

  getUser: (id) => request(`/users/${id}`),

  listPosts: ({ limit = 20, skip = 0, search = '' } = {}) => {
    const params = new URLSearchParams({
      limit: String(limit),
      skip: String(skip),
      search,
    })
    return request(`/posts/?${params.toString()}`)
  },

  getPost: (id) => request(`/posts/${id}`),

  createPost: (payload) =>
    request('/posts/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  updatePost: (id, payload) =>
    request(`/posts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  deletePost: (id) =>
    request(`/posts/${id}`, {
      method: 'DELETE',
    }),

  votePost: (postId, dir) =>
    request('/vote/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ post_id: postId, dir }),
    }),

  listProjects: () => request('/vectors/'),

  createProject: (payload) =>
    request('/vectors/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  deleteProject: (id) =>
    request(`/vectors/${id}`, {
      method: 'DELETE',
    }),

  searchProjects: (mode, query, limit = 5) =>
    request(`/vectors/${mode}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, limit: Number(limit) }),
    }),

  listDocuments: () => request('/documents/'),

  deleteDocument: (id) =>
    request(`/documents/${id}`, {
      method: 'DELETE',
    }),

  uploadDocument: (file, endpoint = '/documents/') => {
    const form = new FormData()
    form.append('file', file)
    return request(endpoint, {
      method: 'POST',
      body: form,
    })
  },

  searchDocuments: (query, limit = 5) =>
    request('/documents/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, limit: Number(limit) }),
    }),

  askSimpleRag: (query, limit = 5) =>
    request('/documents/rag', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, limit: Number(limit) }),
    }),

  askAdvancedRag: (query, limit = 5) =>
    request('/adv_rag/rag', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, limit: Number(limit) }),
    }),

  listEvaluations: (limit = 20) => request(`/adv_rag/evals?limit=${limit}`),
}
