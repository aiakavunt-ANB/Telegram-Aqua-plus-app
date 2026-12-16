/**
 * Aqua Plus illyustratsiyalari.
 *
 * Hammasi SVG — fayl o'lchami bir necha kilobayt, sekin tarmoqda ham darhol
 * chiziladi va har qanday ekranda tiniq turadi. Uslub bitta: ochiq ko'k suvli
 * fon, yaltiroq oq jihoz, ko'k suv sachrashi va bir nechta yashil barg.
 */

type Props = { className?: string };

/* ───────────────────── Umumiy bo'laklar ───────────────────── */

/** Har bir chizma uchun bir xil gradientlar. id'lar takrorlanmasligi uchun prefiks */
function Defs({ p }: { p: string }) {
  return (
    <defs>
      {/* ochiq ko'k fon */}
      <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#EAF6FF" />
        <stop offset="1" stopColor="#BFE3FF" />
      </linearGradient>
      {/* yaltiroq oq korpus */}
      <linearGradient id={`${p}-white`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset="0.55" stopColor="#F4FAFF" />
        <stop offset="1" stopColor="#D5E7F7" />
      </linearGradient>
      {/* ko'k aksent */}
      <linearGradient id={`${p}-blue`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#53B2FF" />
        <stop offset="1" stopColor="#1273E6" />
      </linearGradient>
      {/* suv */}
      <linearGradient id={`${p}-water`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8FD2FF" stopOpacity="0.95" />
        <stop offset="1" stopColor="#2E9BFF" stopOpacity="0.85" />
      </linearGradient>
      {/* metall */}
      <linearGradient id={`${p}-steel`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#FDFEFF" />
        <stop offset="0.45" stopColor="#C8D6E4" />
        <stop offset="1" stopColor="#8FA3B8" />
      </linearGradient>
      {/* yashil barg */}
      <linearGradient id={`${p}-leaf`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#7BE495" />
        <stop offset="1" stopColor="#27A94A" />
      </linearGradient>
    </defs>
  );
}

/** Pastki suv to'lqini + pufakchalar — hamma chizmada bir xil */
function WaterBase({ p, w, h }: { p: string; w: number; h: number }) {
  return (
    <g>
      <path
        d={`M0 ${h - 22}c${w * 0.16} -10 ${w * 0.27} 8 ${w * 0.42} 2s${w * 0.26} -12 ${w * 0.58} -1V${h}H0z`}
        fill={`url(#${p}-water)`}
        opacity="0.45"
      />
      <path
        d={`M0 ${h - 13}c${w * 0.18} -9 ${w * 0.3} 7 ${w * 0.46} 1s${w * 0.24} -9 ${w * 0.54} 0V${h}H0z`}
        fill={`url(#${p}-water)`}
        opacity="0.75"
      />
      <circle cx={w * 0.12} cy={h * 0.3} r="2.6" fill="#fff" opacity="0.55" />
      <circle cx={w * 0.2} cy={h * 0.18} r="1.6" fill="#fff" opacity="0.45" />
      <circle cx={w * 0.88} cy={h * 0.26} r="2.1" fill="#fff" opacity="0.5" />
    </g>
  );
}

/** Yashil barg */
function Leaf({ x, y, r, s, p }: { x: number; y: number; r: number; s: number; p: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <path d="M0 0c7-9 18-9 22-2-4 9-15 11-22 2z" fill={`url(#${p}-leaf)`} />
      <path d="M1 0c6-5 13-6 19-3" stroke="#fff" strokeWidth="0.9" opacity="0.55" fill="none" />
    </g>
  );
}

/** Suv sachrashi */
function Splash({ p, w, h }: { p: string; w: number; h: number }) {
  return (
    <g opacity="0.85">
      <path
        d={`M${w * 0.14} ${h * 0.62}c6-14 16-18 24-10-9 2-14 8-16 18z`}
        fill={`url(#${p}-water)`}
        opacity="0.6"
      />
      <circle cx={w * 0.22} cy={h * 0.4} r="2.2" fill="#6FC4FF" opacity="0.8" />
      <circle cx={w * 0.78} cy={h * 0.5} r="1.8" fill="#6FC4FF" opacity="0.7" />
    </g>
  );
}

/** Suv tozalagich korpusi — bir nechta chizmada ishlatiladi */
function PurifierBody({ p, x, y, s }: { p: string; x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* soya */}
      <ellipse cx="30" cy="62" rx="27" ry="4.5" fill="#1273E6" opacity="0.18" />
      {/* uchta kartrij */}
      {[2, 20, 38].map((cx, i) => (
        <g key={i}>
          <rect x={cx} y="24" width="14" height="36" rx="6" fill={`url(#${p}-white)`} />
          <rect x={cx + 2.5} y="27" width="3.5" height="28" rx="1.8" fill="#fff" opacity="0.85" />
          <rect x={cx} y="24" width="14" height="5" rx="2.5" fill="#CBDDEE" />
        </g>
      ))}
      {/* tepa korpus */}
      <rect x="-2" y="2" width="60" height="26" rx="8" fill={`url(#${p}-white)`} />
      <rect x="-2" y="2" width="60" height="9" rx="8" fill="#fff" opacity="0.7" />
      {/* ko'k ekran */}
      <rect x="6" y="9" width="26" height="11" rx="3.5" fill={`url(#${p}-blue)`} />
      <circle cx="12" cy="14.5" r="2.4" fill="#fff" opacity="0.9" />
      <rect x="17" y="12.5" width="12" height="1.8" rx="0.9" fill="#fff" opacity="0.7" />
      <rect x="17" y="16" width="8" height="1.6" rx="0.8" fill="#fff" opacity="0.5" />
      {/* tomchi belgisi */}
      <path d="M46 10c3 4 4.6 6.2 4.6 8.2A4.6 4.6 0 0 1 41.4 18c0-2 1.6-4.2 4.6-8z" fill="#2E9BFF" />
    </g>
  );
}

/* ───────────────────── Bosh banner ───────────────────── */

export function HeroGlassArt({ className }: Props) {
  const p = 'hero';
  return (
    <svg viewBox="0 0 150 120" className={className} aria-hidden>
      <Defs p={p} />
      <Splash p={p} w={150} h={120} />
      <PurifierBody p={p} x={58} y={32} s={1.25} />
      {/* stakan */}
      <g transform="translate(14 56)">
        <path d="M2 0h30l-3.4 42a5 5 0 0 1-5 4.4H10.4a5 5 0 0 1-5-4.4z" fill="#EAF6FF" opacity="0.9" />
        <path d="M4.4 14h25.4l-2.2 28a5 5 0 0 1-5 4.4H11.6a5 5 0 0 1-5-4.4z" fill={`url(#${p}-water)`} />
        <ellipse cx="17" cy="14" rx="12.7" ry="2.6" fill="#BFE6FF" />
        <path d="M7 20l-1.4 20" stroke="#fff" strokeWidth="2.2" opacity="0.6" strokeLinecap="round" />
      </g>
      <Leaf x={6} y={30} r={-18} s={0.75} p={p} />
      <Leaf x={116} y={18} r={25} s={0.62} p={p} />
      <circle cx="46" cy="22" r="3" fill="#8FD2FF" opacity="0.8" />
      <circle cx="38" cy="36" r="1.8" fill="#8FD2FF" opacity="0.7" />
    </svg>
  );
}

/* ───────────────────── Qator chizmalari (140×100) ───────────────────── */

/** Sotib olish va uyga o'rnatish — qurilma + uy + qalqon */
export function PurifierArt({ className }: Props) {
  const p = 'pur';
  return (
    <svg viewBox="0 0 140 100" className={className} aria-hidden>
      <Defs p={p} />
      <rect width="140" height="100" fill={`url(#${p}-bg)`} />
      <WaterBase p={p} w={140} h={100} />
      {/* uy */}
      <g transform="translate(78 26)">
        <path d="M24 0l24 19v30a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4V19z" fill={`url(#${p}-white)`} />
        <path d="M24 0l26 20.5-2.6 3.3L24 5.6 2.6 23.8 0 20.5z" fill={`url(#${p}-blue)`} />
        <rect x="9" y="27" width="13" height="12" rx="2" fill="#BFE3FF" />
        <rect x="27" y="27" width="11" height="26" rx="2" fill="#8FD2FF" />
      </g>
      {/* qalqon */}
      <g transform="translate(96 54)">
        <path d="M15 0l15 5.5v10c0 9.4-6.2 17-15 20-8.8-3-15-10.6-15-20v-10z" fill={`url(#${p}-blue)`} />
        <path d="M8 16.5l4.6 4.8L22.5 11" stroke="#fff" strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <PurifierBody p={p} x={10} y={22} s={0.9} />
      <Leaf x={4} y={12} r={-15} s={0.55} p={p} />
      <Leaf x={126} y={8} r={30} s={0.48} p={p} />
    </svg>
  );
}

/** Filtr almashtirish — uchta kartrij */
export function FilterArt({ className }: Props) {
  const p = 'flt';
  const cart = (x: number, top: string, body: string, hl: string) => (
    <g transform={`translate(${x} 26)`}>
      <ellipse cx="15" cy="56" rx="14" ry="3.4" fill="#1273E6" opacity="0.16" />
      <rect x="0" y="6" width="30" height="50" rx="9" fill={body} />
      <rect x="4" y="11" width="6" height="38" rx="3" fill="#fff" opacity={hl} />
      <rect x="2" y="0" width="26" height="12" rx="5" fill={top} />
      <rect x="7" y="2.5" width="16" height="3" rx="1.5" fill="#fff" opacity="0.5" />
    </g>
  );
  return (
    <svg viewBox="0 0 140 100" className={className} aria-hidden>
      <Defs p={p} />
      <rect width="140" height="100" fill={`url(#${p}-bg)`} />
      <WaterBase p={p} w={140} h={100} />
      {cart(10, '#CBDDEE', `url(#${p}-white)`, '0.9')}
      {cart(50, '#5A6B7D', '#36414D', '0.22')}
      {cart(90, '#3E9BEA', `url(#${p}-blue)`, '0.35')}
      <Leaf x={2} y={16} r={-20} s={0.5} p={p} />
      <Leaf x={124} y={12} r={28} s={0.45} p={p} />
      <circle cx="70" cy="14" r="2.4" fill="#fff" opacity="0.6" />
    </svg>
  );
}

/** Texnik xizmat va ta'mirlash — kalit va otvertka */
export function ServiceArt({ className }: Props) {
  const p = 'srv';
  return (
    <svg viewBox="0 0 140 100" className={className} aria-hidden>
      <Defs p={p} />
      <rect width="140" height="100" fill={`url(#${p}-bg)`} />
      <WaterBase p={p} w={140} h={100} />
      {/* gayka kaliti */}
      <g transform="translate(26 20) rotate(-28)">
        <path
          d="M13 0a13 13 0 0 0-9.6 21.8l-1.2 1.2 7.4 7.4 1.4-1.4 26 26a6.4 6.4 0 0 0 9-9l-26-26 1.4-1.4-7.4-7.4-1.2 1.2A13 13 0 0 0 13 0z"
          fill={`url(#${p}-steel)`}
        />
        <path d="M6 6a9 9 0 0 1 11-1.4L10 11.6 4.6 17A9 9 0 0 1 6 6z" fill="#EAF2F9" opacity="0.8" />
        <circle cx="45.5" cy="45.5" r="3" fill="#8FA3B8" opacity="0.6" />
      </g>
      {/* otvertka */}
      <g transform="translate(86 16) rotate(22)">
        <rect x="0" y="0" width="13" height="30" rx="5" fill={`url(#${p}-blue)`} />
        <rect x="2.5" y="3" width="3.4" height="22" rx="1.7" fill="#fff" opacity="0.4" />
        <rect x="4" y="30" width="5" height="26" rx="2" fill={`url(#${p}-steel)`} />
        <path d="M4 56h5v7l-2.5 3-2.5-3z" fill="#8FA3B8" />
      </g>
      <Leaf x={4} y={14} r={-18} s={0.5} p={p} />
      <Leaf x={122} y={66} r={14} s={0.46} p={p} />
    </svg>
  );
}

/** Bepul konsultatsiya — garnitura va suhbat oynasi */
export function ConsultArt({ className }: Props) {
  const p = 'cns';
  return (
    <svg viewBox="0 0 140 100" className={className} aria-hidden>
      <Defs p={p} />
      <rect width="140" height="100" fill={`url(#${p}-bg)`} />
      <WaterBase p={p} w={140} h={100} />
      {/* garnitura */}
      <g transform="translate(16 26)">
        <path d="M4 30v-6a22 22 0 0 1 44 0v6" stroke="#2B3A4A" strokeWidth="7" fill="none" strokeLinecap="round" />
        <rect x="-3" y="26" width="15" height="24" rx="7" fill={`url(#${p}-blue)`} />
        <rect x="40" y="26" width="15" height="24" rx="7" fill={`url(#${p}-blue)`} />
        <rect x="1" y="30" width="4" height="15" rx="2" fill="#fff" opacity="0.45" />
        {/* mikrofon */}
        <path d="M47 50v6a7 7 0 0 1-7 7h-6" stroke="#2B3A4A" strokeWidth="4.6" fill="none" strokeLinecap="round" />
        <ellipse cx="31" cy="63" rx="6" ry="4.4" fill="#2B3A4A" />
      </g>
      {/* suhbat oynasi */}
      <g transform="translate(78 14)">
        <path d="M8 0h38a8 8 0 0 1 8 8v20a8 8 0 0 1-8 8H24l-11 9 1.6-9H8a8 8 0 0 1-8-8V8a8 8 0 0 1 8-8z" fill={`url(#${p}-blue)`} />
        <circle cx="16" cy="18" r="3.4" fill="#fff" />
        <circle cx="27" cy="18" r="3.4" fill="#fff" />
        <circle cx="38" cy="18" r="3.4" fill="#fff" />
      </g>
      <Leaf x={3} y={10} r={-22} s={0.46} p={p} />
    </svg>
  );
}

/** Uyga o'rnatish (alohida kerak bo'lsa) */
export function InstallArt({ className }: Props) {
  return <PurifierArt className={className} />;
}

/** Kafolat qalqoni */
export function ShieldArt({ className }: Props) {
  const p = 'shd';
  return (
    <svg viewBox="0 0 140 100" className={className} aria-hidden>
      <Defs p={p} />
      <rect width="140" height="100" fill={`url(#${p}-bg)`} />
      <WaterBase p={p} w={140} h={100} />
      <g transform="translate(46 18)">
        <path d="M24 0l24 9v16c0 15-10 27-24 32C10 52 0 40 0 25V9z" fill={`url(#${p}-blue)`} />
        <path d="M13 26l7.5 7.8L36 18" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <Leaf x={6} y={16} r={-18} s={0.5} p={p} />
      <Leaf x={122} y={18} r={26} s={0.46} p={p} />
    </svg>
  );
}

/* ───────────────────── Kichik ikonlar ───────────────────── */

export function RowIcon({ name, className }: { name: string; className?: string }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const paths: Record<string, JSX.Element> = {
    drop: <path d="M12 3c4 5.2 6 8.2 6 10.8A6 6 0 0 1 6 13.8C6 11.2 8 8.2 12 3z" {...common} />,
    filter: (
      <g {...common}>
        <rect x="4" y="3" width="16" height="4" rx="1.6" />
        <path d="M6 7v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7" />
        <path d="M9 11h6" />
      </g>
    ),
    wrench: <path d="M20 5a5.3 5.3 0 0 1-7 7L6 19a2.3 2.3 0 0 1-3.3-3.3L10 9a5.3 5.3 0 0 1 7-7l-3.3 3.3 2.9 2.9z" {...common} />,
    home: (
      <g {...common}>
        <path d="M3 10.5L12 3l9 7.5" />
        <path d="M5.5 9.8V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.8" />
      </g>
    ),
    chat: (
      <g {...common}>
        <path d="M21 12a8 8 0 0 1-8 8H7l-4 3 1-4.4A8 8 0 1 1 21 12z" />
        <path d="M8.5 12h.01M12 12h.01M15.5 12h.01" />
      </g>
    ),
    shield: (
      <g {...common}>
        <path d="M12 3l8 3v5.5c0 5-3.4 9.2-8 10.5-4.6-1.3-8-5.5-8-10.5V6z" />
        <path d="M9 12l2.3 2.3L15.5 10" />
      </g>
    ),
  };
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      {paths[name] || paths.drop}
    </svg>
  );
}

/** Kalit so'z bo'yicha chizmani tanlaydi */
export function ArtByKey({ keyName, className }: { keyName: string; className?: string }) {
  switch (keyName) {
    case 'filter':
      return <FilterArt className={className} />;
    case 'service':
    case 'wrench':
      return <ServiceArt className={className} />;
    case 'consult':
    case 'chat':
      return <ConsultArt className={className} />;
    case 'shield':
      return <ShieldArt className={className} />;
    case 'install':
    case 'home':
      return <InstallArt className={className} />;
    default:
      return <PurifierArt className={className} />;
  }
}
