"use client";
import { Logo } from "@/components/branding/Logo";
import { UserStatus } from "@/components/auth/UserStatus";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";

export function ListingsHeader() {
  return (
    <header className="sticky top-0 z-50 hidden border-b border-white/40 bg-white/70 backdrop-blur md:block">
      <div className="mx-auto flex w-full max-w-none items-center justify-between px-4 py-3 sm:px-6 sm:py-4 lg:px-8">
        <Logo />
        <div className="flex items-center gap-3">
          <nav className="hidden items-center gap-6 text-sm font-medium text-zinc-600 md:flex" />
          <LanguageSwitcher />
          <UserStatus />
        </div>
      </div>
    </header>
  );
}
