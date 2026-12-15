import { useState, useContext, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import "./login.css";
import toast from "react-hot-toast";
import { loginUser } from "../../hooks/useAuth";
import { UserContext } from "../../context/UserContext";
import { requestForToken } from "../../firebase";

import CustomerTicketModal from "./CustomerTicketModal";

/* ===== Animated illustration (right panel) ===== */

/* Synchronized Purchase Order (Rs. & Cr.) + Revenue & Analytics dataset */
const CYCLES = [
  {
    poNo: "PO #10234", soNo: "#SO 2220", crore: 1.45, status: "Approved",
    pillBg: "#DCFCE7", pillBorder: "#86EFAC", pillDot: "#16A34A", pillText: "#15803D",
    meterWidth: 124, pct: "74%", growth: "+18%",
    bars: [22, 28, 33, 26, 36, 40],
    line: "532,266 552,254 572,259 594,242 616,247 640,231 664,225",
    area: "M532 266L552 254L572 259L594 242L616 247L640 231L664 225L664 268L532 268Z",
    pts: [{ x: 552, y: 254 }, { x: 594, y: 242 }, { x: 664, y: 225 }],
    donut: [
      "M500 256L500 235A21 21 0 0 1 520 250Z",
      "M500 256L520 250A21 21 0 0 1 508 276Z",
      "M500 256L508 276A21 21 0 0 1 480 264Z",
    ],
  },
  {
    poNo: "PO #10235", soNo: "#SO 2248", crore: 2.8, status: "Dispatched",
    pillBg: "#E0E7FF", pillBorder: "#A5B4FC", pillDot: "#4F46E5", pillText: "#3730A3",
    meterWidth: 141, pct: "84%", growth: "+24%",
    bars: [26, 32, 37, 31, 40, 44],
    line: "532,262 552,248 572,243 594,234 616,228 640,221 664,216",
    area: "M532 262L552 248L572 243L594 234L616 228L640 221L664 216L664 268L532 268Z",
    pts: [{ x: 552, y: 248 }, { x: 594, y: 234 }, { x: 664, y: 216 }],
    donut: [
      "M500 256L500 235A21 21 0 0 1 521 254Z",
      "M500 256L521 254A21 21 0 0 1 504 277Z",
      "M500 256L504 277A21 21 0 0 1 479 261Z",
    ],
  },
  {
    poNo: "PO #10236", soNo: "#SO 2281", crore: 4.15, status: "Settled",
    pillBg: "#F3E8FF", pillBorder: "#D8B4FE", pillDot: "#9333EA", pillText: "#6B21A8",
    meterWidth: 154, pct: "92%", growth: "+31%",
    bars: [30, 36, 41, 35, 44, 48],
    line: "532,258 552,242 572,246 594,229 616,223 640,215 664,210",
    area: "M532 258L552 242L572 246L594 229L616 223L640 215L664 210L664 268L532 268Z",
    pts: [{ x: 552, y: 242 }, { x: 594, y: 229 }, { x: 664, y: 210 }],
    donut: [
      "M500 256L500 235A21 21 0 0 1 521 258Z",
      "M500 256L521 258A21 21 0 0 1 500 277Z",
      "M500 256L500 277A21 21 0 0 1 479 258Z",
    ],
  },
  {
    poNo: "PO #10237", soNo: "#SO 2315", crore: 6.5, status: "Active",
    pillBg: "#E0F2FE", pillBorder: "#7DD3FC", pillDot: "#0284C7", pillText: "#0369A1",
    meterWidth: 164, pct: "97%", growth: "+42%",
    bars: [34, 40, 45, 39, 48, 52],
    line: "532,254 552,237 572,232 594,222 616,216 640,209 664,204",
    area: "M532 254L552 237L572 232L594 222L616 216L640 209L664 204L664 268L532 268Z",
    pts: [{ x: 552, y: 237 }, { x: 594, y: 222 }, { x: 664, y: 204 }],
    donut: [
      "M500 256L500 235A21 21 0 0 1 521 260Z",
      "M500 256L521 260A21 21 0 0 1 496 277Z",
      "M500 256L496 277A21 21 0 0 1 479 255Z",
    ],
  },
];

const FONT = "Inter, sans-serif";
const BAR_BASE_Y = 308;
const MINI_BASE_Y = 156;

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const formatCr = (v) => `Rs. ${v.toFixed(2)} Cr.`;
const formatExactRs = (v) => "Rs. " + Math.round(v * 10000000).toLocaleString("en-IN");

/* Smoothly rolls a number from its current value to the target */
function useCountUp(target, duration, reduced) {
  const [value, setValue] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    if (reduced) {
      currentRef.current = target;
      setValue(target);
      return undefined;
    }
    const from = currentRef.current;
    const start = performance.now();
    let raf;
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const v = from + (target - from) * eased;
      currentRef.current = v;
      setValue(v);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, reduced]);

  return value;
}

