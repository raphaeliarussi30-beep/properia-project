"use client";

import { usePathname } from "next/navigation";

export function Footer() {
  const pathname = usePathname() ?? "";
  if (
    pathname.startsWith("/anunciante") ||
    pathname.startsWith("/leads") ||
    pathname.startsWith("/imoveis")
  ) {
    return null;
  }

  return (
    <footer className="border-t border-sky-900/40 bg-zinc-900 text-zinc-100">
      <div className="mx-auto w-full max-w-7xl px-6 py-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="flex flex-col gap-4">
            <div className="text-xl font-semibold text-white">ProperIA</div>
            <p className="text-sm text-zinc-300">
              Plataforma imobiliaria com IA para encontrar, anunciar e gerir
              imoveis em Portugal com confianca.
            </p>
            <div className="text-sm text-zinc-300">
              <p>Rua das Flores, 123</p>
              <p>1200-299 Lisboa, Portugal</p>
              <p>+351 210 000 000</p>
              <p>contacto@properia.pt</p>
            </div>
          </div>
          <div className="flex flex-col gap-3 text-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400">
              Plataforma
            </p>
            <a className="text-zinc-300 hover:text-white" href="#">
              Buscar imoveis
            </a>
            <a className="text-zinc-300 hover:text-white" href="#">
              Anunciar imovel
            </a>
            <a className="text-zinc-300 hover:text-white" href="#">
              Agendar visitas
            </a>
            <a className="text-zinc-300 hover:text-white" href="#">
              Insights do anunciante
            </a>
          </div>
          <div className="flex flex-col gap-3 text-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400">
              Suporte
            </p>
            <a className="text-zinc-300 hover:text-white" href="#">
              Centro de ajuda
            </a>
            <a className="text-zinc-300 hover:text-white" href="#">
              Politica de privacidade
            </a>
            <a className="text-zinc-300 hover:text-white" href="#">
              Termos de uso
            </a>
            <a className="text-zinc-300 hover:text-white" href="#">
              Contacto comercial
            </a>
          </div>
          <div className="flex flex-col gap-3 text-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400">
              Confianca
            </p>
            <div className="flex flex-col gap-2 text-zinc-300">
              <span>Licenca AMI (placeholder)</span>
              <span>Conformidade RGPD</span>
              <span>Pagamentos seguros</span>
              <span>Resposta em ate 24h</span>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <a className="text-zinc-300 hover:text-white" href="#">
                LinkedIn
              </a>
              <a className="text-zinc-300 hover:text-white" href="#">
                Instagram
              </a>
              <a className="text-zinc-300 hover:text-white" href="#">
                YouTube
              </a>
            </div>
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-3 border-t border-zinc-700/60 pt-6 text-xs text-zinc-400 md:flex-row md:items-center md:justify-between">
          <span>© 2026 ProperIA. Todos os direitos reservados.</span>
          <span>Horario: Seg-"Sex, 9h-"19h</span>
        </div>
      </div>
    </footer>
  );
}
