import {
  BUILD_VOLUME_MM,
  FREE_SHIPPING_THRESHOLD_INR,
  INITIAL_POSTERS,
  MATERIAL_SPECS,
  MINIMUM_3D_ORDER_INR,
  PRESET_MODELS,
  SIZE_SPECS,
} from '../data/catalog';
import type {
  BagItem,
  CustomModelState,
  FileUnit,
  MaterialKey,
  MaterialSpec,
  PartStrength,
  PosterSize,
  PresetModelKey,
  PrintSmoothness,
  QuoteResult,
  ShippingRegion,
} from '../types/studio';

export interface QuoteInput {
  activeModelKey: PresetModelKey;
  customModel: CustomModelState | null;
  fileUnit: FileUnit;
  partScalePct: number;
  materialType: MaterialKey;
  printSmoothness: PrintSmoothness;
  partStrength: PartStrength;
  quantity: number;
  shippingRegion: ShippingRegion;
}

export function getPosterPrice(size: PosterSize, withFrame: boolean): number {
  const spec = SIZE_SPECS[size] || SIZE_SPECS.A3;
  return withFrame ? spec.framed : spec.unframed;
}

export function getUnitMultiplierToMm(unit: FileUnit): number {
  switch (unit) {
    case 'cm':
      return 10;
    case 'inch':
      return 25.4;
    case 'm':
      return 1000;
    default:
      return 1;
  }
}

export function computeOrderPricingForQty(
  qty: number,
  singlePartWeightGrams: number,
  singlePartHours: number,
  matSpec: MaterialSpec,
  copiesPerPlate: number,
): {
  platesNeeded: number;
  unitPriceInclGst: number;
  calculatedOrderTotal: number;
} {
  const safeQty = Math.max(1, Math.round(qty));
  const platesNeeded = Math.ceil(safeQty / Math.max(1, copiesPerPlate));

  const totalWeightGrams = singlePartWeightGrams * safeQty;
  const totalPrintHours = singlePartHours * safeQty;
  const rawMaterialCost = (totalWeightGrams / 1000) * matSpec.ratePerKg;
  const printerRunningCost = totalPrintHours * 10;
  const labourCostTotal = platesNeeded * 30;
  const baseMfgTotal = rawMaterialCost + printerRunningCost + labourCostTotal;
  const totalMfgWithFailureBuffer = baseMfgTotal * 1.05;
  const mfgCostPerUnit = totalMfgWithFailureBuffer / safeQty;

  const packagingPerUnit = 20;
  const landedCostPerUnit = mfgCostPerUnit + packagingPerUnit;

  const preGstUnitPrice = landedCostPerUnit / (1 - 0.5);
  const finalUnitPriceInclGst = preGstUnitPrice * 1.18;
  const calculatedOrderTotal = Math.round(finalUnitPriceInclGst * safeQty);

  return {
    platesNeeded,
    unitPriceInclGst: Math.round(finalUnitPriceInclGst),
    calculatedOrderTotal,
  };
}

