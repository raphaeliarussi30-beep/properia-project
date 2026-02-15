"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ListingThumbCarousel } from "@/components/listings/ListingThumbCarousel";

type TaskItem = {
  id: string;
  title: string;
  images: string[];
  pendingLeads: number;
  followUps: number;
  pendingVisits: number;
  suggestions: string[];
};

type TasksPayload = {
  totals: {
    pendingLeads: number;
    followUps: number;
    pendingVisits: number;
    period: number;
  };
  tasks: TaskItem[];
};

type PendingLeadConversation = {
  id: string;
  client: { id: string; name: string | null; email?: string | null };
  lastClientMessageAt: string | null;
  lastMessage: string | null;
};

type PendingVisit = {
  id: string;
  client: { id: string; name: string | null; email?: string | null };
  scheduledAt: string;
};

const formatDateTime = (value: string | null | undefined) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("pt-PT", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function AdvertiserTasksPage() {
  const router = useRouter();
  const [data, setData] = useState<TasksPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const searchParams = useSearchParams();
  const [period, setPeriod] = useState(30);
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [visitModalOpen, setVisitModalOpen] = useState(false);
  const [leadListing, setLeadListing] = useState<TaskItem | null>(null);
  const [visitListing, setVisitListing] = useState<TaskItem | null>(null);
  const [leadConversations, setLeadConversations] = useState<
    PendingLeadConversation[]
  >([]);
  const [pendingVisits, setPendingVisits] = useState<PendingVisit[]>([]);
  const [leadLoading, setLeadLoading] = useState(false);
  const [visitLoading, setVisitLoading] = useState(false);
  const [confirmingVisitId, setConfirmingVisitId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  const periodOptions = useMemo(() => [7, 30, 90], []);

  useEffect(() => {
    const periodParam = Number(searchParams.get("period") ?? "");
    if (periodParam && Number.isFinite(periodParam)) {
      setPeriod(periodParam);
    }
  }, [searchParams]);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/advertiser/tasks?period=${period}`);
      if (!response.ok) throw new Error("fetch failed");
      const payload = (await response.json()) as TasksPayload;
      setData(payload);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    let active = true;
    if (!active) return;
    loadTasks();
    return () => {
      active = false;
    };
  }, [loadTasks]);

  const tasks = data?.tasks ?? [];
  const totals = data?.totals ?? {
    pendingLeads: 0,
    followUps: 0,
    pendingVisits: 0,
    period,
  };
  const totalTasks = tasks.length;
  const topLeadTask = useMemo(
    () => tasks.find((task) => task.pendingLeads > 0) ?? null,
    [tasks]
  );
  const topVisitTask = useMemo(
    () => tasks.find((task) => task.pendingVisits > 0) ?? null,
    [tasks]
  );

  const updatePeriod = (nextPeriod: number) => {
    setPeriod(nextPeriod);
    const params = new URLSearchParams(searchParams.toString());
    params.set("period", String(nextPeriod));
    router.push(`/anunciante/tarefas?${params.toString()}`);
  };

  const openLeadModal = async (task: TaskItem) => {
    setLeadListing(task);
    setLeadModalOpen(true);
    setLeadLoading(true);
    try {
      const response = await fetch(
        `/api/advertiser/tasks/leads?listingId=${task.id}&period=${period}`
      );
      if (!response.ok) throw new Error("fetch failed");
      const payload = (await response.json()) as {
        conversations?: PendingLeadConversation[];
      };
      setLeadConversations(payload.conversations ?? []);
    } catch {
      setLeadConversations([]);
    } finally {
      setLeadLoading(false);
    }
  };

  const openVisitModal = async (task: TaskItem) => {
    setVisitListing(task);
    setVisitModalOpen(true);
    setVisitLoading(true);
    try {
      const response = await fetch(
        `/api/advertiser/tasks/visits?listingId=${task.id}&period=${period}`
      );
      if (!response.ok) throw new Error("fetch failed");
      const payload = (await response.json()) as { visits?: PendingVisit[] };
      setPendingVisits(payload.visits ?? []);
    } catch {
      setPendingVisits([]);
    } finally {
      setVisitLoading(false);
    }
  };

  const handleLeadReview = () => {
    setLeadModalOpen(false);
    setToast({
      type: "success",
      message: "Pendencias de leads revisadas. Abra o chat para responder.",
    });
    setTimeout(() => setToast(null), 3000);
    router.refresh();
  };

  const handleConfirmVisit = async (visitId: string) => {
    setConfirmingVisitId(visitId);
    try {
      const response = await fetch(`/api/advertiser/visits/${visitId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CONFIRMED" }),
      });
      if (!response.ok) throw new Error("confirm failed");
      setPendingVisits((prev) => prev.filter((item) => item.id !== visitId));
      await loadTasks();
      setToast({
        type: "success",
        message: "Visita confirmada com sucesso.",
      });
      setTimeout(() => setToast(null), 3000);
      setVisitModalOpen(false);
      router.refresh();
    } catch {
      setToast({
        type: "error",
        message: "Nao foi possivel confirmar a visita. Tente novamente.",
      });
      setTimeout(() => setToast(null), 3000);
    } finally {
      setConfirmingVisitId(null);
    }
  };

  return (
    <div className="content-wrapper">
      <div className="content-heading d-flex align-items-center justify-content-between">
        <div>
          Tarefas
          <small>Prioridades e pendências do período</small>
        </div>
        <ol className="breadcrumb mb-0">
          <li className="breadcrumb-item">
            <Link href="/anunciante/hello">Início</Link>
          </li>
          <li className="breadcrumb-item">Admin</li>
          <li className="breadcrumb-item active">Tarefas</li>
        </ol>
      </div>

      <div className="container-fluid" style={{ maxWidth: 1400 }}>
        <div className="d-flex justify-content-end mb-3">
          <div className="btn-group btn-group-sm">
            {periodOptions.map((option) => (
              <button
                key={option}
                type="button"
                className={`btn ${
                  period === option ? "btn-primary" : "btn-outline-primary"
                }`}
                onClick={() => updatePeriod(option)}
              >
                {option}d
              </button>
            ))}
          </div>
        </div>

        <div className="row">
          <div className="col-xl-4 col-md-6">
            <div className="card flex-row align-items-center align-items-stretch border-0">
              <div className="col-4 d-flex align-items-center bg-primary-dark justify-content-center rounded-left">
                <em className="icon-envelope fa-3x" />
              </div>
              <div className="col-8 py-3 bg-primary rounded-right text-white">
                <div className="h2 mt-0">{totals.pendingLeads}</div>
                <div className="text-uppercase text-sm">Leads pendentes</div>
                <small className="text-white-50">
                  {loading ? "A carregar..." : "Responda para aumentar conversão."}
                </small>
              </div>
            </div>
          </div>
          <div className="col-xl-4 col-md-6">
            <div className="card flex-row align-items-center align-items-stretch border-0">
              <div className="col-4 d-flex align-items-center bg-warning-dark justify-content-center rounded-left">
                <em className="icon-refresh fa-3x" />
              </div>
              <div className="col-8 py-3 bg-warning rounded-right text-white">
                <div className="h2 mt-0">{totals.followUps}</div>
                <div className="text-uppercase text-sm">Follow-ups</div>
                <small className="text-white-50">
                  {loading ? "A carregar..." : "Contato rápido melhora o score."}
                </small>
              </div>
            </div>
          </div>
          <div className="col-xl-4 col-md-12">
            <div className="card flex-row align-items-center align-items-stretch border-0">
              <div className="col-4 d-flex align-items-center bg-success-dark justify-content-center rounded-left">
                <em className="icon-calendar fa-3x" />
              </div>
              <div className="col-8 py-3 bg-success rounded-right text-white">
                <div className="h2 mt-0">{totals.pendingVisits}</div>
                <div className="text-uppercase text-sm">Visitas a confirmar</div>
                <small className="text-white-50">
                  {loading ? "A carregar..." : "Confirme agendas pendentes."}
                </small>
              </div>
            </div>
          </div>
        </div>

        <div className="row">
        <div className="col-xl-12">
          <div className="card card-default">
            <div className="card-header d-flex align-items-center justify-content-between">
              <h4 className="m-0">Pendências por anúncio</h4>
              <span className="text-muted text-sm">
                {loading
                  ? "A organizar lista..."
                  : `${totalTasks} anúncio(s) • últimos ${totals.period} dias`}
              </span>
            </div>
            <div className="card-body">
              <div className="d-flex flex-wrap gap-2 mb-3">
                <span className="badge badge-info">
                  {totals.pendingLeads} leads
                </span>
                <span className="badge badge-warning">
                  {totals.followUps} follow-ups
                </span>
                <span className="badge badge-success">
                  {totals.pendingVisits} visitas
                </span>
              </div>
              {tasks.length ? (
                <div className="table-responsive">
                  <table className="table table-hover">
                    <thead>
                      <tr>
                        <th>Anúncio</th>
                        <th>Leads</th>
                        <th>Follow-ups</th>
                        <th>Visitas</th>
                        <th>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tasks.map((task) => (
                        <tr key={task.id}>
                          <td>
                            <div className="d-flex align-items-center">
                              <div className="mr-3" style={{ width: 72 }}>
                                {task.images.length ? (
                                  <div className="overflow-hidden rounded">
                                    <ListingThumbCarousel
                                      images={task.images}
                                      title={task.title}
                                      variant="list"
                                      flat
                                      className="h-12"
                                      showArrowsOnHover
                                    />
                                  </div>
                                ) : (
                                  <div className="bg-light text-muted text-center py-2 rounded">
                                    Sem imagem
                                  </div>
                                )}
                              </div>
                              <div>
                                <div className="font-weight-bold">
                                  {task.title}
                                </div>
                                <small className="text-muted">ID {task.id}</small>
                              </div>
                            </div>
                          </td>
                          <td>{task.pendingLeads}</td>
                          <td>{task.followUps}</td>
                          <td>{task.pendingVisits}</td>
                          <td>
                            <div className="btn-group btn-group-sm">
                              <button
                                type="button"
                                className="btn btn-outline-warning"
                                disabled={!task.pendingLeads}
                                onClick={() => openLeadModal(task)}
                              >
                                Leads
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-success"
                                disabled={!task.pendingVisits}
                                onClick={() => openVisitModal(task)}
                              >
                                Visitas
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-muted">
                  {loading ? "A carregar tarefas..." : "Sem tarefas pendentes."}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      </div>

      {leadModalOpen ? (
        <div className="modal d-block" role="dialog">
          <div className="modal-dialog modal-lg modal-dialog-centered" role="document">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Leads pendentes</h5>
                <button
                  type="button"
                  className="close"
                  onClick={() => setLeadModalOpen(false)}
                >
                  <span aria-hidden="true">&times;</span>
                </button>
              </div>
              <div className="modal-body">
                {leadLoading ? (
                  <p className="text-muted">A carregar conversas...</p>
                ) : leadConversations.length ? (
                  <div className="list-group">
                    {leadConversations.map((conversation) => (
                      <div key={conversation.id} className="list-group-item">
                        <div className="d-flex justify-content-between">
                          <div>
                            <div className="font-weight-bold">
                              {conversation.client.name ?? "Cliente"}
                            </div>
                            <div className="text-muted text-sm">
                              {conversation.client.email ?? "Sem email"} • Última
                              mensagem{" "}
                              {formatDateTime(conversation.lastClientMessageAt)}
                            </div>
                            {conversation.lastMessage ? (
                              <div className="text-muted text-sm mt-2">
                                {conversation.lastMessage}
                              </div>
                            ) : null}
                          </div>
                          <Link
                            href={`/leads?conversationId=${conversation.id}`}
                            className="btn btn-sm btn-outline-warning"
                          >
                            Abrir chat
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted">Sem conversas pendentes.</p>
                )}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setLeadModalOpen(false)}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleLeadReview}
                >
                  Confirmar revisão
                </button>
              </div>
            </div>
          </div>
          <button
            type="button"
            className="modal-backdrop show"
            onClick={() => setLeadModalOpen(false)}
          />
        </div>
      ) : null}

      {visitModalOpen ? (
        <div className="modal d-block" role="dialog">
          <div className="modal-dialog modal-lg modal-dialog-centered" role="document">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Confirmar visitas</h5>
                <button
                  type="button"
                  className="close"
                  onClick={() => setVisitModalOpen(false)}
                >
                  <span aria-hidden="true">&times;</span>
                </button>
              </div>
              <div className="modal-body">
                {visitLoading ? (
                  <p className="text-muted">A carregar visitas...</p>
                ) : pendingVisits.length ? (
                  <div className="list-group">
                    {pendingVisits.map((visit) => (
                      <div key={visit.id} className="list-group-item">
                        <div className="d-flex justify-content-between align-items-center">
                          <div>
                            <div className="font-weight-bold">
                              {visit.client.name ?? "Cliente"}
                            </div>
                            <div className="text-muted text-sm">
                              {visit.client.email ?? "Sem email"} •{" "}
                              {formatDateTime(visit.scheduledAt)}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn btn-sm btn-success"
                            onClick={() => handleConfirmVisit(visit.id)}
                            disabled={confirmingVisitId === visit.id}
                          >
                            {confirmingVisitId === visit.id
                              ? "Confirmando..."
                              : "Confirmar visita"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted">Sem visitas pendentes.</p>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="modal-backdrop show"
            onClick={() => setVisitModalOpen(false)}
          />
        </div>
      ) : null}

      {toast ? (
        <div
          className={`toast show position-fixed`}
          style={{ right: 24, top: 24, zIndex: 1050 }}
        >
          <div className="toast-body">
            {toast.message}
          </div>
        </div>
      ) : null}
    </div>
  );
}
