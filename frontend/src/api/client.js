const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000'
).replace(/\/+$/, '')

const TOKEN_STORAGE_KEY = 'sleepsense_access_token'
const REMEMBER_STORAGE_KEY = 'sleepsense_remember'

export function getStoredToken() {
  return (
    localStorage.getItem(TOKEN_STORAGE_KEY) ||
    sessionStorage.getItem(TOKEN_STORAGE_KEY) ||
    null
  )
}

export function setStoredToken(token, remember = true) {
  localStorage.removeItem(TOKEN_STORAGE_KEY)
  sessionStorage.removeItem(TOKEN_STORAGE_KEY)
  if (!token) return
  if (remember) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token)
    localStorage.setItem(REMEMBER_STORAGE_KEY, '1')
  } else {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token)
    localStorage.removeItem(REMEMBER_STORAGE_KEY)
  }
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_STORAGE_KEY)
  localStorage.removeItem(REMEMBER_STORAGE_KEY)
  sessionStorage.removeItem(TOKEN_STORAGE_KEY)
}

function extractErrorMessage(data, fallback) {
  if (!data) return fallback
  if (typeof data.detail === 'string') return data.detail
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    return data.detail
      .map((err) => {
        const field = Array.isArray(err.loc)
          ? err.loc.filter((p) => p !== 'body').join('.')
          : ''
        const msg = err.msg || 'Invalid value'
        return field ? `${field}: ${msg}` : msg
      })
      .join(' · ')
  }
  return fallback
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {
    Accept: 'application/json',
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  const authToken = token !== undefined ? token : getStoredToken()
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error(
      API_BASE_URL
        ? `Unable to reach the SleepSense backend server at ${API_BASE_URL}.`
        : 'Unable to reach the SleepSense backend server. Please wait a moment and try again.'
    )
  }

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok) {
    const error = new Error(
      extractErrorMessage(data, `Request failed (${response.status})`)
    )
    error.status = response.status
    error.data = data
    throw error
  }

  return data
}

export const authApi = {
  register(payload) {
    return request('/api/auth/register', { method: 'POST', body: payload, token: null })
  },
  login(payload) {
    return request('/api/auth/login', { method: 'POST', body: payload, token: null })
  },
  oauth(payload) {
    return request('/api/auth/oauth', { method: 'POST', body: payload, token: null })
  },
  me(token) {
    return request('/api/auth/me', { method: 'GET', token })
  },
}

export const predictionsApi = {
  predict(payload) {
    return request('/api/predictions/predict', { method: 'POST', body: payload })
  },
  history() {
    return request('/api/predictions/history', { method: 'GET' })
  },
  getById(id) {
    return request(`/api/predictions/${id}`, { method: 'GET' })
  },
  deleteById(id) {
    return request(`/api/predictions/${id}`, { method: 'DELETE' })
  },
}

export const healthApi = {
  check() {
    return request('/api/health', { method: 'GET', token: null })
  },
}
