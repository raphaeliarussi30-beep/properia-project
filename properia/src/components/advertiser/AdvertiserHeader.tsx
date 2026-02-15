"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";

import { Logo } from "@/components/branding/Logo";
import { UserStatus } from "@/components/auth/UserStatus";

const navItems = [
  { href: "/anunciante/dashboard", label: "Dashboard" },
  { href: "/anunciante/equipe", label: "Equipe" },
  { href: "/anunciante/insights", label: "Insights" },
  { href: "/anunciante/calendario", label: "Calendario" },
  { href: "/anunciante/financeiro", label: "Financeiro" },
  { href: "/leads", label: "Leads" },
];

const imoveisItems = [
  { href: "/anunciante/imoveis", label: "Meus imoveis" },
  { href: "/anunciante/imoveis/novo", label: "Novo anuncio" },
];

function isActiveLink(pathname: string, href: string) {
  if (pathname === href) return true;
  if (href === "/leads") return false;
  return pathname.startsWith(`${href}/`);
}

function isImoveisActive(pathname: string) {
  return (
    pathname === "/anunciante/imoveis" ||
    pathname.startsWith("/anunciante/imoveis/")
  );
}

export function AdvertiserHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-20 border-b border-white/40 bg-white/70 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3 sm:px-6 sm:py-4">
        <Logo />
        <div className="flex items-center gap-6">
          <nav className="hidden items-center gap-6 text-sm font-medium text-zinc-600 md:flex">
            <div className="relative group">
              <button
                type="button"
                className={
                  isImoveisActive(pathname)
                    ? "text-zinc-900"
                    : "hover:text-zinc-900"
                }
              >
                Imoveis
              </button>
              <div className="absolute left-0 top-full z-20 hidden w-48 pt-2 group-hover:block group-focus-within:block">
                <div className="rounded-2xl border border-sky-100 bg-white p-2 shadow-lg">
                  {imoveisItems.map((item) => (
                    <Link
                      key={item.href}
                      className={
                        isActiveLink(pathname, item.href)
                          ? "block rounded-xl bg-sky-50 px-3 py-2 text-sm text-sky-900"
                          : "block rounded-xl px-3 py-2 text-sm text-zinc-600 hover:bg-sky-50 hover:text-sky-900"
                      }
                      href={item.href}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
            {navItems.map((item) => (
              <Link
                key={item.href}
                className={
                  isActiveLink(pathname, item.href)
                    ? "text-zinc-900"
                    : "hover:text-zinc-900"
                }
                href={item.href}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/leads"
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-sky-100 bg-white text-sky-700 shadow-sm transition hover:border-sky-200"
              aria-label="Notificacoes"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-sky-500" />
            </Link>
            <UserStatus />
          </div>
        </div>
      </div>
    </header>
  );
}
