const RAW_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:8000' : '')
const BASE_URL = RAW_URL.trim().replace(/\/+$/, '').replace(/\/api$/, '')

export async function api(path, method = 'GET', body) {
  const isForm = body instanceof FormData
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 60000)

  let res
  try {
    res = await fetch(`${BASE_URL}/api${path}`, {
      method,
      body: isForm ? body : body !== undefined ? JSON.stringify(body) : undefined,
      headers: body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      signal: controller.signal,
    })
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('Request timed out. Please try again.')
    }
    throw new Error(`Backend not reachable${BASE_URL ? ` at ${BASE_URL}` : ''}.`)
  } finally {
    clearTimeout(timeoutId)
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
