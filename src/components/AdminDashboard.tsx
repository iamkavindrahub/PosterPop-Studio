import { useState } from 'react';
import { Boxes, FileText, IndianRupee, MessageSquare, PackageCheck } from 'lucide-react';
import type {
  CatalogOverrideRecord,
  InquiryStatus,
  OrderStatus,
  PaymentStatus,
  PosterProduct,
  SavedQuoteRecord,
  StudioInquiryRecord,
  StudioOrderRecord,
} from '../types/studio';
import {
  computeAdminRevenueStats,
  INQUIRY_STATUS_LABELS,
  ORDER_STATUS_FLOW,
  ORDER_STATUS_LABELS,
} from '../utils/payment';

interface AdminDashboardProps {
  orders: StudioOrderRecord[];
  quotes: SavedQuoteRecord[];
  inquiries: StudioInquiryRecord[];
  posters: PosterProduct[];
  catalogOverrides: Record<string, CatalogOverrideRecord>;
  onUpdateOrder: (
    orderId: string,
    status: OrderStatus,
    paymentStatus?: PaymentStatus,
  ) => Promise<void>;
  onUpdateInquiry: (inquiryId: string, status: InquiryStatus, notes: string) => Promise<void>;
  onTogglePosterStock: (posterId: string, inStock: boolean, featured: boolean) => Promise<void>;
}