export function calculate3DQuote(input: QuoteInput): QuoteResult {
  const preset = PRESET_MODELS[input.activeModelKey] || PRESET_MODELS.tsuba;
  const matSpec = MATERIAL_SPECS[input.materialType] || MATERIAL_SPECS.pla;
  const custom = input.customModel;

  const fileName = custom ? custom.fileName : preset.fileName;
  const triangleCount = custom ? custom.triangleCount : preset.triangleCount;
  const watertight = custom ? custom.watertight : true;
  const nonManifoldEdges = custom ? custom.nonManifoldEdges : 0;
  const boundaryEdges = custom ? custom.boundaryEdges : 0;

  const unitToMm = getUnitMultiplierToMm(input.fileUnit);
  const clampedScale = Math.max(25, Math.min(300, input.partScalePct));
  const linearFactor = unitToMm * (clampedScale / 100);
  const areaFactor = linearFactor * linearFactor;
  const volFactor = linearFactor * linearFactor * linearFactor;

  const baseDims = custom ? custom.rawDimensions : preset.dimsObj;
  const scaledX = +(baseDims.x * linearFactor).toFixed(1);
  const scaledY = +(baseDims.y * linearFactor).toFixed(1);
  const scaledZ = +(baseDims.z * linearFactor).toFixed(1);

  const fits = [scaledX, scaledY, scaledZ].every(
    (v) => Number.isFinite(v) && v > 0 && v <= BUILD_VOLUME_MM,
  );

  const solidVolumeCm3 = (custom ? custom.rawVolumeCm3 : preset.baseVolumeCm3) * volFactor;
  const surfaceAreaCm2 = (custom ? custom.rawAreaCm2 : preset.baseAreaCm2) * areaFactor;

  const strengthMap: Record<PartStrength, { infillRatio: number; timeMult: number; label: string }> = {
    standard: { infillRatio: 0.2, timeMult: 1.0, label: '20% Infill' },
    strong: { infillRatio: 0.5, timeMult: 1.24, label: '50% Infill' },
    solid: { infillRatio: 1.0, timeMult: 1.52, label: '100% Solid' },
  };
  const st = strengthMap[input.partStrength] || strengthMap.standard;

  const wallThicknessCm = 0.12;
  const shellVolCm3 = Math.min(solidVolumeCm3, surfaceAreaCm2 * wallThicknessCm);
  const interiorVolCm3 = Math.max(0, solidVolumeCm3 - shellVolCm3);
  const singlePartPlasticCm3 = shellVolCm3 + interiorVolCm3 * st.infillRatio;
  const singlePartWeightGrams = Math.max(2, singlePartPlasticCm3 * matSpec.density);

  const safeQty = Math.max(1, Math.min(100, Math.round(input.quantity)));
  const totalWeightGrams = Math.max(2, Math.round(singlePartWeightGrams * safeQty));

  const isFineLayer = input.printSmoothness === 'extra';
  const layerHeightMm = isFineLayer ? 0.12 : 0.2;
  const layerTimeMult = isFineLayer ? 1.45 : 1.0;
  const layerCount = Math.max(8, scaledZ / layerHeightMm);
  const singlePartHours = Math.max(
    0.25,
    (singlePartPlasticCm3 * 0.032 + surfaceAreaCm2 * 0.0018 + layerCount * 0.0016) *
      st.timeMult *
      layerTimeMult *
      matSpec.timeMult,
  );
  const totalHours = +(singlePartHours * safeQty).toFixed(1);

  const cols = Math.max(1, Math.floor(246 / (scaledX + 8)));
  const rows = Math.max(1, Math.floor(246 / (scaledY + 8)));
  const copiesPerPlate = Math.max(1, cols * rows);

  const pricing = computeOrderPricingForQty(
    safeQty,
    singlePartWeightGrams,
    singlePartHours,
    matSpec,
    copiesPerPlate,
  );

  const totalProdHours =
    totalHours + pricing.platesNeeded * 0.3 + Math.max(0, pricing.platesNeeded - 1) * 0.25;
  const leadDays = Math.max(1, Math.ceil(totalProdHours / 16)) + 1;

  const isUnderMinimum = pricing.calculatedOrderTotal < MINIMUM_3D_ORDER_INR;
  const totalQuoteINR = Math.max(MINIMUM_3D_ORDER_INR, pricing.calculatedOrderTotal);

  let suggestedMinQty = 1;
  let suggestedMinTotalINR = totalQuoteINR;
  if (isUnderMinimum) {
    let targetQty = 2;
    let targetTotal = pricing.calculatedOrderTotal;
    while (targetQty <= 100) {
      const testPricing = computeOrderPricingForQty(
        targetQty,
        singlePartWeightGrams,
        singlePartHours,
        matSpec,
        copiesPerPlate,
      );
      targetTotal = testPricing.calculatedOrderTotal;
      if (targetTotal >= MINIMUM_3D_ORDER_INR) break;
      targetQty += 1;
    }
    suggestedMinQty = targetQty;
    suggestedMinTotalINR = targetTotal;
  }

  const shippingFeeText =
    totalQuoteINR >= FREE_SHIPPING_THRESHOLD_INR
      ? 'FREE'
      : input.shippingRegion === 'mp'
        ? '₹49'
        : '₹99';
  const zoneLabel = input.shippingRegion === 'mp' ? 'Madhya Pradesh' : 'Rest of India';
  const termsLabel = totalQuoteINR >= 1000 ? '50% Razorpay advance' : 'Razorpay UPI under ₹1,000';
  const shippingNote = `Delivery to ${zoneLabel}: ${shippingFeeText} (Free ₹999+) · ${termsLabel}`;

  return {
    fits,
    fileName,
    materialLabel: matSpec.label,
    materialFullName: matSpec.fullName,
    scaledDims: { x: scaledX, y: scaledY, z: scaledZ },
    dimsText: `${Math.round(scaledX)} × ${Math.round(scaledY)} × ${Math.round(scaledZ)} mm`,
    solidVolumeCm3,
    triangleCount,
    watertight,
    nonManifoldEdges,
    boundaryEdges,
    totalWeightGrams,
    totalHours,
    leadDays,
    platesNeeded: pricing.platesNeeded,
    unitPriceInclGst: pricing.unitPriceInclGst,
    calculatedSubtotal: pricing.calculatedOrderTotal,
    totalQuoteINR,
    isUnderMinimum,
    suggestedMinQty,
    suggestedMinTotalINR,
    strengthLabel: st.label,
    shippingFeeText,
    shippingNote,
  };
}

