import { useEffect, useRef, useState } from 'react';
import { Trash2, Upload, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import { POLICIES_CONTENT, SIZE_SPECS } from '../data/catalog';
import type {
  PolicyKey,
  PosterAngle,
  PosterProduct,
  PosterSize,
  SavedQuoteRecord,
  StudioInquiryRecord,
  StudioOrderRecord,
} from '../types/studio';
import { canCustomerCancelOrder, ORDER_STATUS_LABELS } from '../utils/payment';
import { getPosterPrice } from '../utils/pricing';
import { sanitizeInput } from '../utils/storage';

interface PhotoInspectorModalProps {
  poster: PosterProduct | null;
  artUrl: string;
  onClose: () => void;
  onSelectSize: (posterId: string, size: PosterSize) => void;
  onSelectFrame: (posterId: string, withFrame: boolean) => void;
  onAddToBag: (posterId: string) => void;
}

export function PhotoInspectorModal({
  poster,
  artUrl,
  onClose,
  onSelectSize,
  onSelectFrame,
  onAddToBag,
}: PhotoInspectorModalProps) {
  const [angle, setAngle] = useState<PosterAngle>('straight');
  const [customPhotoUrl, setCustomPhotoUrl] = useState<string | null>(null);
  const uploadRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setAngle('straight');
    setCustomPhotoUrl(null);
  }, [poster?.id]);

  if (!poster) return null;

  const spec = SIZE_SPECS[poster.selectedSize] || SIZE_SPECS.A3;
  const price = getPosterPrice(poster.selectedSize, poster.withFrame);
  const displaySrc = customPhotoUrl || artUrl;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCustomPhotoUrl(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#18181B]/60"
      role="dialog"
      aria-modal="true"
      aria-label={`Inspect ${poster.title}`}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-2xl rounded-3xl bg-white border border-[#EAEAE6] overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-[#EAEAE6] flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-lg text-[#18181B]">{poster.title}</h3>
            <p className="text-xs text-[#52525B] font-mono tabular-nums">
              {spec.label} ({spec.dims}) · 300 GSM Matte ·{' '}
              {poster.withFrame ? 'Matte Black Frame' : 'Unframed Print'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="p-2 rounded-full hover:bg-[#F7F7F5] text-[#52525B]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-[#E4E6EB] bg-[#F5F6F8] p-1 gap-1">
              {(
                [
                  ['straight', 'Straight-On'],
                  ['wall', 'Framed on Wall'],
                  ['closeup', '300 GSM Close-Up'],
                ] as [PosterAngle, string][]
              ).map(([a, label]) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAngle(a)}
                  className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs sm:text-sm transition-colors ${
                    angle === a
                      ? 'font-semibold bg-[#111111] text-white'
                      : 'font-medium text-[#52525B]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={uploadRef}
                id="poster-photo-upload"
                name="posterPhoto"
                type="file"
                accept="image/*"
                aria-label="Upload room photo to preview poster"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => uploadRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-full bg-[#F5F6F8] hover:bg-[#E4E6EB] border border-[#D4D6DC] text-xs sm:text-sm font-semibold text-[#111111]"
              >
                <Upload className="w-4 h-4" />
                Test Real Photo
              </button>
              {customPhotoUrl && (
                <button
                  type="button"
                  onClick={() => setCustomPhotoUrl(null)}
                  className="text-xs font-medium text-[#C83E2B]"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <div
            className={`relative h-[340px] rounded-2xl border border-[#EAEAE6] flex items-center justify-center overflow-hidden p-5 ${
              angle === 'wall' ? 'wall-daylight-stage' : 'bg-[#F7F7F5]'
            }`}
          >
            {angle === 'closeup' ? (
              <div className="relative w-full h-full rounded-xl overflow-hidden bg-white">
                <img
                  src={displaySrc}
                  alt={poster.title}
                  className="w-full h-full object-cover scale-[2.2] origin-center"
                />
                <div className="paper-grain-overlay absolute inset-0 pointer-events-none" />
              </div>
            ) : (
              <div
                className={`${
                  angle === 'wall' || poster.withFrame ? 'gallery-frame-black' : 'gallery-print-only'
                } h-[260px] aspect-[5/7] overflow-hidden bg-white`}
              >
                <img src={displaySrc} alt={poster.title} className="w-full h-full object-cover" />
              </div>
            )}
          </div>

          {/* Size & Frame Selector directly inside Inspector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="grid grid-cols-3 rounded-xl border border-[#E4E6EB] bg-[#F5F6F8] p-1 gap-1">
              {(['A4', 'A3', 'A2'] as PosterSize[]).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => onSelectSize(poster.id, sz)}
                  className={`py-2 min-h-[38px] rounded-lg text-xs sm:text-sm tabular-nums transition-colors ${
                    poster.selectedSize === sz
                      ? 'font-semibold bg-[#111111] text-white'
                      : 'font-medium text-[#52525B] hover:text-[#111111]'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 rounded-xl border border-[#E4E6EB] bg-[#F5F6F8] p-1 gap-1">
              <button
                type="button"
                onClick={() => onSelectFrame(poster.id, false)}
                className={`py-2 px-2 min-h-[38px] rounded-lg text-xs whitespace-nowrap transition-colors ${
                  !poster.withFrame
                    ? 'font-semibold bg-[#111111] text-white'
                    : 'font-medium text-[#52525B] hover:text-[#111111]'
                }`}
              >
                Print only
              </button>
              <button
                type="button"
                onClick={() => onSelectFrame(poster.id, true)}
                className={`py-2 px-2 min-h-[38px] rounded-lg text-xs whitespace-nowrap transition-colors ${
                  poster.withFrame
                    ? 'font-semibold bg-[#111111] text-white'
                    : 'font-medium text-[#52525B] hover:text-[#111111]'
                }`}
              >
                With black frame
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div>
              <span className="font-display font-bold text-2xl text-[#18181B] tabular-nums">
                ₹{price.toLocaleString('en-IN')}
              </span>
              <span className="block text-xs text-[#52525B]">Ships in heavy rigid packaging</span>
            </div>
            <button
              type="button"
              onClick={() => {
                onAddToBag(poster.id);
                onClose();
              }}
              className="px-7 py-3.5 min-h-[48px] rounded-full bg-[#C83E2B] hover:bg-[#A93221] text-white text-sm sm:text-base font-semibold transition-colors"
            >
              Add to Bag
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface OrdersModalProps {
  open: boolean;
  orders: StudioOrderRecord[];
  quotes: SavedQuoteRecord[];
  inquiries: StudioInquiryRecord[];
  user: User | null;
  onClose: () => void;
  onSignIn: () => void;
  onLoadQuote: (quote: SavedQuoteRecord) => void;
  onDeleteQuote: (quoteId: string) => void;
  onCancelOrder: (orderId: string) => void;
}

export function OrdersModal({
  open,
  orders,
  quotes,
  inquiries,
  user,
  onClose,
  onSignIn,
  onLoadQuote,
  onDeleteQuote,
  onCancelOrder,
}: OrdersModalProps) {
  const [tab, setTab] = useState<'orders' | 'quotes' | 'inquiries'>('orders');

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#18181B]/60"
      role="dialog"
      aria-modal="true"
      aria-label="Orders and Saved Quotes"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-2xl max-h-[85vh] rounded-3xl bg-white border border-[#EAEAE6] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-[#EAEAE6] flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-lg text-[#18181B]">
              My Profile &amp; Orders
            </h3>
            <p className="text-xs text-[#52525B]">
              {user
                ? 'Private account history synced to Google'
                : 'Local browser session · Sign in to save across devices'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close orders modal"
            className="p-2 rounded-full hover:bg-[#F7F7F5] text-[#52525B]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {user && (
          <div className="mx-6 mt-4 rounded-2xl border border-[#E4E6EB] bg-[#F8FAFC] px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Customer avatar'}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover border border-[#D4D6DC] shrink-0"
                />
              ) : (
                <span className="w-10 h-10 rounded-full bg-[#111111] text-white text-sm font-bold flex items-center justify-center shrink-0">
                  {(user.displayName || user.email || 'U')[0]?.toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#111111] truncate">
                  {user.displayName || user.email?.split('@')[0] || 'Customer'}
                </p>
                <p className="text-xs text-[#52525B] truncate">{user.email}</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-white border border-[#D4D6DC] text-[11px] font-semibold text-[#111111] shrink-0">
              Customer Account
            </span>
          </div>
        )}

        <div className="px-6 pt-4 flex items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-[#E4E6EB] bg-[#F5F6F8] p-1 gap-1">
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`px-4 py-2 min-h-[38px] rounded-lg text-xs sm:text-sm tabular-nums ${
                tab === 'orders' ? 'font-semibold bg-[#111111] text-white' : 'text-[#52525B]'
              }`}
            >
              Orders ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('quotes')}
              className={`px-4 py-2 min-h-[38px] rounded-lg text-xs sm:text-sm tabular-nums ${
                tab === 'quotes' ? 'font-semibold bg-[#111111] text-white' : 'text-[#52525B]'
              }`}
            >
              Saved 3D Quotes ({quotes.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('inquiries')}
              className={`px-4 py-2 min-h-[38px] rounded-lg text-xs sm:text-sm tabular-nums ${
                tab === 'inquiries' ? 'font-semibold bg-[#111111] text-white' : 'text-[#52525B]'
              }`}
            >
              Inquiries ({inquiries.length})
            </button>
          </div>

          {!user && (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 min-h-[38px] rounded-full bg-[#C83E2B] text-white text-xs sm:text-sm font-semibold"
            >
              Sign In with Google
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {tab === 'orders' &&
            (orders.length === 0 ? (
              <p className="text-sm text-[#52525B] py-10 text-center">No orders placed yet.</p>
            ) : (
              orders.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-2xl border border-[#EAEAE6] bg-[#F7F7F5] p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-xs text-[#18181B]">
                        {ord.orderNumber}
                      </span>
                      <span className="text-xs text-[#52525B] ml-2">{ord.createdAt}</span>
                    </div>
                    <span className="text-xs font-semibold text-[#C83E2B]">
                      {ORDER_STATUS_LABELS[ord.status] || ord.status}
                    </span>
                  </div>
                  <div className="space-y-1 text-xs text-[#52525B]">
                    {ord.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between gap-2">
                        <span className="truncate">
                          {it.qty}× {it.title}
                        </span>
                        <span className="font-mono font-medium text-[#18181B] tabular-nums shrink-0">
                          ₹{(it.unitPrice * it.qty).toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-[#EAEAE6] flex items-center justify-between text-xs">
                    <span className="text-[#52525B] font-mono">
                      {ord.paymentMethod.toUpperCase()} · {ord.paymentStatus.toUpperCase()}
                    </span>
                    <div className="flex items-center gap-3">
                      {canCustomerCancelOrder(ord.status) && (
                        <button
                          type="button"
                          onClick={() => onCancelOrder(ord.id)}
                          className="text-xs font-semibold text-[#C83E2B] hover:underline"
                        >
                          Cancel Order
                        </button>
                      )}
                      <span className="font-mono font-bold text-sm text-[#18181B] tabular-nums">
                        ₹{ord.totalPayable.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            ))}

          {tab === 'quotes' &&
            (quotes.length === 0 ? (
              <p className="text-sm text-[#52525B] py-10 text-center">
                No saved 3D quotes yet. Configure a part in the studio and click Save Quote.
              </p>
            ) : (
              quotes.map((qt) => (
                <div
                  key={qt.id}
                  className="rounded-2xl border border-[#EAEAE6] bg-[#F7F7F5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-sm font-semibold text-[#18181B] truncate">{qt.fileName}</p>
                    <p className="text-xs text-[#52525B] font-mono tabular-nums">
                      {qt.material} · {qt.filamentName} · {qt.dimsText} · Qty {qt.quantity}
                    </p>
                    <p className="text-[11px] text-[#71717A]">{qt.createdAt}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-bold text-sm text-[#18181B] tabular-nums mr-1">
                      ₹{qt.totalQuoteINR.toLocaleString('en-IN')}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onLoadQuote(qt);
                        onClose();
                      }}
                      className="px-4 py-2 min-h-[38px] rounded-full bg-[#111111] hover:bg-[#C83E2B] text-white text-xs sm:text-sm font-semibold transition-colors"
                    >
                      Load in Studio
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteQuote(qt.id)}
                      aria-label={`Delete quote ${qt.fileName}`}
                      className="p-1.5 text-[#71717A] hover:text-[#C83E2B]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            ))}

          {tab === 'inquiries' &&
            (inquiries.length === 0 ? (
              <p className="text-sm text-[#52525B] py-10 text-center">
                No custom studio inquiries submitted yet.
              </p>
            ) : (
              inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="rounded-2xl border border-[#EAEAE6] bg-[#F7F7F5] p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#18181B]">{inq.topic}</span>
                    <span className="text-xs font-semibold uppercase text-[#C83E2B]">
                      {inq.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#52525B]">{inq.message}</p>
                  {inq.adminNotes && (
                    <p className="text-xs text-[#18181B] bg-white border border-[#EAEAE6] rounded-xl p-2.5 mt-2">
                      <span className="font-semibold">Studio Reply:</span> {inq.adminNotes}
                    </p>
                  )}
                </div>
              ))
            ))}
        </div>
      </div>
    </div>
  );
}

interface InquiryModalProps {
  open: boolean;
  user: User | null;
  onClose: () => void;
  onSubmitInquiry: (payload: {
    name: string;
    contact: string;
    topic: string;
    message: string;
  }) => Promise<void>;
}

export function InquiryModal({ open, user, onClose, onSubmitInquiry }: InquiryModalProps) {
  const [name, setName] = useState(user?.displayName || '');
  const [contact, setContact] = useState(user?.email || '');
  const [topic, setTopic] = useState('Custom 3D Batch / CAD Review');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanName = sanitizeInput(name, 100);
    const cleanContact = sanitizeInput(contact, 120);
    const cleanMsg = sanitizeInput(message, 2000);
    if (cleanName.length < 2 || cleanContact.length < 4 || cleanMsg.length < 5) {
      setError('Please fill in your name, contact details, and inquiry message.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitInquiry({
        name: cleanName,
        contact: cleanContact,
        topic: sanitizeInput(topic, 80),
        message: cleanMsg,
      });
      setSent(true);
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#18181B]/60"
      role="dialog"
      aria-modal="true"
      aria-label="Contact PosterPop Studio"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-lg rounded-3xl bg-white border border-[#EAEAE6] overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-[#EAEAE6] flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-lg text-[#18181B]">Studio Inquiry</h3>
            <p className="text-xs text-[#52525B]">Thatipur, Gwalior · Replies within 4 business hours</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inquiry modal"
            className="p-2 rounded-full hover:bg-[#F7F7F5] text-[#52525B]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {sent ? (
            <div className="py-6 text-center space-y-3">
              <p className="font-display font-bold text-lg text-[#18181B]">Inquiry Received</p>
              <p className="text-sm text-[#52525B]">
                Our Gwalior print engineers have logged your request and will reply shortly.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  onClose();
                }}
                className="px-5 py-2.5 rounded-full bg-[#18181B] text-white text-xs font-semibold"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <label htmlFor="inquiry-name" className="block space-y-1">
                <span className="text-xs font-semibold text-[#18181B]">Your Name</span>
                <input
                  id="inquiry-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm"
                />
              </label>
              <label htmlFor="inquiry-contact" className="block space-y-1">
                <span className="text-xs font-semibold text-[#18181B]">Phone or Email</span>
                <input
                  id="inquiry-contact"
                  name="contact"
                  type="text"
                  autoComplete="email"
                  required
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm"
                />
              </label>
              <label htmlFor="inquiry-topic" className="block space-y-1">
                <span className="text-xs font-semibold text-[#18181B]">Topic</span>
                <select
                  id="inquiry-topic"
                  name="topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm bg-white"
                >
                  <option>Custom 3D Batch / CAD Review</option>
                  <option>Custom Poster Size or Bulk Framing</option>
                  <option>Order Status &amp; Courier Help</option>
                </select>
              </label>
              <label htmlFor="inquiry-message" className="block space-y-1">
                <span className="text-xs font-semibold text-[#18181B]">Project Details</span>
                <textarea
                  id="inquiry-message"
                  name="message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share part dimensions, filament preference, or poster framing questions..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm resize-none"
                />
              </label>
              {error && <p className="text-xs font-medium text-[#C83E2B]">{error}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 min-h-[50px] rounded-full bg-[#C83E2B] hover:bg-[#A93221] text-white text-sm sm:text-base font-semibold transition-colors"
              >
                {submitting ? 'Sending...' : 'Send Inquiry to Studio'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

interface PolicyModalProps {
  policyKey: PolicyKey | null;
  onClose: () => void;
}

export function PolicyModal({ policyKey, onClose }: PolicyModalProps) {
  if (!policyKey) return null;
  const content = POLICIES_CONTENT[policyKey];
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#18181B]/60"
      role="dialog"
      aria-modal="true"
      aria-label={content.title}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-lg rounded-3xl bg-white border border-[#EAEAE6] overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-[#EAEAE6] flex items-center justify-between">
          <h3 className="font-display font-bold text-lg text-[#18181B]">{content.title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close policy modal"
            className="p-2 rounded-full hover:bg-[#F7F7F5] text-[#52525B]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-3">
          <div className="space-y-3 text-sm text-[#52525B] leading-relaxed">
            {content.paragraphs.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
          <div className="pt-3 text-right">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-full bg-[#18181B] text-white text-xs font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
