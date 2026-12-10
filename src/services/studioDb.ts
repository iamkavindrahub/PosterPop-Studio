import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  CatalogOverrideRecord,
  InquiryStatus,
  OrderStatus,
  PaymentStatus,
  SavedQuoteRecord,
  StudioInquiryRecord,
  StudioOrderRecord,
} from '../types/studio';
import { generateStudioDocId } from '../utils/payment';

function formatTimestamp(ts: unknown): { label: string; ms: number } {
  if (ts instanceof Timestamp) {
    const date = ts.toDate();
    return {
      label: date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
      ms: date.getTime(),
    };
  }
  if (typeof ts === 'string' && ts.trim()) {
    return { label: ts, ms: Date.now() };
  }
  return {
    label: new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }),
    ms: Date.now(),
  };
}

export function subscribeUserOrders(
  userId: string,
  onData: (orders: StudioOrderRecord[]) => void,
): Unsubscribe {
  const path = 'orders';
  const q = query(collection(db, 'orders'), where('userId', '==', userId), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const rows: StudioOrderRecord[] = snap.docs.map((d) => {
        const raw = d.data();
        const ts = formatTimestamp(raw.createdAt);
        return {
          id: d.id,
          userId: String(raw.userId || ''),
          orderNumber: String(raw.orderNumber || d.id),
          createdAt: ts.label,
          createdAtMs: ts.ms,
          customerName: String(raw.customerName || ''),
          customerPhone: String(raw.customerPhone || ''),
          region: raw.region === 'india' ? 'india' : 'mp',
          paymentMethod: raw.paymentMethod || 'razorpay',
          paymentStatus: raw.paymentStatus || 'pending',
          paymentRef: String(raw.paymentRef || ''),
          status: raw.status || 'pending',
          items: Array.isArray(raw.items) ? raw.items : [],
          subtotal: Number(raw.subtotal || 0),
          shippingCost: Number(raw.shippingCost || 0),
          totalPayable: Number(raw.totalPayable || 0),
        };
      });
      rows.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export function subscribeAllOrdersAdmin(
  onData: (orders: StudioOrderRecord[]) => void,
): Unsubscribe {
  const path = 'orders';
  const q = query(collection(db, 'orders'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const rows: StudioOrderRecord[] = snap.docs.map((d) => {
        const raw = d.data();
        const ts = formatTimestamp(raw.createdAt);
        return {
          id: d.id,
          userId: String(raw.userId || ''),
          orderNumber: String(raw.orderNumber || d.id),
          createdAt: ts.label,
          createdAtMs: ts.ms,
          customerName: String(raw.customerName || ''),
          customerPhone: String(raw.customerPhone || ''),
          region: raw.region === 'india' ? 'india' : 'mp',
          paymentMethod: raw.paymentMethod || 'razorpay',
          paymentStatus: raw.paymentStatus || 'pending',
          paymentRef: String(raw.paymentRef || ''),
          status: raw.status || 'pending',
          items: Array.isArray(raw.items) ? raw.items : [],
          subtotal: Number(raw.subtotal || 0),
          shippingCost: Number(raw.shippingCost || 0),
          totalPayable: Number(raw.totalPayable || 0),
        };
      });
      rows.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export async function createOrderDoc(
  userId: string,
  payload: Omit<StudioOrderRecord, 'id' | 'userId' | 'createdAt' | 'createdAtMs'>,
): Promise<string> {
  const id = generateStudioDocId('ord');
  const path = `orders/${id}`;
  try {
    await setDoc(doc(db, 'orders', id), {
      userId,
      orderNumber: payload.orderNumber.slice(0, 40),
      customerName: payload.customerName.slice(0, 100),
      customerPhone: payload.customerPhone.slice(0, 20),
      region: payload.region,
      paymentMethod: payload.paymentMethod,
      paymentStatus: payload.paymentStatus,
      paymentRef: payload.paymentRef.slice(0, 120),
      status: 'pending',
      items: payload.items.slice(0, 20).map((it) => ({
        title: it.title.slice(0, 180),
        meta: it.meta.slice(0, 240),
        qty: Math.max(1, Math.min(500, Math.round(it.qty))),
        unitPrice: Math.max(1, Math.min(500000, Math.round(it.unitPrice))),
      })),
      subtotal: Math.max(0, Math.round(payload.subtotal)),
      shippingCost: Math.max(0, Math.round(payload.shippingCost)),
      totalPayable: Math.max(1, Math.round(payload.totalPayable)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function cancelOwnOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminUpdateOrderStatus(
  orderId: string,
  status: OrderStatus,
  paymentStatus?: PaymentStatus,
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    const patch: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (paymentStatus) {
      patch.paymentStatus = paymentStatus;
    }
    await updateDoc(doc(db, 'orders', orderId), patch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeUserQuotes(
  userId: string,
  onData: (quotes: SavedQuoteRecord[]) => void,
): Unsubscribe {
  const path = 'quotes';
  const q = query(collection(db, 'quotes'), where('userId', '==', userId), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const rows: SavedQuoteRecord[] = snap.docs.map((d) => {
        const raw = d.data();
        const ts = formatTimestamp(raw.createdAt);
        return {
          id: d.id,
          userId: String(raw.userId || ''),
          quoteNumber: String(raw.quoteNumber || d.id),
          createdAt: ts.label,
          createdAtMs: ts.ms,
          fileName: String(raw.fileName || ''),
          material: String(raw.material || 'PLA'),
          materialType: raw.materialType || 'pla',
          filamentName: String(raw.filamentName || 'Matte Onyx Black'),
          filamentColor: String(raw.filamentColor || '#1C1E21'),
          dimsText: String(raw.dimsText || ''),
          quantity: Number(raw.quantity || 1),
          totalQuoteINR: Number(raw.totalQuoteINR || 299),
          modelKey: raw.modelKey || 'tsuba',
          printSmoothness: raw.printSmoothness || 'standard',
          partStrength: raw.partStrength || 'standard',
          fileUnit: raw.fileUnit || 'mm',
          partScalePct: Number(raw.partScalePct || 100),
          manualBoxDims: raw.manualBoxDims,
        };
      });
      rows.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export function subscribeAllQuotesAdmin(
  onData: (quotes: SavedQuoteRecord[]) => void,
): Unsubscribe {
  const path = 'quotes';
  const q = query(collection(db, 'quotes'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const rows: SavedQuoteRecord[] = snap.docs.map((d) => {
        const raw = d.data();
        const ts = formatTimestamp(raw.createdAt);
        return {
          id: d.id,
          userId: String(raw.userId || ''),
          quoteNumber: String(raw.quoteNumber || d.id),
          createdAt: ts.label,
          createdAtMs: ts.ms,
          fileName: String(raw.fileName || ''),
          material: String(raw.material || 'PLA'),
          materialType: raw.materialType || 'pla',
          filamentName: String(raw.filamentName || 'Matte Onyx Black'),
          filamentColor: String(raw.filamentColor || '#1C1E21'),
          dimsText: String(raw.dimsText || ''),
          quantity: Number(raw.quantity || 1),
          totalQuoteINR: Number(raw.totalQuoteINR || 299),
          modelKey: raw.modelKey || 'tsuba',
          printSmoothness: raw.printSmoothness || 'standard',
          partStrength: raw.partStrength || 'standard',
          fileUnit: raw.fileUnit || 'mm',
          partScalePct: Number(raw.partScalePct || 100),
          manualBoxDims: raw.manualBoxDims,
        };
      });
      rows.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export async function createQuoteDoc(
  userId: string,
  quote: Omit<SavedQuoteRecord, 'id' | 'userId' | 'createdAt' | 'createdAtMs'>,
): Promise<string> {
  const id = generateStudioDocId('qt');
  const path = `quotes/${id}`;
  const docData: Record<string, unknown> = {
    userId,
    quoteNumber: (quote.quoteNumber || `QT-${Date.now().toString().slice(-5)}`).slice(0, 40),
    fileName: quote.fileName.slice(0, 160),
    material: quote.material.slice(0, 20),
    materialType: quote.materialType,
    filamentName: quote.filamentName.slice(0, 60),
    filamentColor: quote.filamentColor.slice(0, 16),
    dimsText: quote.dimsText.slice(0, 80),
    quantity: Math.max(1, Math.min(500, Math.round(quote.quantity))),
    totalQuoteINR: Math.max(1, Math.min(5000000, Math.round(quote.totalQuoteINR))),
    modelKey: quote.modelKey,
    printSmoothness: quote.printSmoothness,
    partStrength: quote.partStrength,
    fileUnit: quote.fileUnit,
    partScalePct: Math.max(10, Math.min(400, Math.round(quote.partScalePct))),
    createdAt: serverTimestamp(),
  };
  if (quote.manualBoxDims) {
    docData.manualBoxDims = {
      x: Math.max(5, Math.min(256, Number(quote.manualBoxDims.x))),
      y: Math.max(5, Math.min(256, Number(quote.manualBoxDims.y))),
      z: Math.max(2, Math.min(256, Number(quote.manualBoxDims.z))),
    };
  }
  try {
    await setDoc(doc(db, 'quotes', id), docData);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteQuoteDoc(quoteId: string): Promise<void> {
  const path = `quotes/${quoteId}`;
  try {
    await deleteDoc(doc(db, 'quotes', quoteId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeUserInquiries(
  userId: string,
  onData: (inquiries: StudioInquiryRecord[]) => void,
): Unsubscribe {
  const path = 'inquiries';
  const q = query(collection(db, 'inquiries'), where('userId', '==', userId), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const rows: StudioInquiryRecord[] = snap.docs.map((d) => {
        const raw = d.data();
        const ts = formatTimestamp(raw.createdAt);
        return {
          id: d.id,
          userId: String(raw.userId || ''),
          inquiryNumber: String(raw.inquiryNumber || d.id),
          createdAt: ts.label,
          createdAtMs: ts.ms,
          name: String(raw.name || ''),
          contact: String(raw.contact || ''),
          topic: String(raw.topic || ''),
          message: String(raw.message || ''),
          status: raw.status || 'open',
          adminNotes: String(raw.adminNotes || ''),
        };
      });
      rows.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export function subscribeAllInquiriesAdmin(
  onData: (inquiries: StudioInquiryRecord[]) => void,
): Unsubscribe {
  const path = 'inquiries';
  const q = query(collection(db, 'inquiries'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const rows: StudioInquiryRecord[] = snap.docs.map((d) => {
        const raw = d.data();
        const ts = formatTimestamp(raw.createdAt);
        return {
          id: d.id,
          userId: String(raw.userId || ''),
          inquiryNumber: String(raw.inquiryNumber || d.id),
          createdAt: ts.label,
          createdAtMs: ts.ms,
          name: String(raw.name || ''),
          contact: String(raw.contact || ''),
          topic: String(raw.topic || ''),
          message: String(raw.message || ''),
          status: raw.status || 'open',
          adminNotes: String(raw.adminNotes || ''),
        };
      });
      rows.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export async function createInquiryDoc(
  userId: string,
  payload: { name: string; contact: string; topic: string; message: string },
): Promise<string> {
  const id = generateStudioDocId('inq');
  const path = `inquiries/${id}`;
  try {
    await setDoc(doc(db, 'inquiries', id), {
      userId,
      inquiryNumber: `INQ-${Date.now().toString().slice(-5)}`,
      name: payload.name.slice(0, 100),
      contact: payload.contact.slice(0, 120),
      topic: payload.topic.slice(0, 80),
      message: payload.message.slice(0, 2000),
      status: 'open',
      adminNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function adminUpdateInquiry(
  inquiryId: string,
  status: InquiryStatus,
  adminNotes: string,
): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await updateDoc(doc(db, 'inquiries', inquiryId), {
      status,
      adminNotes: adminNotes.slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeCatalogOverrides(
  onData: (overrides: Record<string, CatalogOverrideRecord>) => void,
): Unsubscribe {
  const path = 'catalog';
  const q = query(collection(db, 'catalog'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const map: Record<string, CatalogOverrideRecord> = {};
      for (const d of snap.docs) {
        const raw = d.data();
        map[d.id] = {
          posterId: d.id,
          inStock: Boolean(raw.inStock),
          featured: Boolean(raw.featured),
          updatedAt: formatTimestamp(raw.updatedAt).label,
        };
      }
      onData(map);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export async function adminSetCatalogOverride(
  posterId: string,
  inStock: boolean,
  featured: boolean,
): Promise<void> {
  const path = `catalog/${posterId}`;
  try {
    await setDoc(doc(db, 'catalog', posterId), {
      posterId,
      inStock,
      featured,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
