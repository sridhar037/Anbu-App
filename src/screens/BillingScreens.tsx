import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Crown,
  QrCode,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useAnbu } from '../context/AnbuContext.tsx';
import { DEFAULT_PRICING_CONFIG } from '../lib/constants.ts';
import { formatInr } from '../lib/utils.ts';
import { Button, Card, Input } from '../components/ui/Primitives.tsx';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (resp: { error?: { description?: string } }) => void) => void;
    };
  }
}

const UPI_MERCHANT_ID = 'sridharvalla037-6@okicici';
const UPI_QR_IMAGE = '/assets/aistudio/GooglePay_QR__4__600553fb.png';

function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

interface PaymentRecord {
  id: number;
  tier: string;
  billingCycle: string;
  amountInr: number;
  status: string;
  invoiceNumber: string;
  failureReason: string | null;
  createdAt: string;
}

export const PremiumPricingScreen: React.FC = () => {
  const { me, publicConfig, setCheckoutSelection, setScreen, apiFetch, refreshMe, toast, tr } = useAnbu();
  const [cycle, setCycle] = useState<'monthly' | 'annual'>('monthly');
  const pricing = publicConfig?.pricing || DEFAULT_PRICING_CONFIG;
  const currentTier = me?.subscription?.tier || 'free';

  const tiers = [
    {
      id: 'free' as const,
      name: pricing.free.name,
      nameTa: pricing.free.nameTa,
      price: 0,
      tagline: 'Thoughtful essentials — safety tools always included.',
      features: [
        'Create full profile & மனசு Match quiz',
        `Up to ${pricing.free.dailyLikes} daily likes`,
        '3 Daily Soul Matches curated each day',
        'Mutual-match real-time messaging',
        'Standard discovery filters',
        'All block, report, and safety tools free forever',
      ],
    },
    {
      id: 'plus' as const,
      name: pricing.plus.name,
      nameTa: pricing.plus.nameTa,
      price: cycle === 'annual' ? pricing.plus.annualInr : pricing.plus.monthlyInr,
      tagline: 'More depth, visibility, and control.',
      highlight: true,
      features: [
        'Unlimited likes (with anti-spam safeguards)',
        'See everyone who liked your profile',
        `${pricing.plus.superSparksPerWeek} Super Sparks every week`,
        'Rewind skipped profiles (Second Chance)',
        'Expanded AnbuMatch AI™ compatibility insights',
        'Ad-free calm experience',
      ],
    },
    {
      id: 'gold' as const,
      name: pricing.gold.name,
      nameTa: pricing.gold.nameTa,
      price: cycle === 'annual' ? pricing.gold.annualInr : pricing.gold.monthlyInr,
      tagline: 'Priority discovery & privacy-first control.',
      features: [
        'Everything in ANBU Plus',
        `${pricing.gold.superSparksPerWeek} Super Sparks every week`,
        'Optional profile boost & priority discovery',
        'Advanced Tamil & Tanglish AI icebreakers',
        'Enhanced compatibility explanations',
        'Optional Incognito Discovery mode',
      ],
    },
  ];

  const handleCancel = async () => {
    try {
      await apiFetch('/api/payments/cancel', { method: 'POST' });
      await refreshMe();
      toast('Subscription cancelled and returned to ANBU Free.', 'info');
    } catch {
      toast('Could not cancel subscription.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#FF647C]">Proposed Launch Pricing · Admin Configurable</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#381B45] dark:text-[#FFF9F7]">
            {tr('subscriptions_title')}
          </h1>
          <p className="mt-1 text-sm text-[#5E476B] dark:text-[#C5B2D1]">
            Safety, blocking, reporting, and privacy controls are free for all members—never paywalled.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-[#381B45]/8 p-1 dark:bg-white/10">
          {(['monthly', 'annual'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCycle(c)}
              className={`min-h-[40px] rounded-lg px-4 text-xs font-medium transition-colors cursor-pointer ${
                cycle === c
                  ? 'bg-white text-[#381B45] shadow-sm dark:bg-[#381B45] dark:text-white'
                  : 'text-[#6B5478] dark:text-[#C5B2D1]'
              }`}
            >
              {c === 'monthly' ? 'Monthly' : 'Annual (Save ~25%)'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {tiers.map((tier) => {
          const isCurrent = currentTier === tier.id;
          return (
            <Card
              key={tier.id}
              className={`flex flex-col justify-between p-6 ${
                tier.highlight
                  ? 'border-[#FF647C]/50 ring-1 ring-[#FF647C]/25'
                  : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                      {tier.name}
                    </h2>
                    <p className="tamil-text text-xs text-[#6B5478] dark:text-[#B59EC2]">{tier.nameTa}</p>
                  </div>
                  {tier.id === 'gold' ? (
                    <Crown className="h-5 w-5 text-[#E9B96E]" />
                  ) : tier.id === 'plus' ? (
                    <Sparkles className="h-5 w-5 text-[#FF647C]" />
                  ) : (
                    <ShieldCheck className="h-5 w-5 text-[#381B45] dark:text-[#E9B96E]" />
                  )}
                </div>

                <div className="mt-5 flex items-baseline gap-1">
                  <span className="font-display text-4xl font-bold tabular-nums text-[#381B45] dark:text-[#FFF9F7]">
                    {formatInr(tier.price)}
                  </span>
                  <span className="text-xs text-[#6B5478] dark:text-[#B59EC2]">
                    {tier.price === 0 ? 'forever' : cycle === 'annual' ? '/ year' : '/ month'}
                  </span>
                </div>
                <p className="mt-2 text-xs text-[#5E476B] dark:text-[#C5B2D1]">{tier.tagline}</p>

                <ul className="mt-6 space-y-2.5">
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5 text-xs text-[#23102B] dark:text-[#E8DCF0]">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#FF647C]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7">
                {isCurrent ? (
                  <div className="space-y-2">
                    <Button variant="outline" disabled className="w-full">
                      Current Active Plan
                    </Button>
                    {tier.id !== 'free' && (
                      <button
                        type="button"
                        onClick={handleCancel}
                        className="w-full text-center text-xs text-[#6B5478] hover:text-rose-600 cursor-pointer"
                      >
                        Cancel renewal
                      </button>
                    )}
                  </div>
                ) : tier.id === 'free' ? (
                  <Button variant="outline" onClick={handleCancel} className="w-full">
                    Switch to Free
                  </Button>
                ) : (
                  <Button
                    variant={tier.id === 'gold' ? 'gold' : 'secondary'}
                    size="lg"
                    className="w-full"
                    onClick={() => {
                      setCheckoutSelection({ tier: tier.id, billingCycle: cycle });
                      setScreen('checkout');
                    }}
                  >
                    Continue with {tier.name}
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <div className="flex justify-end">
        <Button variant="ghost" onClick={() => setScreen('payment_result')}>
          <Receipt className="h-4 w-4" />
          <span>View Payment History & Invoices</span>
        </Button>
      </div>
    </div>
  );
};

export const PaymentCheckoutScreen: React.FC = () => {
  const { me, publicConfig, checkoutSelection, apiFetch, refreshMe, setPaymentResult, setScreen, toast } = useAnbu();
  const [payMethod, setPayMethod] = useState<'razorpay' | 'upi_qr'>('razorpay');
  const [orderInfo, setOrderInfo] = useState<{
    configured: boolean;
    keyId?: string;
    orderId?: string;
    amountPaise?: number;
    amountInr: number;
    invoiceNumber: string;
    setupMessage?: string;
  } | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [utrInput, setUtrInput] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);

  const pricing = publicConfig?.pricing || DEFAULT_PRICING_CONFIG;
  const fallbackAmountInr =
    checkoutSelection.tier === 'gold'
      ? checkoutSelection.billingCycle === 'annual'
        ? pricing.gold.annualInr
        : pricing.gold.monthlyInr
      : checkoutSelection.billingCycle === 'annual'
      ? pricing.plus.annualInr
      : pricing.plus.monthlyInr;

  const displayAmountInr = orderInfo?.amountInr ?? fallbackAmountInr;
  const displayInvoice = orderInfo?.invoiceNumber ?? `UPI-${checkoutSelection.tier.toUpperCase()}`;

  useEffect(() => {
    setLoading(true);
    setOrderError(null);
    apiFetch<typeof orderInfo>('/api/payments/create-order', {
      method: 'POST',
      body: JSON.stringify(checkoutSelection),
    })
      .then((res) => setOrderInfo(res))
      .catch((err) => {
        const msg = err instanceof Error ? err.message : 'Unable to start Razorpay order.';
        setOrderError(msg);
      })
      .finally(() => setLoading(false));
  }, [apiFetch, checkoutSelection]);

  const handleLaunchRazorpay = async () => {
    if (!orderInfo?.configured || !orderInfo.keyId || !orderInfo.orderId) return;
    setProcessing(true);
    try {
      const loaded = await loadRazorpayCheckoutScript();
      if (!loaded || !window.Razorpay) {
        toast('Could not load Razorpay Checkout SDK. You can pay via Direct UPI QR instead.', 'error');
        setPayMethod('upi_qr');
        setProcessing(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: orderInfo.keyId,
        amount: orderInfo.amountPaise || displayAmountInr * 100,
        currency: 'INR',
        name: 'ANBU அன்பு',
        description: `ANBU ${checkoutSelection.tier.toUpperCase()} (${checkoutSelection.billingCycle})`,
        order_id: orderInfo.orderId,
        prefill: {
          name: me?.profile?.displayName || '',
          email: me?.user?.email || '',
        },
        theme: { color: '#381B45' },
        modal: {
          ondismiss: () => setProcessing(false),
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verified = await apiFetch<{ verified: boolean; payment: PaymentRecord }>('/api/payments/verify', {
              method: 'POST',
              body: JSON.stringify({
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
            await refreshMe();
            setPaymentResult({
              status: 'verified',
              tier: checkoutSelection.tier,
              amountInr: verified.payment.amountInr,
              invoiceNumber: verified.payment.invoiceNumber,
            });
            setScreen('payment_result');
          } catch (err: unknown) {
            setPaymentResult({
              status: 'failed',
              tier: checkoutSelection.tier,
              amountInr: displayAmountInr,
              invoiceNumber: displayInvoice,
              reason: err instanceof Error ? err.message : 'Signature verification failed.',
            });
            setScreen('payment_result');
          } finally {
            setProcessing(false);
          }
        },
      });

      rzp.on('payment.failed', (resp) => {
        setProcessing(false);
        toast(resp.error?.description || 'Razorpay payment failed or cancelled.', 'error');
      });

      rzp.open();
    } catch (error: unknown) {
      setProcessing(false);
      toast(error instanceof Error ? error.message : 'Could not open Razorpay Checkout.', 'error');
    }
  };

  const handleSubmitUpiUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (utrInput.trim().length < 8) {
      toast('Enter your 12-digit UPI Reference / UTR ID after completing payment.', 'error');
      return;
    }
    setProcessing(true);
    try {
      const res = await apiFetch<{ status: 'pending_upi'; payment: PaymentRecord }>(
        '/api/payments/upi-manual-submit',
        {
          method: 'POST',
          body: JSON.stringify({
            ...checkoutSelection,
            utr: utrInput.trim(),
          }),
        }
      );
      await refreshMe();
      setPaymentResult({
        status: 'pending_upi',
        tier: checkoutSelection.tier,
        amountInr: res.payment.amountInr,
        invoiceNumber: res.payment.invoiceNumber,
      });
      setScreen('payment_result');
      toast('UPI Reference submitted for verification!', 'success');
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Unable to submit UPI reference.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  const handleSandboxTest = async (outcome: 'success' | 'failure') => {
    setProcessing(true);
    try {
      const res = await apiFetch<{ status: 'sandbox_preview' | 'failed'; payment: PaymentRecord }>(
        '/api/payments/sandbox-preview',
        {
          method: 'POST',
          body: JSON.stringify({ ...checkoutSelection, outcome }),
        }
      );
      await refreshMe();
      setPaymentResult({
        status: res.status,
        tier: checkoutSelection.tier,
        amountInr: res.payment.amountInr,
        invoiceNumber: res.payment.invoiceNumber,
        reason: res.payment.failureReason || undefined,
      });
      setScreen('payment_result');
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Checkout test failed.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(UPI_MERCHANT_ID);
      setCopiedUpi(true);
      toast(`Copied UPI ID: ${UPI_MERCHANT_ID}`, 'success');
      setTimeout(() => setCopiedUpi(false), 2500);
    } catch {
      toast(`UPI ID: ${UPI_MERCHANT_ID}`, 'info');
    }
  };

  const upiIntentUri = `upi://pay?pa=${encodeURIComponent(UPI_MERCHANT_ID)}&pn=${encodeURIComponent(
    'SRIDHAR V'
  )}&am=${displayAmountInr}&cu=INR&tn=${encodeURIComponent(`ANBU ${checkoutSelection.tier.toUpperCase()} ${displayInvoice}`)}`;

  return (
    <div className="mx-auto max-w-xl space-y-6 pb-8">
      <Button variant="ghost" onClick={() => setScreen('premium_pricing')}>
        ← Back to Plans
      </Button>

      <Card className="p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#381B45]/10 text-[#381B45] dark:bg-[#E9B96E]/20 dark:text-[#E9B96E]">
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7]">
              Checkout · Razorpay &amp; UPI QR
            </h1>
            <p className="text-xs text-[#6B5478] dark:text-[#B59EC2]">
              Pay via Razorpay (UPI / Card / NetBanking) or scan UPI QR ({UPI_MERCHANT_ID})
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-2xl bg-[#381B45]/5 p-4 dark:bg-white/6">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium capitalize">
              ANBU {checkoutSelection.tier} ({checkoutSelection.billingCycle})
            </span>
            <span className="font-display text-xl font-bold tabular-nums text-[#381B45] dark:text-[#E9B96E]">
              {formatInr(displayAmountInr)}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#6B5478] dark:text-[#B59EC2]">
            Ref: {displayInvoice} · INR (Google Pay / PhonePe / Paytm / Cards)
          </p>
        </div>

        {/* Method Switcher */}
        <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-xl bg-[#381B45]/8 p-1 dark:bg-white/10">
          <button
            type="button"
            onClick={() => setPayMethod('razorpay')}
            className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              payMethod === 'razorpay'
                ? 'bg-white text-[#381B45] shadow-sm dark:bg-[#381B45] dark:text-white'
                : 'text-[#6B5478] dark:text-[#C5B2D1]'
            }`}
          >
            <CreditCard className="h-4 w-4" />
            <span>Razorpay Checkout</span>
          </button>
          <button
            type="button"
            onClick={() => setPayMethod('upi_qr')}
            className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              payMethod === 'upi_qr'
                ? 'bg-white text-[#381B45] shadow-sm dark:bg-[#381B45] dark:text-white'
                : 'text-[#6B5478] dark:text-[#C5B2D1]'
            }`}
          >
            <QrCode className="h-4 w-4" />
            <span>Scan UPI QR</span>
          </button>
        </div>

        {payMethod === 'razorpay' ? (
          loading ? (
            <div className="mt-6 h-32 animate-pulse rounded-2xl bg-[#381B45]/8 dark:bg-white/8" />
          ) : orderInfo?.configured ? (
            <div className="mt-6 space-y-4">
              <p className="text-xs leading-relaxed text-[#4A3654] dark:text-[#D5C3DE]">
                Razorpay Order <strong className="tabular-nums">{orderInfo.orderId}</strong> is ready on the server.
                Supports Google Pay, PhonePe, Paytm, Cards &amp; NetBanking. Access activates strictly after server
                HMAC-SHA256 verification.
              </p>
              <Button
                variant="primary"
                size="lg"
                disabled={processing}
                className="w-full"
                onClick={handleLaunchRazorpay}
              >
                {processing ? 'Opening Razorpay...' : `Pay ${formatInr(displayAmountInr)} via Razorpay`}
              </Button>
              <Button type="button" variant="outline" className="w-full" onClick={() => setPayMethod('upi_qr')}>
                <QrCode className="h-4 w-4" />
                <span>Or Pay Directly via UPI QR ({UPI_MERCHANT_ID})</span>
              </Button>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              <div className="rounded-2xl border border-[#E9B96E]/50 bg-[#E9B96E]/15 p-4 text-xs leading-relaxed text-[#381B45] dark:text-[#F8EFFB]">
                <p className="font-semibold">
                  {orderError ? 'Razorpay API Unavailable for Current Keys' : 'Live Razorpay Credentials Not Configured'}
                </p>
                <p className="mt-1">
                  {orderError || orderInfo?.setupMessage} You can pay immediately using the{' '}
                  <strong>Scan UPI QR</strong> option below.
                </p>
              </div>

              <Button type="button" variant="secondary" size="lg" className="w-full" onClick={() => setPayMethod('upi_qr')}>
                <QrCode className="h-4 w-4" />
                <span>Switch to UPI QR Payment ({UPI_MERCHANT_ID})</span>
              </Button>

              {!orderInfo?.configured && !orderError && (
                <div className="space-y-2.5 border-t border-[#381B45]/10 pt-4 dark:border-white/10">
                  <p className="text-xs font-medium text-[#6B5478] dark:text-[#B59EC2]">
                    Server Sandbox Preview (clearly labeled test — no live charge):
                  </p>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <Button variant="secondary" disabled={processing} onClick={() => handleSandboxTest('success')}>
                      Test Verified Activation
                    </Button>
                    <Button variant="outline" disabled={processing} onClick={() => handleSandboxTest('failure')}>
                      Test Payment Failure Recovery
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )
        ) : (
          <div className="mt-6 space-y-5">
            <div className="flex flex-col items-center rounded-2xl border border-[#381B45]/12 bg-white p-5 text-center dark:border-white/12 dark:bg-[#14091B]">
              <p className="text-xs font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                Scan with Google Pay, PhonePe, Paytm, or any UPI app
              </p>
              <div className="mt-3 overflow-hidden rounded-2xl border border-[#381B45]/10 bg-white p-2 shadow-sm">
                <img
                  src={UPI_QR_IMAGE}
                  alt="Google Pay UPI QR for SRIDHAR V (sridharvalla037-6@okicici)"
                  className="h-64 w-auto object-contain"
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <code className="rounded-xl bg-[#381B45]/8 px-3 py-1.5 text-xs font-semibold text-[#381B45] dark:bg-white/10 dark:text-[#E9B96E]">
                  {UPI_MERCHANT_ID}
                </code>
                <Button type="button" variant="outline" size="sm" onClick={handleCopyUpi}>
                  <Copy className="h-3.5 w-3.5" />
                  <span>{copiedUpi ? 'Copied' : 'Copy UPI ID'}</span>
                </Button>
              </div>

              <a
                href={upiIntentUri}
                className="mt-3 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#381B45] px-4 text-xs font-semibold text-white hover:bg-[#4F2960] dark:bg-[#FF2D8D]"
              >
                <Smartphone className="h-4 w-4" />
                <span>Open UPI App to Pay {formatInr(displayAmountInr)}</span>
              </a>
            </div>

            <form onSubmit={handleSubmitUpiUtr} className="space-y-3 rounded-2xl border border-[#381B45]/10 p-4 dark:border-white/10">
              <label htmlFor="upi-utr" className="block text-xs font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                Step 2: Enter your 12-digit UPI Transaction / UTR ID
              </label>
              <Input
                id="upi-utr"
                required
                minLength={8}
                maxLength={36}
                value={utrInput}
                onChange={(e) => setUtrInput(e.target.value)}
                placeholder="e.g., 432198765432"
              />
              <p className="text-[11px] text-[#6B5478] dark:text-[#B59EC2]">
                For security, your ANBU {checkoutSelection.tier.toUpperCase()} subscription activates immediately after
                admin verification of this UTR in our billing queue.
              </p>
              <Button type="submit" variant="secondary" size="lg" disabled={processing} className="w-full">
                {processing ? 'Submitting Reference...' : `Submit UPI Payment (${formatInr(displayAmountInr)})`}
              </Button>
            </form>
          </div>
        )}
      </Card>
    </div>
  );
};

export const PaymentResultScreen: React.FC = () => {
  const { me, paymentResult, setPaymentResult, apiFetch, refreshMe, setScreen, toast } = useAnbu();
  const [history, setHistory] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [reconciling, setReconciling] = useState(false);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ payments: PaymentRecord[] }>('/api/payments/history');
      setHistory(res.payments || []);
    } catch {
      toast('Could not load billing history.', 'error');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, toast]);

  const handleReconcile = useCallback(
    async (silent = false) => {
      setReconciling(true);
      try {
        const res = await apiFetch<{
          reconciled: boolean;
          reconciledPayment?: PaymentRecord | null;
          payments: PaymentRecord[];
          message: string;
        }>('/api/payments/reconcile', { method: 'POST' });
        setHistory(res.payments || []);
        await refreshMe();
        if (res.reconciled && res.reconciledPayment) {
          setPaymentResult({
            status: 'verified',
            tier: res.reconciledPayment.tier,
            amountInr: res.reconciledPayment.amountInr,
            invoiceNumber: res.reconciledPayment.invoiceNumber,
          });
          toast(res.message, 'success');
        } else if (!silent) {
          toast(res.message, 'info');
        }
      } catch (error: unknown) {
        if (!silent) {
          toast(error instanceof Error ? error.message : 'Unable to refresh payment status.', 'error');
        }
      } finally {
        setReconciling(false);
      }
    },
    [apiFetch, refreshMe, setPaymentResult, toast]
  );

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const hasPendingOrCreated = history.some(
    (p) => p.status === 'created' || p.status === 'pending_upi_review'
  );
  const isAdmin = me?.user?.role === 'admin';

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      {paymentResult && (
        <Card className="p-6 text-center">
          {paymentResult.status === 'failed' ? (
            <>
              <XCircle className="mx-auto h-12 w-12 text-rose-600" />
              <h1 className="mt-3 font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                Payment Could Not Be Completed
              </h1>
              <p className="mt-1 text-sm text-[#5E476B] dark:text-[#C5B2D1]">
                {paymentResult.reason || 'Your payment was not verified by the server. No premium entitlement was charged.'}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Button variant="secondary" onClick={() => setScreen('checkout')}>
                  <RefreshCw className="h-4 w-4" />
                  <span>Retry Checkout</span>
                </Button>
                <Button variant="outline" onClick={() => setScreen('help_support')}>
                  Contact Billing Support
                </Button>
              </div>
            </>
          ) : paymentResult.status === 'pending_upi' ? (
            <>
              <Clock className="mx-auto h-12 w-12 text-amber-500" />
              <h1 className="mt-3 font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                UPI Reference Submitted for Review
              </h1>
              <p className="mt-1 text-sm text-[#5E476B] dark:text-[#C5B2D1]">
                ANBU {paymentResult.tier.toUpperCase()} · {formatInr(paymentResult.amountInr)} · Ref{' '}
                <strong className="tabular-nums">{paymentResult.invoiceNumber}</strong>
              </p>
              <p className="mt-2 text-xs text-[#6B5478] dark:text-[#B59EC2]">
                Once verified by the ANBU Admin billing team, your subscription activates automatically.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Button variant="secondary" disabled={reconciling} onClick={() => void handleReconcile(false)}>
                  <RefreshCw className={`h-4 w-4 ${reconciling ? 'animate-spin' : ''}`} />
                  <span>{reconciling ? 'Checking Status...' : 'Check Confirmation Status'}</span>
                </Button>
                {isAdmin && (
                  <Button variant="outline" onClick={() => setScreen('admin')}>
                    Open Admin UPI Approval Queue
                  </Button>
                )}
                <Button variant="primary" onClick={() => setScreen('discover')}>
                  Return to Discover
                </Button>
              </div>
            </>
          ) : (
            <>
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              <h1 className="mt-3 font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                {paymentResult.status === 'sandbox_preview'
                  ? 'Sandbox Preview Activated'
                  : 'Subscription Verified & Active'}
              </h1>
              <p className="mt-1 text-sm text-[#5E476B] dark:text-[#C5B2D1]">
                ANBU {paymentResult.tier.toUpperCase()} · {formatInr(paymentResult.amountInr)} · Invoice{' '}
                <strong className="tabular-nums">{paymentResult.invoiceNumber}</strong>
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Button variant="primary" onClick={() => setScreen('discover')}>
                  Explore Discover
                </Button>
                <Button variant="outline" onClick={() => setScreen('connections')}>
                  See Who Liked You
                </Button>
              </div>
            </>
          )}
        </Card>
      )}

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#381B45] dark:text-[#FFF9F7]">
              Payment History &amp; Invoices
            </h2>
            <p className="text-xs text-[#6B5478] dark:text-[#B59EC2]">
              Server-verified transactions, pending UPI reviews, refunds, and billing receipts
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={hasPendingOrCreated ? 'secondary' : 'outline'}
              size="sm"
              disabled={reconciling}
              onClick={() => void handleReconcile(false)}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${reconciling ? 'animate-spin' : ''}`} />
              <span>{reconciling ? 'Syncing...' : 'Verify / Refresh Status'}</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => setScreen('premium_pricing')}>
              Manage Plan
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="mt-4 h-24 animate-pulse rounded-2xl bg-[#381B45]/8 dark:bg-white/8" />
        ) : history.length === 0 ? (
          <p className="mt-6 text-center text-sm text-[#6B5478]">No transactions recorded yet.</p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#381B45]/10 text-[#6B5478] dark:border-white/10 dark:text-[#B59EC2]">
                  <th className="py-2.5 pr-4 font-medium">Invoice</th>
                  <th className="py-2.5 pr-4 font-medium">Plan</th>
                  <th className="py-2.5 pr-4 font-medium">Amount</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#381B45]/8 dark:divide-white/8">
                {history.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 pr-4 font-mono tabular-nums">{p.invoiceNumber}</td>
                    <td className="py-3 pr-4 capitalize">
                      ANBU {p.tier} ({p.billingCycle})
                    </td>
                    <td className="py-3 pr-4 font-semibold tabular-nums">{formatInr(p.amountInr)}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`font-medium ${
                          p.status === 'failed'
                            ? 'text-rose-600'
                            : p.status === 'refunded' ||
                              p.status === 'pending_upi_review' ||
                              p.status === 'created'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {p.status === 'failed'
                          ? 'Failed'
                          : p.status === 'refunded'
                          ? 'Refunded'
                          : p.status === 'pending_upi_review'
                          ? 'Pending Admin UPI Review'
                          : p.status === 'created'
                          ? 'Awaiting Confirmation'
                          : p.status === 'sandbox_preview'
                          ? 'Sandbox Test'
                          : 'Verified & Active'}
                      </span>
                    </td>
                    <td className="py-3 tabular-nums text-[#6B5478]">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="flex items-start gap-2.5 rounded-2xl bg-[#381B45]/5 p-4 text-xs text-[#5E476B] dark:bg-white/6 dark:text-[#C5B2D1]">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E9B96E]" />
        <p>
          Completed a Razorpay or UPI payment that still shows <strong>Awaiting Confirmation</strong>? Tap{' '}
          <strong>Verify / Refresh Status</strong> above to sync directly with Razorpay servers, or approve submitted
          Direct UPI UTRs in the Admin Dashboard. Signed webhooks at <code>/api/webhooks/razorpay</code> also activate
          plans automatically.
        </p>
      </div>
    </div>
  );
};
