"use client";

import { useState } from "react";
import Image from "next/image";
import { Package } from "lucide-react";

interface ProductThumbnailProps {
  src: string | null | undefined;
  alt: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function ProductThumbnail({
  src,
  alt,
  size = "sm",
  className = "",
}: ProductThumbnailProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const dims =
    size === "lg"
      ? { box: "h-48 w-full", w: 320, h: 320, icon: "h-12 w-12" }
      : size === "md"
        ? { box: "h-20 w-20", w: 80, h: 80, icon: "h-7 w-7" }
        : { box: "h-11 w-11", w: 44, h: 44, icon: "h-5 w-5" };

  const validSrc = src && src !== failedSrc ? src : null;

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 ${dims.box} ${className}`}
    >
      {validSrc ? (
        <Image
          src={validSrc}
          alt={alt}
          width={dims.w}
          height={dims.h}
          unoptimized
          onError={() => setFailedSrc(validSrc)}
          className="h-full w-full object-contain p-1"
        />
      ) : (
        <Package className={`text-slate-400 ${dims.icon}`} />
      )}
    </div>
  );
}
