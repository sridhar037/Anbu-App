import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  CheckCircle2,
  ClipboardList,
  Download,
  IndianRupee,
  Shield,
  Sliders,
  Sparkles,
  UserX,
} from 'lucide-react';
import { useAnbu } from '../context/AnbuContext.tsx';
import { auth } from '../lib/firebase.ts';
import { formatInr } from '../lib/utils.ts';
import type { CompatibilityResult, AnbuWeights } from '../lib/anbuMatch.ts';
import { Button, Card, Input, Textarea } from '../components/ui/Primitives.tsx';
import {
  AdminAnalyticsCharts,
  type DailyAnalyticsPoint,
  type TierDistributionItem,
} from '../components/AdminAnalyticsCharts.tsx';

interface AdminOverviewData {
  metrics: {
    totalUsers: number;
    dailyActiveUsers: number;
    newRegistrations24h: number;
    verifiedProfiles: number;
    matchesCreated: number;
    subscriptionRevenueInr: number;
    freeToPaidConversionPct: number;
    activePaidSubscriptions: number;
    churnedSubscriptions: number;
  };
  series: DailyAnalyticsPoint[];
  tierDistribution: TierDistributionItem[];
  reports: Array<{
    id: number;
    category: string;
    details: string;
    status: string;
    createdAt: string;
    reportedUserId: number;
    reportedName: string;
  }>;
  pendingVerifications: Array<{
    id: number;
    userId: number;
    method: string;
    status: string;
    submittedAt: string;
    displayName: string;
  }>;
  pendingUpiPayments: Array<{
    id: number;
    userId: number;
    displayName: string;
    email: string;
    tier: string;
    billingCycle: string;
    amountInr: number;
    utrRef: string;
    invoiceNumber: string;
    createdAt: string;
  }>;
  suspiciousAccounts: Array<{
    userId: number;
    suspiciousScore: number;
    isSuspended: boolean;
    isVerified: boolean;
    isDemo: boolean;
  }>;
  supportTickets: Array<{
    id: number;
    userId: number;
    category: string;
    subject: string;
    message: string;
    status: string;
    createdAt: string;
  }>;
  weights: AnbuWeights;
  pricing: {
    plus: { monthlyInr: number; annualInr: number };
    gold: { monthlyInr: number; annualInr: number };
  };
  auditLogs: Array<{
    id: number;
    adminUserId: number;
    action: string;
    entityType: string;
    entityId: string | null;
    createdAt: string;
  }>;
}

