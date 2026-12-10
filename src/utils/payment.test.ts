import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canCustomerCancelOrder,
  computeAdminRevenueStats,
  generateStudioDocId,
  isTerminalOrderStatus,
} from './payment.ts';
import type { StudioOrderRecord } from '../types/studio.ts';

function makeOrder(overrides: Partial<StudioOrderRecord>): StudioOrderRecord {
  return {
    id: 'ord_1',
    orderNumber: 'PP-100001',
    createdAt: '10 Dec',
    customerName: 'Aarav Sharma',
    customerPhone: '9876543210',
    region: 'mp',
    paymentMethod: 'razorpay',
    paymentStatus: 'paid',
    paymentRef: 'pay_test',
    status: 'pending',
    items: [{ title: 'Tsuba', meta: 'PLA', qty: 1, unitPrice: 499 }],
    subtotal: 499,
    shippingCost: 49,
    totalPayable: 548,
    ...overrides,
  };
}

test('computeAdminRevenueStats excludes cancelled orders and computes average', () => {
  const stats = computeAdminRevenueStats([
    makeOrder({ id: '1', status: 'pending', totalPayable: 500 }),
    makeOrder({ id: '2', status: 'delivered', totalPayable: 1500 }),
    makeOrder({ id: '3', status: 'cancelled', totalPayable: 900 }),
  ]);

  assert.equal(stats.totalRevenueINR, 2000);
  assert.equal(stats.activeOrdersCount, 1);
  assert.equal(stats.completedOrdersCount, 1);
  assert.equal(stats.cancelledOrdersCount, 1);
  assert.equal(stats.averageOrderValueINR, 1000);
});

test('order status guards enforce terminal and cancellation boundaries', () => {
  assert.equal(canCustomerCancelOrder('pending'), true);
  assert.equal(canCustomerCancelOrder('printing'), false);
  assert.equal(canCustomerCancelOrder('delivered'), false);
  assert.equal(isTerminalOrderStatus('delivered'), true);
  assert.equal(isTerminalOrderStatus('cancelled'), true);
  assert.equal(isTerminalOrderStatus('slicing'), false);
});

test('generateStudioDocId produces Firestore-safe alphanumeric IDs', () => {
  const id = generateStudioDocId('ord');
  assert.match(id, /^[a-zA-Z0-9_\-]+$/);
  assert.ok(id.length <= 128);
});
