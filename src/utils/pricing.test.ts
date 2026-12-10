import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculate3DQuote,
  calculateBagSummary,
  calculateBulkTierQuotes,
  getPosterPrice,
  verifyBagItemsAndSummary,
} from './pricing';
import { isValidIndianMobile } from './storage';

test('poster pricing returns exact framed and unframed INR values', () => {
  assert.equal(getPosterPrice('A4', false), 399);
  assert.equal(getPosterPrice('A4', true), 699);
  assert.equal(getPosterPrice('A3', false), 699);
  assert.equal(getPosterPrice('A3', true), 1099);
  assert.equal(getPosterPrice('A2', false), 1199);
  assert.equal(getPosterPrice('A2', true), 1799);
});

test('3D quote enforces ₹299 minimum order and suggests quantity optimizer', () => {
  const quote = calculate3DQuote({
    activeModelKey: 'tsuba',
    customModel: null,
    fileUnit: 'mm',
    partScalePct: 100,
    materialType: 'pla',
    printSmoothness: 'standard',
    partStrength: 'standard',
    quantity: 1,
    shippingRegion: 'mp',
  });

  assert.equal(quote.fits, true);
  assert.equal(quote.isUnderMinimum, true);
  assert.equal(quote.totalQuoteINR, 299);
  assert.ok(quote.suggestedMinQty >= 2);
  assert.ok(quote.suggestedMinTotalINR >= 299);
});

test('3D quote scales price up for fine layers, higher infill, and tougher materials', () => {
  const base = calculate3DQuote({
    activeModelKey: 'enclosure',
    customModel: null,
    fileUnit: 'mm',
    partScalePct: 100,
    materialType: 'pla',
    printSmoothness: 'standard',
    partStrength: 'standard',
    quantity: 2,
    shippingRegion: 'mp',
  });

  const upgraded = calculate3DQuote({
    activeModelKey: 'enclosure',
    customModel: null,
    fileUnit: 'mm',
    partScalePct: 100,
    materialType: 'tpu',
    printSmoothness: 'extra',
    partStrength: 'solid',
    quantity: 2,
    shippingRegion: 'india',
  });

  assert.ok(upgraded.totalQuoteINR > base.totalQuoteINR);
  assert.ok(upgraded.totalHours > base.totalHours);
  assert.ok(upgraded.totalWeightGrams > base.totalWeightGrams);
});

test('3D quote flags oversized parts beyond 256mm build envelope', () => {
  const oversized = calculate3DQuote({
    activeModelKey: 'drone',
    customModel: null,
    fileUnit: 'mm',
    partScalePct: 200,
    materialType: 'petg',
    printSmoothness: 'standard',
    partStrength: 'standard',
    quantity: 1,
    shippingRegion: 'mp',
  });

  assert.equal(oversized.fits, false);
  assert.equal(oversized.scaledDims.x, 350);
});

test('bag summary computes MP/India shipping slabs, free shipping >= ₹999, and 3D COD flag', () => {
  const underFreeMP = calculateBagSummary(
    [{ key: 'p1', type: 'poster', title: 'Test', meta: 'A3', unitPrice: 699, qty: 1 }],
    'mp',
  );
  assert.equal(underFreeMP.shippingCost, 49);
  assert.equal(underFreeMP.totalPayable, 748);
  assert.equal(underFreeMP.has3DPrint, false);

  const underFreeIndia = calculateBagSummary(
    [{ key: 'p1', type: 'poster', title: 'Test', meta: 'A3', unitPrice: 699, qty: 1 }],
    'india',
  );
  assert.equal(underFreeIndia.shippingCost, 99);
  assert.equal(underFreeIndia.totalPayable, 798);

  const freeWith3D = calculateBagSummary(
    [
      { key: 'p1', type: 'poster', title: 'Test', meta: 'A3', unitPrice: 699, qty: 1 },
      { key: 'd1', type: '3d', title: 'Tsuba', meta: 'PLA', unitPrice: 350, qty: 1 },
    ],
    'india',
  );
  assert.equal(freeWith3D.isFreeShipping, true);
  assert.equal(freeWith3D.shippingCost, 0);
  assert.equal(freeWith3D.totalPayable, 1049);
  assert.equal(freeWith3D.has3DPrint, true);
});

test('verifyBagItemsAndSummary accepts valid items and rejects tampered pricing', () => {
  const droneQuote = calculate3DQuote({
    activeModelKey: 'drone',
    customModel: null,
    fileUnit: 'mm',
    partScalePct: 100,
    materialType: 'petg',
    printSmoothness: 'standard',
    partStrength: 'strong',
    quantity: 1,
    shippingRegion: 'mp',
  });

  const valid = verifyBagItemsAndSummary(
    [
      {
        key: 'poster_honjo-masamune_A3_framed',
        type: 'poster',
        title: 'Honjo Masamune Blueprint',
        meta: 'A3',
        unitPrice: 1099,
        qty: 1,
        posterSpec: { posterId: 'honjo-masamune', size: 'A3', withFrame: true },
      },
      {
        key: '3d_drone',
        type: '3d',
        title: '3D Print: FPV_Drone_Frame.3mf',
        meta: 'PETG',
        unitPrice: droneQuote.totalQuoteINR,
        qty: 1,
        printSpec: {
          activeModelKey: 'drone',
          fileName: 'FPV_Drone_Frame.3mf',
          fileUnit: 'mm',
          partScalePct: 100,
          materialType: 'petg',
          printSmoothness: 'standard',
          partStrength: 'strong',
          quantity: 1,
        },
      },
    ],
    'mp',
  );
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.summary.subtotal, 1099 + droneQuote.totalQuoteINR);
    assert.equal(valid.summary.shippingCost, 0);
  }

  const tamperedPoster = verifyBagItemsAndSummary(
    [
      {
        key: 'poster_honjo-masamune_A3_framed',
        type: 'poster',
        title: 'Honjo Masamune Blueprint',
        meta: 'A3',
        unitPrice: 10,
        qty: 1,
        posterSpec: { posterId: 'honjo-masamune', size: 'A3', withFrame: true },
      },
    ],
    'mp',
  );
  assert.equal(tamperedPoster.ok, false);
});

test('Indian mobile validator accepts valid 10-digit numbers and rejects invalid ones', () => {
  assert.equal(isValidIndianMobile('9876543210'), true);
  assert.equal(isValidIndianMobile('+91 98765 43210'), true);
  assert.equal(isValidIndianMobile('1234567890'), false);
  assert.equal(isValidIndianMobile('98765'), false);
});

test('bulk tier pricing returns sorted batch options with decreasing effective unit price', () => {
  const tiers = calculateBulkTierQuotes({
    activeModelKey: 'tsuba',
    customModel: null,
    fileUnit: 'mm',
    partScalePct: 100,
    materialType: 'pla',
    printSmoothness: 'standard',
    partStrength: 'standard',
    shippingRegion: 'mp',
  });
  assert.equal(tiers.length, 4);
  assert.equal(tiers[0].qty, 1);
  assert.equal(tiers[0].unitPriceInclGst, 299);
  assert.ok(tiers[1].unitPriceInclGst < tiers[0].unitPriceInclGst);
  assert.ok(tiers[2].unitPriceInclGst <= tiers[1].unitPriceInclGst);
  assert.ok(tiers[1].savingsPct > 0);
});
