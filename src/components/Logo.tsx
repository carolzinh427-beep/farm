import React from 'react';

export const Logo: React.FC<{
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'white';
  showTagline?: boolean;
}> = ({ className = '', size = 'md', variant = 'white', showTagline = true }) => {
  const iconSizes = {
    sm: 'w-7 h-7',
    md: 'w-8 h-8 sm:w-9 sm:h-9',
    lg: 'w-11 h-11'
  };

  const textSizes = {
    sm: 'text-base sm:text-lg',
    md: 'text-lg sm:text-2xl',
    lg: 'text-2xl sm:text-3xl'
  };

  const taglineSizes = {
    sm: 'text-[8px]',
    md: 'text-[9px] sm:text-[10px]',
    lg: 'text-[11px]'
  };

  const wrapInDarkBg = variant === 'default';

  return (
    <div
      className={`inline-flex items-center gap-2.5 select-none ${
        wrapInDarkBg ? 'bg-[#064E3B] px-3 py-1.5 rounded-xl' : ''
      } ${className}`}
    >
      {/* Coração com topo achatado: metade esquerda verde folha, metade direita branca */}
      <div className={`${iconSizes[size]} flex-shrink-0 flex items-center justify-center`}>
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-xs" aria-hidden="true">
          <defs>
            <linearGradient id="gfLeafGreen" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#4ADE80" />
              <stop offset="50%" stopColor="#2E9E47" />
              <stop offset="100%" stopColor="#1E7E34" />
            </linearGradient>
          </defs>
          {/* Metade Esquerda - Verde Folha */}
          <path
            d="M 50 30 C 46 21, 37 20, 26 20 C 14 20, 10 28, 10 38 C 10 58, 30 74, 50 88 Z"
            fill="url(#gfLeafGreen)"
          />
          {/* Metade Direita - Branca */}
          <path
            d="M 50 30 C 54 21, 63 20, 74 20 C 86 20, 90 28, 90 38 C 90 58, 70 74, 50 88 Z"
            fill="#FFFFFF"
          />
        </svg>
      </div>

      {/* Nome em fonte normal negrito branca + slogan */}
      <div className="flex flex-col leading-none">
        <span className={`font-sans font-bold text-white tracking-normal whitespace-nowrap ${textSizes[size]}`}>
          Green Farmes
        </span>
        {showTagline && (
          <span className={`font-sans font-normal text-emerald-100/90 mt-0.5 whitespace-nowrap ${taglineSizes[size]}`}>
            Saúde sempre com você
          </span>
        )}
      </div>
    </div>
  );
};
