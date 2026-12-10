import { ArrowUpRight } from 'lucide-react';
import type { PageView, PolicyKey } from '../types/studio';

interface FooterProps {
  onSelectPage: (page: PageView) => void;
  onOpenPolicy: (policy: PolicyKey) => void;
  onOpenInquiry: () => void;
  onOpenOrders: () => void;
}

export function Footer({
  onSelectPage,
  onOpenPolicy,
  onOpenInquiry,
  onOpenOrders,
}: FooterProps) {
  return (
    <footer className="bg-[#0F1012] text-[#D4D4D8] border-t border-[#22242B] overflow-hidden">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-14 pb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#22242B]">
          {/* Studio Summary */}
          <div className="lg:col-span-5 space-y-3.5">
            <p className="font-bold text-lg text-white tracking-tight">PosterPop Studio</p>
            <p className="text-sm text-[#9CA3AF] max-w-md leading-relaxed">
              Thatipur, Gwalior (Madhya Pradesh). Custom FDM 3D printing in PLA, PETG, ABS &amp; TPU
              alongside original Katana Blueprints and Samurai Art on 300 GSM matte paper.
            </p>
            <p className="text-xs font-medium text-[#71717A] tabular-nums">
              Dispatch: ₹49 MP · ₹99 India · Free courier ₹999+
            </p>
          </div>

          {/* Studio Navigation */}
          <div className="lg:col-span-2 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-white">Studio</p>
            <ul className="space-y-2.5 text-sm text-[#9CA3AF]">
              <li>
                <button
                  type="button"
                  onClick={() => onSelectPage('3d-printing')}
                  className="hover:text-white transition-colors"
                >
                  3D Printing CAD Studio
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectPage('posters')}
                  className="hover:text-white transition-colors"
                >
                  Katana &amp; Samurai Posters
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenOrders}
                  className="hover:text-white transition-colors"
                >
                  Orders &amp; Saved Quotes
                </button>
              </li>
            </ul>
          </div>

          {/* Policies */}
          <div className="lg:col-span-3 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-white">Policies</p>
            <ul className="space-y-2.5 text-sm text-[#9CA3AF]">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenPolicy('shipping')}
                  className="hover:text-white transition-colors"
                >
                  Shipping &amp; Dispatch Slabs
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenPolicy('custom3d')}
                  className="hover:text-white transition-colors"
                >
                  Custom 3D Print Guidelines
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenPolicy('returns')}
                  className="hover:text-white transition-colors"
                >
                  7-Day Damage Replacement
                </button>
              </li>
            </ul>
          </div>

          {/* Direct Studio Inquiry CTA */}
          <div className="lg:col-span-2 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-white">Support</p>
            <button
              type="button"
              onClick={onOpenInquiry}
              className="group inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-full bg-[#191B20] hover:bg-[#C83E2B] border border-[#2C303A] hover:border-[#C83E2B] text-white text-xs sm:text-sm font-semibold transition-all duration-200"
            >
              <span>Bulk Inquiry</span>
              <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
            <p className="text-xs text-[#71717A] leading-relaxed">
              Replies within 4 business hours from Gwalior print engineers.
            </p>
          </div>
        </div>

        {/* Legal & Payment Strip */}
        <div className="pt-6 pb-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#71717A]">
          <span>© {new Date().getFullYear()} PosterPop · Thatipur, Gwalior, Madhya Pradesh</span>
          <span>Razorpay, UPI &amp; Cash on Delivery · Calibrated 256 mm FDM Beds</span>
        </div>

        {/* Centered Oversized Charcoal Wordmark (Fynd Footer Signature) */}
        <div
          aria-hidden="true"
          className="pt-2 pb-4 flex justify-center items-center select-none pointer-events-none"
        >
          <span className="font-extrabold tracking-[-0.045em] leading-[0.86] text-[#1A1C21] text-[17vw] sm:text-[128px] md:text-[176px] lg:text-[216px] text-center whitespace-nowrap">
            PosterPop
          </span>
        </div>
      </div>
    </footer>
  );
}
