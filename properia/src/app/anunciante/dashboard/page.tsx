"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Script from "next/script";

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
  const projectsChartRef = useRef<HTMLDivElement | null>(null);
  const [projectsRange, setProjectsRange] = useState("Monthly");
  const [flotScriptsLoaded, setFlotScriptsLoaded] = useState(0);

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

  useEffect(() => {
    const plotChart = () => {
      if (!projectsChartRef.current) return;
      if (flotScriptsLoaded < 4) return;
      const $ = (window as typeof window & { jQuery?: typeof window.jQuery }).jQuery;
      if (!$ || !$.plot) return;
      const safeWeeklyLeads =
        weeklyLeads.length > 0
          ? weeklyLeads
          : [
              { label: "Seg", value: 0 },
              { label: "Ter", value: 0 },
              { label: "Qua", value: 0 },
              { label: "Qui", value: 0 },
              { label: "Sex", value: 0 },
              { label: "Sab", value: 0 },
              { label: "Dom", value: 0 },
            ];
      const seriesNew = safeWeeklyLeads.map((item) => [
        item.label,
        Math.round(item.value * 0.6),
      ]);
      const seriesFollowup = safeWeeklyLeads.map((item) => [
        item.label,
        Math.max(item.value - Math.round(item.value * 0.6), 0),
      ]);
      const barStackedData = [
        {
          label: "Novos Leads",
          color: "#7266ba",
          data: seriesNew,
        },
        {
          label: "Follow-up",
          color: "#9289ca",
          data: seriesFollowup,
        },
      ];
      const barStackedOptions = {
        series: {
          stack: true,
          bars: {
            align: "center",
            lineWidth: 0,
            show: true,
            barWidth: 0.6,
            fill: 0.9,
          },
        },
        grid: {
          borderColor: "#eee",
          borderWidth: 1,
          hoverable: true,
          backgroundColor: "#fcfcfc",
        },
        tooltip: true,
        tooltipOpts: {
          content: (_label: string, x: string, y: string) => `${x} : ${y}`,
        },
        xaxis: {
          tickColor: "#fcfcfc",
          mode: "categories",
        },
        yaxis: {
          tickColor: "#eee",
        },
        shadowSize: 0,
      };
      $.plot($(projectsChartRef.current), barStackedData, barStackedOptions);
    };

    const timer = window.setTimeout(plotChart, 0);
    return () => window.clearTimeout(timer);
  }, [projectsRange, flotScriptsLoaded, weeklyLeads]);

  return (
    <div className="content-wrapper">
      <Script
        src="/admin/vendor/flot/jquery.flot.js"
        strategy="afterInteractive"
        onLoad={() => setFlotScriptsLoaded(1)}
      />
      {flotScriptsLoaded >= 1 ? (
        <Script
          src="/admin/vendor/flot/jquery.flot.resize.js"
          strategy="afterInteractive"
          onLoad={() => setFlotScriptsLoaded(2)}
        />
      ) : null}
      {flotScriptsLoaded >= 2 ? (
        <Script
          src="/admin/vendor/flot/jquery.flot.categories.js"
          strategy="afterInteractive"
          onLoad={() => setFlotScriptsLoaded(3)}
        />
      ) : null}
      {flotScriptsLoaded >= 3 ? (
        <Script
          src="/admin/vendor/jquery.flot.tooltip/js/jquery.flot.tooltip.js"
          strategy="afterInteractive"
          onLoad={() => setFlotScriptsLoaded(4)}
        />
      ) : null}
      <div className="content-heading d-flex align-items-center justify-content-between">
        <div>
          Dashboard
          <small>Visão geral do funil de leads</small>
        </div>
        <ol className="breadcrumb mb-0">
          <li className="breadcrumb-item">
            <Link href="/anunciante/hello">Início</Link>
          </li>
          <li className="breadcrumb-item">Admin</li>
          <li className="breadcrumb-item active">Dashboard</li>
        </ol>
      </div>

      <div className="container-fluid" style={{ maxWidth: 1400 }}>
        <div className="d-flex justify-content-end mb-3">
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => setShowExportModal(true)}
          >
            Exportar relatório
          </button>
        </div>

        <div className="row">
          <div className="col-xl-3 col-md-6">
            <div className="card flex-row align-items-center align-items-stretch border-0">
              <div className="col-4 d-flex align-items-center bg-primary-dark justify-content-center rounded-left">
                <em className="icon-bubbles fa-3x" />
              </div>
              <div className="col-8 py-3 bg-primary rounded-right text-white">
                <div className="h2 mt-0">{data?.portfolio.leadsMonth ?? "--"}</div>
                <div className="text-uppercase text-sm">Leads no mês</div>
                <small className="text-white-50">
                  Mês anterior: {data?.portfolio.leadsPrevMonth ?? "--"}
                </small>
              </div>
            </div>
          </div>
          <div className="col-xl-3 col-md-6">
            <div className="card flex-row align-items-center align-items-stretch border-0">
              <div className="col-4 d-flex align-items-center bg-green-dark justify-content-center rounded-left">
                <em className="icon-calendar fa-3x" />
              </div>
              <div className="col-8 py-3 bg-green rounded-right text-white">
                <div className="h2 mt-0">{data?.portfolio.visitsToday ?? "--"}</div>
                <div className="text-uppercase text-sm">Visitas hoje</div>
                <small className="text-white-50">Agenda ativa</small>
              </div>
            </div>
          </div>
          <div className="col-xl-3 col-md-6">
            <div className="card flex-row align-items-center align-items-stretch border-0">
              <div className="col-4 d-flex align-items-center bg-warning-dark justify-content-center rounded-left">
                <em className="icon-envelope fa-3x" />
              </div>
              <div className="col-8 py-3 bg-warning rounded-right text-white">
                <div className="h2 mt-0">{data?.portfolio.unanswered ?? "--"}</div>
                <div className="text-uppercase text-sm">Sem resposta</div>
                <small className="text-white-50">Prioridade</small>
              </div>
            </div>
          </div>
          <div className="col-xl-3 col-md-6">
            <div className="card flex-row align-items-center align-items-stretch border-0">
              <div className="col-4 d-flex align-items-center bg-purple-dark justify-content-center rounded-left">
                <em className="icon-graph fa-3x" />
              </div>
              <div className="col-8 py-3 bg-purple rounded-right text-white">
                <div className="h2 mt-0">{data?.portfolio.leadScore ?? "--"}%</div>
                <div className="text-uppercase text-sm">Score médio</div>
                <small className="text-white-50">Qualidade do funil</small>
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
            <div className="card card-default" id="cardChartProjects">
              <div className="card-header d-flex align-items-center justify-content-between">
                <div className="card-title m-0">Projects Hours</div>
                <div className="btn-group btn-group-sm">
                  {["Daily", "Monthly", "Yearly"].map((label) => (
                    <button
                      key={label}
                      type="button"
                      className={`btn ${
                        projectsRange === label ? "btn-primary" : "btn-outline-primary"
                      }`}
                      onClick={() => setProjectsRange(label)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="card-body">
                <div ref={projectsChartRef} style={{ height: 250 }} />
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
          <div className="col-xl-7">
            <div className="card card-default">
              <div className="card-header d-flex align-items-center justify-content-between">
                <h4 className="m-0">Leads na semana</h4>
                <span className="badge badge-info">
                  {weeklyLeads.reduce((acc, item) => acc + item.value, 0)} leads
                </span>
              </div>
              <div className="card-body">
                <p className="text-muted">Volume diário de contatos recebidos.</p>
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
      </div>
    </div>
  );
}
