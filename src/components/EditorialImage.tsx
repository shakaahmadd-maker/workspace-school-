import { BookOpen } from 'lucide-react';
import { useEffect, useState } from 'react';
import { resolvePublicMediaUrl } from '../lib/media.ts';

interface EditorialImageProps {
  src: string;
  alt: string;
  className?: string;
  caption?: string;
  figureLabel?: string;
  captionDark?: boolean;
}

export function EditorialImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  caption,
  figureLabel,
  captionDark = false,
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = resolvePublicMediaUrl(src);

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  return (
    <figure className="h-full flex flex-col">
      <div className="relative overflow-hidden bg-[#E7EDF5] flex-1">
        {!failed ? (
          <img
            src={resolvedSrc}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className={className}
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full min-h-[220px] flex flex-col items-center justify-center gap-3 p-6 text-center bg-gradient-to-br from-[#0B1F3A] to-[#132E54] text-[#CBD5E1]">
            <BookOpen className="w-7 h-7 text-[#C59B27]" aria-hidden="true" />
            <p className="font-serif text-sm text-white">{alt}</p>
          </div>
        )}
      </div>
      {(caption || figureLabel) && (
        <figcaption
          className={`mt-2.5 text-xs leading-relaxed ${
            captionDark ? 'text-slate-300' : 'text-[#475569]'
          }`}
        >
          {figureLabel && (
            <span
              className={`font-mono mr-2 ${
                captionDark ? 'text-[#D8B041]' : 'text-[#0B1F3A] font-medium'
              }`}
            >
              {figureLabel}
            </span>
          )}
          <span className="font-serif italic">{caption}</span>
        </figcaption>
      )}
    </figure>
  );
}
