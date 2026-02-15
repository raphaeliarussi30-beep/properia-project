"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type DashboardData = {
  kpis: Array<{ label: string; value: string; delta?: string }>;
  weeklyLeads: Array<{ label: string; value: number }>;
  topListings: Array<{ id: string; title: string; leads: number }>;
  tasks: Array<{ id: string; label: string; cta: string; href?: string }>;
  portfolio: {
    active: number;
    pending: number;
    leadScore: number;
    followUps: number;
    unanswered: number;
    visitsToday: number;
    visitsUpcoming: number;
    leadsTotal: number;
    leadsMonth: number;
    leadsPrevMonth: number;
    leadsCold: number;
  };
};

export default function AdvertiserDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showExportModal, setShowExportModal] = useState(false);
  const [reportPeriod, setReportPeriod] = useState<"week" | "month">("week");

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      try {
        const response = await fetch("/api/advertiser/dashboard");
        if (!response.ok) throw new Error("fetch failed");
        const payload = (await response.json()) as DashboardData;
        if (active) setData(payload);
      } catch {
        if (active) setData(null);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const weeklyLeads = data?.weeklyLeads ?? [];
  const maxWeekly = useMemo(
    () => Math.max(...weeklyLeads.map((item) => item.value), 1),
    [weeklyLeads]
  );

  return (
    <>
      <div className="content-heading">
        <div>
          Dashboard
          <small>Visão geral do funil de leads</small>
        </div>
      <div className="ml-auto d-flex align-items-center">
        <button
          type="button"
          className="btn btn-sm btn-primary"
          onClick={() => setShowExportModal(true)}
        >
          Exportar relatório
        </button>
      </div>
    </div>

    <div className="row">
      <div className="col-xl-3 col-md-6">
        <div className="card card-default">
          <div className="card-body">
            <div className="text-muted text-uppercase text-sm">
              Leads no mês
            </div>
            <div className="d-flex align-items-end justify-content-between mt-3">
              <div>
                <div className="h2 m-0">
                  {data?.portfolio.leadsMonth ?? "--"}
                </div>
                <small className="text-muted">
                  Mês anterior: {data?.portfolio.leadsPrevMonth ?? "--"}
                </small>
              </div>
              <span className="badge badge-info">
                {loading ? "A carregar" : "Total"}
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="col-xl-3 col-md-6">
        <div className="card card-default">
          <div className="card-body">
            <div className="text-muted text-uppercase text-sm">
              Visitas hoje
            </div>
            <div className="d-flex align-items-end justify-content-between mt-3">
              <div className="h2 m-0">{data?.portfolio.visitsToday ?? "--"}</div>
              <span className="badge badge-success">Agenda</span>
            </div>
          </div>
        </div>
      </div>
      <div className="col-xl-3 col-md-6">
        <div className="card card-default">
          <div className="card-body">
            <div className="text-muted text-uppercase text-sm">
              Leads sem resposta
            </div>
            <div className="d-flex align-items-end justify-content-between mt-3">
              <div className="h2 m-0">{data?.portfolio.unanswered ?? "--"}</div>
              <span className="badge badge-warning">Prioridade</span>
            </div>
          </div>
        </div>
      </div>
      <div className="col-xl-3 col-md-6">
        <div className="card card-default">
          <div className="card-body">
            <div className="text-muted text-uppercase text-sm">
              Score médio de leads
            </div>
            <div className="d-flex align-items-end justify-content-between mt-3">
              <div className="h2 m-0">
                {data?.portfolio.leadScore ?? "--"}%
              </div>
              <span className="badge badge-info">Qualidade</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div className="row">
      {(data?.kpis ?? []).map((kpi) => (
        <div key={kpi.label} className="col-xl-3 col-md-6">
          <div className="card card-default">
            <div className="card-body">
              <div className="text-muted text-uppercase text-sm">{kpi.label}</div>
              <div className="d-flex align-items-end justify-content-between mt-3">
                <div className="h2 m-0">{kpi.value}</div>
                {kpi.delta ? (
                  <div className="text-right">
                    <span className="badge badge-info">{kpi.delta}</span>
                    <div className="text-muted text-xs mt-1">
                      vs período anterior
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>

    <div className="row">
      <div className="col-xl-7">
        <div className="card card-default">
          <div className="card-header d-flex align-items-center justify-content-between">
            <h4 className="m-0">Leads na semana</h4>
            <span className="badge badge-info">
              {weeklyLeads.reduce((acc, item) => acc + item.value, 0)} leads
            </span>
          </div>
          <div className="card-body">
            <p className="text-muted">
              Volume diário de contatos recebidos.
            </p>
            {weeklyLeads.length ? (
              <div className="d-flex flex-column">
                {weeklyLeads.map((item) => (
                  <div key={item.label} className="d-flex align-items-center mb-3">
                    <div className="text-muted text-sm mr-3" style={{ width: 28 }}>
                      {item.label}
                    </div>
                    <div className="progress flex-grow-1 mr-3" style={{ height: 6 }}>
                      <div
                        className="progress-bar bg-info"
                        style={{ width: `${(item.value / maxWeekly) * 100}%` }}
                      />
                    </div>
                    <div className="text-muted text-sm">{item.value}</div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted mb-0">
                {loading ? "A carregar dados..." : "Sem leads esta semana."}
              </p>
            )}
          </div>
        </div>
      </div>
      <div className="col-xl-5">
        <div className="card card-default">
          <div className="card-header">
            <h4 className="m-0">Anúncios com melhor performance</h4>
          </div>
          <div className="card-body">
            <p className="text-muted">Comparativo por volume de leads.</p>
            <div className="table-responsive">
              <table className="table table-hover">
                <thead>
                  <tr>
                    <th>Anúncio</th>
                    <th className="text-right">Leads</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.topListings ?? []).map((item) => (
                    <tr key={item.id}>
                      <td>{item.title}</td>
                      <td className="text-right">{item.leads}</td>
                    </tr>
                  ))}
                  {!data?.topListings?.length ? (
                    <tr>
                      <td colSpan={2} className="text-muted">
                        {loading
                          ? "A carregar anúncios..."
                          : "Sem dados disponíveis."}
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div className="row">
      <div className="col-xl-6">
        <div className="card card-default">
          <div className="card-header d-flex align-items-center justify-content-between">
            <h4 className="m-0">Atividades prioritárias</h4>
            <Link href="/anunciante/tarefas" className="btn btn-sm btn-outline-primary">
              Ver todas
            </Link>
          </div>
          <div className="card-body">
            <p className="text-muted">Pendências sugeridas pelo assistente.</p>
            <div className="list-group">
              {(data?.tasks ?? []).map((task) => (
                <div
                  key={task.id}
                  className="list-group-item d-flex align-items-center justify-content-between"
                >
                  <span>{task.label}</span>
                  {task.href ? (
                    <Link href={task.href} className="btn btn-sm btn-outline-secondary">
                      {task.cta}
                    </Link>
                  ) : (
                    <button className="btn btn-sm btn-outline-secondary" type="button">
                      {task.cta}
                    </button>
                  )}
                </div>
              ))}
              {!data?.tasks?.length ? (
                <div className="list-group-item text-muted">
                  {loading ? "A carregar tarefas..." : "Sem pendências no momento."}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div className="col-xl-6">
        <div className="card card-default">
          <div className="card-header">
            <h4 className="m-0">Resumo do portfólio</h4>
          </div>
          <div className="card-body">
            <p className="text-muted">Status atual dos seus anúncios.</p>
            <div className="row">
              <div className="col-sm-6">
                <div className="mb-3">
                  <div className="text-muted text-sm">Anúncios ativos</div>
                  <div className="h4">{data?.portfolio.active ?? "--"}</div>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="mb-3">
                  <div className="text-muted text-sm">Aguardando aprovação</div>
                  <div className="h4">{data?.portfolio.pending ?? "--"}</div>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="mb-3">
                  <div className="text-muted text-sm">Leads sem resposta</div>
                  <div className="h4">{data?.portfolio.unanswered ?? "--"}</div>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="mb-3">
                  <div className="text-muted text-sm">Follow-ups pendentes</div>
                  <div className="h4">{data?.portfolio.followUps ?? "--"}</div>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="mb-3">
                  <div className="text-muted text-sm">Leads frios</div>
                  <div className="h4">{data?.portfolio.leadsCold ?? "--"}</div>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="mb-3">
                  <div className="text-muted text-sm">Visitas hoje</div>
                  <div className="h4">{data?.portfolio.visitsToday ?? "--"}</div>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="mb-3">
                  <div className="text-muted text-sm">Visitas próximos 7 dias</div>
                  <div className="h4">{data?.portfolio.visitsUpcoming ?? "--"}</div>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="mb-3">
                  <div className="text-muted text-sm">Score médio de leads</div>
                  <div className="h4">
                    {data?.portfolio.leadScore ?? "--"}%
                  </div>
                </div>
              </div>
            </div>
            <Link href="/anunciante/imoveis" className="btn btn-primary btn-block">
              Ver meus anúncios
            </Link>
          </div>
        </div>
      </div>
    </div>

    {showExportModal ? (
      <div className="modal d-block" role="dialog">
        <div className="modal-dialog modal-dialog-centered" role="document">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Exportar relatório</h5>
              <button
                type="button"
                className="close"
                onClick={() => setShowExportModal(false)}
                aria-label="Fechar exportação"
              >
                <span aria-hidden="true">&times;</span>
              </button>
            </div>
            <div className="modal-body">
              <p className="text-muted">Escolha o formato do arquivo.</p>
              <div className="btn-group btn-group-toggle d-flex mb-3">
                <button
                  type="button"
                  onClick={() => setReportPeriod("week")}
                  className={`btn ${reportPeriod === "week" ? "btn-info" : "btn-outline-info"}`}
                >
                  Semana
                </button>
                <button
                  type="button"
                  onClick={() => setReportPeriod("month")}
                  className={`btn ${reportPeriod === "month" ? "btn-info" : "btn-outline-info"}`}
                >
                  Mês
                </button>
              </div>
              <div className="d-flex flex-column gap-2">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    window.open(
                      `/api/advertiser/report?format=pdf&period=${reportPeriod}`,
                      "_blank"
                    );
                    setShowExportModal(false);
                  }}
                >
                  PDF
                </button>
                <button
                  type="button"
                  className="btn btn-outline-primary"
                  onClick={() => {
                    window.open(
                      `/api/advertiser/report?format=doc&period=${reportPeriod}`,
                      "_blank"
                    );
                    setShowExportModal(false);
                  }}
                >
                  DOC
                </button>
              </div>
            </div>
          </div>
        </div>
        <button
          type="button"
          className="modal-backdrop show"
          onClick={() => setShowExportModal(false)}
          aria-label="Fechar exportação"
        />
      </div>
    ) : null}
    </>
  );
}
