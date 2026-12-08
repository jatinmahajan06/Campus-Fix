import { useState } from "react";
import { Building2, ImageOff } from "lucide-react";

/**
 * Strictly presents static NMIET campus photographs for frontend visual display only.
 * Displays an institutional neutral placeholder if the static WebP file has not yet
 * been placed in public/images/.
 */
export function CampusImageFrame({
  src,
  alt,
  caption,
  aspectClass = "aspect-[16/10]",
  objectMode = "object-cover",
  containerClass = "",
  framed = true
}) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`w-full ${aspectClass} rounded-lg border border-slate-200 bg-slate-100 flex flex-col items-center justify-center p-6 text-center ${containerClass}`}
      >
        <div className="h-10 w-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-500 mb-3 shadow-subtle">
          {hasError ? (
            <ImageOff className="h-5 w-5" strokeWidth={1.6} />
          ) : (
            <Building2 className="h-5 w-5" strokeWidth={1.6} />
          )}
        </div>
        <p className="text-xs font-semibold text-slate-700">{alt}</p>
        <p className="mt-1 text-[11px] text-slate-500 max-w-xs">
          {hasError
            ? `Static asset missing at ${src}. Place verified WebP image in public/images/ to display.`
            : caption || "Verified campus photograph pending"}
        </p>
      </div>
    );
  }

  const isAutoAspect = aspectClass === "aspect-auto";

  return (
    <div
      className={`overflow-hidden ${
        framed ? "rounded-lg border border-slate-200 bg-white" : "bg-white"
      } ${containerClass}`}
    >
      <div
        className={`w-full ${aspectClass} relative overflow-hidden ${
          framed ? "bg-slate-100" : "bg-white"
        }`}
      >
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setHasError(true)}
          className={`w-full ${isAutoAspect ? "h-auto" : "h-full"} ${objectMode}`}
        />
      </div>
      {caption ? (
        <div className="px-3.5 py-2 border-t border-slate-200 bg-slate-50/80 text-xs text-slate-600">
          {caption}
        </div>
      ) : null}
    </div>
  );
}
