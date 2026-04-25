export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api'

export async function fetchWithAuth(endpoint: string, options: RequestInit = {}) {
  try {
    const user = localStorage.getItem('greenmap_user')
    const token = user ? JSON.parse(user).token : null

    const headers = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    })

    const contentType = response.headers.get('content-type') || ''
    let data: any = {}

    if (contentType.includes('application/json')) {
      data = await response.json().catch(() => ({}))
    } else {
      const text = await response.text().catch(() => '')
      data = { message: text || response.statusText }
    }

    if (!response.ok) {
      throw new Error(data.message || `Request failed with status ${response.status}`)
    }

    return data
  } catch (error: any) {
    if (error instanceof TypeError) {
      throw new Error(`Unable to reach the API at ${API_URL}`)
    }

    throw error
  }
}
