import Link from "next/link";

type LogoProps = {
  variant?: "light" | "dark";
  compact?: boolean;
};

export function Logo({ variant = "dark", compact = false }: LogoProps) {
  return (
    <Link href="/" aria-label="Properia" className="flex items-center">
      <img
        src="/properia.svg"
        alt="Properia"
        className={`${compact ? "h-10" : "h-12"} w-auto scale-[2.5] origin-left`}
      />
    </Link>
  );
}