export interface BulkTierOption {
  qty: number;
  unitPriceInclGst: number;
  totalQuoteINR: number;
  savingsPct: number;
}

export function calculateBulkTierQuotes(
  input: Omit<QuoteInput, 'quantity'>,
  tiers: number[] = [1, 5, 10, 25],
): BulkTierOption[] {
  const baseSingle = calculate3DQuote({ ...input, quantity: 1 });
  const baseEffectiveUnit = baseSingle.totalQuoteINR;

  return tiers.map((qty) => {
    const q = calculate3DQuote({ ...input, quantity: qty });
    const effectiveUnit = Math.round(q.totalQuoteINR / qty);
    const savingsPct =
      qty > 1 && baseEffectiveUnit > effectiveUnit
        ? Math.max(0, Math.round(((baseEffectiveUnit - effectiveUnit) / baseEffectiveUnit) * 100))
        : 0;
    return {
      qty,
      unitPriceInclGst: effectiveUnit,
      totalQuoteINR: q.totalQuoteINR,
      savingsPct,
    };
  });
}

export function calculateBagSummary(bag: BagItem[], shippingRegion: ShippingRegion) {
  const itemCount = bag.reduce((sum, item) => sum + Math.max(0, item.qty), 0);
  const subtotal = bag.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const has3DPrint = bag.some((item) => item.type === '3d');
  const isFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD_INR && subtotal > 0;
  const baseShipping = shippingRegion === 'mp' ? 49 : 99;
  const shippingCost = subtotal === 0 || isFreeShipping ? 0 : baseShipping;
  const totalPayable = subtotal + shippingCost;
  const freeShipRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD_INR - subtotal);
  const freeShipPct = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD_INR) * 100));

  return {
    itemCount,
    subtotal,
    has3DPrint,
    isFreeShipping,
    shippingCost,
    totalPayable,
    freeShipRemaining,
    freeShipPct,
  };
}

const VALID_POSTER_PRICES = new Set<number>(
  Object.values(SIZE_SPECS).flatMap((s) => [s.unframed, s.framed]),
);
const VALID_POSTER_IDS = new Set<string>(INITIAL_POSTERS.map((p) => p.id));