const LoginIllustration = () => {
  const [reduced] = useState(prefersReducedMotion);
  const [index, setIndex] = useState(0);
  const [flash, setFlash] = useState(false);
  const s = CYCLES[index];
  const crore = useCountUp(s.crore, 750, reduced);

  const cycle = () => setIndex((i) => (i + 1) % CYCLES.length);

  // Auto-cycle every 3.2s
  useEffect(() => {
    if (reduced) return undefined;
    const id = setInterval(cycle, 3200);
    return () => clearInterval(id);
  }, [reduced]);

  // Brief flash on every change
  useEffect(() => {
    setFlash(true);
    const id = setTimeout(() => setFlash(false), 250);
    return () => clearTimeout(id);
  }, [index]);

  const readoutClass = "pc-po-readout" + (flash ? " is-flash" : "");
  const miniHeights = [
    Math.max(8, Math.round(s.bars[0] * 0.4)),
    Math.max(12, Math.round(s.bars[2] * 0.45)),
    Math.max(16, Math.round(s.bars[5] * 0.5)),
  ];
  const barFills = ["#C7D2FE", "#818CF8", "url(#barGradIndigo)", "#C4B5FD", "url(#barGradViolet)", "url(#barGradEmerald)"];
  const miniFills = ["#DDD6FE", "#FFFFFF", "#C4B5FD"];
  const ptStyles = [
    { r: 2.8, fill: "#4F46E5" },
    { r: 2.8, fill: "#7C3AED" },
    { r: 3.6, fill: "#10B981", stroke: "#FFFFFF", strokeWidth: 1.2 },
  ];

  return (
    <svg viewBox="200 30 540 420" preserveAspectRatio="xMidYMid meet" className="pc-illustration-svg" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="stageBackdrop" x1="0" y1="0" x2="760" y2="500" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C8DAFF" stopOpacity="0.78" />
          <stop offset="50%" stopColor="#DCE2FF" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#E7DCFF" stopOpacity="0.84" />
        </linearGradient>
        <linearGradient id="poHeaderGrad" x1="410" y1="68" x2="602" y2="68" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EEF2FF" />
          <stop offset="100%" stopColor="#F3E8FF" />
        </linearGradient>
        <linearGradient id="poValueCardGrad" x1="422" y1="110" x2="590" y2="148" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EEF2FF" />
          <stop offset="100%" stopColor="#F5F3FF" />
        </linearGradient>
        <linearGradient id="barGradIndigo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
        <linearGradient id="barGradViolet" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
        <linearGradient id="barGradEmerald" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id="areaSparkGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6366F1" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#A855F7" stopOpacity="0.02" />
        </linearGradient>
        <linearGradient id="trendStrokeGrad" x1="526" y1="220" x2="656" y2="200" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="55%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
        <linearGradient id="deskSurface" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE6C4" />
          <stop offset="100%" stopColor="#F5CBA7" />
        </linearGradient>
        <linearGradient id="blazerNavy" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <radialGradient id="laptopAura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
        </radialGradient>
        <filter id="luminousShadow" x="-16%" y="-16%" width="132%" height="136%">
          <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#4F46E5" floodOpacity="0.14" />
        </filter>
        <filter id="badgeHalo" x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#6366F1" floodOpacity="0.22" />
        </filter>
      </defs>

      {/* Background wash + orbit rings */}
      <rect width="760" height="500" fill="url(#stageBackdrop)" />
      <circle cx="515" cy="185" r="158" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" strokeDasharray="4 6" />
      <circle cx="515" cy="185" r="215" stroke="#818CF8" strokeOpacity="0.2" strokeWidth="1" />

      {/* Data-stream pulses */}
      <path d="M410 142 C372 142, 368 164, 368 176" stroke="#FFFFFF" strokeWidth="2" strokeOpacity="0.55" />
      <path d="M410 142 C372 142, 368 164, 368 176" stroke="#6366F1" strokeWidth="2.2" strokeLinecap="round" className="pc-anim-data" />
      <path d="M598 148 C622 158, 622 174, 608 184" stroke="#FFFFFF" strokeWidth="2" strokeOpacity="0.55" />
      <path d="M598 148 C622 158, 622 174, 608 184" stroke="#8B5CF6" strokeWidth="2.2" strokeLinecap="round" className="pc-anim-data" />
      <path d="M452 246 L464 246" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" className="pc-anim-data" />

      {/* Badge: ₹ cloud */}
      <g className="pc-anim-float-a pc-interactive" onClick={cycle}>
        <circle cx="372" cy="76" r="28" fill="#FFFFFF" fillOpacity="0.35" />
        <path d="M346 92H394C401 92 406 87 406 80C406 74 401 69 395 68C393 59 385 53 375 53C365 53 357 59 355 68C349 69 344 74 344 80C344 87 349 92 346 92Z" fill="#FFFFFF" filter="url(#badgeHalo)" />
        <circle cx="375" cy="74" r="11" fill="#EEF2FF" />
        <text x="375" y="79" textAnchor="middle" fill="#4F46E5" fontFamily={FONT} fontSize="13.5" fontWeight="800">₹</text>
      </g>

      {/* Badge: team */}
      <g className="pc-anim-float-b pc-interactive" onClick={cycle} style={{ animationDelay: "-1.8s" }}>
        <rect x="242" y="106" width="48" height="38" rx="12" fill="url(#barGradIndigo)" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.2" filter="url(#badgeHalo)" />
        <circle cx="261" cy="121" r="4.5" fill="#FFFFFF" />
        <path d="M253 133C253 129 257 127 261 127C265 127 269 129 269 133" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        <circle cx="274" cy="122" r="3.5" fill="#C7D2FE" />
        <path d="M269 132C269 129.5 271.5 128 274 128C276.5 128 279 129.5 279 132" stroke="#C7D2FE" strokeWidth="1.8" strokeLinecap="round" />
      </g>

      {/* Badge: headset */}
      <g className="pc-anim-float-a pc-interactive" onClick={cycle} style={{ animationDelay: "-2.4s" }}>
        <circle cx="624" cy="84" r="20" fill="#FFFFFF" stroke="#E0E7FF" strokeWidth="1.5" filter="url(#badgeHalo)" />
        <path d="M616 85v-2a8 8 0 0 1 16 0v2" stroke="#6D28D9" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="613" y="84" width="4" height="7" rx="2" fill="#6D28D9" />
        <rect x="631" y="84" width="4" height="7" rx="2" fill="#6D28D9" />
      </g>

      {/* Badge: mini analytics */}
      <g className="pc-anim-float-b pc-interactive" onClick={cycle} style={{ animationDelay: "-3.1s" }}>
        <rect x="636" y="122" width="48" height="44" rx="12" fill="url(#barGradViolet)" stroke="#FFFFFF" strokeOpacity="0.75" strokeWidth="1.2" filter="url(#badgeHalo)" />
        {miniHeights.map((h, i) => (
          <rect key={i} x={647 + i * 10} y={MINI_BASE_Y - h} width="5.5" height={h} rx="1.8" fill={miniFills[i]} className="pc-smooth-bar" />
        ))}
      </g>

      {/* Badge: gear */}
      <g className="pc-anim-float-a pc-interactive" onClick={cycle} style={{ animationDelay: "-1.1s" }}>
        <circle cx="688" cy="186" r="18" fill="#FFFFFF" fillOpacity="0.92" stroke="#DDD6FE" strokeWidth="1.4" filter="url(#badgeHalo)" />
        <circle cx="688" cy="186" r="4.5" stroke="#4F46E5" strokeWidth="2" />
        <path d="M688 177V179.5M688 192.5V195M679 186H681.5M694.5 186H697M681.6 179.6L683.4 181.4M692.6 190.6L694.4 192.4M694.4 179.6L692.6 181.4M683.4 190.6L681.6 192.4" stroke="#4F46E5" strokeWidth="1.8" strokeLinecap="round" />
      </g>

      {/* 1. Purchase Order card */}
      <g className="pc-anim-float-a pc-interactive" onClick={cycle}>
        <rect x="410" y="68" width="192" height="136" rx="12" fill="#FFFFFF" stroke="#C7D2FE" strokeWidth="1.3" filter="url(#luminousShadow)" />
        <path d="M410 80C410 73.3726 415.373 68 422 68H590C596.627 68 602 73.3726 602 80V88H410V80Z" fill="url(#poHeaderGrad)" />
        <circle cx="422" cy="78" r="2.7" fill="#F87171" />
        <circle cx="430" cy="78" r="2.7" fill="#FBBF24" />
        <circle cx="438" cy="78" r="2.7" fill="#34D399" />
        <text x="590" y="81" textAnchor="end" fill="#6366F1" fontFamily={FONT} fontSize="7.5" fontWeight="700">LIVE SYNC</text>
        <text x="422" y="103" fill="#0F172A" fontFamily={FONT} fontSize="11" fontWeight="800">Purchase Order</text>
        <text x="590" y="103" textAnchor="end" fill="#4F46E5" fontFamily={FONT} fontSize="9" fontWeight="800">{s.poNo}</text>

        <rect x="422" y="110" width="168" height="40" rx="8" fill="url(#poValueCardGrad)" stroke="#C7D2FE" strokeWidth="1" />
        <text x="430" y="128" fill="#1E1B4B" fontFamily={FONT} fontSize="14" fontWeight="800" className={readoutClass}>{formatCr(crore)}</text>

        <rect x="530" y="115.5" width="52" height="15" rx="7.5" fill={s.pillBg} stroke={s.pillBorder} strokeWidth="0.9" />
        <circle cx="537" cy="123" r="2.2" fill={s.pillDot} />
        <text x="559" y="125.5" textAnchor="middle" fill={s.pillText} fontFamily={FONT} fontSize="7.2" fontWeight="800">{s.status}</text>

        <text x="430" y="142.5" fill="#475569" fontFamily={FONT} fontSize="7.5" fontWeight="600" className={readoutClass}>
          {`${formatExactRs(crore)} • ${s.soNo}`}
        </text>

        <text x="422" y="161" fill="#64748B" fontFamily={FONT} fontSize="7.2" fontWeight="600">Order Fulfillment</text>
        <text x="590" y="161" textAnchor="end" fill="#4F46E5" fontFamily={FONT} fontSize="7.2" fontWeight="700">{s.pct}</text>
        <rect x="422" y="165" width="168" height="6" rx="3" fill="#E2E8F0" />
        <rect x="422" y="165" width={s.meterWidth} height="6" rx="3" fill="url(#barGradIndigo)" className="pc-smooth-bar" />

        <rect x="422" y="178" width="76" height="5" rx="2.5" fill="#CBD5E1" />
        <rect x="526" y="178" width="64" height="5" rx="2.5" fill="#A5B4FC" />
        <rect x="422" y="189" width="58" height="5" rx="2.5" fill="#E2E8F0" />
        <rect x="514" y="189" width="76" height="5" rx="2.5" fill="#6EE7B7" />
      </g>

      {/* 2. Kanban board */}
      <g className="pc-anim-float-b pc-interactive" onClick={cycle} style={{ animationDelay: "-1.5s" }}>
        <rect x="274" y="162" width="180" height="122" rx="11" fill="#FFFFFF" fillOpacity="0.96" stroke="#C7D2FE" strokeWidth="1.2" filter="url(#luminousShadow)" />
        <path d="M274 173C274 166.925 278.925 162 285 162H443C449.075 162 454 166.925 454 173V179H274V173Z" fill="#EEF2FF" />
        <text x="284" y="173.5" fill="#312E81" fontFamily={FONT} fontSize="7.5" fontWeight="800">WORKFLOW PIPELINE</text>

        {/* To Do */}
        <rect x="281" y="184" width="52" height="92" rx="6" fill="#F8FAFC" stroke="#E2E8F0" />
        <text x="307" y="195" textAnchor="middle" fill="#D97706" fontFamily={FONT} fontSize="7.2" fontWeight="800">To Do</text>
        <rect x="286" y="201" width="42" height="20" rx="4" fill="#FEF3C7" stroke="#FDE68A" strokeWidth="0.8" />
        <rect x="290" y="206" width="24" height="3" rx="1.5" fill="#D97706" />
        <rect x="290" y="212" width="32" height="3" rx="1.5" fill="#F59E0B" className="pc-anim-kanban" />
        <rect x="286" y="226" width="42" height="20" rx="4" fill="#DBEAFE" stroke="#BFDBFE" strokeWidth="0.8" />
        <rect x="290" y="231" width="28" height="3" rx="1.5" fill="#2563EB" />
        <rect x="290" y="237" width="20" height="3" rx="1.5" fill="#60A5FA" />
        <rect x="286" y="251" width="42" height="19" rx="4" fill="#EDE9FE" />
        <rect x="290" y="256" width="26" height="3" rx="1.5" fill="#7C3AED" />

        {/* In Progress */}
        <rect x="338" y="184" width="52" height="92" rx="6" fill="#F8FAFC" stroke="#E2E8F0" />
        <text x="364" y="195" textAnchor="middle" fill="#4F46E5" fontFamily={FONT} fontSize="7.2" fontWeight="800">In Progress</text>
        <rect x="343" y="201" width="42" height="22" rx="4" fill="#E0E7FF" stroke="#C7D2FE" strokeWidth="0.8" />
        <rect x="347" y="206" width="22" height="3" rx="1.5" fill="#4338CA" />
        <rect x="347" y="213" width="34" height="3.5" rx="1.5" fill="#6366F1" className="pc-anim-kanban" style={{ animationDelay: "-1s" }} />
        <rect x="343" y="228" width="42" height="20" rx="4" fill="#FEF9C3" />
        <rect x="347" y="233" width="26" height="3" rx="1.5" fill="#CA8A04" />
        <rect x="347" y="239" width="30" height="3" rx="1.5" fill="#EAB308" />
        <rect x="343" y="253" width="42" height="17" rx="4" fill="#DBEAFE" />
        <rect x="347" y="258" width="25" height="3" rx="1.5" fill="#2563EB" />

        {/* Completed */}
        <rect x="395" y="184" width="52" height="92" rx="6" fill="#F8FAFC" stroke="#E2E8F0" />
        <text x="421" y="195" textAnchor="middle" fill="#059669" fontFamily={FONT} fontSize="7.2" fontWeight="800">Completed</text>
        <rect x="400" y="201" width="42" height="20" rx="4" fill="#D1FAE5" stroke="#A7F3D0" strokeWidth="0.8" />
        <rect x="404" y="206" width="26" height="3" rx="1.5" fill="#059669" />
        <rect x="404" y="212" width="34" height="3" rx="1.5" fill="#10B981" />
        <rect x="400" y="226" width="42" height="20" rx="4" fill="#DCFCE7" />
        <rect x="404" y="231" width="24" height="3" rx="1.5" fill="#16A34A" />
        <rect x="404" y="237" width="31" height="3" rx="1.5" fill="#22C55E" />
        <rect x="400" y="251" width="42" height="19" rx="4" fill="#FCE7F3" />
        <rect x="404" y="256" width="28" height="3" rx="1.5" fill="#DB2777" />
      </g>

      {/* 3. Revenue & Analytics card */}
      <g className="pc-anim-float-a pc-interactive" onClick={cycle} style={{ animationDelay: "-2.8s" }}>
        <rect x="464" y="194" width="212" height="126" rx="12" fill="#FFFFFF" stroke="#C7D2FE" strokeWidth="1.3" filter="url(#luminousShadow)" />
        <path d="M464 206C464 199.373 469.373 194 476 194H664C670.627 194 676 199.373 676 206V213H464V206Z" fill="url(#poHeaderGrad)" />
        <text x="474" y="206.5" fill="#1E1B4B" fontFamily={FONT} fontSize="7.5" fontWeight="800">REVENUE &amp; ANALYTICS</text>

        <rect x="580" y="197.5" width="88" height="13" rx="6.5" fill="#EEF2FF" stroke="#C7D2FE" strokeWidth="0.8" />
        <text x="624" y="206.3" textAnchor="middle" fill="#4F46E5" fontFamily={FONT} fontSize="7.2" fontWeight="800" className={readoutClass}>
          {`${formatCr(crore)} (${s.growth})`}
        </text>

        {/* Donut */}
        <circle cx="500" cy="256" r="21" fill="#EEF2FF" />
        <path d={s.donut[0]} fill="#4F46E5" className="pc-smooth-path" />
        <path d={s.donut[1]} fill="#10B981" className="pc-smooth-path" />
        <path d={s.donut[2]} fill="#8B5CF6" className="pc-smooth-path" />
        <circle cx="500" cy="256" r="9.5" fill="#FFFFFF" />
        <text x="500" y="258.5" textAnchor="middle" fill="#1E1B4B" fontFamily={FONT} fontSize="7" fontWeight="800">{s.pct}</text>

        {/* Trend line & area */}
        <path d={s.area} fill="url(#areaSparkGrad)" className="pc-smooth-path" />
        <polyline points={s.line} stroke="url(#trendStrokeGrad)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        {s.pts.map((pt, i) => (
          <circle key={i} cx={pt.x} cy={pt.y} {...ptStyles[i]} className="pc-smooth-pt" />
        ))}

        {/* Bars */}
        {s.bars.map((h, i) => (
          <rect key={i} x={532 + i * 22} y={BAR_BASE_Y - h} width="15" height={h} rx="3" fill={barFills[i]} className="pc-smooth-bar" />
        ))}
      </g>

      {/* Server tower */}
      <g className="pc-interactive" onClick={cycle}>
        <rect x="256" y="302" width="44" height="58" rx="6" fill="#CBD5E1" />
        <rect x="260" y="308" width="36" height="12" rx="3" fill="#FFFFFF" />
        <circle cx="290" cy="314" r="2.2" fill="#10B981" />
        <rect x="260" y="324" width="36" height="12" rx="3" fill="#FFFFFF" />
        <circle cx="290" cy="330" r="2.2" fill="#6366F1" />
        <rect x="260" y="340" width="36" height="12" rx="3" fill="#FFFFFF" />
        <circle cx="290" cy="346" r="2.2" fill="#8B5CF6" />
      </g>

      {/* Waves */}
      <path className="pc-anim-wave" d="M0 374Q190 342 380 376T760 364V500H0Z" fill="#C2D4FE" fillOpacity="0.62" />
      <path className="pc-anim-wave" d="M0 404Q215 382 430 410T760 396V500H0Z" fill="#B4C6FC" fillOpacity="0.72" style={{ animationDelay: "-3.5s" }} />

      {/* Team member with tablet */}
      <g className="pc-anim-float-a" style={{ animationDuration: "7.5s" }}>
        <ellipse cx="322" cy="382" rx="26" ry="6" fill="#4F46E5" fillOpacity="0.18" />
        <path d="M316 332L313 380M327 332L331 380" stroke="#1E293B" strokeWidth="5" strokeLinecap="round" />
        <path d="M306 276C306 270 313 266 322 266C331 266 338 270 338 276L341 334H303L306 276Z" fill="#2563EB" />
        <rect x="328" y="286" width="18" height="24" rx="2.5" fill="#1E293B" />
        <rect x="331" y="289" width="12" height="17" rx="1" fill="#EFF6FF" />
        <circle cx="322" cy="252" r="9.5" fill="#FDBA74" />
        <path d="M312 250C312 241 332 241 332 250C334 256 331 263 328 265L316 263C313 260 312 255 312 250Z" fill="#7C2D12" />
      </g>

      {/* Desk & laptop scene */}
      <g>
        <ellipse cx="478" cy="408" rx="72" ry="12" fill="#4338CA" fillOpacity="0.2" />
        <path d="M442 332L436 392M456 332L464 392" stroke="#1E3A8A" strokeWidth="7" strokeLinecap="round" />
        <path d="M432 278C432 271 441 267 452 267C463 267 472 271 472 278L476 336H428L432 278Z" fill="#2563EB" />
        <circle cx="452" cy="250" r="11" fill="#FDBA74" />
        <path d="M440 248C440 237 464 237 464 248C464 245 458 242 452 242C446 242 440 245 440 248Z" fill="#1E293B" />

        <polygon points="418,325 588,325 604,344 402,344" fill="url(#deskSurface)" />
        <rect x="418" y="344" width="170" height="8" rx="2" fill="#E6B89C" />
        <line x1="432" y1="352" x2="432" y2="404" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
        <line x1="574" y1="352" x2="574" y2="404" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />

        <ellipse cx="495" cy="304" rx="44" ry="28" fill="url(#laptopAura)" className="pc-anim-glow" />

        <polygon points="464,325 524,325 516,331 456,331" fill="#CBD5E1" />
        <rect x="468" y="286" width="54" height="38" rx="4" fill="#1E293B" />
        <rect x="471" y="289" width="48" height="32" rx="2.5" fill="#EFF6FF" />
        <rect x="475" y="293" width="18" height="10" rx="1.5" fill="#4F46E5" />
        <rect x="496" y="293" width="19" height="4" rx="1" fill="#818CF8" />
        <rect x="496" y="299" width="15" height="4" rx="1" fill="#A855F7" />
        <rect x="475" y="307" width="40" height="10" rx="1.5" fill="#DBEAFE" />

        <path d="M454 294L478 324" stroke="#FDBA74" strokeWidth="5.5" strokeLinecap="round" className="pc-anim-typing" />

        <rect x="536" y="313" width="13" height="12" rx="2.5" fill="#FFFFFF" stroke="#93C5FD" />
        <path d="M549 316H552C553.5 316 554.5 317 554.5 318.5C554.5 320 553.5 321 552 321H549" stroke="#93C5FD" strokeWidth="1.5" />
      </g>

      {/* Presenter & colleague */}
      <g>
        <ellipse cx="592" cy="368" rx="22" ry="5" fill="#4F46E5" fillOpacity="0.16" />
        <line x1="588" y1="318" x2="585" y2="366" stroke="#1E293B" strokeWidth="5" strokeLinecap="round" />
        <line x1="597" y1="318" x2="601" y2="366" stroke="#1E293B" strokeWidth="5" strokeLinecap="round" />
        <path d="M581 274C581 269 586 266 592 266C598 266 603 269 603 274L605 320H579L581 274Z" fill="url(#blazerNavy)" />
        <circle cx="592" cy="252" r="9" fill="#FDBA74" />
        <path d="M583 250C583 242 601 242 601 250" fill="#1E293B" />
        <path d="M582 282L558 264" stroke="#FDBA74" strokeWidth="4.5" strokeLinecap="round" />

        <circle cx="635" cy="264" r="8.5" fill="#FDBA74" />
        <path d="M627 262C627 254 644 254 644 262C645 268 643 273 640 275L630 273Z" fill="#7C2D12" />
        <path d="M625 282C625 278 630 275 636 275C642 275 647 278 647 282L649 318H623L625 282Z" fill="#EA580C" />
        <rect x="615" y="316" width="44" height="5" rx="2" fill="#94A3B8" />
        <line x1="636" y1="321" x2="636" y2="358" stroke="#64748B" strokeWidth="4" />
        <line x1="622" y1="358" x2="650" y2="358" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />
      </g>
    </svg>
  );
};


