import { useEffect, useState } from 'react';
import { CheckCircle2, Lock, ShieldCheck, Trash2, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  BagItem,
  PaymentConfigResponse,
  PaymentMethod,
  PaymentStatus,
  ShippingRegion,
} from '../types/studio';
import { calculateBagSummary } from '../utils/pricing';
import { isValidIndianMobile, sanitizeInput } from '../utils/storage';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

interface BagDrawerProps {
  open: boolean;
  bag: BagItem[];
  shippingRegion: ShippingRegion;
  paymentMethod: PaymentMethod;
  user: User | null;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onSetShippingRegion: (region: ShippingRegion) => void;
  onSetPaymentMethod: (method: PaymentMethod) => void;
  onSignIn: () => Promise<boolean>;
  onCompleteOrder: (params: {
    customerName: string;
    customerPhone: string;
    region: ShippingRegion;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
    paymentRef: string;
    subtotal: number;
    shippingCost: number;
    totalPayable: number;
  }) => Promise<string>;
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function BagDrawer({
  open,
  bag,
  shippingRegion,
  paymentMethod,
  user,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onSetShippingRegion,
  onSetPaymentMethod,
  onSignIn,
  onCompleteOrder,
}: BagDrawerProps) {
  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [orderSuccessRef, setOrderSuccessRef] = useState<string | null>(null);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfigResponse>({
    mode: 'sandbox',
    keyId: null,
    currency: 'INR',
  });

  useEffect(() => {
    if (user?.displayName && !customerName) {
      setCustomerName(user.displayName);
    }
  }, [user, customerName]);

  useEffect(() => {
    if (!open) {
      setFormError(null);
      setOrderSuccessRef(null);
      return;
    }
    fetch('/api/payments/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PaymentConfigResponse | null) => {
        if (data && data.currency) setPaymentConfig(data);
      })
      .catch(() => {
        // Fallback to sandbox config
      });
  }, [open]);

  if (!open) return null;

  const totals = calculateBagSummary(bag, shippingRegion);
  const effectivePaymentMethod: PaymentMethod =
    totals.has3DPrint && paymentMethod === 'cod' ? 'razorpay' : paymentMethod;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (bag.length === 0) {
      setFormError('Your studio bag is empty.');
      return;
    }

    const cleanName = sanitizeInput(customerName, 100);
    const cleanPhone = sanitizeInput(customerPhone, 20);
    if (cleanName.length < 2) {
      setFormError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!isValidIndianMobile(cleanPhone)) {
      setFormError('Enter a valid 10-digit Indian mobile number (e.g. 9876543210).');
      return;
    }

