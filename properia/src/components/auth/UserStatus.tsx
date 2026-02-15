"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronDown, LogOut, User } from "lucide-react";

import { Button } from "@/components/ui/button";

function getInitials(name: string) {
  const parts = name.trim().split(" ");
  if (!parts.length) return "?";
  const first = parts[0]?.[0] ?? "";
  const second = parts[1]?.[0] ?? "";
  return `${first}${second}`.toUpperCase() || "?";
}

export function UserStatus() {
  const { data: session, status } = useSession();
  const user = session?.user;
  const displayName = user?.name ?? user?.email ?? "Conta";
  const initials = getInitials(displayName);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const loadAvatar = async () => {
      try {
        const response = await fetch("/api/profile");
        if (!response.ok) return;
        const data = (await response.json()) as { user?: { image?: string | null } };
        if (active) setAvatarUrl(data.user?.image ?? null);
      } catch {
        // ignore
      }
    };
    loadAvatar();
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    if (!menuOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    window.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  const resolvedAvatar = avatarUrl || user?.image;

  if (status === "loading") {
    return (
      <div className="h-9 w-24 animate-pulse rounded-full bg-sky-100/70" />
    );
  }

  if (!user) {
    return (
      <Button variant="outline" asChild>
        <a href="/login">Entrar</a>
      </Button>
    );
  }

  const profileHref =
    user?.role === "ADVERTISER" ? "/anunciante/perfil" : "/perfil";
  const isClient = user?.role !== "ADVERTISER";

  return (
    <div ref={menuRef} className="relative flex items-center">
      <button
        type="button"
        onClick={() => setMenuOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        className="flex items-center gap-3 rounded-full border border-sky-100 bg-white px-3 py-1.5 text-sm text-zinc-700 hover:border-sky-300"
      >
        <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-sky-500 text-xs font-semibold text-white">
          {resolvedAvatar ? (
            <img
              src={resolvedAvatar}
              alt={displayName}
              className="h-full w-full object-cover"
            />
          ) : (
            initials
          )}
        </span>
        <span className="hidden text-sm font-medium text-zinc-700 md:block">
          {displayName}
        </span>
        <ChevronDown
          className={`hidden h-4 w-4 text-zinc-500 transition md:block ${
            menuOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {menuOpen ? (
        <div className="absolute right-0 top-full z-[60] mt-2 w-52 rounded-2xl border border-sky-100 bg-white p-1.5 shadow-lg">
          <Link
            href={profileHref}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-zinc-700 hover:bg-sky-50"
            onClick={() => setMenuOpen(false)}
          >
            <User className="h-4 w-4 text-zinc-500" />
            Perfil
          </Link>
          {isClient ? (
            <Link
              href="/minhas-visitas"
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-zinc-700 hover:bg-sky-50"
              onClick={() => setMenuOpen(false)}
            >
              <CalendarDays className="h-4 w-4 text-zinc-500" />
              Minhas visitas
            </Link>
          ) : null}
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-zinc-700 hover:bg-sky-50"
            onClick={() => signOut({ callbackUrl: "/login" })}
          >
            <LogOut className="h-4 w-4 text-zinc-500" />
            Logout
          </button>
        </div>
      ) : null}
    </div>
  );
}
