export type PageView = '3d-printing' | 'posters' | 'admin';

export type PosterSize = 'A4' | 'A3' | 'A2';
export type PosterCategory = 'katana' | 'samurai';
export type PosterCategoryFilter = 'all' | PosterCategory;
export type PosterAngle = 'straight' | 'wall' | 'closeup';
export type CatalogueDisplayMode = 'card' | 'wall';

export interface SizeSpec {
  label: PosterSize;
  dims: string;
  unframed: number;
  framed: number;
  wallScale: number;
}

export interface PosterProduct {
  id: string;
  title: string;
  category: PosterCategory;
  categoryLabel: string;
  subtitle: string;
  selectedSize: PosterSize;
  withFrame: boolean;
}

export interface CatalogOverrideRecord {
  posterId: string;
  inStock: boolean;
  featured: boolean;
  updatedAt: string;
}

export type MaterialKey = 'pla' | 'petg' | 'abs' | 'tpu';
export type FileUnit = 'mm' | 'cm' | 'inch' | 'm';
export type PrintSmoothness = 'standard' | 'extra';
export type PartStrength = 'standard' | 'strong' | 'solid';
export type ViewMode3D = 'solid' | 'wireframe' | 'blueprint' | 'xray';
export type CameraPreset = 'iso' | 'top' | 'front' | 'side';
export type LightPreset = 'studio' | 'warm' | 'cool';
export type PresetModelKey = 'tsuba' | 'drone' | 'enclosure' | 'organizer' | 'stand';
export type ShippingRegion = 'mp' | 'india';
export type PaymentMethod = 'razorpay' | 'upi' | 'cod';
export type PaymentStatus = 'pending' | 'paid' | 'cod_due' | 'refunded';
export type OrderStatus = 'pending' | 'slicing' | 'printing' | 'shipped' | 'delivered' | 'cancelled';
export type InquiryStatus = 'open' | 'replied' | 'closed';
export type PolicyKey = 'returns' | 'custom3d' | 'shipping';

export interface Dimensions3D {
  x: number;
  y: number;
  z: number;
}

export interface FilamentColor {
  name: string;
  hex: string;
}

export interface MaterialSpec {
  key: MaterialKey;
  label: string;
  fullName: string;
  density: number;
  ratePerKg: number;
  timeMult: number;
}

export interface PresetModelSpec {
  key: PresetModelKey;
  label: string;
  fileName: string;
  dimsObj: Dimensions3D;
  triangleCount: number;
  baseVolumeCm3: number;
  baseAreaCm2: number;
}

export interface ParsedMeshMetrics {
  positions: Float32Array;
  triangleCount: number;
  size: Dimensions3D;
  volumeCm3: number;
  areaCm2: number;
  watertight: boolean;
  nonManifoldEdges: number;
  boundaryEdges: number;
}

export interface CustomModelState {
  fileName: string;
  rawDimensions: Dimensions3D;
  rawVolumeCm3: number;
  rawAreaCm2: number;
  triangleCount: number;
  positions: Float32Array | null;
  watertight: boolean;
  nonManifoldEdges: number;
  boundaryEdges: number;
  isManualBox?: boolean;
}

export interface QuoteResult {
  fits: boolean;
  fileName: string;
  materialLabel: string;
  materialFullName: string;
  scaledDims: Dimensions3D;
  dimsText: string;
  solidVolumeCm3: number;
  triangleCount: number;
  watertight: boolean;
  nonManifoldEdges: number;
  boundaryEdges: number;
  totalWeightGrams: number;
  totalHours: number;
  leadDays: number;
  platesNeeded: number;
  unitPriceInclGst: number;
  calculatedSubtotal: number;
  totalQuoteINR: number;
  isUnderMinimum: boolean;
  suggestedMinQty: number;
  suggestedMinTotalINR: number;
  strengthLabel: string;
  shippingFeeText: string;
  shippingNote: string;
}

export interface BagPosterSpec {
  posterId: string;
  size: PosterSize;
  withFrame: boolean;
}

export interface BagPrintSpec {
  activeModelKey: PresetModelKey;
  fileName: string;
  fileUnit: FileUnit;
  partScalePct: number;
  materialType: MaterialKey;
  printSmoothness: PrintSmoothness;
  partStrength: PartStrength;
  quantity: number;
  isCustom?: boolean;
  rawDimensions?: Dimensions3D;
  rawVolumeCm3?: number;
  rawAreaCm2?: number;
  triangleCount?: number;
}

export interface BagItem {
  key: string;
  type: 'poster' | '3d';
  title: string;
  meta: string;
  unitPrice: number;
  qty: number;
  posterId?: string;
  posterSpec?: BagPosterSpec;
  printSpec?: BagPrintSpec;
}

export interface SavedQuoteRecord {
  id: string;
  userId?: string;
  quoteNumber?: string;
  createdAt: string;
  createdAtMs?: number;
  fileName: string;
  material: string;
  filamentName: string;
  filamentColor: string;
  dimsText: string;
  quantity: number;
  totalQuoteINR: number;
  modelKey: PresetModelKey;
  materialType: MaterialKey;
  printSmoothness: PrintSmoothness;
  partStrength: PartStrength;
  fileUnit: FileUnit;
  partScalePct: number;
  manualBoxDims?: Dimensions3D;
}

export interface StudioOrderItem {
  title: string;
  meta: string;
  qty: number;
  unitPrice: number;
}

export interface StudioOrderRecord {
  id: string;
  userId?: string;
  orderNumber: string;
  createdAt: string;
  createdAtMs?: number;
  customerName: string;
  customerPhone: string;
  region: ShippingRegion;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentRef: string;
  status: OrderStatus;
  items: StudioOrderItem[];
  subtotal: number;
  shippingCost: number;
  totalPayable: number;
}

export interface StudioInquiryRecord {
  id: string;
  userId?: string;
  inquiryNumber: string;
  createdAt: string;
  createdAtMs?: number;
  name: string;
  contact: string;
  topic: string;
  message: string;
  status: InquiryStatus;
  adminNotes: string;
}

export interface StudioShowcaseItem {
  id: string;
  kind: '3d' | 'poster';
  modelKey?: PresetModelKey;
  posterId?: string;
  title: string;
  tag: string;
  formatBadge: string;
  priceHint: string;
}

export interface PaymentConfigResponse {
  mode: 'live' | 'sandbox';
  keyId: string | null;
  currency: 'INR';
}
