"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Heart } from "lucide-react";


type ImageCarouselProps = {
  images: string[];
  title: string;
  variant?: "default" | "compact";
};

export function ImageCarousel({
  images,
  title,
  variant = "default",
}: ImageCarouselProps) {
  const sanitizedImages = useMemo(
    () => (images.length > 0 ? images : ["/images/listings/listing-01.svg"]),
    [images]
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [zoomedIndex, setZoomedIndex] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const open = isOpen || isGalleryOpen;
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isGalleryOpen, isOpen, mounted]);

  useEffect(() => {
    if (!mounted) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      setIsGalleryOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [mounted]);

  const current = sanitizedImages[activeIndex];
  const total = sanitizedImages.length;

  const goPrev = () => {
    setActiveIndex((index) => (index - 1 + total) % total);
  };

  const goNext = () => {
    setActiveIndex((index) => (index + 1) % total);
  };

  const mainImageClassName =
    variant === "compact"
      ? "group relative aspect-[16/7] w-full overflow-hidden rounded-2xl bg-zinc-100 max-h-[320px]"
      : "group relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-zinc-100";

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4">
        <div
          className={mainImageClassName}
          role="button"
          tabIndex={0}
          onClick={() => setIsOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              setIsOpen(true);
            }
          }}
        >
          <Image
            src={current}
            alt={title}
            fill
            priority
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 900px"
            className="object-cover transition duration-300 group-hover:scale-[1.01]"
          />
          <button
            type="button"
            className="absolute right-4 top-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-sky-700 shadow-sm"
            aria-label="Guardar"
            onClick={(event) => event.stopPropagation()}
          >
            <Heart className="h-5 w-5" />
          </button>
          <span className="absolute bottom-4 right-4 z-10 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-zinc-700">
            {activeIndex + 1} / {total}
          </span>
          <button
            type="button"
            className="absolute left-4 top-1/2 z-10 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-white/90 text-zinc-700"
            onClick={(event) => {
              event.stopPropagation();
              goPrev();
            }}
            aria-label="Imagem anterior"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            className="absolute right-4 top-1/2 z-10 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-white/90 text-zinc-700"
            onClick={(event) => {
              event.stopPropagation();
              goNext();
            }}
            aria-label="Imagem seguinte"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
      <div className="flex flex-1 gap-2 overflow-x-auto pb-1">
        {sanitizedImages.map((image, index) => (
          <button
            key={`${image}-thumb-${index}`}
            type="button"
            className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border ${
              index === activeIndex ? "border-sky-600" : "border-zinc-200"
            }`}
            onClick={() => setActiveIndex(index)}
          >
            <Image src={image} alt={title} fill sizes="96px" className="object-cover" />
          </button>
        ))}
      </div>
      <div className="flex items-center justify-end">
        <button
          type="button"
          className="rounded-full border border-sky-100 bg-white px-3 py-1 text-xs font-medium text-sky-900"
          onClick={() => {
            setZoomedIndex(null);
            setIsGalleryOpen(true);
          }}
        >
          Ver todas as fotos
        </button>
      </div>

      {isOpen && mounted
        ? createPortal(
            <div
              className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 px-6 py-10"
              onClick={() => setIsOpen(false)}
            >
              <div
                className="relative z-10 w-full max-w-4xl"
                onClick={(event) => event.stopPropagation()}
              >
                <button
                  type="button"
                  className="absolute -right-2 -top-2 z-10 rounded-full bg-white px-3 py-2 text-xs font-semibold text-zinc-700 shadow-sm"
                  onClick={() => setIsOpen(false)}
                  aria-label="Fechar"
                >
                  Fechar
                </button>
                <div className="relative h-[65vh] w-full overflow-hidden rounded-3xl bg-zinc-900">
                  <Image
                    src={current}
                    alt={title}
                    fill
                    className="object-contain"
                  />
                </div>
                <div className="mt-4 flex items-center justify-between text-white">
                  <button
                    type="button"
                    className="rounded-full border border-white/40 px-4 py-2 text-sm"
                    onClick={goPrev}
                  >
                    Anterior
                  </button>
                  <span className="text-sm">
                    {activeIndex + 1} / {total}
                  </span>
                  <button
                    type="button"
                    className="rounded-full border border-white/40 px-4 py-2 text-sm"
                    onClick={goNext}
                  >
                    Seguinte
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
      {isGalleryOpen && mounted
        ? createPortal(
            <div
              className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 px-6 py-10"
              onClick={() => setIsGalleryOpen(false)}
            >
              <div
                className="surface-card animate-modal-in relative z-10 w-full max-w-5xl p-6"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Todas as fotos</h3>
                  <button
                    type="button"
                    className="rounded-full border border-sky-100 bg-white px-3 py-1 text-xs text-sky-900"
                    onClick={() => setIsGalleryOpen(false)}
                  >
                    Fechar
                  </button>
                </div>
                <p className="mt-2 text-xs text-zinc-500">
                  Toque na foto para dar zoom.
                </p>
                <div className="scroll-sleek mt-4 max-h-[65vh] overflow-y-auto">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {sanitizedImages.map((image, index) => (
                      <button
                        key={`${image}-grid-${index}`}
                        type="button"
                        className="relative h-40 overflow-hidden rounded-2xl border border-sky-100 bg-zinc-100"
                        onClick={() =>
                          setZoomedIndex((current) =>
                            current === index ? null : index
                          )
                        }
                      >
                        <Image
                          src={image}
                          alt={title}
                          fill
                          className={`object-cover transition duration-200 ${
                            zoomedIndex === index ? "scale-110" : "scale-100"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}


