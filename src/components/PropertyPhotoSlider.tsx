import { useEffect, useState, type MouseEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PropertyPhotoSliderProps {
  images: string[];
  altBase: string;
  className?: string;
  imgClassName?: string;
  showThumbnails?: boolean;
  lazy?: boolean;
}

export function PropertyPhotoSlider({
  images,
  altBase,
  className = '',
  imgClassName = '',
  showThumbnails = false,
  lazy = true,
}: PropertyPhotoSliderProps) {
  const [activeIdx, setActiveIdx] = useState(0);

  const imagesKey = images.join('|');
  useEffect(() => {
    setActiveIdx(0);
  }, [imagesKey]);

  const total = images.length;
  const currentSrc = images[activeIdx] ?? images[0];

  const handlePrev = (e: MouseEvent) => {
    e.stopPropagation();
    setActiveIdx((prev) => (prev - 1 + total) % total);
  };

  const handleNext = (e: MouseEvent) => {
    e.stopPropagation();
    setActiveIdx((prev) => (prev + 1) % total);
  };

  return (
    <div className={`relative flex flex-col overflow-hidden ${className}`}>
      <div className="relative flex-1 min-h-0 w-full overflow-hidden bg-[#18181b]">
        <img
          src={currentSrc}
          alt={`${altBase} — Photo ${activeIdx + 1} of ${total}`}
          loading={lazy ? 'lazy' : undefined}
          className={`absolute inset-0 h-full w-full object-cover transition-transform duration-700 ${imgClassName}`}
        />

        {total > 1 && (
          <>
            <span className="pointer-events-none absolute right-4 top-4 bg-[#0A0A0A]/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-white backdrop-blur-sm">
              {activeIdx + 1} / {total}
            </span>

            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous property photo"
              className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center border border-white/25 bg-[#0A0A0A]/75 text-white hover:border-[#84C44C] hover:text-[#84C44C] transition-colors cursor-pointer backdrop-blur-sm"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next property photo"
              className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center border border-white/25 bg-[#0A0A0A]/75 text-white hover:border-[#84C44C] hover:text-[#84C44C] transition-colors cursor-pointer backdrop-blur-sm"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {showThumbnails && total > 1 && (
        <div className="flex gap-1.5 bg-[#0A0A0A] p-2 border-t border-white/10">
          {images.map((src, idx) => {
            const isSelected = idx === activeIdx;
            return (
              <button
                key={`${src}-${idx}`}
                type="button"
                onClick={() => setActiveIdx(idx)}
                aria-label={`View photo ${idx + 1}`}
                aria-pressed={isSelected}
                className={`relative flex-1 aspect-[16/10] max-h-16 overflow-hidden border transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#84C44C] opacity-100'
                    : 'border-white/15 opacity-55 hover:opacity-90'
                }`}
              >
                <img
                  src={src}
                  alt={`${altBase} thumbnail ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
