"use client";

import Link from "next/link";
import {
  BarChart3,
  CalendarDays,
  Home,
  LayoutDashboard,
  MessageCircle,
  PlusCircle,
  Wallet,
  Users,
} from "lucide-react";
import { AdminBreadcrumb } from "@/components/advertiser/AdminBreadcrumb";
import { Button } from "@/components/ui/button";

const quickLinks = [
  {
    label: "Leads (chat)",
    description: "Responda conversas e oportunidades.",
    href: "/leads",
    icon: MessageCircle,
  },
  {
    label: "Financeiro",
    description: "Controle pagamentos e repasses.",
    href: "/anunciante/financeiro",
    icon: Wallet,
  },
  {
    label: "Calendario",
    description: "Organize visitas e compromissos.",
    href: "/anunciante/calendario",
    icon: CalendarDays,
  },
  {
    label: "Meus imoveis",
    description: "Atualize anuncios ativos.",
    href: "/anunciante/imoveis",
    icon: Home,
  },
  {
    label: "Cadastrar imovel",
    description: "Publique um novo anuncio.",
    href: "/anunciante/imoveis/novo",
    icon: PlusCircle,
  },
  {
    label: "Insights",
    description: "Analise performance e respostas.",
    href: "/anunciante/insights",
    icon: BarChart3,
  },
  {
    label: "Equipe",
    description: "Gerencie acessos do time.",
    href: "/anunciante/equipe",
    icon: Users,
  },
  {
    label: "Dashboard",
    description: "Resumo geral do negocio.",
    href: "/anunciante/dashboard",
    icon: LayoutDashboard,
  },
];

export default function AdvertiserQuickAccessPage() {
  return (
    <div className="flex flex-col gap-6">
      <AdminBreadcrumb label="Acesso rápido" />
      <section className="surface-card animate-float-in p-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
              Acesso rápido
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-zinc-900">
              Rotas principais do anunciante
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              Navegue direto para as áreas mais importantes do seu painel.
            </p>
          </div>
          <Button variant="outline" className="rounded-full">
            Personalizar atalhos
          </Button>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {quickLinks.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex flex-col gap-3 rounded-3xl border border-sky-100 bg-white p-4 shadow-[0_16px_40px_-30px_rgba(15,23,42,0.35)] transition hover:-translate-y-1"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-base font-semibold text-zinc-900 group-hover:text-sky-700">
                  {item.label}
                </p>
                <p className="mt-1 text-sm text-zinc-500">
                  {item.description}
                </p>
              </div>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
