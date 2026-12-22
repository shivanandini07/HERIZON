const RAW_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:8000' : '')
const BASE_URL = RAW_URL.trim().replace(/\/+$/, '').replace(/\/api$/, '')

export async function api(path, method = 'GET', body) {
  if (!BASE_URL) {
    throw new Error('VITE_API_URL is not configured for this production build.')
  }
  const isForm = body instanceof FormData
  let res
  try {
    res = await fetch(`${BASE_URL}/api${path}`, {
      method,
      body: isForm ? body : body !== undefined ? JSON.stringify(body) : undefined,
      headers: body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : undefined,
    })
  } catch {
    throw new Error(`Backend not reachable at ${BASE_URL}.`)
  }

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg = typeof data.detail === 'string' ? data.detail : 'Request failed. Please check your input.'
    throw new Error(msg)
  }
  return data
}

export function fileForm(blob, name) {
  const form = new FormData()
  form.append('file', blob, name)
  return form
}

export function exportUrl(projectId, format) {
  return `${BASE_URL}/api/projects/${projectId}/export?format=${format}`
}
