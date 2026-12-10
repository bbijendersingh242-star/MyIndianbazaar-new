import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  darkText?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showWordmark = true,
  darkText = true,
}) => {
  const iconDim = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-14 w-14' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDim} shrink-0`}
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="16" fill="#0F1E3C" />
        <path
          d="M16 24C16 21.7909 17.7909 20 20 20H44C46.2091 20 48 21.7909 48 24V45C48 48.3137 45.3137 51 42 51H22C18.6863 51 16 48.3137 16 45V24Z"
          fill="#FFFFFF"
        />
        <path
          d="M24.5 20V17.5C24.5 13.3579 27.8579 10 32 10C36.1421 10 39.5 13.3579 39.5 17.5V20"
          stroke="#F59E0B"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M26 29H38M26 34H36.5M30.5 29C32.8 29 34.4 30.5 34.4 32.5C34.4 34.5 32.8 36 30 36H27L35.8 44.5"
          stroke="#D92B2B"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark && (
        <span
          className={`font-display ${textSize} font-bold tracking-tight ${
            darkText ? 'text-[#0F1E3C]' : 'text-white'
          }`}
        >
          Indian <span className="text-[#D92B2B]">Bazaar</span>
        </span>
      )}
    </span>
  );
};