/* ===== Cloudflare Turnstile (bot protection) ===== */
// Cloudflare check runs ONLY on the live production build.
// On localhost / "npm start" it is skipped automatically, whatever is in .env.
const IS_LOCALHOST =
  typeof window !== "undefined" &&
  ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
const TURNSTILE_SITE_KEY =
  process.env.NODE_ENV === "production" && !IS_LOCALHOST
    ? process.env.REACT_APP_TURNSTILE_SITE_KEY
    : undefined;
const TURNSTILE_SCRIPT_ID = "cf-turnstile-script";

const TurnstileWidget = ({ siteKey, onToken, onError, resetSignal }) => {
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);

  useEffect(() => {
    if (!siteKey) return undefined;
    let cancelled = false;

    const render = () => {
      if (cancelled || !containerRef.current || !window.turnstile || widgetIdRef.current !== null) return;
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        action: "login",
        theme: "light",
        size: "flexible",
        appearance: "always", // always show the Cloudflare verification box
        callback: (token) => onToken(token),
        "expired-callback": () => onToken(""),
        "error-callback": () => {
          onToken("");
          if (onError) onError();
        },
      });
    };

    if (window.turnstile) {
      render();
    } else {
      let script = document.getElementById(TURNSTILE_SCRIPT_ID);
      if (!script) {
        script = document.createElement("script");
        script.id = TURNSTILE_SCRIPT_ID;
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", render);
    }

    return () => {
      cancelled = true;
      if (widgetIdRef.current !== null && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
      }
      widgetIdRef.current = null;
    };
  }, [siteKey, onToken, onError]);

  // Tokens are single-use: get a fresh one after every login attempt
  useEffect(() => {
    if (resetSignal && widgetIdRef.current !== null && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current);
    }
  }, [resetSignal]);

  return <div ref={containerRef} className="pc-turnstile" />;
};

