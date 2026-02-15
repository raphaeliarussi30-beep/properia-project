"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { TouchEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

type ListingThumbCarouselProps = {
  images: string[];
  title: string;
  className?: string;
  variant?: "default" | "list";
  flat?: boolean;
  stretch?: boolean;
  showArrowsOnHover?: boolean;
};

export function ListingThumbCarousel({
  images,
  title,
  className,
  variant = "default",
  flat = false,
  stretch = false,
  showArrowsOnHover = false,
}: ListingThumbCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const total = images.length;
  const current = images[activeIndex] ?? images[0];
  const isList = variant === "list";

  const goPrev = () => {
    setActiveIndex((index) => (index - 1 + total) % total);
  };

  const goNext = () => {
    setActiveIndex((index) => (index + 1) % total);
  };

  if (!current) return null;

  const handlePrev = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    goPrev();
  };

  const handleNext = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    goNext();
  };

  const handleDotClick = (
    event: React.MouseEvent<HTMLButtonElement>,
    index: number
  ) => {
    event.preventDefault();
    event.stopPropagation();
    setActiveIndex(index);
  };

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const touchLastRef = useRef<{ x: number; y: number } | null>(null);
  const isSwipingRef = useRef(false);

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    touchLastRef.current = { x: touch.clientX, y: touch.clientY };
    isSwipingRef.current = false;
  };

  const handleTouchMove = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    if (!start) return;
    const touch = event.touches[0];
    touchLastRef.current = { x: touch.clientX, y: touch.clientY };
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
      isSwipingRef.current = true;
      event.preventDefault();
    }
  };

  const handleTouchEnd = () => {
    const start = touchStartRef.current;
    const last = touchLastRef.current;
    touchStartRef.current = null;
    touchLastRef.current = null;
    if (!start || !last || !isSwipingRef.current) return;
    const dx = last.x - start.x;
    if (Math.abs(dx) < 40) return;
    if (dx > 0) {
      goPrev();
      return;
    }
    goNext();
  };

  return (
    <div className={cn(isList ? "h-full w-full" : "flex flex-col gap-2", className)}>
      <div
        className={cn(
          "relative w-full overflow-hidden bg-zinc-100",
          isList
            ? "h-full"
            : stretch
              ? "h-full rounded-2xl"
              : flat
                ? "h-40"
                : "h-40 rounded-2xl"
        )}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <Image
          src={current}
          alt={title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 60vw, 360px"
          className="object-cover"
        />
        <div
          className={cn(
            "absolute inset-x-0 top-1/2 flex -translate-y-1/2 items-center justify-between px-2 transition",
            showArrowsOnHover
              ? "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100"
              : total > 1
                ? "opacity-100"
                : "opacity-40"
          )}
        >
          <button
            type="button"
            onClick={handlePrev}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-zinc-700 shadow-sm transition hover:bg-white disabled:cursor-default"
            aria-label="Imagem anterior"
            disabled={total <= 1}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-zinc-700 shadow-sm transition hover:bg-white disabled:cursor-default"
            aria-label="Proxima imagem"
            disabled={total <= 1}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        {total > 1 ? (
          <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-2">
            {images.map((_, index) => (
              <button
                key={`dot-${index}`}
                type="button"
                className={cn(
                  "h-2 w-2 rounded-full border border-white/80 transition",
                  index === activeIndex ? "bg-white" : "bg-white/40"
                )}
                aria-label={`Imagem ${index + 1}`}
                onClick={(event) => handleDotClick(event, index)}
              />
            ))}
          </div>
        ) : null}
      </div>
      {null}
    </div>
  );
}