export function AdminDashboard({
  orders,
  quotes,
  inquiries,
  posters,
  catalogOverrides,
  onUpdateOrder,
  onUpdateInquiry,
  onTogglePosterStock,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'inquiries' | 'quotes' | 'catalog'>('orders');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const stats = computeAdminRevenueStats(orders);
  const openInquiriesCount = inquiries.filter((i) => i.status === 'open').length;

  const handleOrderStatusChange = async (order: StudioOrderRecord, nextStatus: OrderStatus) => {
    setSavingId(order.id);
    try {
      const nextPaymentStatus: PaymentStatus =
        nextStatus === 'delivered' && order.paymentStatus === 'cod_due'
          ? 'paid'
          : order.paymentStatus;
      await onUpdateOrder(order.id, nextStatus, nextPaymentStatus);
    } finally {
      setSavingId(null);
    }
  };

  const handleInquirySave = async (inquiry: StudioInquiryRecord, status: InquiryStatus) => {
    setSavingId(inquiry.id);
    try {
      const notes = replyDrafts[inquiry.id] ?? inquiry.adminNotes;
      await onUpdateInquiry(inquiry.id, status, notes);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <section className="py-10 sm:py-14 bg-[#F6F7F9] min-h-[75vh]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E4E6EB] pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C83E2B] mb-1">
              Studio Operations
            </p>
            <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-[#111111]">
              PosterPop Admin Dashboard
            </h1>
            <p className="text-sm text-[#52525B] mt-1">
              Manage Gwalior print queues, Razorpay settlements, customer inquiries, and poster stock.
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-[#E4E6EB] bg-white p-1 gap-1 self-start">
            {(
              [
                ['orders', `Orders (${orders.length})`],
                ['inquiries', `Inquiries (${inquiries.length})`],
                ['quotes', `3D Quotes (${quotes.length})`],
                ['catalog', `Catalog (${posters.length})`],
              ] as [typeof activeTab, string][]
            ).map(([tabKey, label]) => (
              <button
                key={tabKey}
                type="button"
                onClick={() => setActiveTab(tabKey)}
                className={`px-4 py-2 min-h-[38px] rounded-lg text-xs sm:text-sm whitespace-nowrap transition-colors ${
                  activeTab === tabKey
                    ? 'font-semibold bg-[#111111] text-white'
                    : 'font-medium text-[#52525B] hover:text-[#111111]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white border border-[#EAEAE6] p-5">
            <div className="flex items-center justify-between text-xs text-[#52525B]">
              <span>Gross Revenue</span>
              <IndianRupee className="w-4 h-4 text-[#C83E2B]" />
            </div>
            <p className="font-display font-bold text-2xl text-[#18181B] mt-2 tabular-nums">
              ₹{stats.totalRevenueINR.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-[#52525B] mt-1 tabular-nums">
              Avg order: ₹{stats.averageOrderValueINR.toLocaleString('en-IN')}
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-[#EAEAE6] p-5">
            <div className="flex items-center justify-between text-xs text-[#52525B]">
              <span>Active Print Queue</span>
              <PackageCheck className="w-4 h-4 text-[#18181B]" />
            </div>
            <p className="font-display font-bold text-2xl text-[#18181B] mt-2 tabular-nums">
              {stats.activeOrdersCount}
            </p>
            <p className="text-[11px] text-[#52525B] mt-1 tabular-nums">
              {stats.completedOrdersCount} delivered · {stats.cancelledOrdersCount} cancelled
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-[#EAEAE6] p-5">
            <div className="flex items-center justify-between text-xs text-[#52525B]">
              <span>Open Inquiries</span>
              <MessageSquare className="w-4 h-4 text-[#C83E2B]" />
            </div>
            <p className="font-display font-bold text-2xl text-[#18181B] mt-2 tabular-nums">
              {openInquiriesCount}
            </p>
            <p className="text-[11px] text-[#52525B] mt-1 tabular-nums">
              {inquiries.length} total studio threads
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-[#EAEAE6] p-5">
            <div className="flex items-center justify-between text-xs text-[#52525B]">
              <span>Saved 3D Quotes</span>
              <FileText className="w-4 h-4 text-[#18181B]" />
            </div>
            <p className="font-display font-bold text-2xl text-[#18181B] mt-2 tabular-nums">
              {quotes.length}
            </p>
            <p className="text-[11px] text-[#52525B] mt-1">Customer CAD snapshots</p>
          </div>
        </div>

        {/* Orders Fulfillment Table */}
        {activeTab === 'orders' && (
          <div className="rounded-3xl bg-white border border-[#EAEAE6] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#EAEAE6] bg-[#F7F7F5] text-[#52525B]">
                    <th className="py-3.5 px-4 font-semibold">Order</th>
                    <th className="py-3.5 px-4 font-semibold">Customer</th>
                    <th className="py-3.5 px-4 font-semibold">Items</th>
                    <th className="py-3.5 px-4 font-semibold">Payment</th>
                    <th className="py-3.5 px-4 font-semibold">Total</th>
                    <th className="py-3.5 px-4 font-semibold">Fulfillment Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEAE6]">
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-[#52525B]">
                        No orders recorded in Firestore yet.
                      </td>
                    </tr>
                  ) : (
                    orders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-[#FAF7F6]/60">
                        <td className="py-3.5 px-4 align-top">
                          <span className="font-mono font-bold text-[#18181B] block">
                            {ord.orderNumber}
                          </span>
                          <span className="text-[11px] text-[#52525B]">{ord.createdAt}</span>
                        </td>
                        <td className="py-3.5 px-4 align-top">
                          <span className="font-semibold text-[#18181B] block">
                            {ord.customerName}
                          </span>
                          <span className="font-mono text-[11px] text-[#52525B]">
                            {ord.customerPhone} · {ord.region.toUpperCase()}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 align-top max-w-[260px]">
                          {ord.items.map((it, i) => (
                            <p key={i} className="text-[#18181B] truncate">
                              {it.qty}× {it.title}
                            </p>
                          ))}
                        </td>
                        <td className="py-3.5 px-4 align-top">
                          <span className="font-mono font-semibold text-[#18181B] uppercase block">
                            {ord.paymentMethod} · {ord.paymentStatus}
                          </span>
                          <span className="font-mono text-[10px] text-[#71717A] truncate block max-w-[140px]">
                            {ord.paymentRef}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 align-top font-mono font-bold text-[#18181B] tabular-nums">
                          ₹{ord.totalPayable.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4 align-top">
                          <select
                            aria-label={`Order status for ${ord.orderNumber}`}
                            disabled={savingId === ord.id}
                            value={ord.status}
                            onChange={(e) =>
                              void handleOrderStatusChange(ord, e.target.value as OrderStatus)
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-[#EAEAE6] bg-white text-xs font-semibold text-[#18181B]"
                          >
                            {ORDER_STATUS_FLOW.map((st) => (
                              <option key={st} value={st}>
                                {ORDER_STATUS_LABELS[st]}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Inquiries Management */}
        {activeTab === 'inquiries' && (
          <div className="space-y-4">
            {inquiries.length === 0 ? (
              <div className="rounded-3xl bg-white border border-[#EAEAE6] p-12 text-center text-sm text-[#52525B]">
                No customer inquiries yet.
              </div>
            ) : (
              inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="rounded-3xl bg-white border border-[#EAEAE6] p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-[#C83E2B] mr-2">
                        {inq.inquiryNumber}
                      </span>
                      <span className="font-display font-bold text-sm text-[#18181B]">
                        {inq.topic}
                      </span>
                      <span className="text-xs text-[#52525B] ml-2">
                        by {inq.name} ({inq.contact})
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-[#18181B]">
                      {INQUIRY_STATUS_LABELS[inq.status]}
                    </span>
                  </div>
                  <p className="text-sm text-[#52525B]">{inq.message}</p>
                  <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                    <input
                      type="text"
                      value={replyDrafts[inq.id] ?? inq.adminNotes}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [inq.id]: e.target.value }))
                      }
                      placeholder="Add studio reply or internal dispatch note..."
                      className="flex-1 px-3.5 py-2 rounded-xl border border-[#EAEAE6] text-xs"
                    />
                    <button
                      type="button"
                      disabled={savingId === inq.id}
                      onClick={() => void handleInquirySave(inq, 'replied')}
                      className="px-5 py-2.5 min-h-[40px] rounded-full bg-[#111111] text-white text-xs sm:text-sm font-semibold whitespace-nowrap"
                    >
                      Save &amp; Mark Replied
                    </button>
                    <button
                      type="button"
                      disabled={savingId === inq.id}
                      onClick={() => void handleInquirySave(inq, 'closed')}
                      className="px-5 py-2.5 min-h-[40px] rounded-full bg-[#F5F6F8] border border-[#D4D6DC] text-[#111111] text-xs sm:text-sm font-semibold whitespace-nowrap"
                    >
                      Close
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Saved 3D Quotes */}
        {activeTab === 'quotes' && (
          <div className="rounded-3xl bg-white border border-[#EAEAE6] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#EAEAE6] bg-[#F7F7F5] text-[#52525B]">
                    <th className="py-3.5 px-4 font-semibold">Part / File</th>
                    <th className="py-3.5 px-4 font-semibold">Polymer &amp; Color</th>
                    <th className="py-3.5 px-4 font-semibold">Dimensions</th>
                    <th className="py-3.5 px-4 font-semibold">Qty</th>
                    <th className="py-3.5 px-4 font-semibold">Quoted Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEAE6]">
                  {quotes.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-[#52525B]">
                        No saved 3D quotes yet.
                      </td>
                    </tr>
                  ) : (
                    quotes.map((qt) => (
                      <tr key={qt.id}>
                        <td className="py-3.5 px-4 font-semibold text-[#18181B]">
                          {qt.fileName}
                          <span className="block font-normal text-[11px] text-[#52525B]">
                            {qt.createdAt}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-[#52525B]">
                          {qt.material} · {qt.filamentName}
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-[#18181B]">
                          {qt.dimsText}
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums">{qt.quantity}</td>
                        <td className="py-3.5 px-4 font-mono font-bold text-[#18181B] tabular-nums">
                          ₹{qt.totalQuoteINR.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Poster Catalog Stock Control */}
        {activeTab === 'catalog' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {posters.map((poster) => {
              const override = catalogOverrides[poster.id];
              const inStock = override ? override.inStock : true;
              const featured = override ? override.featured : false;
              return (
                <div
                  key={poster.id}
                  className="rounded-2xl bg-white border border-[#EAEAE6] p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-[#52525B]">
                      <span>{poster.categoryLabel}</span>
                      <Boxes className="w-3.5 h-3.5" />
                    </div>
                    <h3 className="font-display font-bold text-sm text-[#18181B] mt-1">
                      {poster.title}
                    </h3>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EAEAE6]">
                    <span
                      className={`text-xs font-semibold ${
                        inStock ? 'text-emerald-700' : 'text-[#C83E2B]'
                      }`}
                    >
                      {inStock ? 'In Stock' : 'Out of Stock'}
                    </span>
                    <button
                      type="button"
                      onClick={() => void onTogglePosterStock(poster.id, !inStock, featured)}
                      className="px-4 py-2 min-h-[38px] rounded-full bg-[#F5F6F8] hover:bg-[#111111] hover:text-white border border-[#D4D6DC] text-xs font-semibold text-[#111111] transition-colors"
                    >
                      {inStock ? 'Mark Out' : 'Restock'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