export const AdminDashboardScreen: React.FC = () => {
  const { me, apiFetch, setScreen, toast } = useAnbu();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [tab, setTab] = useState<'overview' | 'moderation' | 'algorithm' | 'pricing' | 'audit'>('overview');
  const [loading, setLoading] = useState(true);

  // Editable weights & pricing
  const [weights, setWeights] = useState<AnbuWeights | null>(null);
  const [plusMonthly, setPlusMonthly] = useState(199);
  const [plusAnnual, setPlusAnnual] = useState(1799);
  const [goldMonthly, setGoldMonthly] = useState(399);
  const [goldAnnual, setGoldAnnual] = useState(3499);
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [firebaseHealth, setFirebaseHealth] = useState<{
    adminSdkInitialized: boolean;
    configuredProjectId: string;
    usedExplicitServiceAccount: boolean;
    projectIdMatches: boolean;
    serviceAccountJsonValid: boolean;
    firebaseAuth: { ok: boolean; errorCode: string | null; message: string | null };
    firestore: { ok: boolean; provisioned: boolean; errorCode: string | null; message: string | null };
    fcmHttpV1: { ok: boolean; errorCode: string | null; message: string | null };
    secureBackendConfig: {
      noPrivateKeysInViteEnv: boolean;
      deprecatedFcmServerKeyRemoved: boolean;
      deprecatedOtpKeyRemoved: boolean;
    };
  } | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [razorpayStatus, setRazorpayStatus] = useState<{
    merchantId: string;
    accountId: string;
    upiVpa: string;
    keyIdConfigured: boolean;
    keySecretConfigured: boolean;
    webhookSecretConfigured: boolean;
    keyMode: string;
    apiAuthOk: boolean;
    apiStatusMessage: string;
  } | null>(null);
  const [checkingRazorpay, setCheckingRazorpay] = useState(false);
  const [exportingZip, setExportingZip] = useState(false);
  const [edgePreview, setEdgePreview] = useState<{
    engine: string;
    evaluatedCount: number;
    dailySoulMatches: Array<{
      userId: number;
      displayName: string;
      age: number;
      city: string;
      relationshipIntention: string;
      compatibility: CompatibilityResult;
    }>;
  } | null>(null);

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<AdminOverviewData>('/api/admin/overview');
      setData(res);
      setWeights(res.weights);
      setPlusMonthly(res.pricing.plus.monthlyInr);
      setPlusAnnual(res.pricing.plus.annualInr);
      setGoldMonthly(res.pricing.gold.monthlyInr);
      setGoldAnnual(res.pricing.gold.annualInr);
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Admin access required.', 'error');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, toast]);

  const runFirebaseHealthCheck = useCallback(async () => {
    setCheckingHealth(true);
    try {
      const health = await apiFetch<NonNullable<typeof firebaseHealth>>('/api/admin/firebase-health');
      setFirebaseHealth(health);
    } catch {
      toast('Could not run Firebase Admin health diagnostic.', 'error');
    } finally {
      setCheckingHealth(false);
    }
  }, [apiFetch, toast]);

  const runRazorpayStatusCheck = useCallback(async () => {
    setCheckingRazorpay(true);
    try {
      const status = await apiFetch<NonNullable<typeof razorpayStatus>>('/api/admin/razorpay-status');
      setRazorpayStatus(status);
    } catch {
      toast('Could not verify Razorpay gateway status.', 'error');
    } finally {
      setCheckingRazorpay(false);
    }
  }, [apiFetch, toast]);

  useEffect(() => {
    if (me?.user?.role === 'admin') {
      loadAdmin();
      runFirebaseHealthCheck();
      runRazorpayStatusCheck();
    } else {
      setLoading(false);
    }
  }, [me?.user?.role, loadAdmin, runFirebaseHealthCheck, runRazorpayStatusCheck]);

  if (me?.user?.role !== 'admin') {
    return (
      <Card className="mx-auto max-w-lg py-12 text-center">
        <Shield className="mx-auto h-10 w-10 text-rose-600" />
        <h1 className="mt-3 font-display text-xl font-semibold text-[#381B45] dark:text-[#FFF9F7]">
          Administrator Access Required
        </h1>
        <p className="mt-1 text-xs text-[#6B5478] dark:text-[#B59EC2]">
          This panel is protected by server-side RBAC. Only authorized ANBU administrators can view operational
          analytics.
        </p>
        <Button variant="primary" onClick={() => setScreen('discover')} className="mt-5">
          Return to Discover
        </Button>
      </Card>
    );
  }

  const runModeration = async (payload: {
    targetUserId: number;
    reportId?: number;
    verificationId?: number;
    actionType: 'warn' | 'suspend' | 'reinstate' | 'approve_verification' | 'dismiss_report';
    reason: string;
  }) => {
    try {
      await apiFetch('/api/admin/moderate', { method: 'POST', body: JSON.stringify(payload) });
      toast(`Moderation action (${payload.actionType}) logged to audit trail.`, 'success');
      await loadAdmin();
    } catch {
      toast('Moderation action failed.', 'error');
    }
  };

  const reviewUpiPayment = async (paymentId: number, action: 'approve' | 'reject') => {
    try {
      await apiFetch(`/api/admin/payments/${paymentId}/review`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      toast(
        action === 'approve' ? 'UPI payment verified & subscription activated.' : 'UPI payment rejected.',
        action === 'approve' ? 'success' : 'info'
      );
      await loadAdmin();
    } catch {
      toast('Could not review UPI payment.', 'error');
    }
  };

  const saveWeights = async () => {
    if (!weights) return;
    try {
      await apiFetch('/api/admin/settings/weights', { method: 'PUT', body: JSON.stringify(weights) });
      toast('AnbuMatch AI™ weights updated & audited.', 'success');
      await loadAdmin();
    } catch {
      toast('Failed to save weights.', 'error');
    }
  };

  const runEdgeScorerPreview = async () => {
    if (!weights) return;
    setPreviewLoading(true);
    try {
      const res = await apiFetch<{
        engine: string;
        evaluatedCount: number;
        dailySoulMatches: Array<{
          userId: number;
          displayName: string;
          age: number;
          city: string;
          relationshipIntention: string;
          compatibility: CompatibilityResult;
        }>;
      }>('/api/functions/anbu-match-ai', {
        method: 'POST',
        body: JSON.stringify({ weightsOverride: weights, limit: 3 }),
      });
      setEdgePreview(res);
    } catch {
      toast('Could not run AnbuMatch AI™ live preview.', 'error');
    } finally {
      setPreviewLoading(false);
    }
  };

  const savePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/settings/pricing', {
        method: 'PUT',
        body: JSON.stringify({
          plusMonthlyInr: plusMonthly,
          plusAnnualInr: plusAnnual,
          goldMonthlyInr: goldMonthly,
          goldAnnualInr: goldAnnual,
        }),
      });
      toast('Subscription launch pricing updated & audited.', 'success');
      await loadAdmin();
    } catch {
      toast('Failed to save pricing.', 'error');
    }
  };

  const sendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ recipients: number }>('/api/admin/notifications/broadcast', {
        method: 'POST',
        body: JSON.stringify({ title: notifTitle, body: notifBody }),
      });
      setNotifTitle('');
      setNotifBody('');
      toast(`Notification sent to ${res.recipients} active accounts.`, 'success');
      await loadAdmin();
    } catch {
      toast('Could not send broadcast.', 'error');
    }
  };

  const updateTicketStatus = async (id: number, status: 'open' | 'in_progress' | 'resolved') => {
    try {
      await apiFetch(`/api/admin/tickets/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      toast('Ticket status updated.', 'success');
      await loadAdmin();
    } catch {
      toast('Could not update ticket.', 'error');
    }
  };

  const handleDownloadProjectZip = async () => {
    setExportingZip(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const resp = await fetch('/api/admin/export-zip', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!resp.ok) {
        const errData = (await resp.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || 'Could not export ZIP archive.');
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'anbu-app-source.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast('Downloaded anbu-app-source.zip (secrets excluded).', 'success');
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'ZIP export failed.', 'error');
    } finally {
      setExportingZip(false);
    }
  };

  const m = data?.metrics;

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#FF647C]">RBAC Protected · Audit Logged · Private Chats Isolated</p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7] sm:text-3xl">
            ANBU Admin Operations
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={exportingZip}
            onClick={handleDownloadProjectZip}
            className="whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" />
            <span>{exportingZip ? 'Building ZIP...' : 'Download App ZIP'}</span>
          </Button>
          <div className="flex flex-wrap gap-1 rounded-xl bg-[#381B45]/8 p-1 dark:bg-white/10">
          {(
            [
              { id: 'overview', label: 'Analytics' },
              { id: 'moderation', label: 'Moderation' },
              { id: 'algorithm', label: 'AnbuMatch AI™' },
              { id: 'pricing', label: 'Pricing & Alerts' },
              { id: 'audit', label: 'Audit Logs' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[38px] rounded-lg px-3.5 text-xs font-medium cursor-pointer ${
                tab === item.id
                  ? 'bg-white text-[#381B45] shadow-sm dark:bg-[#381B45] dark:text-white'
                  : 'text-[#6B5478] dark:text-[#C5B2D1]'
              }`}
            >
              {item.label}
            </button>
          ))}
          </div>
        </div>
      </div>

      {loading || !m ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((k) => (
            <div key={k} className="h-28 animate-pulse rounded-3xl bg-[#381B45]/10 dark:bg-white/10" />
          ))}
        </div>
      ) : (
        <>
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Total Accounts', value: String(m.totalUsers), sub: `+${m.newRegistrations24h} in last 24h` },
                  { label: 'Daily Active Users', value: String(m.dailyActiveUsers), sub: `${m.verifiedProfiles} verified profiles` },
                  { label: 'Matches Created', value: String(m.matchesCreated), sub: 'Mutual consent pairs' },
                  {
                    label: 'Subscription Revenue',
                    value: formatInr(m.subscriptionRevenueInr),
                    sub: `${m.freeToPaidConversionPct}% conversion · ${m.churnedSubscriptions} churned`,
                  },
                ].map((kpi) => (
                  <Card key={kpi.label} className="p-5">
                    <p className="text-xs text-[#6B5478] dark:text-[#B59EC2]">{kpi.label}</p>
                    <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#381B45] dark:text-[#FFF9F7]">
                      {kpi.value}
                    </p>
                    <p className="mt-1 text-[11px] text-[#7E678A] dark:text-[#B59EC2]">{kpi.sub}</p>
                  </Card>
                ))}
              </div>

              <AdminAnalyticsCharts
                series={data.series || []}
                tierDistribution={data.tierDistribution || []}
              />

              <Card className="space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#381B45] dark:text-[#E9B96E]">
                    <Shield className="h-4 w-4 text-[#FF647C]" />
                    <span>Firebase Admin SDK &amp; Integration Health (Server-Side)</span>
                  </div>
                  <Button variant="outline" size="sm" disabled={checkingHealth} onClick={runFirebaseHealthCheck}>
                    {checkingHealth ? 'Checking...' : 'Re-verify Live'}
                  </Button>
                </div>
                {firebaseHealth && (
                  <div className="grid gap-2.5 text-xs sm:grid-cols-2 lg:grid-cols-3">
                    {[
                      {
                        label: 'Service Account JSON',
                        ok: firebaseHealth.usedExplicitServiceAccount && firebaseHealth.serviceAccountJsonValid,
                        detail: firebaseHealth.usedExplicitServiceAccount
                          ? 'Explicit FIREBASE_SERVICE_ACCOUNT_JSON active'
                          : 'Not set / invalid — ADC fallback active',
                      },
                      {
                        label: 'Project ID Match',
                        ok: firebaseHealth.projectIdMatches,
                        detail: `Configured project: ${firebaseHealth.configuredProjectId}`,
                      },
                      {
                        label: 'Firebase Auth Admin',
                        ok: firebaseHealth.firebaseAuth.ok,
                        detail: firebaseHealth.firebaseAuth.ok
                          ? 'Admin SDK verified'
                          : firebaseHealth.firebaseAuth.errorCode || firebaseHealth.firebaseAuth.message || 'Error',
                      },
                      {
                        label: 'Firestore Connectivity',
                        ok: firebaseHealth.firestore.ok,
                        detail: firebaseHealth.firestore.ok
                          ? 'Connected'
                          : firebaseHealth.firestore.errorCode || 'Not provisioned (Cloud SQL PostgreSQL active)',
                      },
                      {
                        label: 'FCM HTTP v1 Dry-Run',
                        ok: firebaseHealth.fcmHttpV1.ok,
                        detail: firebaseHealth.fcmHttpV1.ok
                          ? 'Authorized'
                          : firebaseHealth.fcmHttpV1.errorCode || firebaseHealth.fcmHttpV1.message || 'Credential mismatch',
                      },
                      {
                        label: 'Secret Hygiene',
                        ok:
                          firebaseHealth.secureBackendConfig.noPrivateKeysInViteEnv &&
                          firebaseHealth.secureBackendConfig.deprecatedFcmServerKeyRemoved &&
                          firebaseHealth.secureBackendConfig.deprecatedOtpKeyRemoved,
                        detail: 'No VITE_* private keys or legacy OTP/FCM keys',
                      },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="rounded-xl border border-[#381B45]/10 bg-[#FFF9F7] p-3 dark:border-white/10 dark:bg-[#14091B]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#381B45] dark:text-[#FFF9F7]">{row.label}</span>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                              row.ok
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {row.ok ? 'PASS' : 'CHECK'}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-[11px] text-[#6B5478] dark:text-[#B59EC2]">{row.detail}</p>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <div className="grid gap-6 lg:grid-cols-2">
                <Card className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#381B45] dark:text-[#E9B96E]">
                    <Activity className="h-4 w-4 text-[#FF647C]" />
                    <span>Suspicious Activity Flags ({data.suspiciousAccounts.length})</span>
                  </div>
                  {data.suspiciousAccounts.length === 0 ? (
                    <p className="text-xs text-[#6B5478]">No suspicious accounts currently flagged.</p>
                  ) : (
                    <div className="space-y-2">
                      {data.suspiciousAccounts.map((acc) => (
                        <div key={acc.userId} className="flex items-center justify-between rounded-xl border border-[#381B45]/10 p-3 text-xs dark:border-white/10">
                          <div>
                            <p className="font-semibold tabular-nums">User #{acc.userId}</p>
                            <p className="text-[#6B5478]">
                              Risk Score: {acc.suspiciousScore} · {acc.isSuspended ? 'Suspended' : 'Active'}
                            </p>
                          </div>
                          {acc.isSuspended ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                runModeration({
                                  targetUserId: acc.userId,
                                  actionType: 'reinstate',
                                  reason: 'Appeal approved after review',
                                })
                              }
                            >
                              Reinstate
                            </Button>
                          ) : (
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() =>
                                runModeration({
                                  targetUserId: acc.userId,
                                  actionType: 'suspend',
                                  reason: 'Suspicious activity review',
                                })
                              }
                            >
                              Suspend
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </Card>

                <Card className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#381B45] dark:text-[#E9B96E]">
                    <ClipboardList className="h-4 w-4 text-[#FF647C]" />
                    <span>Support Tickets ({data.supportTickets.length})</span>
                  </div>
                  {data.supportTickets.length === 0 ? (
                    <p className="text-xs text-[#6B5478]">No open support tickets.</p>
                  ) : (
                    <div className="space-y-2">
                      {data.supportTickets.slice(0, 6).map((tk) => (
                        <div key={tk.id} className="rounded-xl border border-[#381B45]/10 p-3 text-xs dark:border-white/10">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-semibold">{tk.subject}</p>
                            <select
                              value={tk.status}
                              onChange={(e) =>
                                updateTicketStatus(tk.id, e.target.value as 'open' | 'in_progress' | 'resolved')
                              }
                              className="rounded-lg border border-[#381B45]/15 bg-[#FFF9F7] px-2 py-1 text-[11px] dark:border-white/15 dark:bg-[#14091B]"
                            >
                              <option value="open">open</option>
                              <option value="in_progress">in_progress</option>
                              <option value="resolved">resolved</option>
                            </select>
                          </div>
                          <p className="mt-1 text-[#5E476B] dark:text-[#C5B2D1]">{tk.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            </div>
          )}

          {tab === 'moderation' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="space-y-4">
                <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                  Safety Reports Queue ({data.reports.length})
                </h2>
                {data.reports.length === 0 ? (
                  <p className="text-xs text-[#6B5478]">No safety reports pending review.</p>
                ) : (
                  <div className="space-y-3">
                    {data.reports.map((rep) => (
                      <div key={rep.id} className="rounded-2xl border border-[#381B45]/10 p-4 text-xs dark:border-white/10">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">
                            {rep.reportedName} · <span className="uppercase text-[#FF647C]">{rep.category}</span>
                          </span>
                          <span className="text-[#6B5478]">{rep.status}</span>
                        </div>
                        <p className="mt-1.5 text-[#4A3654] dark:text-[#D5C3DE]">{rep.details}</p>
                        {rep.status === 'open' && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() =>
                                runModeration({
                                  targetUserId: rep.reportedUserId,
                                  reportId: rep.id,
                                  actionType: 'suspend',
                                  reason: `Confirmed ${rep.category} report #${rep.id}`,
                                })
                              }
                            >
                              <UserX className="h-3.5 w-3.5" />
                              <span>Suspend Account</span>
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                runModeration({
                                  targetUserId: rep.reportedUserId,
                                  reportId: rep.id,
                                  actionType: 'dismiss_report',
                                  reason: `Reviewed report #${rep.id} — no violation found`,
                                })
                              }
                            >
                              Dismiss Report
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="space-y-4">
                <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                  Pending Verifications ({data.pendingVerifications.length})
                </h2>
                {data.pendingVerifications.length === 0 ? (
                  <p className="text-xs text-[#6B5478]">No pending verification submissions.</p>
                ) : (
                  <div className="space-y-3">
                    {data.pendingVerifications.map((v) => (
                      <div key={v.id} className="flex items-center justify-between rounded-2xl border border-[#381B45]/10 p-4 text-xs dark:border-white/10">
                        <div>
                          <p className="font-semibold">{v.displayName}</p>
                          <p className="text-[#6B5478]">{v.method} · {new Date(v.submittedAt).toLocaleDateString()}</p>
                        </div>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() =>
                            runModeration({
                              targetUserId: v.userId,
                              verificationId: v.id,
                              actionType: 'approve_verification',
                              reason: `Approved ${v.method}`,
                            })
                          }
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Approve</span>
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="space-y-4 lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <IndianRupee className="h-4 w-4 text-[#FF2D8D]" />
                    <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                      Pending UPI QR Payments ({(data.pendingUpiPayments || []).length})
                    </h2>
                  </div>
                  <span className="text-[11px] font-medium text-[#6B5478] dark:text-[#B59EC2]">
                    Verify bank UTR against sridharvalla037-6@okicici before activating subscription
                  </span>
                </div>
                {(data.pendingUpiPayments || []).length === 0 ? (
                  <p className="text-xs text-[#6B5478]">No pending UPI QR UTR submissions to verify.</p>
                ) : (
                  <div className="space-y-3">
                    {(data.pendingUpiPayments || []).map((up) => (
                      <div
                        key={up.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#381B45]/10 p-4 text-xs dark:border-white/10"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                              {up.displayName} ({up.email})
                            </p>
                            <span className="rounded-md bg-[#FF2D8D]/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[#FF2D8D]">
                              {up.tier} · {up.billingCycle}
                            </span>
                            <span className="font-bold text-[#240047] dark:text-[#27B8FF]">
                              {formatInr(up.amountInr)}
                            </span>
                          </div>
                          <p className="font-mono text-[11px] text-[#5E476B] dark:text-[#C5B2D1]">
                            UTR: {up.utrRef} · Invoice: {up.invoiceNumber} ·{' '}
                            {new Date(up.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => reviewUpiPayment(up.id, 'approve')}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Verify & Activate</span>
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => reviewUpiPayment(up.id, 'reject')}
                          >
                            Reject
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}

          {tab === 'algorithm' && weights && (
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="space-y-5 p-6">
                <div className="flex items-center gap-2">
                  <Sliders className="h-5 w-5 text-[#FF647C]" />
                  <h2 className="font-display text-xl font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                    AnbuMatch AI™ Configurable Weights
                  </h2>
                </div>
                <p className="text-xs text-[#6B5478] dark:text-[#B59EC2]">
                  Adjust relative weights dynamically. Protected traits (caste, religion, income) are strictly excluded at
                  the engine level.
                </p>

                {(
                  [
                    ['relationshipIntentions', 'Relationship Intentions (Default 25%)'],
                    ['sharedValuesLifestyle', 'Shared Values & Lifestyle (Default 20%)'],
                    ['interestsHobbies', 'Interests & Hobbies (Default 15%)'],
                    ['communicationStyle', 'Communication Compatibility (Default 15%)'],
                    ['locationDistance', 'Location & Distance (Default 10%)'],
                    ['languagePreferences', 'Language Preferences (Default 10%)'],
                    ['mutualInteraction', 'Mutual Interaction Signals (Default 5%)'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <div className="flex justify-between text-xs">
                      <span className="font-medium">{label}</span>
                      <span className="font-semibold tabular-nums text-[#FF647C]">{weights[key]}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={50}
                      value={weights[key]}
                      onChange={(e) => setWeights({ ...weights, [key]: Number(e.target.value) })}
                      className="mt-1.5 w-full accent-[#381B45] dark:accent-[#E9B96E]"
                    />
                  </div>
                ))}

                <div className="flex flex-wrap gap-3 pt-1">
                  <Button variant="primary" onClick={saveWeights}>
                    Save Algorithm Weights
                  </Button>
                  <Button variant="outline" onClick={runEdgeScorerPreview} disabled={previewLoading}>
                    <Sparkles className="h-4 w-4 text-[#FF647C]" />
                    <span>{previewLoading ? 'Calculating...' : 'Test Edge Scorer Preview'}</span>
                  </Button>
                </div>
              </Card>

              <Card className="space-y-4 p-6">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                      Server-Side AnbuMatch AI™ Preview
                    </h2>
                    <p className="text-xs text-[#6B5478] dark:text-[#B59EC2]">
                      Test how current weight sliders rank live candidates before publishing
                    </p>
                  </div>
                  {edgePreview && (
                    <span className="text-xs font-medium tabular-nums text-[#6B5478] dark:text-[#B59EC2]">
                      {edgePreview.evaluatedCount} evaluated
                    </span>
                  )}
                </div>

                {!edgePreview ? (
                  <div className="rounded-2xl border border-dashed border-[#381B45]/15 bg-[#FFF9F7] p-6 text-center text-xs text-[#6B5478] dark:border-white/15 dark:bg-[#14091B] dark:text-[#B59EC2]">
                    Click <strong className="text-[#381B45] dark:text-[#FFF9F7]">Test Edge Scorer Preview</strong> to
                    run the weighted AnbuMatch AI™ engine against active candidates using your current slider values.
                  </div>
                ) : edgePreview.dailySoulMatches.length === 0 ? (
                  <p className="text-xs text-[#6B5478] dark:text-[#B59EC2]">
                    No candidates matched hard filters for the current admin profile.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {edgePreview.dailySoulMatches.map((item) => (
                      <div
                        key={item.userId}
                        className="rounded-2xl border border-[#381B45]/10 bg-[#FFF9F7] p-4 text-xs dark:border-white/10 dark:bg-[#14091B]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                              {item.displayName}, {item.age} · {item.city}
                            </p>
                            <p className="text-[11px] text-[#6B5478] dark:text-[#B59EC2]">
                              {item.relationshipIntention} · {item.compatibility.confidence} Confidence
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-display text-xl font-bold tabular-nums text-[#FF647C]">
                              {item.compatibility.overallScore}%
                            </p>
                          </div>
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-[#5E476B] dark:text-[#C5B2D1]">
                          <div className="flex justify-between">
                            <span>Intentions</span>
                            <span className="font-semibold tabular-nums">{item.compatibility.breakdown.relationshipIntentions}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Values &amp; Lifestyle</span>
                            <span className="font-semibold tabular-nums">{item.compatibility.breakdown.sharedValuesLifestyle}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Interests</span>
                            <span className="font-semibold tabular-nums">{item.compatibility.breakdown.interestsHobbies}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Communication</span>
                            <span className="font-semibold tabular-nums">{item.compatibility.breakdown.communicationStyle}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Location</span>
                            <span className="font-semibold tabular-nums">{item.compatibility.breakdown.locationDistance}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Tamil Language</span>
                            <span className="font-semibold tabular-nums">{item.compatibility.breakdown.languagePreferences}%</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}

          {tab === 'pricing' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="space-y-4 p-6">
                <div className="flex items-center gap-2">
                  <IndianRupee className="h-5 w-5 text-[#E9B96E]" />
                  <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                    Configurable Launch Pricing (INR)
                  </h2>
                </div>
                <form onSubmit={savePricing} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium">ANBU Plus Monthly (₹)</label>
                      <Input type="number" value={plusMonthly} onChange={(e) => setPlusMonthly(Number(e.target.value))} className="mt-1" />
                    </div>
                    <div>
                      <label className="text-xs font-medium">ANBU Plus Annual (₹)</label>
                      <Input type="number" value={plusAnnual} onChange={(e) => setPlusAnnual(Number(e.target.value))} className="mt-1" />
                    </div>
                    <div>
                      <label className="text-xs font-medium">ANBU Gold Monthly (₹)</label>
                      <Input type="number" value={goldMonthly} onChange={(e) => setGoldMonthly(Number(e.target.value))} className="mt-1" />
                    </div>
                    <div>
                      <label className="text-xs font-medium">ANBU Gold Annual (₹)</label>
                      <Input type="number" value={goldAnnual} onChange={(e) => setGoldAnnual(Number(e.target.value))} className="mt-1" />
                    </div>
                  </div>
                  <Button type="submit" variant="primary">
                    Update Pricing Tiers
                  </Button>
                </form>
              </Card>

              <Card className="space-y-4 p-6">
                <div className="flex items-center gap-2">
                  <Bell className="h-5 w-5 text-[#FF647C]" />
                  <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                    Notification Broadcast
                  </h2>
                </div>
                <form onSubmit={sendBroadcast} className="space-y-3">
                  <Input
                    value={notifTitle}
                    onChange={(e) => setNotifTitle(e.target.value)}
                    required
                    placeholder="e.g., பொங்கல் நல்வாழ்த்துக்கள்! New Festival Prompts Live"
                  />
                  <Textarea
                    rows={3}
                    value={notifBody}
                    onChange={(e) => setNotifBody(e.target.value)}
                    required
                    placeholder="Write a respectful community announcement..."
                  />
                  <Button type="submit" variant="secondary">
                    Send In-App Notification
                  </Button>
                </form>
              </Card>

              <Card className="space-y-4 p-6 lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                      Razorpay Merchant &amp; UPI Gateway Status
                    </h2>
                    <p className="text-xs text-[#6B5478] dark:text-[#B59EC2]">
                      Server-side credential and merchant verification (secrets stay strictly on backend).
                    </p>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={runRazorpayStatusCheck} disabled={checkingRazorpay}>
                    {checkingRazorpay ? 'Checking...' : 'Verify Razorpay API'}
                  </Button>
                </div>

                {razorpayStatus && (
                  <div className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-[#381B45]/10 p-3 dark:border-white/10">
                      <p className="text-[#6B5478] dark:text-[#B59EC2]">Merchant ID</p>
                      <p className="mt-1 font-mono font-semibold">{razorpayStatus.merchantId}</p>
                    </div>
                    <div className="rounded-xl border border-[#381B45]/10 p-3 dark:border-white/10">
                      <p className="text-[#6B5478] dark:text-[#B59EC2]">Account ID</p>
                      <p className="mt-1 font-mono font-semibold">{razorpayStatus.accountId}</p>
                    </div>
                    <div className="rounded-xl border border-[#381B45]/10 p-3 dark:border-white/10">
                      <p className="text-[#6B5478] dark:text-[#B59EC2]">Direct UPI VPA</p>
                      <p className="mt-1 font-mono font-semibold">{razorpayStatus.upiVpa}</p>
                    </div>
                    <div className="rounded-xl border border-[#381B45]/10 p-3 dark:border-white/10">
                      <p className="text-[#6B5478] dark:text-[#B59EC2]">REST API Auth ({razorpayStatus.keyMode})</p>
                      <p className={`mt-1 font-semibold ${razorpayStatus.apiAuthOk ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        {razorpayStatus.apiAuthOk ? 'Connected & Authenticated' : 'Not Authenticated'}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#6B5478] dark:text-[#B59EC2]">
                        {razorpayStatus.apiStatusMessage}
                      </p>
                    </div>
                  </div>
                )}
              </Card>
            </div>
          )}

          {tab === 'audit' && (
            <Card className="p-6">
              <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                Admin Audit Logs ({data.auditLogs.length})
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#381B45]/10 text-[#6B5478] dark:border-white/10">
                      <th className="py-2 pr-4">Timestamp</th>
                      <th className="py-2 pr-4">Admin ID</th>
                      <th className="py-2 pr-4">Action</th>
                      <th className="py-2">Entity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#381B45]/8 dark:divide-white/8">
                    {data.auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-2.5 pr-4 tabular-nums">{new Date(log.createdAt).toLocaleString()}</td>
                        <td className="py-2.5 pr-4 tabular-nums">#{log.adminUserId}</td>
                        <td className="py-2.5 pr-4 font-medium">{log.action}</td>
                        <td className="py-2.5">{log.entityType} {log.entityId ? `#${log.entityId}` : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
};
