import type { Category } from "@/lib/types";

export function MedicineArtwork({
  category,
  brandName,
  strength,
  className = "h-36 w-36",
}: {
  category: Category;
  brandName: string;
  strength?: string;
  className?: string;
}) {
  const shortLabel = brandName.slice(0, 14);
  const sub = strength ? strength.slice(0, 12) : category;

  if (category === "Syrup" || category === "Suspension") {
    const bodyFill = category === "Syrup" ? "#4EC9A0" : "#5DB89C";
    const highlight = category === "Syrup" ? "#7ADBB8" : "#89D0BA";
    return (
      <svg viewBox="0 0 160 160" className={className} aria-hidden="true">
        <ellipse cx="80" cy="144" rx="34" ry="5" fill="#0F172A" fillOpacity="0.08" />
        {/* Cap */}
        <rect x="65" y="18" width="30" height="16" rx="3" fill="#23303E" />
        <rect x="68" y="34" width="24" height="7" fill="#D5E3DE" />
        {/* Bottle */}
        <path d="M52 52 C52 43 60 40 68 40 L92 40 C100 40 108 43 108 52 L108 134 C108 139 104 142 98 142 L62 142 C56 142 52 139 52 134 Z" fill={bodyFill} />
        <path d="M57 54 C57 48 61 45 66 45 L72 45 L72 137 L62 137 C59 137 57 135 57 132 Z" fill={highlight} fillOpacity="0.45" />
        {/* White Label */}
        <rect x="57" y="66" width="46" height="54" rx="4" fill="#FFFFFF" />
        {/* Medical Cross */}
        <rect x="77" y="73" width="6" height="16" rx="1.5" fill="#0E9F6E" />
        <rect x="72" y="78" width="16" height="6" rx="1.5" fill="#0E9F6E" />
        <text x="80" y="102" textAnchor="middle" fontSize="7" fontWeight="600" fill="#1F2937">{shortLabel}</text>
        <text x="80" y="112" textAnchor="middle" fontSize="6" fill="#6B7280">{sub}</text>
      </svg>
    );
  }

  if (category === "Capsule") {
    return (
      <svg viewBox="0 0 160 160" className={className} aria-hidden="true">
        <ellipse cx="80" cy="142" rx="42" ry="6" fill="#0F172A" fillOpacity="0.08" />
        {/* Medicine Box */}
        <rect x="34" y="42" width="72" height="90" rx="6" fill="#E6F4EF" stroke="#9AD5C0" strokeWidth="1.5" />
        <rect x="34" y="42" width="72" height="22" rx="6" fill="#0E9F6E" />
        <rect x="34" y="56" width="72" height="8" fill="#0E9F6E" />
        <rect x="44" y="74" width="52" height="44" rx="4" fill="#FFFFFF" />
        <text x="70" y="92" textAnchor="middle" fontSize="7.5" fontWeight="600" fill="#1F2937">{shortLabel}</text>
        <text x="70" y="104" textAnchor="middle" fontSize="6" fill="#6B7280">{sub}</text>
        {/* Two Capsules */}
        <g transform="translate(106 86) rotate(-25)">
          <rect x="0" y="0" width="28" height="12" rx="6" fill="#0E9F6E" />
          <path d="M14 0 L22 0 C25.3 0 28 2.7 28 6 C28 9.3 25.3 12 22 12 L14 12 Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.8" />
        </g>
        <g transform="translate(102 114) rotate(18)">
          <rect x="0" y="0" width="26" height="11" rx="5.5" fill="#10B981" />
          <path d="M13 0 L20.5 0 C23.5 0 26 2.5 26 5.5 C26 8.5 23.5 11 20.5 11 L13 11 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.8" />
        </g>
      </svg>
    );
  }

  if (category === "Injection") {
    return (
      <svg viewBox="0 0 160 160" className={className} aria-hidden="true">
        <ellipse cx="80" cy="144" rx="34" ry="5" fill="#0F172A" fillOpacity="0.08" />
        {/* Sterile Vial */}
        <rect x="62" y="24" width="36" height="11" rx="2" fill="#0E9F6E" />
        <rect x="66" y="35" width="28" height="9" fill="#CBD5E1" />
        <path d="M56 54 C56 47 62 44 68 44 L92 44 C98 44 104 47 104 54 L104 134 C104 138 100 140 96 140 L64 140 C60 140 56 138 56 134 Z" fill="#D1FAE5" stroke="#6EE7B7" strokeWidth="1.5" />
        <rect x="60" y="68" width="40" height="48" rx="3" fill="#FFFFFF" />
        <rect x="78" y="74" width="4" height="12" rx="1" fill="#0E9F6E" />
        <rect x="74" y="78" width="12" height="4" rx="1" fill="#0E9F6E" />
        <text x="80" y="99" textAnchor="middle" fontSize="6.5" fontWeight="600" fill="#1F2937">{shortLabel}</text>
        <text x="80" y="109" textAnchor="middle" fontSize="5.5" fill="#6B7280">{sub}</text>
      </svg>
    );
  }

  if (category === "Ointment") {
    return (
      <svg viewBox="0 0 160 160" className={className} aria-hidden="true">
        <ellipse cx="80" cy="144" rx="36" ry="5" fill="#0F172A" fillOpacity="0.08" />
        {/* Tube crimp */}
        <rect x="52" y="24" width="56" height="10" rx="2" fill="#0E9F6E" />
        <path d="M54 34 L106 34 L98 118 L62 118 Z" fill="#ECFDF5" stroke="#6EE7B7" strokeWidth="1.5" />
        <rect x="62" y="54" width="36" height="44" rx="3" fill="#FFFFFF" />
        <rect x="78" y="60" width="4" height="12" rx="1" fill="#0E9F6E" />
        <rect x="74" y="64" width="12" height="4" rx="1" fill="#0E9F6E" />
        <text x="80" y="84" textAnchor="middle" fontSize="6.5" fontWeight="600" fill="#1F2937">{shortLabel}</text>
        <text x="80" y="93" textAnchor="middle" fontSize="5.5" fill="#6B7280">{sub}</text>
        {/* Cap at bottom */}
        <rect x="68" y="118" width="24" height="20" rx="2" fill="#23303E" />
      </svg>
    );
  }

  if (category === "Saline") {
    return (
      <svg viewBox="0 0 160 160" className={className} aria-hidden="true">
        <ellipse cx="80" cy="144" rx="34" ry="5" fill="#0F172A" fillOpacity="0.08" />
        {/* Hanging loop */}
        <path d="M72 22 C72 16 88 16 88 22" fill="none" stroke="#64748B" strokeWidth="2.5" />
        {/* IV Bag / Bottle */}
        <rect x="48" y="26" width="64" height="98" rx="12" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="1.5" />
        <path d="M50 86 Q80 78 110 86 L110 112 C110 118 104 122 98 122 L62 122 C56 122 50 118 50 112 Z" fill="#BAE6FD" fillOpacity="0.6" />
        <rect x="56" y="44" width="48" height="46" rx="4" fill="#FFFFFF" />
        <rect x="78" y="50" width="4" height="11" rx="1" fill="#0284C7" />
        <rect x="74.5" y="53.5" width="11" height="4" rx="1" fill="#0284C7" />
        <text x="80" y="72" textAnchor="middle" fontSize="6.5" fontWeight="600" fill="#1F2937">{shortLabel}</text>
        <text x="80" y="82" textAnchor="middle" fontSize="5.5" fill="#6B7280">{sub}</text>
        {/* Port */}
        <rect x="74" y="124" width="12" height="16" rx="2" fill="#23303E" />
      </svg>
    );
  }

  // Default: Tablet blister pack + box (clean editorial pharma style)
  return (
    <svg viewBox="0 0 160 160" className={className} aria-hidden="true">
      <ellipse cx="80" cy="142" rx="44" ry="6" fill="#0F172A" fillOpacity="0.08" />
      {/* Blister Card */}
      <rect x="44" y="28" width="72" height="98" rx="8" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="1.5" />
      <rect x="50" y="34" width="60" height="86" rx="5" fill="#F8FAFC" />
      {/* Tablet wells */}
      {[0, 1, 2].map((row) =>
        [0, 1].map((col) => (
          <g key={`${row}-${col}`}>
            <circle cx={66 + col * 28} cy={52 + row * 24} r="9" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1" />
            <line x1={60 + col * 28} y1={52 + row * 24} x2={72 + col * 28} y2={52 + row * 24} stroke="#CBD5E1" strokeWidth="1.2" />
          </g>
        )),
      )}
      {/* Brand Strip Overlay */}
      <rect x="34" y="88" width="92" height="42" rx="5" fill="#0E9F6E" />
      <rect x="40" y="94" width="80" height="30" rx="3" fill="#FFFFFF" />
      <rect x="46" y="102" width="4" height="12" rx="1" fill="#0E9F6E" />
      <rect x="42" y="106" width="12" height="4" rx="1" fill="#0E9F6E" />
      <text x="86" y="107" textAnchor="middle" fontSize="7.5" fontWeight="600" fill="#1F2937">{shortLabel}</text>
      <text x="86" y="117" textAnchor="middle" fontSize="6" fill="#6B7280">{sub}</text>
    </svg>
  );
}
