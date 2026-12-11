import { useState } from 'react';
import { Package } from 'lucide-react';

interface ProductVisualProps {
  src: string;
  alt: string;
  className?: string;
}

function StudioIllustration({ keyName }: { keyName: string }) {
  switch (keyName) {
    case 'dac-amp':
      return (
        <svg viewBox="0 0 320 240" className="h-full w-full" aria-hidden="true">
          <rect width="320" height="240" fill="#F4F5F7" />
          <rect x="44" y="88" width="232" height="68" rx="6" fill="#14171C" />
          <rect x="48" y="92" width="224" height="60" rx="4" fill="#1D222B" />
          <circle cx="92" cy="122" r="14" fill="#0B0D10" stroke="#475569" strokeWidth="2" />
          <circle cx="92" cy="122" r="4" fill="#2563EB" />
          <circle cx="222" cy="122" r="20" fill="#0B0D10" stroke="#64748B" strokeWidth="2.5" />
          <line x1="222" y1="122" x2="233" y2="111" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="128" y="114" width="60" height="16" rx="2" fill="#0B0D10" />
          <rect x="134" y="119" width="28" height="6" rx="1" fill="#2563EB" />
          <rect x="64" y="156" width="28" height="6" rx="2" fill="#334155" />
          <rect x="228" y="156" width="28" height="6" rx="2" fill="#334155" />
        </svg>
      );
    case 'usb-hub':
      return (
        <svg viewBox="0 0 320 240" className="h-full w-full" aria-hidden="true">
          <rect width="320" height="240" fill="#F4F5F7" />
          <rect x="56" y="96" width="208" height="52" rx="8" fill="#181C22" />
          <rect x="60" y="100" width="200" height="44" rx="6" fill="#242933" />
          <rect x="78" y="116" width="26" height="10" rx="2" fill="#0B0D10" stroke="#64748B" strokeWidth="1.2" />
          <rect x="114" y="116" width="26" height="10" rx="2" fill="#0B0D10" stroke="#64748B" strokeWidth="1.2" />
          <rect x="150" y="116" width="18" height="10" rx="4" fill="#0B0D10" stroke="#2563EB" strokeWidth="1.5" />
          <rect x="178" y="116" width="18" height="10" rx="4" fill="#0B0D10" stroke="#2563EB" strokeWidth="1.5" />
          <rect x="208" y="115" width="28" height="12" rx="2" fill="#0B0D10" stroke="#64748B" strokeWidth="1.2" />
          <circle cx="248" cy="121" r="2.5" fill="#2563EB" />
        </svg>
      );
    case 'desk-mat':
      return (
        <svg viewBox="0 0 320 240" className="h-full w-full" aria-hidden="true">
          <rect width="320" height="240" fill="#F4F5F7" />
          <path d="M46 154 L92 78 L274 78 L234 154 Z" fill="#CBD5E1" />
          <path d="M44 150 L90 74 L272 74 L232 150 Z" fill="#272A30" />
          <path d="M52 144 L94 80 L262 80 L226 144 Z" fill="#32363F" />
          <rect x="180" y="138" width="46" height="4" rx="2" fill="#2563EB" />
        </svg>
      );
    case 'monitor-bar':
      return (
        <svg viewBox="0 0 320 240" className="h-full w-full" aria-hidden="true">
          <rect width="320" height="240" fill="#F4F5F7" />
          <polygon points="56,110 264,110 288,186 32,186" fill="#2563EB" opacity="0.12" />
          <rect x="44" y="94" width="232" height="16" rx="8" fill="#14171C" />
          <rect x="136" y="84" width="48" height="18" rx="3" fill="#2A303B" />
          <circle cx="222" cy="156" r="18" fill="#14171C" stroke="#475569" strokeWidth="2" />
          <circle cx="222" cy="156" r="6" fill="#2563EB" />
        </svg>
      );
    case 'wireless-charger':
      return (
        <svg viewBox="0 0 320 240" className="h-full w-full" aria-hidden="true">
          <rect width="320" height="240" fill="#F4F5F7" />
          <ellipse cx="160" cy="176" rx="58" ry="12" fill="#1E232B" />
          <rect x="150" y="110" width="18" height="66" rx="4" fill="#334155" />
          <g transform="rotate(-12 160 98)">
            <rect x="114" y="68" width="92" height="58" rx="10" fill="#14171C" />
            <circle cx="160" cy="97" r="18" fill="none" stroke="#2563EB" strokeWidth="3" />
          </g>
        </svg>
      );
    case 'laptop-sleeve':
      return (
        <svg viewBox="0 0 320 240" className="h-full w-full" aria-hidden="true">
          <rect width="320" height="240" fill="#F4F5F7" />
          <rect x="52" y="64" width="216" height="122" rx="10" fill="#181B20" />
          <rect x="60" y="72" width="200" height="106" rx="6" fill="#232830" />
          <line x1="60" y1="108" x2="260" y2="108" stroke="#0B0D10" strokeWidth="3" />
          <rect x="214" y="150" width="32" height="12" rx="2" fill="#2563EB" />
        </svg>
      );
    case 'ceramic-mug':
      return (
        <svg viewBox="0 0 320 240" className="h-full w-full" aria-hidden="true">
          <rect width="320" height="240" fill="#F4F5F7" />
          <rect x="86" y="88" width="64" height="78" rx="8" fill="#181B20" />
          <ellipse cx="118" cy="88" rx="32" ry="7" fill="#2C313A" />
          <rect x="172" y="102" width="60" height="64" rx="8" fill="#0B0D10" />
          <ellipse cx="202" cy="102" rx="30" ry="6.5" fill="#232830" />
          <line x1="72" y1="168" x2="248" y2="168" stroke="#CBD5E1" strokeWidth="2" />
        </svg>
      );
    case 'pen-holder':
      return (
        <svg viewBox="0 0 320 240" className="h-full w-full" aria-hidden="true">
          <rect width="320" height="240" fill="#F4F5F7" />
          <rect x="52" y="100" width="216" height="44" rx="8" fill="#1E232B" />
          <rect x="64" y="108" width="132" height="28" rx="4" fill="#0B0D10" />
          <rect x="206" y="108" width="50" height="28" rx="4" fill="#0B0D10" />
          <rect x="76" y="118" width="108" height="8" rx="4" fill="#2563EB" />
        </svg>
      );
    case 'studio-monitors':
    default:
      return (
        <svg viewBox="0 0 320 240" className="h-full w-full" aria-hidden="true">
          <rect width="320" height="240" fill="#F4F5F7" />
          <rect x="68" y="54" width="80" height="132" rx="6" fill="#14171C" />
          <circle cx="108" cy="92" r="14" fill="#0B0D10" stroke="#475569" strokeWidth="2" />
          <circle cx="108" cy="142" r="24" fill="#0B0D10" stroke="#2563EB" strokeWidth="2.5" />
          <rect x="172" y="54" width="80" height="132" rx="6" fill="#14171C" />
          <circle cx="212" cy="92" r="14" fill="#0B0D10" stroke="#475569" strokeWidth="2" />
          <circle cx="212" cy="142" r="24" fill="#0B0D10" stroke="#2563EB" strokeWidth="2.5" />
        </svg>
      );
  }
}

export function ProductVisual({ src, alt, className = '' }: ProductVisualProps) {
  const [hasError, setHasError] = useState(false);

  if (src.startsWith('svg://')) {
    const keyName = src.replace('svg://', '');
    return (
      <div className={`overflow-hidden bg-[#F4F5F7] ${className}`}>
        <StudioIllustration keyName={keyName} />
      </div>
    );
  }

  if (hasError || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-[#F4F5F7] p-6 text-slate-400 ${className}`}
      >
        <Package className="h-8 w-8 stroke-[1.5]" />
        <span className="max-w-[160px] truncate text-xs font-medium text-slate-500">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`bg-[#F4F5F7] object-cover ${className}`}
    />
  );
}
