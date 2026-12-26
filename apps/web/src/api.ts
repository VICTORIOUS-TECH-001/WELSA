// API client for the public website.

import type { DraftDoc, FormType, PublishedDoc } from '@walsa/shared'

const BASE: string = (import.meta.env.VITE_API_URL as string | undefined) ?? ''

export const API_BASE = BASE

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}/api${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(init?.headers ?? {})
    }
  })
  const text = await res.text()
  let body: unknown = null
  if (text) {
    try {
      body = JSON.parse(text)
    } catch {
      body = text
    }
  }
  if (!res.ok) {
    const message =
      body && typeof body === 'object' && 'error' in body
        ? String((body as { error: unknown }).error)
        : `Request failed (${res.status})`
    throw new Error(message)
  }
  return body as T
}

export function getPublishedContent(token?: string): Promise<PublishedDoc> {
  const q = token ? `?stage=published&token=${encodeURIComponent(token)}` : ''
  return request<PublishedDoc>(`/content${q}`)
}

export function getDraftContent(token: string): Promise<DraftDoc> {
  return request<DraftDoc>(`/content?stage=draft&token=${encodeURIComponent(token)}`)
}

export interface FormDef {
  type: FormType
  fields: Record<string, 'string' | 'email' | 'phone'>
  required: string[]
}

export function getFormDefs(): Promise<FormDef[]> {
  return request<FormDef[]>('/forms')
}

export function submitForm(type: FormType, data: Record<string, string>): Promise<{ ok: boolean; message: string }> {
  return request<{ ok: boolean; message: string }>(`/forms/${type}/submit`, {
    method: 'POST',
    body: JSON.stringify(data)
  })
}

/** Server-Sent Events endpoint used to live-update the site after a publish. */
export function eventsUrl(): string {
  return `${BASE}/api/events-stream`
}

// ── Member accounts ─────────────────────────────────────────────────────────

export interface Member {
  id: string
  email: string
  name: string
  institution: string
  country: string
  createdAt: string
}

const MEMBER_TOKEN_KEY = 'walsa-member-token'

export function getMemberToken(): string | null {
  return localStorage.getItem(MEMBER_TOKEN_KEY)
}

export function setMemberToken(token: string | null) {
  if (token) localStorage.setItem(MEMBER_TOKEN_KEY, token)
  else localStorage.removeItem(MEMBER_TOKEN_KEY)
}

async function authedRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getMemberToken()
  try {
    return await request<T>(path, {
      ...init,
      headers: { ...(init.headers ?? {}), ...(token ? { authorization: `Bearer ${token}` } : {}) }
    })
  } catch (err) {
    // An expired or revoked session should not keep the visitor stuck signed in.
    if (err instanceof Error && /log in|sign in|could not be found/i.test(err.message)) setMemberToken(null)
    throw err
  }
}

export const memberApi = {
  signup: (body: { name: string; email: string; password: string; institution: string; country: string }) =>
    request<{ token: string; member: Member }>('/members/signup', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: { email: string; password: string }) =>
    request<{ token: string; member: Member }>('/members/login', { method: 'POST', body: JSON.stringify(body) }),
  me: () => authedRequest<Member>('/members/me'),
  update: (body: { name: string; institution: string; country: string }) =>
    authedRequest<Member>('/members/me', { method: 'PUT', body: JSON.stringify(body) }),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    authedRequest<{ ok: boolean }>('/members/change-password', { method: 'POST', body: JSON.stringify(body) })
}
