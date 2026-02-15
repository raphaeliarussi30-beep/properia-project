"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  MessageCircle,
  Pencil,
  CheckCircle2,
  AlertTriangle,
  CalendarDays,
  CalendarClock,
} from "lucide-react";

type FollowupItem = {
  id: string;
  status: string;
  nextFollowUpAt: string;
  listing: { id: string; title: string };
  client: { id: string; name: string | null; email: string | null };
};

type FollowupPayload = {
  followups: FollowupItem[];
};

const statusTone = (status: string) => {
  switch (status) {
    case "NEW":
      return "badge-info";
    case "ACTIVE":
      return "badge-success";
    case "COLD":
      return "badge-secondary";
    case "WON":
      return "badge-primary";
    case "LOST":
      return "badge-danger";
    default:
      return "badge-light";
  }
};

const formatDateTime = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("pt-PT", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function AdvertiserFollowupsPage() {
  const [data, setData] = useState<FollowupPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedListing, setSelectedListing] = useState("all");
  const [selectedClient, setSelectedClient] = useState("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const params = new URLSearchParams();
        if (selectedListing !== "all") params.set("listingId", selectedListing);
        if (selectedClient !== "all") params.set("clientId", selectedClient);
        const response = await fetch(
          `/api/advertiser/followups?${params.toString()}`
        );
        if (!response.ok) throw new Error("fetch failed");
        const payload = (await response.json()) as FollowupPayload;
        if (active) setData(payload);
      } catch {
        if (active) setData(null);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [selectedListing, selectedClient]);

  const followups = data?.followups ?? [];
  const total = followups.length;
  const listingOptions = useMemo(() => {
    const map = new Map<string, string>();
    followups.forEach((item) => {
      if (!map.has(item.listing.id)) map.set(item.listing.id, item.listing.title);
    });
    return Array.from(map.entries()).map(([id, title]) => ({ id, title }));
  }, [followups]);
  const clientOptions = useMemo(() => {
    const map = new Map<string, string>();
    followups.forEach((item) => {
      const label = item.client.name ?? item.client.email ?? "Cliente";
      if (!map.has(item.client.id)) map.set(item.client.id, label);
    });
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [followups]);

  const grouped = useMemo(() => {
    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);

    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const startOfTomorrow = new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate());

    const overdue = followups.filter(
      (item) => new Date(item.nextFollowUpAt) < startOfToday
    );
    const todayList = followups.filter((item) => {
      const date = new Date(item.nextFollowUpAt);
      return date >= startOfToday && date < startOfTomorrow;
    });
    const next = followups.filter(
      (item) => new Date(item.nextFollowUpAt) >= startOfTomorrow
    );

    return { overdue, today: todayList, next };
  }, [followups]);

  const handleMarkDone = async (id: string) => {
    setUpdatingId(id);
    try {
      const response = await fetch(
        `/api/advertiser/followups/${id}/complete`,
        { method: "PATCH" }
      );
      if (!response.ok) throw new Error("failed");
      setData((current) => {
        if (!current) return current;
        return {
          ...current,
          followups: current.followups.filter((item) => item.id !== id),
        };
      });
    } catch {
      // ignore
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExportCsv = () => {
    if (!followups.length) return;
    const headers = [
      "Cliente",
      "Email",
      "Anuncio",
      "Status",
      "Follow-up",
      "ConversationId",
    ];
    const rows = followups.map((item) => [
      item.client.name ?? "",
      item.client.email ?? "",
      item.listing.title,
      item.status,
      formatDateTime(item.nextFollowUpAt),
      item.id,
    ]);
    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `followups-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="content-wrapper">
      <div className="content-heading">
        <div>
          Follow-ups
          <small>Organize respostas e prioridades</small>
        </div>
        <div className="ml-auto d-flex align-items-center">
          <span className="badge badge-secondary mr-3">{total} pendências</span>
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleExportCsv}>
            Exportar
          </button>
        </div>
      </div>

      {loading ? (
        <div className="card card-default">
          <div className="card-body text-muted">A carregar follow-ups...</div>
        </div>
      ) : (
        <div className="row">
          <div className="col-lg-8">
            <div className="card card-default">
              <div className="card-body">
                <h3 className="h5 mb-1">Prioridades</h3>
                <p className="text-muted text-sm mb-3">
                  Comece pelos atrasados e pelos de hoje.
                </p>
                <div className="form-row">
                  <div className="form-group col-md-6">
                    <label>Anúncio</label>
                    <select
                      className="form-control"
                      value={selectedListing}
                      onChange={(event) => setSelectedListing(event.target.value)}
                    >
                      <option value="all">Todos</option>
                      {listingOptions.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group col-md-6">
                    <label>Cliente</label>
                    <select
                      className="form-control"
                      value={selectedClient}
                      onChange={(event) => setSelectedClient(event.target.value)}
                    >
                      <option value="all">Todos</option>
                      {clientOptions.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {followups.length ? (
                  <div className="list-group">
                    {followups.map((item) => (
                      <div key={item.id} className="list-group-item">
                        <div className="d-flex flex-wrap justify-content-between align-items-center">
                          <div className="mr-3">
                            <p className="mb-1 font-weight-bold">
                              {item.client.name ?? "Cliente"} · {item.listing.title}
                            </p>
                            <p className="mb-0 text-muted text-sm">
                              {item.client.email ?? "Sem email"}
                            </p>
                          </div>
                          <div className="d-flex align-items-center flex-wrap">
                            <span className="badge badge-light mr-2">
                              {formatDateTime(item.nextFollowUpAt)}
                            </span>
                            <span className={`badge ${statusTone(item.status)}`}>{item.status}</span>
                          </div>
                        </div>
                        <div className="mt-3">
                          <Link
                            href={`/leads?conversationId=${item.id}`}
                            className="btn btn-outline-primary btn-sm mr-2"
                          >
                            <MessageCircle className="h-4 w-4 mr-1" />
                            Abrir chat
                          </Link>
                          <Link
                            href={`/anunciante/imoveis/${item.listing.id}/editar`}
                            className="btn btn-outline-secondary btn-sm mr-2"
                          >
                            <Pencil className="h-4 w-4 mr-1" />
                            Ver anúncio
                          </Link>
                          <button
                            type="button"
                            className="btn btn-outline-success btn-sm"
                            onClick={() => handleMarkDone(item.id)}
                            disabled={updatingId === item.id}
                          >
                            <CheckCircle2 className="h-4 w-4 mr-1" />
                            {updatingId === item.id ? "Salvando..." : "Finalizado?"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted">Sem follow-ups pendentes.</p>
                )}
              </div>
            </div>
          </div>

          <div className="col-lg-4">
            <div className="card card-default mb-4">
              <div className="card-body">
                <h5 className="mb-3">Resumo rápido</h5>
                <div className="d-flex align-items-center justify-content-between mb-2 p-2 border rounded">
                  <div className="d-flex align-items-center text-danger">
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    <span>Atrasados</span>
                  </div>
                  <span className="font-weight-bold text-danger">
                    {grouped.overdue.length}
                  </span>
                </div>
                <div className="d-flex align-items-center justify-content-between mb-2 p-2 border rounded">
                  <div className="d-flex align-items-center text-info">
                    <CalendarDays className="h-4 w-4 mr-2" />
                    <span>Hoje</span>
                  </div>
                  <span className="font-weight-bold text-info">
                    {grouped.today.length}
                  </span>
                </div>
                <div className="d-flex align-items-center justify-content-between p-2 border rounded">
                  <div className="d-flex align-items-center text-success">
                    <CalendarClock className="h-4 w-4 mr-2" />
                    <span>Próximos</span>
                  </div>
                  <span className="font-weight-bold text-success">
                    {grouped.next.length}
                  </span>
                </div>
              </div>
            </div>

            <div className="card card-default">
              <div className="card-body">
                <h5 className="mb-2">Dica rápida</h5>
                <p className="text-muted mb-3">
                  Responder nas primeiras horas aumenta a chance de visita.
                </p>
                <Link className="btn btn-primary btn-block" href="/anunciante/calendario">
                  Abrir agenda
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
