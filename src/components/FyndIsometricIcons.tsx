export type FyndIsoIconVariant =
  | 'mesh-cube'
  | 'drone-frame'
  | 'nested-boxes'
  | 'filament-spool'
  | 'petg-bracket'
  | 'hotend-nozzle'
  | 'katana-scroll'
  | 'gallery-frame'
  | 'dispatch-truck';

interface FyndIsoIconProps {
  variant: FyndIsoIconVariant;
  className?: string;
}

export function FyndIsoIcon({ variant, className = '' }: FyndIsoIconProps) {
  return (
    <div
      aria-hidden="true"
      className={`select-none pointer-events-none grayscale saturate-0 opacity-80 transition-all duration-300 ease-out group-hover:grayscale-0 group-hover:saturate-100 group-hover:opacity-100 group-hover:scale-[1.06] group-hover:-translate-y-1 ${className}`}
    >
      {variant === 'nested-boxes' && (
        <svg viewBox="0 0 180 120" className="w-full h-full" fill="none">
          {/* Soft floor shadow */}
          <ellipse cx="92" cy="103" rx="68" ry="11" fill="#10B981" fillOpacity="0.16" />
          {/* Large back isometric enclosure box */}
          <polygon points="74,20 122,42 74,64 26,42" fill="#A7F3D0" stroke="#059669" strokeWidth="1.5" />
          <polygon points="26,42 74,64 74,102 26,80" fill="#6EE7B7" stroke="#059669" strokeWidth="1.5" />
          <polygon points="74,64 122,42 122,80 74,102" fill="#34D399" stroke="#059669" strokeWidth="1.5" />
          {/* Lid sealing tape highlight */}
          <polygon points="56,28 94,46 86,50 48,32" fill="#ECFDF5" fillOpacity="0.9" />
          <polygon points="86,50 94,46 94,61 86,65" fill="#D1FAE5" />
          {/* Small foreground printed part enclosure */}
          <polygon points="122,60 156,75 122,90 88,75" fill="#D1FAE5" stroke="#059669" strokeWidth="1.4" />
          <polygon points="88,75 122,90 122,108 88,93" fill="#6EE7B7" stroke="#059669" strokeWidth="1.4" />
          <polygon points="122,90 156,75 156,93 122,108" fill="#10B981" stroke="#059669" strokeWidth="1.4" />
          <polygon points="110,65 135,77 128,80 103,68" fill="#FFFFFF" fillOpacity="0.85" />
        </svg>
      )}

      {variant === 'mesh-cube' && (
        <svg viewBox="0 0 180 120" className="w-full h-full" fill="none">
          <ellipse cx="94" cy="102" rx="60" ry="10" fill="#3B82F6" fillOpacity="0.16" />
          {/* Isometric CAD wireframe base */}
          <polygon points="94,18 142,41 94,64 46,41" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.5" />
          <polygon points="46,41 94,64 94,102 46,79" fill="#93C5FD" stroke="#2563EB" strokeWidth="1.5" />
          <polygon points="94,64 142,41 142,79 94,102" fill="#60A5FA" stroke="#2563EB" strokeWidth="1.5" />
          {/* Wireframe mesh triangulation lines */}
          <line x1="94" y1="18" x2="94" y2="64" stroke="#2563EB" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1="46" y1="41" x2="142" y2="41" stroke="#2563EB" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1="46" y1="79" x2="94" y2="64" stroke="#1D4ED8" strokeWidth="1.1" />
          <line x1="94" y1="64" x2="142" y2="79" stroke="#1D4ED8" strokeWidth="1.1" />
          {/* Laser Z-slice beam */}
          <polygon points="36,56 94,82 152,56 94,30" fill="#C83E2B" fillOpacity="0.22" stroke="#C83E2B" strokeWidth="1.6" />
          <circle cx="94" cy="30" r="3" fill="#C83E2B" />
          <circle cx="152" cy="56" r="3" fill="#C83E2B" />
        </svg>
      )}

      {variant === 'drone-frame' && (
        <svg viewBox="0 0 180 120" className="w-full h-full" fill="none">
          <ellipse cx="94" cy="100" rx="64" ry="11" fill="#C83E2B" fillOpacity="0.14" />
          {/* Diagonal FPV Carbon Arms */}
          <line x1="44" y1="42" x2="144" y2="84" stroke="#374151" strokeWidth="9" strokeLinecap="round" />
          <line x1="144" y1="42" x2="44" y2="84" stroke="#1F2937" strokeWidth="9" strokeLinecap="round" />
          {/* Center fuselage */}
          <polygon points="94,48 118,59 94,71 70,59" fill="#FCA5A5" stroke="#C83E2B" strokeWidth="1.5" />
          <polygon points="70,59 94,71 94,83 70,71" fill="#EF4444" stroke="#B91C1C" strokeWidth="1.5" />
          <polygon points="94,71 118,59 118,71 94,83" fill="#C83E2B" stroke="#991B1B" strokeWidth="1.5" />
          {/* 4 Motor Stators + Spin Discs */}
          {[
            [44, 42],
            [144, 42],
            [44, 84],
            [144, 84],
          ].map(([cx, cy], idx) => (
            <g key={idx}>
              <ellipse cx={cx} cy={cy} rx="18" ry="8" fill="#FEE2E2" fillOpacity="0.7" stroke="#C83E2B" strokeWidth="1.3" />
              <circle cx={cx} cy={cy} r="4.5" fill="#111827" />
            </g>
          ))}
        </svg>
      )}

      {variant === 'filament-spool' && (
        <svg viewBox="0 0 180 120" className="w-full h-full" fill="none">
          <ellipse cx="94" cy="104" rx="54" ry="10" fill="#2563EB" fillOpacity="0.16" />
          <ellipse cx="94" cy="86" rx="46" ry="17" fill="#93C5FD" stroke="#2563EB" strokeWidth="1.5" />
          <rect x="52" y="42" width="84" height="44" fill="#60A5FA" />
          <ellipse cx="94" cy="42" rx="46" ry="17" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.5" />
          <ellipse cx="94" cy="42" rx="18" ry="7" fill="#1E3A8A" />
          <path d="M136 62 C156 64, 158 88, 134 94" stroke="#C83E2B" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      )}

      {variant === 'petg-bracket' && (
        <svg viewBox="0 0 180 120" className="w-full h-full" fill="none">
          <ellipse cx="96" cy="103" rx="58" ry="10" fill="#10B981" fillOpacity="0.16" />
          {/* Base Flange */}
          <polygon points="94,54 148,76 110,94 56,72" fill="#A7F3D0" stroke="#059669" strokeWidth="1.5" />
          <polygon points="56,72 110,94 110,104 56,82" fill="#34D399" stroke="#059669" strokeWidth="1.5" />
          <polygon points="110,94 148,76 148,86 110,104" fill="#059669" stroke="#047857" strokeWidth="1.5" />
          {/* Vertical Gusset Plate */}
          <polygon points="56,28 74,35 74,79 56,72" fill="#6EE7B7" stroke="#059669" strokeWidth="1.5" />
          <polygon points="74,35 94,54 74,79" fill="#34D399" stroke="#059669" strokeWidth="1.5" />
          <ellipse cx="114" cy="76" rx="7" ry="3.5" fill="#ECFDF5" stroke="#059669" strokeWidth="1.3" />
        </svg>
      )}

      {variant === 'hotend-nozzle' && (
        <svg viewBox="0 0 180 120" className="w-full h-full" fill="none">
          <ellipse cx="94" cy="105" rx="44" ry="8" fill="#F59E0B" fillOpacity="0.18" />
          {/* Heatsink fins */}
          <rect x="74" y="18" width="40" height="30" rx="5" fill="#334155" stroke="#1E293B" strokeWidth="1.5" />
          <line x1="74" y1="26" x2="114" y2="26" stroke="#94A3B8" strokeWidth="2" />
          <line x1="74" y1="34" x2="114" y2="34" stroke="#94A3B8" strokeWidth="2" />
          <line x1="74" y1="42" x2="114" y2="42" stroke="#94A3B8" strokeWidth="2" />
          {/* Heater block */}
          <polygon points="68,54 120,54 120,76 68,76" fill="#FCD34D" stroke="#D97706" strokeWidth="1.5" />
          {/* Brass Nozzle Tip */}
          <polygon points="82,76 106,76 94,98" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" />
          {/* Extruded bead */}
          <path d="M54 102 H134" stroke="#C83E2B" strokeWidth="4" strokeLinecap="round" />
        </svg>
      )}

      {variant === 'katana-scroll' && (
        <svg viewBox="0 0 180 120" className="w-full h-full" fill="none">
          <ellipse cx="92" cy="104" rx="60" ry="10" fill="#C83E2B" fillOpacity="0.14" />
          <polygon points="48,30 132,30 144,86 60,86" fill="#FFFFFF" stroke="#1F2937" strokeWidth="2" />
          <line x1="66" y1="48" x2="124" y2="48" stroke="#C83E2B" strokeWidth="2.5" />
          <path d="M62 66 Q94 60 126 66" stroke="#1F2937" strokeWidth="2.4" fill="none" />
          <circle cx="122" cy="76" r="6" fill="#C83E2B" />
        </svg>
      )}

      {variant === 'gallery-frame' && (
        <svg viewBox="0 0 180 120" className="w-full h-full" fill="none">
          <ellipse cx="94" cy="104" rx="54" ry="9" fill="#1F2937" fillOpacity="0.14" />
          {/* Outer Isometric Black Frame */}
          <rect x="58" y="18" width="72" height="84" rx="4" fill="#18181B" stroke="#09090B" strokeWidth="2" />
          <rect x="66" y="26" width="56" height="68" fill="#FAF8F5" />
          <circle cx="94" cy="54" r="15" fill="#C83E2B" />
          <rect x="74" y="76" width="40" height="5" fill="#18181B" />
        </svg>
      )}

      {variant === 'dispatch-truck' && (
        <svg viewBox="0 0 180 120" className="w-full h-full" fill="none">
          <ellipse cx="96" cy="103" rx="68" ry="11" fill="#3B82F6" fillOpacity="0.16" />
          {/* Cargo Box Body */}
          <polygon points="88,26 154,48 118,64 52,42" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
          <polygon points="52,42 118,64 118,92 52,70" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.5" />
          <polygon points="118,64 154,48 154,76 118,92" fill="#7DD3FC" stroke="#0284C7" strokeWidth="1.5" />
          {/* Truck Cab Front */}
          <polygon points="36,54 64,64 64,92 36,82" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.5" />
          <polygon points="36,54 52,46 78,56 64,64" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
          <polygon points="41,58 59,64 59,74 41,68" fill="#0F172A" />
          {/* Wheels */}
          <circle cx="48" cy="87" r="8" fill="#1E293B" stroke="#E2E8F0" strokeWidth="2" />
          <circle cx="110" cy="95" r="8" fill="#1E293B" stroke="#E2E8F0" strokeWidth="2" />
        </svg>
      )}
    </div>
  );
}
