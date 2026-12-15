/** Auth store types */
export interface AuthState {
  token: string | null;
  workspaceId: string | null;
  email: string | null;
  role: string | null;
  /** Chosen at signup. Absent for sessions created before this was stored, and for OAuth. */
  workspaceName: string | null;
}

/** API response shape matching backend api-response.ts */
export interface ApiResponse<T = unknown> {
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

/** Analytics overview shape */
export interface AnalyticsOverview {
  total_subscribers: number;
  reachable_email_subscribers?: number | null;
  campaigns_sent: number;
  avg_open_rate: number;
  avg_click_rate: number;
  subscriber_growth: { date: string; count: number }[];
  top_campaigns: {
    id: string;
    name: string;
    sent: number;
    open_rate: number;
    click_rate: number;
  }[];
}

/** Campaign shape */
export interface Campaign {
  id: string;
  workspace_id: string;
  title?: string;
  name?: string;
  subject: string;
  audience: string;
  status: string;
  editor_html?: string;
  editor_css?: string | null;
  plain_text?: string | null;
  scheduled_for?: string | null;
  sent_count?: number;
  last_sent_at?: string | null;
  updated_at?: string;
  created_at?: string;
  public_archive?: boolean;
  public_slug?: string;
  geo_filter?: Record<string, unknown>;
}

/** Subscriber shape */
export interface Subscriber {
  id: string;
  email: string;
  first_name?: string | null;
  last_name?: string | null;
  confirmed: boolean;
  workspace_id: string;
  country?: string | null;
  region?: string | null;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  health_score?: string;
  created_at?: string;
  unsubscribe_token?: string;
}

// ── Deliverability ──

export type DnsStatus = 'pass' | 'warning' | 'fail' | 'unknown';

export interface DnsCheckResult {
  status: DnsStatus;
  label: string;
  value: string | null;
  expected: string | null;
  message: string;
}

export interface DnsHealthReport {
  domain: string;
  checkedAt: string;
  spf: DnsCheckResult;
  dkim: DnsCheckResult;
  dmarc: DnsCheckResult;
  mx: DnsCheckResult;
}

export interface Recommendation {
  priority: 1 | 2 | 3;
  category: 'dns' | 'bounces' | 'complaints' | 'general';
  title: string;
  description: string;
}

export interface DeliverabilityOverview {
  score: number;
  dnsScore: number;
  bounceScore: number;
  complaintScore: number;
  dnsHealth: DnsHealthReport;
  bounceRate: number;
  complaintRate: number;
  totalSends: number;
  recommendations: Recommendation[];
}

export interface DnsCheckResponse {
  domain: string;
  checkedAt: string;
  provider: string;
  spf: DnsCheckResult;
  dkim: DnsCheckResult;
  dmarc: DnsCheckResult;
  mx: DnsCheckResult;
}

/**
 * One distinct contact coordinate and its health split, as the map plots it.
 *
 * Aggregated server-side: 500 contacts sharing a city centroid are one cluster
 * with `total: 500`, not 500 markers stacked into a single pixel.
 */
export interface GeoCluster {
  lat: number
  lng: number
  total: number
  active: number
  at_risk: number
  cold: number
}

/** A file in a workspace's content library. */
export interface Asset {
  id: string
  filename: string
  mime: string
  bytes: number
  public_url: string
  created_at: string
}
