type AdSlotProps = {
  label?: string;
  size?: "inline" | "wide" | "banner";
};

const sizeClasses: Record<NonNullable<AdSlotProps["size"]>, string> = {
  inline: "h-20 md:h-24",
  wide: "h-24 md:h-28",
  banner: "h-16 md:h-20",
};

export function AdSlot({ label = "Publicidade", size = "inline" }: AdSlotProps) {
  return (
    <div className={`surface-card flex items-center justify-between px-4 ${sizeClasses[size]}`}>
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-sky-700">
          {label}
        </p>
        <p className="text-sm text-zinc-600">Espaco para anuncio discreto</p>
      </div>
      <div className="hidden rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800 sm:block">
        320x100 / 728x90
      </div>
    </div>
  );
}