export function verifyBagItemsAndSummary(
  items: BagItem[],
  shippingRegion: ShippingRegion,
):
  | { ok: true; summary: ReturnType<typeof calculateBagSummary>; verifiedItems: BagItem[] }
  | { ok: false; error: string } {
  if (shippingRegion !== 'mp' && shippingRegion !== 'india') {
    return { ok: false, error: 'Invalid shipping region.' };
  }
  if (!Array.isArray(items) || items.length === 0 || items.length > 20) {
    return { ok: false, error: 'Order must contain between 1 and 20 items.' };
  }

  const verifiedItems: BagItem[] = [];

  for (const item of items) {
    if (!item || (item.type !== 'poster' && item.type !== '3d')) {
      return { ok: false, error: 'Invalid item category in order.' };
    }
    const qty = Number(item.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 500) {
      return { ok: false, error: 'Invalid quantity in order.' };
    }

    if (item.type === 'poster') {
      let expectedPrice: number;
      if (item.posterSpec) {
        const { posterId, size, withFrame } = item.posterSpec;
        if (!VALID_POSTER_IDS.has(posterId) || !(size in SIZE_SPECS) || typeof withFrame !== 'boolean') {
          return { ok: false, error: 'Invalid poster specification.' };
        }
        expectedPrice = getPosterPrice(size, withFrame);
        if (Math.round(Number(item.unitPrice)) !== expectedPrice) {
          return {
            ok: false,
            error: `Poster price mismatch for ${item.title || posterId} (expected ₹${expectedPrice}).`,
          };
        }
      } else {
        expectedPrice = Math.round(Number(item.unitPrice));
        if (!VALID_POSTER_PRICES.has(expectedPrice)) {
          return { ok: false, error: `Invalid poster price for ${item.title || 'poster'}.` };
        }
      }
      verifiedItems.push({ ...item, qty, unitPrice: expectedPrice });
      continue;
    }

    // 3D Print item
    if (item.printSpec) {
      const spec = item.printSpec;
      if (
        !(spec.activeModelKey in PRESET_MODELS) ||
        !(spec.materialType in MATERIAL_SPECS) ||
        !['mm', 'cm', 'inch', 'm'].includes(spec.fileUnit) ||
        !['standard', 'extra'].includes(spec.printSmoothness) ||
        !['standard', 'strong', 'solid'].includes(spec.partStrength)
      ) {
        return { ok: false, error: 'Invalid 3D print material or configuration.' };
      }

      let customModel: CustomModelState | null = null;
      if (spec.isCustom) {
        const d = spec.rawDimensions;
        const vol = Number(spec.rawVolumeCm3);
        const area = Number(spec.rawAreaCm2);
        if (
          !d ||
          !Number.isFinite(d.x) ||
          !Number.isFinite(d.y) ||
          !Number.isFinite(d.z) ||
          d.x <= 0 ||
          d.y <= 0 ||
          d.z <= 0 ||
          !Number.isFinite(vol) ||
          vol <= 0 ||
          !Number.isFinite(area) ||
          area <= 0
        ) {
          return { ok: false, error: 'Invalid custom 3D dimensions or mesh metrics.' };
        }
        customModel = {
          fileName: String(spec.fileName || 'Custom_Part.stl').slice(0, 160),
          rawDimensions: { x: d.x, y: d.y, z: d.z },
          rawVolumeCm3: vol,
          rawAreaCm2: area,
          triangleCount: Math.max(12, Math.round(Number(spec.triangleCount) || 12)),
          positions: null,
          watertight: true,
          nonManifoldEdges: 0,
          boundaryEdges: 0,
        };
      }

      const authoritative = calculate3DQuote({
        activeModelKey: spec.activeModelKey,
        customModel,
        fileUnit: spec.fileUnit,
        partScalePct: Number(spec.partScalePct),
        materialType: spec.materialType,
        printSmoothness: spec.printSmoothness,
        partStrength: spec.partStrength,
        quantity: Number(spec.quantity),
        shippingRegion,
      });

      if (!authoritative.fits) {
        return { ok: false, error: '3D print part exceeds 256 mm build volume.' };
      }
      if (Math.round(Number(item.unitPrice)) !== authoritative.totalQuoteINR) {
        return {
          ok: false,
          error: `3D quote mismatch for ${item.title} (expected ₹${authoritative.totalQuoteINR}).`,
        };
      }
      verifiedItems.push({ ...item, qty, unitPrice: authoritative.totalQuoteINR });
    } else {
      const price = Math.round(Number(item.unitPrice));
      if (!Number.isFinite(price) || price < MINIMUM_3D_ORDER_INR || price > 500000) {
        return { ok: false, error: '3D print unit price must meet ₹299 minimum.' };
      }
      verifiedItems.push({ ...item, qty, unitPrice: price });
    }
  }

  const summary = calculateBagSummary(verifiedItems, shippingRegion);
  return { ok: true, summary, verifiedItems };
}
