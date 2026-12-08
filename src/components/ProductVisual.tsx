import React, { useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import { ProductVisualKey } from '../types/marketplace';
import { sanitizeSafeImageUrl } from '../utils/security';

interface ProductVisualProps {
  image?: string;
  visualKey?: ProductVisualKey;
  name: string;
  accentColor?: string;
  viewAngle?: 'studio' | 'detail' | 'blueprint';
  className?: string;
}

/**
 * Renders each product's real-world photograph with URL protocol validation,
 * automatic backoff retry for external CDN requests, and a clean fallback.
 */
export const ProductVisual: React.FC<ProductVisualProps> = ({
  image,
  name,
  viewAngle = 'studio',
  className = '',
}) => {
  const safeImage = sanitizeSafeImageUrl(image);
  const [retryCount, setRetryCount] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setRetryCount(0);
    setImgFailed(false);
  }, [safeImage]);

  const handleImgError = () => {
    if (retryCount < 2) {
      const delay = retryCount === 0 ? 600 : 1500;
      window.setTimeout(() => {
        setRetryCount((c) => c + 1);
      }, delay);
    } else {
      setImgFailed(true);
    }
  };

  if (safeImage && !imgFailed) {
    const angleClasses =
      viewAngle === 'detail'
        ? 'scale-125 object-center'
        : viewAngle === 'blueprint'
        ? 'grayscale contrast-125 brightness-95 object-center'
        : 'object-center group-hover:scale-[1.04]';

    const imgSrc =
      retryCount > 0 && safeImage.startsWith('https://')
        ? `${safeImage}${safeImage.includes('?') ? '&' : '?'}r=${retryCount}`
        : safeImage;

    return (
      <div className={`relative w-full h-full overflow-hidden bg-slate-100 ${className}`}>
        <img
          key={`${safeImage}-${retryCount}`}
          src={imgSrc}
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={handleImgError}
          className={`w-full h-full object-cover transition-transform duration-300 ${angleClasses}`}
        />
        {viewAngle === 'detail' && (
          <span className="absolute bottom-2.5 left-3 bg-slate-900/80 text-white font-mono text-[10px] tracking-wider px-2 py-0.5 rounded">
            MATERIAL CLOSE-UP
          </span>
        )}
        {viewAngle === 'blueprint' && (
          <span className="absolute bottom-2.5 left-3 bg-slate-900/80 text-white font-mono text-[10px] tracking-wider px-2 py-0.5 rounded">
            MONOCHROME STUDIO
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full overflow-hidden flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-slate-100 to-purple-50 text-slate-700 ${className}`}
    >
      <Package className="w-8 h-8 text-purple-700/70 mb-2" />
      <span className="font-display text-xs font-semibold text-slate-800 line-clamp-2 max-w-[160px]">
        {name}
      </span>
    </div>
  );
};