/* ===== Login page ===== */
const LEGAL_TEXT = {
  privacy: {
    title: "Privacy policy",
    body:
      "ProClient360 protects your organization's account credentials, customer records, order history, and support tickets with access controls and encryption in transit.",
  },
  terms: {
    title: "Terms & Conditions",
    body:
      "Access to ProClient360 is governed by your organization's subscription terms, authorized role permissions, and standard platform acceptable-use guidelines.",
  },
};

export const LogIn = () => {
  const navigation = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [legalType, setLegalType] = useState(null); // "privacy" | "terms" | null
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaReset, setCaptchaReset] = useState(0);
  const [captchaFailed, setCaptchaFailed] = useState(false);
  const handleCaptchaToken = useCallback((token) => {
    setCaptchaToken(token);
    if (token) setCaptchaFailed(false);
  }, []);
  const handleCaptchaError = useCallback(() => setCaptchaFailed(true), []);

  // Never lock users out: if Cloudflare hasn't answered in 8 seconds,
  // enable the button anyway and let the server decide.
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || captchaToken) return undefined;
    const id = setTimeout(() => setCaptchaFailed(true), 8000);
    return () => clearTimeout(id);
  }, [captchaToken, captchaReset]);

  const captchaWaiting = !!TURNSTILE_SITE_KEY && !captchaToken && !captchaFailed;

  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const openCustomerSupport = () => setIsCustomerModalOpen(true);
  const closeCustomerSupport = () => setIsCustomerModalOpen(false);

  const { setUser } = useContext(UserContext);

  // Show "session expired" message after auto logout
  useEffect(() => {
    const msg = sessionStorage.getItem("logoutMsg");
    if (msg) {
      toast.error(msg);
      sessionStorage.removeItem("logoutMsg");
    }
  }, []);

  useEffect(() => {
    const requestNotificationPermission = async () => {
      try {
        if (!("Notification" in window)) return;
        const permission = await Notification.requestPermission();
        if (permission === "granted") {
          console.log("Notification permission granted.");
        } else {
          console.warn("Notification permission denied.");
        }
      } catch (err) {
        console.warn("Notification permission error:", err);
      }
    };
    requestNotificationPermission();
  }, []);

  useEffect(() => {
    const getFcmToken = async () => {
      try {
        await requestForToken();
      } catch (err) {
        console.warn("FCM token error:", err);
      }
    };
    getFcmToken();
  }, []);

  // Close legal modal with Esc
  useEffect(() => {
    if (!legalType) return undefined;
    const onKey = (e) => e.key === "Escape" && setLegalType(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [legalType]);

  const handleLogin = async (e) => {
    e.preventDefault();

    const fcmToken = localStorage.getItem("fcmToken");
    setLoading(true);
    try {
      const data = await loginUser(username, password, fcmToken, captchaToken);

      // loginUser already showed the error toast
      if (!data) return;

      setUser(data);

      if (data.newUser === true) {
        toast.success("Please complete your profile to continue.");
        navigation("/ChangePassword");
      } else if (data.user === "employee" || data.user === "company") {
        navigation("/MainDashboard");
        toast.success("Welcome back " + (data?.name || ""));
      } else if (data.user === "admin") {
        navigation("/AdminMainDashboard");
      }
    } catch (error) {
      console.error(error);
      toast.error("Something Went Wrong...");
    } finally {
      setLoading(false);
      // Each Cloudflare token works only once
      setCaptchaToken("");
      setCaptchaFailed(false);
      setCaptchaReset((n) => n + 1);
    }
  };

  const toggleShowPassword = () => setShowPassword((v) => !v);
  const showForgotPassword = () => navigation("/ForgotPassword");

  return (
    <div className="pc-login-page loginbody_text">
      {/* Ambient aurora background */}
      <div className="pc-aurora pc-aurora-sky" />
      <div className="pc-aurora pc-aurora-violet" />
      <div className="pc-aurora pc-aurora-center" />
      <div className="pc-geo-ring pc-geo-ring-1" />
      <div className="pc-geo-ring pc-geo-ring-2" />
      <span className="pc-spark" style={{ top: "14%", left: "18%", animationDelay: "0s" }} />
      <span className="pc-spark" style={{ top: "22%", right: "14%", animationDelay: "1.4s" }} />
      <span className="pc-spark" style={{ bottom: "18%", left: "24%", animationDelay: "2.7s" }} />
      <span className="pc-spark" style={{ bottom: "14%", right: "22%", animationDelay: "3.8s" }} />

      <main className="pc-login-card">
        {/* LEFT — Form panel */}
        <section className="pc-login-form-panel">
          <div className="pc-form-inner">
            <div className="pc-logo-wrap">
              <span className="pc-logo-aura" />
              <img
                src="./static/assets/img/Proclient360_Originalon.svg"
                className="pc-logo"
                alt="ProClient360 logo"
              />
              {/* Fixed centre so "360°" stays upright while the ring spins */}
              <span className="pc-logo-center" aria-hidden="true">
                360<span className="pc-logo-deg">°</span>
              </span>
            </div>

            <h1 className="pc-login-title">Welcome Back !</h1>
            <p className="pc-login-subtitle">Login to ProClient360</p>

            <form onSubmit={handleLogin} className="pc-login-form">
              {/* Email */}
              <div className="pc-field">
                <span className="pc-field-icon">
                  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m3 7 9 6 9-6" />
                  </svg>
                </span>
                <input
                  type="email"
                  name="username"
                  autoComplete="email"
                  placeholder="Enter Your Email.."
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="pc-input"
                />
              </div>

              {/* Password */}
              <div>
                <div className="pc-field">
                  <span className="pc-field-icon">
                    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                      <rect x="5" y="11" width="14" height="10" rx="2" />
                      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                    </svg>
                  </span>
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    autoComplete="current-password"
                    placeholder="Enter Your Password.."
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="pc-input pc-input-password"
                  />
                  <button
                    type="button"
                    className="pc-eye-btn"
                    onClick={toggleShowPassword}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                        <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>

                <div className="pc-forgot-row">
                  <button type="button" className="pc-forgot-link" onClick={showForgotPassword}>
                    Forgot Password?
                  </button>
                </div>
              </div>

              {/* Cloudflare bot check */}
              <TurnstileWidget
                siteKey={TURNSTILE_SITE_KEY}
                onToken={handleCaptchaToken}
                onError={handleCaptchaError}
                resetSignal={captchaReset}
              />

              {/* Submit */}
              <button
                type="submit"
                className="pc-btn-primary"
                disabled={loading || captchaWaiting}
              >
                {loading && <span className="pc-btn-spinner" />}
                <span>
                  {loading
                    ? "Logging In..."
                    : captchaWaiting
                    ? "Verifying you are human..."
                    : "Log In"}
                </span>
              </button>
            </form>

            {/* Footer links */}
            <div className="pc-legal-links">
              <button type="button" onClick={() => setLegalType("privacy")}>Privacy policy</button>
              <span>|</span>
              <button type="button" onClick={() => setLegalType("terms")}>Terms &amp; Conditions</button>
            </div>
          </div>

          {/* Customer support */}
          <button type="button" className="pc-btn-complaint pc-form-inner" onClick={openCustomerSupport}>
            <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
              <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
            </svg>
            <span>Customer? Raise a Complaint</span>
          </button>

          {/* Footer — company credit */}
          <footer className="pc-login-credit pc-form-inner">
            <p>
              Powered by <strong>DAccess Security System Pvt. Ltd.</strong>
            </p>
            <p>© {new Date().getFullYear()} All rights reserved.</p>
          </footer>
        </section>

        {/* RIGHT — Animated illustration panel */}
        <section className="pc-login-illustration-panel">
          <div className="pc-illu-highlight-1" />
          <div className="pc-illu-highlight-2" />
          <div className="pc-illustration-frame">
            <LoginIllustration />
          </div>
        </section>
      </main>

      {/* Privacy / Terms modal */}
      {legalType && (
        <div className="pc-modal-backdrop" onClick={(e) => e.target === e.currentTarget && setLegalType(null)}>
          <div className="pc-modal" role="dialog" aria-modal="true">
            <button type="button" className="pc-modal-close" aria-label="Close" onClick={() => setLegalType(null)}>
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
            <h3 className="pc-modal-title">{LEGAL_TEXT[legalType].title}</h3>
            <p className="pc-modal-body">{LEGAL_TEXT[legalType].body}</p>
            <button type="button" className="pc-btn-primary" onClick={() => setLegalType(null)}>
              Close
            </button>
          </div>
        </div>
      )}

      {isCustomerModalOpen && <CustomerTicketModal onClose={closeCustomerSupport} />}
    </div>
  );
};

export default LogIn;