import axios from 'axios'
import { useAuthStore } from '../stores/authStore'
import type { ApiResponse, AnalyticsOverview, Campaign, Subscriber, DeliverabilityOverview, DnsCheckResponse, GeoCluster, Asset } from './types'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000'

/**
 * OAuth is a full page navigation, not an axios call, so it cannot go through
 * the client below. The login and signup pages each hardcoded the production
 * host instead, which meant "Continue with Google" silently pointed at prod
 * from every other environment. Building the URL from the same base as the rest
 * of the API keeps them in step.
 */
export function oauthUrl(provider: 'google' | 'github'): string {
  return `${API_BASE}/api/auth/oauth/${provider}`
}

// Private, same-origin cookie exchange. Never forward a previous bearer token.
export async function exchangeWordPressLogin() {
  const response = await fetch('/api/auth/oauth/wordpress/exchange', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  })
  if (!response.ok) throw new Error('Signup expired')
  return response.json()
}

/** Centralized auth token reader - single source of truth for JWT retrieval. */
export function getAuthToken(): string | null {
  return useAuthStore.getState().token
}

const api = axios.create({
  baseURL: API_BASE,
})

// Add token to requests
api.interceptors.request.use((config) => {
  const token = getAuthToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

/**
 * Sessions expire (30 days), and a stale token 401s on every call. Without
 * this, each page handled that independently or not at all, leaving the
 * dashboard as empty states and spinners with no way to recover short of
 * clearing site data.
 *
 * Auth endpoints are excluded: a 401 from /api/auth/token is "wrong password",
 * which the login form reports itself. Redirecting on it would wipe the error.
 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const url: string = error.config?.url ?? ''
    const isAuthEndpoint = url.startsWith('/api/auth/')

    if (status === 401 && !isAuthEndpoint) {
      useAuthStore.getState().clearAuth()
      if (!window.location.pathname.startsWith('/login')) {
        const redirect = encodeURIComponent(window.location.pathname + window.location.search)
        window.location.href = `/login?expired=1&redirect=${redirect}`
      }
    }
    return Promise.reject(error)
  }
)

// ── Auth ──

export const authAPI = {
  login: (email: string, password: string, workspaceId?: string, turnstileToken?: string) =>
    api.post<ApiResponse>('/api/auth/token', { email, password, workspaceId, turnstile_token: turnstileToken }),
  signup: (email: string, password: string, workspaceName?: string, turnstileToken?: string) =>
    api.post<ApiResponse>('/api/auth/signup', { email, password, workspace_name: workspaceName, turnstile_token: turnstileToken }),
  verify: () => api.get<ApiResponse>('/api/auth/verify'),
  forgotPassword: (email: string, turnstileToken?: string) =>
    api.post<ApiResponse>('/api/auth/forgot-password', { email, turnstile_token: turnstileToken }),
  resetPassword: (token: string, password: string) =>
    api.post<ApiResponse>('/api/auth/reset-password', { token, password }),
}

// ── Subscribers ──

export const subscribersAPI = {
  geoCompare: (workspaceId: string, params: Record<string, unknown>, signal?: AbortSignal) =>
    api.get(`/api/clients/${workspaceId}/subscribers/geo-compare`, { params, signal }),
  submissions: (workspaceId: string, id: string, signal?: AbortSignal) =>
    api.get(`/api/clients/${workspaceId}/subscribers/${id}/submissions`, { signal }),
  list: (workspaceId: string, params?: Record<string, unknown>) =>
    api.get<ApiResponse<{ subscribers: Subscriber[]; total: number }>>(`/api/clients/${workspaceId}/subscribers`, { params }),
  create: (workspaceId: string, data: Record<string, unknown>) =>
    api.post<ApiResponse>(`/api/clients/${workspaceId}/subscribers`, data),
  remove: (workspaceId: string, id: string) =>
    api.delete<ApiResponse>(`/api/clients/${workspaceId}/subscribers/${id}`),
  bulkRemove: (workspaceId: string, ids: string[]) =>
    api.delete<ApiResponse>(`/api/clients/${workspaceId}/subscribers`, { data: { ids } }),
  exportCsv: (workspaceId: string, params?: Record<string, unknown>) =>
    api.get(`/api/clients/${workspaceId}/subscribers/export`, { params, responseType: 'blob' }),
  importCsv: (workspaceId: string, csv: string, confirmed?: boolean, consentConfirmed?: boolean) =>
    api.post<ApiResponse>(`/api/clients/${workspaceId}/subscribers/import`, { csv, confirmed, consent_confirmed: consentConfirmed }),
  /**
   * Where the workspace's contacts are, and how many a radius actually catches.
   *
   * Both answers used to be computed in the browser from the fifty rows the
   * contacts table had loaded, which on 10,312 contacts meant the map showed a
   * sample and the count was a sample described as a total.
   */
  geoSummary: (workspaceId: string, params?: Record<string, unknown>) =>
    api.get<ApiResponse<{ clusters: GeoCluster[]; plotted: number; inRange: number | null; emailEligibleInRange?: number | null; coverage?: { total: number; located: number } | null }>>(
      `/api/clients/${workspaceId}/subscribers/geo-summary`, { params }
    ),
}

// ── Content library ──

/**
 * Files a workspace can give away, as an alternative to hosting them elsewhere
 * and pasting a link.
 *
 * Uploading is three steps rather than one because the bytes never pass through
 * the API: Vercel caps serverless request bodies at a few megabytes, so proxying
 * the file would put a ceiling under the feature. `uploadUrl` authorises and
 * returns somewhere to PUT, the browser sends the bytes straight to storage, and
 * `create` records the result once it has landed.
 */
export const assetsAPI = {
  list: (workspaceId: string) =>
    api.get<ApiResponse<{ assets: Asset[]; used_bytes: number; quota_bytes: number }>>(
      `/api/clients/${workspaceId}/assets`
    ),
  uploadUrl: (workspaceId: string, file: { filename: string; mime: string; bytes: number }) =>
    api.post<ApiResponse<{ signed_url: string; token: string; storage_path: string; filename: string; mime: string }>>(
      `/api/clients/${workspaceId}/assets/upload-url`, file
    ),
  create: (workspaceId: string, body: { storage_path: string; filename: string; sha256?: string }) =>
    api.post<ApiResponse<{ asset: Asset }>>(`/api/clients/${workspaceId}/assets`, body),
  remove: (workspaceId: string, id: string) =>
    api.delete<ApiResponse>(`/api/clients/${workspaceId}/assets/${id}`),
}

// ── Campaigns / Broadcasts ──

export const campaignsAPI = {
  reconciliation: (workspaceId: string, id: string) =>
    api.get<{ jobId: string | null; readOnly?: boolean; total?: number; candidates: { dispatch_started_at: string }[] }>(
      `/api/clients/${workspaceId}/campaigns/${id}/reconciliation`
    ),
  list: (workspaceId: string, params?: Record<string, unknown>) =>
    api.get<ApiResponse<{ campaigns: Campaign[] }>>(`/api/clients/${workspaceId}/campaigns`, { params }),
  create: (workspaceId: string, data: Record<string, unknown>) =>
    api.post<ApiResponse>(`/api/clients/${workspaceId}/campaigns`, data),
  update: (workspaceId: string, id: string, data: Record<string, unknown>) =>
    api.patch<ApiResponse>(`/api/clients/${workspaceId}/campaigns/${id}`, data),
  remove: (workspaceId: string, id: string) =>
    api.delete<ApiResponse>(`/api/clients/${workspaceId}/campaigns/${id}`),
  /**
   * Send to the audience now.
   *
   * `schedule()` below used to be the only send path, which meant the Send
   * button marked a campaign pending and left it for a once-daily cron. These
   * are now two different verbs because they are two different intentions.
   */
  send: (workspaceId: string, id: string, reviewReceipt: string) =>
    api.post<ApiResponse>(`/api/clients/${workspaceId}/campaigns/${id}/send`, { review_receipt: reviewReceipt }),
  /**
   * Queue for a future time. `sendAt` is an ISO 8601 string; omitting it means
   * "as soon as the processor next runs", which is the old behaviour.
   */
  schedule: (workspaceId: string, id: string, sendAt: string, reviewReceipt: string) =>
    api.patch<ApiResponse>(`/api/clients/${workspaceId}/campaigns/${id}`, {
      schedule_now: true,
      review_receipt: reviewReceipt,
      ...(sendAt ? { schedule_for: sendAt } : {}),
    }),
  unschedule: (workspaceId: string, id: string) =>
    api.patch<ApiResponse>(`/api/clients/${workspaceId}/campaigns/${id}`, { unschedule: true }),
  sendTest: (workspaceId: string, id: string, email: string, expectedRevision?: string) =>
    api.post<ApiResponse>(`/api/clients/${workspaceId}/campaigns/${id}/test`, { email, ...(expectedRevision ? { expected_revision: expectedRevision } : {}) }),
  publish: (workspaceId: string, id: string) =>
    api.post<ApiResponse>(`/api/clients/${workspaceId}/campaigns/${id}/publish`),
  /**
   * How many people this campaign would actually reach right now.
   *
   * Backed by the same SQL predicate the send itself uses, so the number shown
   * before confirming and the set actually mailed cannot disagree.
   */
  audienceEstimate: (workspaceId: string, id: string) =>
    api.get<ApiResponse>(`/api/clients/${workspaceId}/campaigns/${id}/audience-estimate`),
}

// ── Lists / Segments ──

export const listsAPI = {
  emailReach: (workspaceId: string, id: string, signal: AbortSignal) =>
    api.get(`/api/clients/${workspaceId}/subscriber-lists/${id}/members`, { params: { summary: 'email' }, signal, timeout: 15000 }),
  list: (workspaceId: string) =>
    api.get<ApiResponse>(`/api/clients/${workspaceId}/subscriber-lists`),
  create: (workspaceId: string, data: Record<string, unknown>) =>
    api.post<ApiResponse>(`/api/clients/${workspaceId}/subscriber-lists`, data),
  remove: (workspaceId: string, id: string) =>
    api.delete<ApiResponse>(`/api/clients/${workspaceId}/subscriber-lists/${id}`),
  update: (workspaceId: string, id: string, data: Record<string, unknown>) =>
    api.patch<ApiResponse>(`/api/clients/${workspaceId}/subscriber-lists/${id}`, data),
  /** Who is in the list, plus where each of them came from. */
  members: (workspaceId: string, id: string, params?: Record<string, unknown>) =>
    api.get<ApiResponse>(`/api/clients/${workspaceId}/subscriber-lists/${id}/members`, { params }),
  /** Removes membership only. The subscriber stays in the workspace. */
  removeMembers: (workspaceId: string, id: string, subscriberIds: string[]) =>
    api.delete<ApiResponse>(`/api/clients/${workspaceId}/subscriber-lists/${id}/members`, {
      data: { subscriber_ids: subscriberIds },
    }),
}

// ── Subscriber notes and tags ──

/**
 * One endpoint serves both: POST `{ note }` or POST `{ tag }`.
 *
 * `subscriber_notes` did not exist as a table until newsletter-core migration
 * 059, so adding a note answered 500 and the list was always empty while the UI
 * showed a working panel. Worth knowing when reading old bug reports about it.
 */
export const notesAPI = {
  get: (workspaceId: string, subscriberId: string) =>
    api.get<ApiResponse>(`/api/clients/${workspaceId}/subscribers/${subscriberId}/notes`),
  addNote: (workspaceId: string, subscriberId: string, note: string) =>
    api.post<ApiResponse>(`/api/clients/${workspaceId}/subscribers/${subscriberId}/notes`, { note }),
  addTag: (workspaceId: string, subscriberId: string, tag: string) =>
    api.post<ApiResponse>(`/api/clients/${workspaceId}/subscribers/${subscriberId}/notes`, { tag }),
}

// ── Saved filters ──

/**
 * `saved_segments`: a named set of filter values, re-run against Contacts when
 * applied. Distinct from listsAPI above, which is explicit membership.
 *
 * These were fetched with a raw `fetch` and a hardcoded API URL, which skipped
 * the 401 interceptor - so an expired session produced a silently empty filter
 * bar instead of a redirect to sign in.
 */
export const savedFiltersAPI = {
  list: (workspaceId: string) =>
    api.get<ApiResponse>(`/api/clients/${workspaceId}/segments`),
  create: (workspaceId: string, data: { name: string; filters: Record<string, unknown> }) =>
    api.post<ApiResponse>(`/api/clients/${workspaceId}/segments`, data),
  remove: (workspaceId: string, id: string) =>
    api.delete<ApiResponse>(`/api/clients/${workspaceId}/segments/${id}`),
}

// ── Branding ──

export const brandingAPI = {
  get: (workspaceId: string) =>
    api.get<ApiResponse>(`/api/clients/${workspaceId}/branding`),
  update: (workspaceId: string, data: Record<string, unknown>) =>
    api.put<ApiResponse>(`/api/clients/${workspaceId}/branding`, data),
  testProvider: (workspaceId: string) =>
    api.post<ApiResponse>(`/api/clients/${workspaceId}/test-provider`),
  providerStatus: (workspaceId: string) =>
    api.get<ApiResponse>(`/api/clients/${workspaceId}/provider-status`),
}

// ── Analytics ──

/**
 * Audit log. Owner-only server side, so a non-owner call returns 403 rather
 * than an empty list; callers should gate on role instead of relying on this.
 */
export const auditAPI = {
  list: (workspaceId: string, limit = 50, offset = 0) =>
    api.get<ApiResponse>(`/api/clients/${workspaceId}/audit-logs`, { params: { limit, offset } }),
}

export type RadiusSelection = { areas: string; coordinate_source: string }

export const analyticsAPI = {
  radiusClicks: (workspaceId: string, selection: RadiusSelection, signal?: AbortSignal,
    save?: { name: string; receipt: string }) =>
    api.post(`/api/clients/${workspaceId}/subscribers/radius-clicks`, { ...selection, save }, { signal, timeout: 30000 }),
  saveClickList: (workspaceId: string, id: string, name: string, receipt: string) =>
    api.post(`/api/clients/${workspaceId}/campaigns/${id}/click-audience`, { name, receipt }, { timeout: 30000 }),
  clickAudience: (workspaceId: string, id: string, signal: AbortSignal) =>
    api.get(`/api/clients/${workspaceId}/campaigns/${id}/click-audience`, { signal, timeout: 30000 }),
  overview: (workspaceId: string, params?: Record<string, unknown>, signal?: AbortSignal) =>
    api.get<ApiResponse<AnalyticsOverview>>(`/api/clients/${workspaceId}/analytics`, { params, signal, ...(signal ? { timeout: 30000 } : {}) }),
  activity: (workspaceId: string) =>
    api.get<ApiResponse>(`/api/clients/${workspaceId}/activity`),
  heatmap: (workspaceId: string, params?: Record<string, unknown>) =>
    api.get<ApiResponse>(`/api/clients/${workspaceId}/analytics/heatmap`, { params }),
  sms: (workspaceId: string) =>
    api.get<ApiResponse>(`/api/clients/${workspaceId}/analytics/sms`),
  live: (workspaceId: string, signal?: AbortSignal) =>
    api.get<ApiResponse>(`/api/clients/${workspaceId}/analytics/live`, { signal, timeout: 30000 }),
}

// ── Automations ──

export const automationsAPI = {
  list: (workspaceId: string, params?: Record<string, unknown>) =>
    api.get<ApiResponse>(`/api/clients/${workspaceId}/automations`, { params }),
  create: (workspaceId: string, data: Record<string, unknown>) =>
    api.post<ApiResponse>(`/api/clients/${workspaceId}/automations`, data),
}

// ── Widgets / Capture Forms ──

export const widgetsAPI = {
  emailHistory: (workspaceId: string, id: string, signal: AbortSignal) =>
    api.get(`/api/clients/${workspaceId}/widgets/${id}/email-history`, { signal }),
  retention: (workspaceId: string, days: number, signal: AbortSignal) =>
    api.get<unknown>(`/api/clients/${workspaceId}/widgets/retention`, { params: { days }, signal }),
  intelligence: (workspaceId: string, id: string, days: number, signal?: AbortSignal) =>
    api.get(`/api/clients/${workspaceId}/widgets/${id}/intelligence`, { params: { days }, signal }),
  analytics: (workspaceId: string, days = 30) =>
    api.get<ApiResponse>(`/api/clients/${workspaceId}/widgets/analytics`, { params: { days } }),
  list: (workspaceId: string) =>
    api.get<ApiResponse>(`/api/clients/${workspaceId}/widgets`),
  create: (workspaceId: string, data: Record<string, unknown>) =>
    api.post<ApiResponse>(`/api/clients/${workspaceId}/widgets`, data),
  update: (workspaceId: string, id: string, data: Record<string, unknown>) =>
    api.patch<ApiResponse>(`/api/clients/${workspaceId}/widgets/${id}`, data),
  remove: (workspaceId: string, id: string) =>
    api.delete<ApiResponse>(`/api/clients/${workspaceId}/widgets/${id}`),
}

// ── Users / Team ──

export const usersAPI = {
  list: (workspaceId: string) =>
    api.get<ApiResponse>(`/api/clients/${workspaceId}/users`),
  create: (workspaceId: string, data: Record<string, unknown>) =>
    api.post<ApiResponse>(`/api/clients/${workspaceId}/users`, data),
}

// ── Deliverability ──

// These previously called /api/admin/deliverability/*, which sits behind admin
// Basic Auth - the dashboard's bearer token always 401'd, so the page never
// worked. The workspace-scoped routes share the same implementation.
export const deliverabilityAPI = {
  overview: (workspaceId: string, signal?: AbortSignal) =>
    api.get<ApiResponse<DeliverabilityOverview>>(`/api/clients/${workspaceId}/deliverability/overview`, { signal, timeout: 30000 }),
  checkDns: (workspaceId: string, domain: string) =>
    api.get<ApiResponse<DnsCheckResponse>>(`/api/clients/${workspaceId}/deliverability/dns`, { params: { domain } }),
}

export default api
