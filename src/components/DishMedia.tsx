import { useState } from 'react';

interface DishMediaProps {
  src: string;
  alt: string;
  title: string;
  subtitle?: string;
  className?: string;
}

export function DishMedia({ src, alt, title, subtitle, className = 'aspect-[4/3]' }: DishMediaProps) {
  const [failed, setFailed] = useState(false);
  const showFallback = !src || failed;

  if (showFallback) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#1C1B1E] via-[#141418] to-[#0D0D0F] flex flex-col items-center justify-center p-6 text-center select-none ${className}`}
      >
        <div
          aria-hidden="true"
          className="absolute inset-3 border border-[#C9A461]/25 rounded-lg pointer-events-none transition-colors duration-300 group-hover:border-[#C9A461]/60"
        />
        <svg
          width="44"
          height="44"
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
          className="text-[#C9A461] mb-3 transition-transform duration-300 group-hover:scale-110"
        >
          <path
            d="M17 8H31L29.2 21.5C28.8 24.7 26.7 27 24 27C21.3 27 19.2 24.7 18.8 21.5L17 8Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path d="M24 27V39" stroke="currentColor" strokeWidth="1.5" />
          <path d="M17 39H31" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M18.6 18H29.4" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.6" />
        </svg>
        <p className="font-display text-xl text-[#F5F1E8] leading-snug max-w-[18ch] text-balance">
          {title}
        </p>
        {subtitle && (
          <p className="text-xs text-[#C9A461]/85 mt-1.5 tracking-wide">{subtitle}</p>
        )}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#121215] ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className="menue-card-image w-full h-full object-cover"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-75 group-hover:opacity-45 transition-opacity duration-300"
      />
    </div>
  );
}
