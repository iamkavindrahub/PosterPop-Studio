import { LogIn, LogOut, Package, Search, ShieldCheck } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { PageView } from '../types/studio';

interface HeaderProps {
  activePage: PageView;
  bagCount: number;
  ordersCount: number;
  user: User | null;
  isAdmin: boolean;
  signingIn: boolean;
  onSelectPage: (page: PageView) => void;
  onOpenSearch: () => void;
  onOpenOrders: () => void;
  onOpenBag: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function Header({
  activePage,
  bagCount,
  ordersCount,
  user,
  isAdmin,
  signingIn,
  onSelectPage,
  onOpenSearch,
  onOpenOrders,
  onOpenBag,
  onSignIn,
  onSignOut,
}: HeaderProps) {
  const userInitial = (user?.displayName || user?.email || 'P')[0]?.toUpperCase() || 'P';

  return (
    <header className="sticky top-0 z-40 bg-[#F4F5F7]/95 backdrop-blur-md border-b border-[#DFE2E8] shadow-[0_2px_14px_-6px_rgba(17,17,17,0.08)]">
      <div className="max-w-[1320px] mx-auto px-2.5 sm:px-6 h-[68px] sm:h-[74px] flex items-center justify-between gap-1.5 sm:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectPage('3d-printing')}
          aria-label="PosterPop Home"
          className="group flex items-center shrink-0 focus:outline-none transition-transform duration-150 hover:scale-[1.015]"
        >
          <svg
            className="w-[74px] sm:w-[140px] h-[22px] sm:h-[36px] block"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 1140 320"
          >
            <g transform="translate(10 12)">
              <path
                fill="#C83E2B"
                d="M0 294V120Q0 105 12 93L103 7Q116 -5 138 5L236 63Q248 70 248 86V164Q248 175 236 182L211 197V116L144 74L64 121V251Q64 260 56 264L6 294Q0 298 0 294Z M12 98L90 84Q108 80 108 60V12Z"
                fillRule="evenodd"
              />
              <path
                fill="#111111"
                d="M79 123L138 155V229L79 194Z M151 155L211 120V194L151 230Z"
              />
            </g>
            <g
              fill="#111111"
              transform="translate(300 214) scale(0.08310530049660485 -0.08310530049660485)"
            >
              <path
                transform="translate(0 0)"
                d="M96 0H456V482H704C1049 482 1267 677 1267 986C1267 1295 1051 1490 706 1490H96ZM456 781V1192H681C825 1192 916 1113 916 986C916 860 825 781 681 781Z"
              />
              <path
                transform="translate(1274 0)"
                d="M608 -24C939 -24 1163 193 1163 528C1163 861 939 1080 608 1080C277 1080 52 861 52 528C52 193 277 -24 608 -24ZM608 250C487 250 401 349 401 528C401 706 488 806 608 806C728 806 815 706 815 528C815 349 728 250 608 250Z"
              />
              <path
                transform="translate(2454 0)"
                d="M562 -26C858 -26 1058 120 1058 337C1058 494 956 585 739 625L527 664C454 678 413 707 413 751C413 803 465 842 555 842C646 842 712 787 714 713H1031C1025 938 838 1078 543 1078C249 1078 70 944 70 735C70 568 181 461 389 424L580 390C664 375 708 347 708 301C708 248 652 211 557 211C456 211 395 260 385 338H46C65 113 270 -26 562 -26Z"
              />
              <path
                transform="translate(3522 0)"
                d="M761 1056H544V1344H199V1056H19V790H199V297C199 92 313 0 566 0H761V266H642C565 266 544 287 544 355V790H761Z"
              />
              <path
                transform="translate(4290 0)"
                d="M596 -24C863 -24 1076 125 1115 338H806C781 268 709 224 608 224C472 224 392 309 388 443H1123V536C1123 856 904 1080 587 1080C274 1080 52 850 52 528C52 206 272 -24 596 -24ZM390 649C405 760 480 826 596 826C711 826 787 760 802 649Z"
              />
              <path
                transform="translate(5426 0)"
                d="M96 0H440V541C440 691 525 777 648 777C698 777 759 775 784 774V1058C756 1059 727 1060 690 1060C549 1060 470 1004 432 870H429V1056H96Z"
              />
              <path
                transform="translate(6197 0)"
                d="M96 0H456V482H704C1049 482 1267 677 1267 986C1267 1295 1051 1490 706 1490H96ZM456 781V1192H681C825 1192 916 1113 916 986C916 860 825 781 681 781Z"
              />
              <path
                transform="translate(7471 0)"
                d="M608 -24C939 -24 1163 193 1163 528C1163 861 939 1080 608 1080C277 1080 52 861 52 528C52 193 277 -24 608 -24ZM608 250C487 250 401 349 401 528C401 706 488 806 608 806C728 806 815 706 815 528C815 349 728 250 608 250Z"
              />
              <path
                transform="translate(8651 0)"
                d="M96 -418H440V157H444C499 40 603 -23 742 -23C1019 -23 1198 196 1198 530C1198 853 1012 1079 745 1079C608 1079 504 1025 441 918H436V1056H96ZM645 252C515 252 426 361 426 530C426 697 515 805 645 805C772 805 850 702 850 530C850 356 772 252 645 252Z"
              />
            </g>
          </svg>
        </button>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav aria-label="Primary navigation" className="flex items-center gap-2 sm:gap-8 min-w-0">
          <button
            type="button"
            onClick={() => onSelectPage('3d-printing')}
            aria-current={activePage === '3d-printing' ? 'page' : undefined}
            className={`group relative py-2.5 text-[11px] sm:text-[15px] whitespace-nowrap shrink-0 transition-colors ${
              activePage === '3d-printing'
                ? 'font-semibold text-[#111111]'
                : 'font-medium text-[#52525B] hover:text-[#111111]'
            }`}
          >
            3D Studio
            <span
              className={`absolute left-0 right-0 -bottom-px h-0.5 transition-transform duration-200 origin-left ${
                activePage === '3d-printing'
                  ? 'bg-[#C83E2B] scale-x-100'
                  : 'bg-[#111111]/40 scale-x-0 group-hover:scale-x-100'
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => onSelectPage('posters')}
            aria-current={activePage === 'posters' ? 'page' : undefined}
            className={`group relative py-2.5 text-[11px] sm:text-[15px] whitespace-nowrap shrink-0 transition-colors ${
              activePage === 'posters'
                ? 'font-semibold text-[#111111]'
                : 'font-medium text-[#52525B] hover:text-[#111111]'
            }`}
          >
            Posters
            <span
              className={`absolute left-0 right-0 -bottom-px h-0.5 transition-transform duration-200 origin-left ${
                activePage === 'posters'
                  ? 'bg-[#C83E2B] scale-x-100'
                  : 'bg-[#111111]/40 scale-x-0 group-hover:scale-x-100'
              }`}
            />
          </button>

          <button
            type="button"
            onClick={onOpenOrders}
            className="group relative hidden sm:inline-flex py-2.5 text-sm sm:text-[15px] font-medium text-[#52525B] hover:text-[#111111] whitespace-nowrap shrink-0 tabular-nums transition-colors"
          >
            Orders ({ordersCount})
            <span className="absolute left-0 right-0 -bottom-px h-0.5 bg-[#111111]/40 scale-x-0 group-hover:scale-x-100 transition-transform duration-200 origin-left" />
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => onSelectPage('admin')}
              aria-current={activePage === 'admin' ? 'page' : undefined}
              className={`group relative py-2.5 inline-flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-[15px] whitespace-nowrap shrink-0 transition-colors ${
                activePage === 'admin'
                  ? 'font-semibold text-[#C83E2B]'
                  : 'font-medium text-[#52525B] hover:text-[#111111]'
              }`}
            >
              <ShieldCheck className="hidden sm:inline w-4 h-4" aria-hidden="true" />
              <span>Admin</span>
              <span
                className={`absolute left-0 right-0 -bottom-px h-0.5 transition-transform duration-200 origin-left ${
                  activePage === 'admin'
                    ? 'bg-[#C83E2B] scale-x-100'
                    : 'bg-[#111111]/40 scale-x-0 group-hover:scale-x-100'
                }`}
              />
            </button>
          )}
        </nav>

        {/* Zone 3: Search, Account/Orders & Primary Bag Actions */}
        <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search studio catalog (Ctrl+K)"
            title="Search studio catalog (Ctrl+K)"
            className="fynd-btn-secondary inline-flex items-center justify-center gap-2 w-8 h-8 sm:w-auto sm:h-auto sm:px-3.5 sm:py-2 sm:min-h-[44px] rounded-full bg-white hover:bg-[#F5F6F8] border border-[#D4D6DC] text-xs sm:text-sm font-medium text-[#52525B] hover:text-[#111111] whitespace-nowrap shrink-0"
          >
            <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#111111]" aria-hidden="true" />
            <span className="hidden lg:inline">Search</span>
            <kbd className="hidden xl:inline-flex items-center px-1.5 py-0.5 rounded bg-[#F4F5F7] border border-[#DFE2E8] text-[10px] font-semibold text-[#52525B]">
              ⌘K
            </kbd>
          </button>

          {!user && (
            <button
              type="button"
              onClick={onOpenOrders}
              aria-label={`Open Orders (${ordersCount})`}
              title="My Orders & Saved Quotes"
              className="sm:hidden fynd-btn-secondary w-8 h-8 flex items-center justify-center rounded-full bg-white border border-[#D4D6DC] text-[#111111] shrink-0"
            >
              <Package className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}

          {user ? (
            <div className="flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={onOpenOrders}
                aria-label="Account & Orders"
                title={user.email || 'Account & Orders'}
                className="fynd-btn-secondary inline-flex items-center justify-center gap-2 w-8 h-8 sm:w-auto sm:h-auto sm:px-4 sm:py-2 sm:min-h-[44px] rounded-full bg-white hover:bg-[#F5F6F8] border border-[#D4D6DC] text-xs sm:text-sm font-semibold text-[#111111] whitespace-nowrap shrink-0"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User'}
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 sm:w-6 sm:h-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#111111] text-white text-[10px] sm:text-[11px] font-bold flex items-center justify-center">
                    {userInitial}
                  </span>
                )}
                <span className="hidden md:inline max-w-[96px] truncate">
                  {user.displayName?.split(' ')[0] || 'Account'}
                </span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                aria-label="Sign out"
                title="Sign out"
                className="w-7 h-8 sm:w-auto sm:h-auto sm:p-2.5 sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center rounded-full text-[#52525B] hover:text-[#111111] hover:bg-[#F5F6F8] transition-colors shrink-0"
              >
                <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={signingIn}
              onClick={onSignIn}
              aria-label="Sign In"
              className="fynd-btn-secondary inline-flex items-center justify-center gap-2 w-8 h-8 sm:w-auto sm:h-auto sm:px-4.5 sm:py-2.5 sm:min-h-[44px] rounded-full bg-white hover:bg-[#F5F6F8] border border-[#D4D6DC] text-xs sm:text-sm font-semibold text-[#111111] whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              <span className="hidden sm:inline">{signingIn ? 'Signing in...' : 'Sign In'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenBag}
            data-testid="header-bag-btn"
            className="fynd-btn-primary px-2.5 sm:px-6 h-8 sm:h-auto sm:py-2.5 sm:min-h-[44px] rounded-full bg-[#111111] hover:bg-[#C83E2B] text-white text-[11px] sm:text-sm font-semibold whitespace-nowrap shrink-0 tabular-nums"
          >
            Bag ({bagCount})
          </button>
        </div>
      </div>
    </header>
  );
}
