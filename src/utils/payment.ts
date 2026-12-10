import type { InquiryStatus, OrderStatus, StudioOrderRecord } from '../types/studio';

export const ORDER_STATUS_FLOW: readonly OrderStatus[] = [
  'pending',
  'slicing',
  'printing',
  'shipped',
  'delivered',
  'cancelled',
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending Review',
  slicing: 'Slicing & Prep',
  printing: 'Printing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const INQUIRY_STATUS_LABELS: Record<InquiryStatus, string> = {
  open: 'Open',
  replied: 'Replied',
  closed: 'Closed',
};

export function isTerminalOrderStatus(status: OrderStatus): boolean {
  return status === 'delivered' || status === 'cancelled';
}

export function canCustomerCancelOrder(status: OrderStatus): boolean {
  return status === 'pending';
}

export interface AdminRevenueStats {
  totalRevenueINR: number;
  activeOrdersCount: number;
  completedOrdersCount: number;
  cancelledOrdersCount: number;
  averageOrderValueINR: number;
}

export function computeAdminRevenueStats(orders: StudioOrderRecord[]): AdminRevenueStats {
  let totalRevenueINR = 0;
  let activeOrdersCount = 0;
  let completedOrdersCount = 0;
  let cancelledOrdersCount = 0;

  for (const order of orders) {
    if (order.status === 'cancelled') {
      cancelledOrdersCount += 1;
      continue;
    }
    totalRevenueINR += Math.max(0, Math.round(order.totalPayable || 0));
    if (order.status === 'delivered') {
      completedOrdersCount += 1;
    } else {
      activeOrdersCount += 1;
    }
  }

  const nonCancelled = orders.length - cancelledOrdersCount;
  const averageOrderValueINR = nonCancelled > 0 ? Math.round(totalRevenueINR / nonCancelled) : 0;

  return {
    totalRevenueINR,
    activeOrdersCount,
    completedOrdersCount,
    cancelledOrdersCount,
    averageOrderValueINR,
  };
}

export function generateStudioDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}
