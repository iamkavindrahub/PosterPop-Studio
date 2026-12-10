import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import dotenv from 'dotenv';
import { MATERIAL_SPECS, PRESET_MODELS } from './src/data/catalog';
import type {
  BagItem,
  CustomModelState,
  FileUnit,
  MaterialKey,
  PartStrength,
  PresetModelKey,
  PrintSmoothness,
  ShippingRegion,
} from './src/types/studio';
import { calculate3DQuote, verifyBagItemsAndSummary } from './src/utils/pricing';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const RAZORPAY_KEY_ID = (process.env.RAZORPAY_KEY_ID || '').trim();
const RAZORPAY_KEY_SECRET = (process.env.RAZORPAY_KEY_SECRET || '').trim();
const IS_LIVE_RAZORPAY = Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET);

// Ephemeral server-side HMAC key for signed sandbox checkout when Razorpay keys are not set in Secrets.
const SANDBOX_SIGNING_KEY = crypto.randomBytes(32).toString('hex');

function computeHmacSignature(orderId: string, paymentId: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));
  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      return res.status(400).json({ error: 'Malformed JSON payload.' });
    }
    return next(err);
  });

  app.get('/favicon.ico', (_req, res) => {
    res.status(204).end();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'posterpop-studio',
      paymentMode: IS_LIVE_RAZORPAY ? 'live' : 'sandbox',
    });
  });

  app.post('/api/quote/3d', (req, res) => {
    const body = req.body || {};
    const activeModelKey = (typeof body.activeModelKey === 'string' && body.activeModelKey in PRESET_MODELS
      ? body.activeModelKey
      : 'tsuba') as PresetModelKey;
    const materialType = (typeof body.materialType === 'string' && body.materialType in MATERIAL_SPECS
      ? body.materialType
      : 'pla') as MaterialKey;
    const fileUnit = (['mm', 'cm', 'inch', 'm'].includes(body.fileUnit) ? body.fileUnit : 'mm') as FileUnit;
    const printSmoothness = (body.printSmoothness === 'extra' ? 'extra' : 'standard') as PrintSmoothness;
    const partStrength = (['standard', 'strong', 'solid'].includes(body.partStrength)
      ? body.partStrength
      : 'standard') as PartStrength;
    const shippingRegion = (body.shippingRegion === 'india' ? 'india' : 'mp') as ShippingRegion;
    const partScalePct = Math.max(25, Math.min(300, Number(body.partScalePct) || 100));
    const quantity = Math.max(1, Math.min(100, Math.round(Number(body.quantity) || 1)));

    let customModel: CustomModelState | null = null;
    if (body.customDims && typeof body.customDims === 'object') {
      const x = Number(body.customDims.x);
      const y = Number(body.customDims.y);
      const z = Number(body.customDims.z);
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || x <= 0 || y <= 0 || z <= 0) {
        return res.status(400).json({ error: 'Invalid custom dimensions.' });
      }
      const volCm3 = Number(body.rawVolumeCm3) > 0 ? Number(body.rawVolumeCm3) : (x * y * z) / 1000;
      const areaCm2 = Number(body.rawAreaCm2) > 0 ? Number(body.rawAreaCm2) : (2 * (x * y + y * z + z * x)) / 100;
      customModel = {
        fileName: typeof body.fileName === 'string' && body.fileName.trim() ? body.fileName.trim().slice(0, 160) : `Custom_Box_${x}x${y}x${z}mm.stl`,
        rawDimensions: { x, y, z },
        rawVolumeCm3: volCm3,
        rawAreaCm2: areaCm2,
        triangleCount: Math.max(12, Math.round(Number(body.triangleCount) || 12)),
        positions: null,
        watertight: true,
        nonManifoldEdges: 0,
        boundaryEdges: 0,
      };
    }

    const quote = calculate3DQuote({
      activeModelKey,
      customModel,
      fileUnit,
      partScalePct,
      materialType,
      printSmoothness,
      partStrength,
      quantity,
      shippingRegion,
    });

    return res.json({ ok: true, quote });
  });

  app.get('/api/payments/config', (_req, res) => {
    res.json({
      mode: IS_LIVE_RAZORPAY ? 'live' : 'sandbox',
      keyId: IS_LIVE_RAZORPAY ? RAZORPAY_KEY_ID : null,
      currency: 'INR',
    });
  });

  app.post('/api/payments/create-order', async (req, res) => {
    try {
      const receiptRaw = typeof req.body?.receipt === 'string' ? req.body.receipt : '';
      const receipt = receiptRaw.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 40) || `pp_${Date.now()}`;

      let authoritativeAmountINR: number;
      let serverBreakdown: { subtotal: number; shippingCost: number; totalPayable: number } | null = null;

      if (Array.isArray(req.body?.items)) {
        const region = (req.body?.shippingRegion === 'india' ? 'india' : 'mp') as ShippingRegion;
        const check = verifyBagItemsAndSummary(req.body.items as BagItem[], region);
        if (!check.ok) {
          return res.status(400).json({ error: check.error });
        }
        authoritativeAmountINR = check.summary.totalPayable;
        serverBreakdown = {
          subtotal: check.summary.subtotal,
          shippingCost: check.summary.shippingCost,
          totalPayable: check.summary.totalPayable,
        };

        if (req.body?.amountINR !== undefined && Math.round(Number(req.body.amountINR)) !== authoritativeAmountINR) {
          return res.status(400).json({
            error: `Order total mismatch (expected ₹${authoritativeAmountINR}).`,
          });
        }
      } else {
        const amountINR = Number(req.body?.amountINR);
        if (!Number.isFinite(amountINR) || amountINR < 1 || amountINR > 5000000) {
          return res.status(400).json({ error: 'Invalid payment amount.' });
        }
        authoritativeAmountINR = Math.round(amountINR);
      }

      const amountPaise = Math.round(authoritativeAmountINR * 100);

      if (IS_LIVE_RAZORPAY) {
        const authHeader = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');
        const rzRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: amountPaise,
            currency: 'INR',
            receipt,
          }),
        });

        if (!rzRes.ok) {
          const text = await rzRes.text();
          console.error('Razorpay order creation failed:', rzRes.status, text);
          return res.status(502).json({ error: 'Payment gateway could not create order.' });
        }

        const rzData = (await rzRes.json()) as { id: string; amount: number; currency: string };
        return res.json({
          mode: 'live',
          orderId: rzData.id,
          amountPaise: rzData.amount,
          currency: rzData.currency,
          keyId: RAZORPAY_KEY_ID,
          receipt,
          breakdown: serverBreakdown,
        });
      }

      // Signed sandbox checkout mode (server-verified HMAC flow when live keys are not yet configured)
      const orderId = `order_sbx_${crypto.randomBytes(6).toString('hex')}`;
      const sandboxPaymentId = `pay_sbx_${crypto.randomBytes(6).toString('hex')}`;
      const sandboxSignature = computeHmacSignature(orderId, sandboxPaymentId, SANDBOX_SIGNING_KEY);

      return res.json({
        mode: 'sandbox',
        orderId,
        amountPaise,
        currency: 'INR',
        keyId: null,
        receipt,
        breakdown: serverBreakdown,
        sandboxToken: {
          paymentId: sandboxPaymentId,
          signature: sandboxSignature,
        },
      });
    } catch (err) {
      console.error('Payment create-order error:', err);
      return res.status(500).json({ error: 'Unable to initialize payment order.' });
    }
  });

  app.post('/api/payments/verify', (req, res) => {
    const orderId = typeof req.body?.orderId === 'string' ? req.body.orderId.trim() : '';
    const paymentId = typeof req.body?.paymentId === 'string' ? req.body.paymentId.trim() : '';
    const signature = typeof req.body?.signature === 'string' ? req.body.signature.trim() : '';

    if (!orderId || !paymentId || !signature || orderId.length > 100 || paymentId.length > 100 || signature.length > 200) {
      return res.status(400).json({ verified: false, error: 'Missing or malformed verification fields.' });
    }

    const secret = IS_LIVE_RAZORPAY ? RAZORPAY_KEY_SECRET : SANDBOX_SIGNING_KEY;
    const expected = computeHmacSignature(orderId, paymentId, secret);
    const verified = safeEqualHex(signature, expected);

    if (!verified) {
      return res.status(400).json({ verified: false, error: 'Payment signature verification failed.' });
    }

    return res.json({
      verified: true,
      mode: IS_LIVE_RAZORPAY ? 'live' : 'sandbox',
      paymentRef: paymentId,
      orderId,
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PosterPop Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

void createServer();
