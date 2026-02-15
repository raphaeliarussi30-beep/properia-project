"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type ListingInsight = {
  id: string;
  title: string;
  views: number;
  visits: number;
  leads: number;
  ctr: string;
  conversion: string;
  suggestion: string;
};

type InsightsData = {
  listingPerformance: ListingInsight[];
  improvements: string[];
  responseRate: number;
  avgResponseMinutes: number;
};

export default function AdvertiserInsightsPage() {
  const [data, setData] = useState<InsightsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadInsights = async () => {
      try {
        const response = await fetch("/api/advertiser/insights");
        if (!response.ok) throw new Error("fetch failed");
        const payload = (await response.json()) as InsightsData;
        if (active) setData(payload);
      } catch {
        if (active) setData(null);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadInsights();
    return () => {
      active = false;
    };
  }, []);

  const listingsPerformance = data?.listingPerformance ?? [];
  const improvements = data?.improvements ?? [];
  const responseRate = data?.responseRate ?? 0;
  const avgResponseMinutes = data?.avgResponseMinutes ?? 0;
  const responseBadge =
    avgResponseMinutes > 0 && avgResponseMinutes <= 30
      ? "Bom tempo"
      : avgResponseMinutes > 0 && avgResponseMinutes <= 60
        ? "Ok"
        : avgResponseMinutes > 0
          ? "A melhorar"
          : "Sem dados";

  return (
    <div className="content-wrapper">
      <div className="content-heading">
        <div>
          Insights
          <small>Indicadores do portefólio</small>
        </div>
        <div className="ml-auto">
          <Link href="/anunciante/imoveis" className="btn btn-outline-secondary btn-sm">
            Ver anúncios
          </Link>
        </div>
      </div>

      <div className="row">
        <div className="col-md-4">
          <div className="card card-default">
            <div className="card-body">
              <p className="text-muted text-xs text-uppercase">Taxa de resposta</p>
              <div className="d-flex align-items-end justify-content-between">
                <span className="h3 mb-0">{responseRate}%</span>
                <span className="badge badge-info">
                  {loading ? "A carregar" : "Últimos 30 dias"}
                </span>
              </div>
              <p className="text-muted text-sm mt-2">
                Baseado nos últimos 30 dias.
              </p>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card card-default">
            <div className="card-body">
              <p className="text-muted text-xs text-uppercase">Tempo médio</p>
              <div className="d-flex align-items-end justify-content-between">
                <span className="h3 mb-0">{avgResponseMinutes} min</span>
                <span className="badge badge-success">
                  {loading ? "A carregar" : responseBadge}
                </span>
              </div>
              <p className="text-muted text-sm mt-2">
                Responder abaixo de 30 min aumenta conversão.
              </p>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card card-default">
            <div className="card-body">
              <p className="text-muted text-xs text-uppercase">Top anúncio</p>
              <p className="font-weight-bold mb-1">
                {listingsPerformance[0]?.title ??
                  (loading ? "A carregar" : "Sem dados")}
              </p>
              <p className="text-muted text-sm mb-0">
                {listingsPerformance[0]?.visits ?? 0} visitas ·{" "}
                {listingsPerformance[0]?.leads ?? 0} leads
              </p>
              <p className="text-muted text-sm mt-2">
                Foque em fotos e descrição para manter o ritmo.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="row">
        <div className="col-lg-8">
          <div className="card card-default">
            <div className="card-body">
              <div className="d-flex align-items-center justify-content-between">
                <h3 className="h5 mb-0">Ranking de desempenho</h3>
                <button className="btn btn-outline-secondary btn-sm" type="button">
                  Ver ranking completo
                </button>
              </div>
              <div className="mt-4">
                {listingsPerformance.length ? (
                  <div className="list-group">
                    {listingsPerformance.map((listing, index) => (
                      <div key={listing.id} className="list-group-item">
                        <div className="d-flex justify-content-between flex-wrap">
                          <div>
                            <span className="badge badge-info mr-2">
                              #{index + 1}
                            </span>
                            <Link
                              href={`/anunciante/imoveis/${listing.id}/editar`}
                              className="font-weight-bold text-dark"
                            >
                              {listing.title}
                            </Link>
                            <div className="text-muted text-sm">ID {listing.id}</div>
                          </div>
                          <div className="d-flex flex-wrap align-items-center">
                            <span className="badge badge-info mr-2">
                              {listing.visits} visitas
                            </span>
                            <span className="badge badge-warning mr-2">
                              {listing.leads} leads
                            </span>
                            <span className="badge badge-success">
                              Conversão {listing.conversion}
                            </span>
                          </div>
                        </div>
                        <div className="mt-2 text-muted text-sm">
                          Sugestão: {listing.suggestion}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted">
                    {loading ? "A carregar dados..." : "Sem dados suficientes ainda."}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="card card-default mb-4">
            <div className="card-body">
              <h5>Melhorias recomendadas</h5>
              <p className="text-muted text-sm">
                Ações rápidas para otimizar o portefólio.
              </p>
              <ul className="list-group">
                {improvements.length ? (
                  improvements.map((item) => (
                    <li key={item} className="list-group-item">
                      {item}
                    </li>
                  ))
                ) : (
                  <li className="list-group-item text-muted">
                    {loading ? "A carregar insights..." : "Sem recomendações no momento."}
                  </li>
                )}
              </ul>
            </div>
          </div>

          <div className="card card-default">
            <div className="card-body">
              <h5>Ações sugeridas</h5>
              <p className="text-muted text-sm">
                Use o assistente para acelerar os resultados.
              </p>
              <div className="btn-group-vertical w-100">
                <button className="btn btn-primary" type="button">
                  Otimizar anúncios
                </button>
                <button className="btn btn-outline-secondary" type="button">
                  Atualizar fotos em lote
                </button>
                <button className="btn btn-outline-secondary" type="button">
                  Ajustar preços sugeridos
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
