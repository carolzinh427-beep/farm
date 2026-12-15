import React from 'react';

export const Logo: React.FC<{
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'white';
  showTagline?: boolean;
}> = ({ className = '', size = 'md', variant = 'white', showTagline = true }) => {
  const iconSizes = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9 sm:w-10 sm:h-10',
    lg: 'w-12 h-12'
  };

  const textSizes = {
    sm: 'text-sm sm:text-base',
    md: 'text-lg sm:text-2xl',
    lg: 'text-2xl sm:text-3xl'
  };

  const taglineSizes = {
    sm: 'text-[7px]',
    md: 'text-[8px] sm:text-[9.5px]',
    lg: 'text-[10.5px]'
  };

  const wrapInDarkBg = variant === 'default';

  return (
    <div
      className={`inline-flex items-center gap-2.5 select-none ${
        wrapInDarkBg ? 'bg-[#006837] px-3 py-1.5 rounded-xl' : ''
      } ${className}`}
    >
      {/* Coração geométrico Green Farmes: metade esquerda branca, metade direita verde folha */}
      <div className={`${iconSizes[size]} flex-shrink-0 flex items-center justify-center`}>
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-xs" aria-hidden="true">
          <defs>
            <linearGradient id="gfLeafRight" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#65D62B" />
              <stop offset="55%" stopColor="#4CC31E" />
              <stop offset="100%" stopColor="#3AA315" />
            </linearGradient>
          </defs>
          {/* Metade Esquerda - Branca */}
          <path
            d="M 50 32 L 36 18 C 31 13, 23 13, 18 18 L 11 25 C 5 31, 5 41, 11 47 L 50 86 Z"
            fill="#FFFFFF"
          />
          {/* Metade Direita - Verde Folha */}
          <path
            d="M 50 32 L 64 18 C 69 13, 77 13, 82 18 L 89 25 C 95 31, 95 41, 89 47 L 50 86 Z"
            fill="url(#gfLeafRight)"
          />
        </svg>
      </div>

      {/* Tipografia: GREEN FARMES + SAÚDE SEMPRE COM VOCÊ em branco negrito */}
      <div className="flex flex-col leading-none">
        <span className={`font-sans font-extrabold uppercase text-white tracking-tight whitespace-nowrap ${textSizes[size]}`}>
          GREEN FARMES
        </span>
        {showTagline && (
          <span className={`font-sans font-bold uppercase text-white/95 tracking-wider mt-0.5 whitespace-nowrap ${taglineSizes[size]}`}>
            SAÚDE SEMPRE COM VOCÊ
          </span>
        )}
      </div>
    </div>
  );
};
