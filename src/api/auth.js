import { apiRequest, setAuthToken } from './client'

export async function loginAdmin(email, password) {
  const result = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  setAuthToken(result.data.token)
  return result.data
}

export function fetchMe() {
  return apiRequest('/auth/me')
}

export function logoutAdmin() {
  setAuthToken(null)
}

export function requestPasswordReset(email) {
  return apiRequest('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  })
}

export async function resetPassword(token, password) {
  const result = await apiRequest('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, password }),
  })
  if (result?.data?.token) {
    setAuthToken(result.data.token)
  }
  return result.data
}

export async function changePassword(currentPassword, newPassword) {
  const result = await apiRequest('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  })
  if (result?.data?.token) {
    setAuthToken(result.data.token)
  }
  return result.data
}