    setSubmitting(true);
    try {
      let paymentStatus: PaymentStatus = 'cod_due';
      let paymentRef = 'COD-AT-DELIVERY';

      if (effectivePaymentMethod !== 'cod') {
        const receipt = `pp_${Date.now().toString().slice(-8)}`;
        const createRes = await fetch('/api/payments/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: bag,
            shippingRegion,
            amountINR: totals.totalPayable,
            receipt,
          }),
        });
        const orderData = await createRes.json();
        if (!createRes.ok) {
          throw new Error(orderData?.error || 'Could not initialize payment order.');
        }

        if (orderData.mode === 'live' && orderData.keyId) {
          const loaded = await loadRazorpayScript();
          if (!loaded || !window.Razorpay) {
            throw new Error('Razorpay checkout script failed to load.');
          }

          const verifiedRef = await new Promise<string>((resolve, reject) => {
            const rzp = new window.Razorpay!({
              key: orderData.keyId,
              amount: orderData.amountPaise,
              currency: 'INR',
              name: 'PosterPop Studio',
              description: 'Custom 3D Prints & Samurai Art',
              order_id: orderData.orderId,
              prefill: {
                name: cleanName,
                contact: cleanPhone,
                email: user?.email || undefined,
              },
              theme: { color: '#C83E2B' },
              handler: async (resp: {
                razorpay_order_id: string;
                razorpay_payment_id: string;
                razorpay_signature: string;
              }) => {
                try {
                  const verifyRes = await fetch('/api/payments/verify', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      orderId: resp.razorpay_order_id,
                      paymentId: resp.razorpay_payment_id,
                      signature: resp.razorpay_signature,
                    }),
                  });
                  const verifyData = await verifyRes.json();
                  if (!verifyRes.ok || !verifyData.verified) {
                    reject(new Error('Payment signature verification failed.'));
                  } else {
                    resolve(verifyData.paymentRef);
                  }
                } catch (err) {
                  reject(err);
                }
              },
              modal: {
                ondismiss: () => reject(new Error('Payment cancelled before completion.')),
              },
            });
            rzp.open();
          });

          paymentStatus = 'paid';
          paymentRef = verifiedRef;
        } else {
          // Server-signed sandbox verification
          const verifyRes = await fetch('/api/payments/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderId: orderData.orderId,
              paymentId: orderData.sandboxToken?.paymentId,
              signature: orderData.sandboxToken?.signature,
            }),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok || !verifyData.verified) {
            throw new Error(verifyData?.error || 'Sandbox payment verification failed.');
          }
          paymentStatus = 'paid';
          paymentRef = verifyData.paymentRef;
        }
      }

      const orderNumber = await onCompleteOrder({
        customerName: cleanName,
        customerPhone: cleanPhone,
        region: shippingRegion,
        paymentMethod: effectivePaymentMethod,
        paymentStatus,
        paymentRef,
        subtotal: totals.subtotal,
        shippingCost: totals.shippingCost,
        totalPayable: totals.totalPayable,
      });
      setOrderSuccessRef(orderNumber);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to complete checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#18181B]/55"
      role="dialog"
      aria-modal="true"
      aria-label="Studio Bag and Checkout"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-[#EAEAE6]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EAEAE6] flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-lg text-[#18181B]">Studio Bag</h2>
            <p className="text-xs text-[#52525B] tabular-nums">
              {bag.reduce((sum, i) => sum + i.qty, 0)} items · Dispatched from Gwalior
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag"
            className="p-2 rounded-full hover:bg-[#F7F7F5] text-[#52525B] hover:text-[#18181B]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {orderSuccessRef ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
              <h3 className="font-display font-bold text-lg text-[#18181B]">Order Confirmed</h3>
              <p className="text-xs font-mono font-semibold text-emerald-800">{orderSuccessRef}</p>
              <p className="text-sm text-[#52525B]">
                {user
                  ? 'Saved to your PosterPop account. Track slicing and dispatch status in Orders.'
                  : 'Recorded in this browser session. Sign in with Google to sync future orders across devices.'}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 px-6 py-3 min-h-[44px] rounded-full bg-[#111111] hover:bg-[#C83E2B] text-white text-sm font-semibold transition-colors"
              >
                Continue Exploring
              </button>
            </div>
          ) : bag.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <p className="font-display font-semibold text-base text-[#18181B]">
                Your bag is empty
              </p>
              <p className="text-xs text-[#52525B]">
                Add a custom 3D print quote or a 300 GSM samurai poster to begin checkout.
              </p>
            </div>
          ) : (
            <>
              {/* Free Shipping Progress Indicator */}
              <div className="rounded-2xl border border-[#E4E6EB] bg-[#F8FAFC] p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#111111]">
                    {totals.isFreeShipping
                      ? 'Unlocked FREE tracked courier across India'
                      : `Add ₹${totals.freeShipRemaining.toLocaleString('en-IN')} more for FREE shipping`}
                  </span>
                  <span className="font-semibold text-[#C83E2B] tabular-nums">
                    {totals.freeShipPct}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#E4E6EB] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      totals.isFreeShipping ? 'bg-[#059669]' : 'bg-[#C83E2B]'
                    }`}
                    style={{ width: `${totals.freeShipPct}%` }}
                  />
                </div>
              </div>

              {/* Bag Items */}
              <div className="space-y-3">
                {bag.map((item) => (
                  <div
                    key={item.key}
                    className="rounded-2xl border border-[#E5E7EB] bg-white p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#18181B] truncate">{item.title}</p>
                      <p className="text-[11px] text-[#52525B] mt-0.5 leading-snug">{item.meta}</p>
                      <div className="mt-2.5 flex items-center gap-2">
                        <div className="inline-flex rounded-xl border border-[#D4D6DC] bg-white overflow-hidden">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, -1)}
                            aria-label={`Decrease quantity for ${item.title}`}
                            className="w-9 h-8 text-sm font-bold text-[#111111] hover:bg-[#F5F6F8]"
                          >
                            −
                          </button>
                          <span className="w-9 h-8 flex items-center justify-center text-xs font-mono font-semibold tabular-nums">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, 1)}
                            aria-label={`Increase quantity for ${item.title}`}
                            className="w-9 h-8 text-sm font-bold text-[#111111] hover:bg-[#F5F6F8]"
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.key)}
                          aria-label={`Remove ${item.title}`}
                          className="p-1 text-[#71717A] hover:text-[#C83E2B]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono font-bold text-sm text-[#18181B] tabular-nums">
                        ₹{(item.unitPrice * item.qty).toLocaleString('en-IN')}
                      </p>
                      <p className="text-[10px] text-[#71717A] font-mono tabular-nums">
                        ₹{item.unitPrice.toLocaleString('en-IN')} ea
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Cloud Sync Banner for Guests */}
              {!user && (
                <div className="rounded-2xl border border-[#EAEAE6] bg-[#FAF7F6] p-3.5 flex items-center justify-between gap-3">
                  <div className="text-xs text-[#52525B]">
                    <span className="font-semibold text-[#18181B] block">
                      Sync orders to your account
                    </span>
                    Sign in with Google to save order tracking in the cloud.
                  </div>
                  <button
                    type="button"
                    onClick={() => void onSignIn()}
                    className="px-3 py-1.5 rounded-full bg-[#18181B] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    Sign In
                  </button>
                </div>
              )}

              {/* Checkout Form */}
              <form id="bag-checkout-form" onSubmit={handlePlaceOrder} className="space-y-4">
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[#18181B]">Delivery Region</span>
                  <div className="grid grid-cols-2 rounded-xl border border-[#E4E6EB] bg-[#F5F6F8] p-1 gap-1">
                    <button
                      type="button"
                      onClick={() => onSetShippingRegion('mp')}
                      className={`py-2.5 min-h-[40px] rounded-lg text-xs sm:text-sm tabular-nums transition-colors ${
                        shippingRegion === 'mp'
                          ? 'font-semibold bg-[#111111] text-white'
                          : 'font-medium text-[#52525B]'
                      }`}
                    >
                      Madhya Pradesh (₹49)
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetShippingRegion('india')}
                      className={`py-2.5 min-h-[40px] rounded-lg text-xs sm:text-sm tabular-nums transition-colors ${
                        shippingRegion === 'india'
                          ? 'font-semibold bg-[#111111] text-white'
                          : 'font-medium text-[#52525B]'
                      }`}
                    >
                      Rest of India (₹99)
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[#111111]">Payment Method</span>
                  <div className="grid grid-cols-2 rounded-xl border border-[#E4E6EB] bg-[#F5F6F8] p-1 gap-1">
                    <button
                      type="button"
                      onClick={() => onSetPaymentMethod('razorpay')}
                      className={`py-2.5 min-h-[40px] rounded-lg text-xs sm:text-sm transition-colors ${
                        effectivePaymentMethod !== 'cod'
                          ? 'font-semibold bg-[#111111] text-white'
                          : 'font-medium text-[#52525B]'
                      }`}
                    >
                      Razorpay / UPI
                    </button>
                    <button
                      type="button"
                      disabled={totals.has3DPrint}
                      onClick={() => onSetPaymentMethod('cod')}
                      className={`py-2.5 min-h-[40px] rounded-lg text-xs sm:text-sm transition-colors ${
                        effectivePaymentMethod === 'cod'
                          ? 'font-semibold bg-[#111111] text-white'
                          : 'font-medium text-[#52525B]'
                      }`}
                    >
                      {totals.has3DPrint ? 'COD (Posters only)' : 'Cash on Delivery'}
                    </button>
                  </div>
                  {totals.has3DPrint && (
                    <p className="text-[11px] text-[#52525B]">
                      Custom 3D prints require prepaid verification before slicing.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <label htmlFor="bag-customer-name" className="block space-y-1">
                    <span className="text-xs font-semibold text-[#18181B]">Full Name</span>
                    <input
                      id="bag-customer-name"
                      name="customerName"
                      type="text"
                      autoComplete="name"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Aarav Sharma"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E5E7EB] text-sm text-[#18181B] focus:outline-none focus:border-[#18181B]"
                    />
                  </label>
                  <label htmlFor="bag-customer-phone" className="block space-y-1">
                    <span className="text-xs font-semibold text-[#18181B]">
                      WhatsApp / Mobile Number (India)
                    </span>
                    <input
                      id="bag-customer-phone"
                      name="customerPhone"
                      type="tel"
                      autoComplete="tel-national"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="10-digit mobile e.g. 9876543210"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E5E7EB] text-sm font-mono text-[#18181B] focus:outline-none focus:border-[#18181B]"
                    />
                  </label>
                </div>

                {formError && (
                  <p role="alert" className="text-xs font-medium text-[#C83E2B]">
                    {formError}
                  </p>
                )}

                <div className="rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB] p-4 space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#52525B]">
                    <span>Items Subtotal</span>
                    <span className="font-mono font-semibold text-[#18181B] tabular-nums">
                      ₹{totals.subtotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#52525B]">
                    <span>Courier Shipping</span>
                    <span className="font-mono font-semibold text-[#18181B] tabular-nums">
                      {totals.shippingCost === 0
                        ? 'FREE'
                        : `₹${totals.shippingCost.toLocaleString('en-IN')}`}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-[#EAEAE6] flex justify-between text-sm font-bold text-[#18181B]">
                    <span>Total Payable</span>
                    <span className="font-mono tabular-nums">
                      ₹{totals.totalPayable.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-[#52525B]">
                  {paymentConfig.mode === 'live' ? (
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#52525B] shrink-0" />
                  )}
                  <span>
                    {paymentConfig.mode === 'live'
                      ? 'HMAC-verified live Razorpay gateway active.'
                      : 'Server-verified sandbox checkout active (add Razorpay keys in Secrets for live UPI).'}
                  </span>
                </div>
              </form>
            </>
          )}
        </div>

        {/* Sticky Footer CTA */}
        {!orderSuccessRef && bag.length > 0 && (
          <div className="p-5 border-t border-[#EAEAE6] bg-white">
              <button
              type="submit"
              form="bag-checkout-form"
              disabled={submitting}
              data-testid="place-order-btn"
              className="w-full py-4 px-6 min-h-[52px] rounded-full bg-[#C83E2B] hover:bg-[#A93221] text-white text-sm sm:text-base font-semibold transition-colors tabular-nums"
            >
              {submitting
                ? 'Verifying Payment...'
                : effectivePaymentMethod === 'cod'
                  ? `Place COD Order · ₹${totals.totalPayable.toLocaleString('en-IN')}`
                  : `Pay ₹${totals.totalPayable.toLocaleString('en-IN')} & Confirm Order`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
