"use client";

import { useEffect, useState } from "react";
import { Pencil, Star, Trash2 } from "lucide-react";

type ListingItem = {
  id: string;
  title: string;
  location: string;
  details: string;
  price: number;
  status: string;
  assignedAgentId?: string | null;
  assignedAgent?: { id: string; name: string | null; email: string | null } | null;
};

const formatCurrency = (value: number) =>
  value.toLocaleString("pt-PT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  });

const buildPriceHistory = (basePrice: number, seed: string, count = 8) => {
  let hash = 0;
  for (const char of seed) {
    hash = (hash * 31 + char.charCodeAt(0)) % 100000;
  }
  let current = basePrice;
  const values: number[] = [];
  for (let index = 0; index < count; index += 1) {
    const drift =
      (Math.sin(hash + index * 1.7) + Math.cos(hash * 0.5 + index)) * 0.015;
    current = Math.max(0, Math.round(current * (1 + drift)));
    values.push(current);
  }
  return values;
};

const buildSparklinePath = (values: number[]) => {
  if (!values.length) return "";
  const width = 120;
  const height = 36;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(max - min, 1);
  return values
    .map((value, index) => {
      const x = values.length === 1 ? 0 : (index / (values.length - 1)) * width;
      const y = height - ((value - min) / range) * height;
      return `${index === 0 ? "M" : "L"} ${x} ${y}`;
    })
    .join(" ");
};

export default function AdvertiserListingsPage() {
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortKey, setSortKey] = useState<"title" | "price" | "status">("title");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
  const [agentUpdatingId, setAgentUpdatingId] = useState<string | null>(null);
  const [agents, setAgents] = useState<
    { id: string; name: string | null; email: string | null }[]
  >([]);
  const [agentsLoaded, setAgentsLoaded] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  const loadListings = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/advertiser/listings");
      if (!response.ok) throw new Error("fetch failed");
      const data = (await response.json()) as { listings: ListingItem[] };
      setListings(data.listings ?? []);
    } catch {
      setError("Nao foi possivel carregar os imoveis.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadListings();
  }, []);

  useEffect(() => {
    const loadAgents = async () => {
      try {
        const response = await fetch("/api/organization/members");
        if (!response.ok) throw new Error("fetch failed");
        const data = (await response.json()) as {
          members?: { role: string; user: { id: string; name: string | null; email: string | null } }[];
        };
        const nextAgents =
          data.members
            ?.filter((member) => member.role === "AGENT")
            .map((member) => member.user) ?? [];
        setAgents(nextAgents);
        setAgentsLoaded(true);
      } catch {
        setAgents([]);
        setAgentsLoaded(false);
      }
    };
    loadAgents();
  }, []);

  const statusOptions = Array.from(
    new Set(
      ["ACTIVE", "INACTIVE", ...listings.map((listing) => listing.status ?? "ACTIVE")]
        .filter((value) => value && value.trim().length)
    )
  );

  const statusLabels: Record<string, string> = {
    ACTIVE: "Ativo",
    INACTIVE: "Inativo",
  };

  const filteredListings = listings.filter((listing) => {
    const term = search.trim().toLowerCase();
    if (term) {
      const haystack = `${listing.title} ${listing.location} ${listing.details}`.toLowerCase();
      if (!haystack.includes(term)) return false;
    }
    const normalizedStatus = listing.status ?? "ACTIVE";
    if (statusFilter !== "all" && normalizedStatus !== statusFilter) {
      return false;
    }
    return true;
  });

  const sortedListings = [...filteredListings].sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;
    if (sortKey === "price") {
      return (a.price - b.price) * dir;
    }
    const aValue =
      sortKey === "status"
        ? (a.status ?? "ACTIVE")
        : a.title;
    const bValue =
      sortKey === "status"
        ? (b.status ?? "ACTIVE")
        : b.title;
    return aValue.localeCompare(bValue, "pt-PT") * dir;
  });

  const totalPages = Math.max(1, Math.ceil(sortedListings.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedListings = sortedListings.slice(startIndex, startIndex + pageSize);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, pageSize, sortKey, sortDir]);

  const showToast = (nextToast: { type: "success" | "error"; message: string }) => {
    setToast(nextToast);
    setTimeout(() => setToast(null), 2500);
  };

  const toggleListingStatus = async (listing: ListingItem) => {
    const currentStatus = listing.status ?? "ACTIVE";
    const nextStatus = currentStatus === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    setStatusUpdatingId(listing.id);
    try {
      const response = await fetch(
        `/api/advertiser/listings/${listing.id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        }
      );
      if (!response.ok) throw new Error("status update failed");
      setListings((current) =>
        current.map((item) =>
          item.id === listing.id ? { ...item, status: nextStatus } : item
        )
      );
      showToast({
        type: "success",
        message:
          nextStatus === "ACTIVE"
            ? `Anuncio ativado: ${listing.title}`
            : `Anuncio desativado: ${listing.title}`,
      });
    } catch {
      setError("Nao foi possivel atualizar o status.");
      showToast({
        type: "error",
        message: "Nao foi possivel atualizar o status.",
      });
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Deseja remover este imovel?")) return;
    try {
      const response = await fetch(`/api/advertiser/listings/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("delete failed");
      setListings((current) => current.filter((item) => item.id !== id));
    } catch {
      setError("Nao foi possivel remover o imovel.");
    }
  };

  const handleAssignAgent = async (listingId: string, nextAgentId: string) => {
    setAgentUpdatingId(listingId);
    try {
      const response = await fetch(`/api/advertiser/listings/${listingId}/assign`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignedAgentId: nextAgentId ? nextAgentId : null,
        }),
      });
      if (!response.ok) throw new Error("assign failed");
      const data = (await response.json()) as { listing?: ListingItem };
      if (data.listing) {
        setListings((current) =>
          current.map((item) => (item.id === listingId ? data.listing! : item))
        );
      }
      showToast({
        type: "success",
        message: "Agente atribuido com sucesso.",
      });
    } catch {
      showToast({
        type: "error",
        message: "Nao foi possivel atribuir o agente.",
      });
    } finally {
      setAgentUpdatingId(null);
    }
  };

  return (
    <div className="content-wrapper">
      <div className="content-heading">
        <div>
          Meus imóveis
          <small>Gestão de anúncios e status</small>
        </div>
        <div className="ml-auto">
          <a className="btn btn-primary btn-sm" href="/anunciante/imoveis/novo">
            Novo imóvel
          </a>
        </div>
      </div>

      {loading ? (
        <div className="card card-default">
          <div className="card-body text-muted">A carregar imóveis...</div>
        </div>
      ) : error ? (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      ) : (
        <div className="card card-default">
          <div className="card-body">
            <div className="form-row align-items-end">
              <div className="form-group col-xl-3 col-lg-4 col-md-6">
                <label>Buscar</label>
                <input
                  className="form-control"
                  placeholder="Titulo, localizacao ou detalhes"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              <div className="form-group col-xl-2 col-lg-3 col-md-6">
                <label>Status</label>
                <select
                  className="form-control"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <option value="all">Todos</option>
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {statusLabels[status] ?? status}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group col-xl-2 col-lg-3 col-md-6">
                <label>Ordenar por</label>
                <select
                  className="form-control"
                  value={sortKey}
                  onChange={(event) =>
                    setSortKey(event.target.value as "title" | "price" | "status")
                  }
                >
                  <option value="title">Imóvel</option>
                  <option value="price">Preço</option>
                  <option value="status">Status</option>
                </select>
              </div>
              <div className="form-group col-xl-2 col-lg-3 col-md-6">
                <label>Direção</label>
                <select
                  className="form-control"
                  value={sortDir}
                  onChange={(event) =>
                    setSortDir(event.target.value as "asc" | "desc")
                  }
                >
                  <option value="asc">Ascendente</option>
                  <option value="desc">Descendente</option>
                </select>
              </div>
              <div className="form-group col-xl-2 col-lg-3 col-md-6">
                <label>Itens por página</label>
                <select
                  className="form-control"
                  value={pageSize}
                  onChange={(event) => setPageSize(Number(event.target.value))}
                >
                  {[6, 8, 10, 12].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="table-responsive">
              <table className="table table-hover mb-0">
                <thead>
                  <tr>
                    <th>Imóvel</th>
                    <th>Preço atual</th>
                    <th>Histórico de preço</th>
                    <th>Agente</th>
                    <th>Status</th>
                    <th className="text-right">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedListings.map((listing) => {
                    const history = buildPriceHistory(listing.price, listing.id);
                    const path = buildSparklinePath(history);
                    const latest = history[history.length - 1] ?? listing.price;
                    const previous = history[history.length - 2] ?? listing.price;
                    const diffPct = previous
                      ? ((latest - previous) / previous) * 100
                      : 0;
                    const diffLabel = `${diffPct >= 0 ? "+" : ""}${diffPct.toFixed(1)}%`;
                    return (
                      <tr key={listing.id}>
                        <td>
                          <div className="font-weight-bold">{listing.title}</div>
                          <div className="text-muted text-sm">{listing.location}</div>
                          <div className="text-muted text-sm">{listing.details}</div>
                        </td>
                        <td>
                          <div className="font-weight-bold">
                            {formatCurrency(listing.price)}
                          </div>
                          <div
                            className={`text-sm ${
                              diffPct >= 0 ? "text-success" : "text-danger"
                            }`}
                          >
                            {diffLabel} últ. mês
                          </div>
                        </td>
                        <td>
                          <div className="border rounded p-2" style={{ maxWidth: 200 }}>
                            <svg
                              viewBox="0 0 120 36"
                              className="w-100"
                              height="36"
                              role="img"
                              aria-label="Grafico de historico de preco"
                            >
                              <path
                                d={path}
                                fill="none"
                                stroke="#28a745"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            <div className="d-flex justify-content-between text-muted text-xs">
                              <span>{formatCurrency(history[0] ?? latest)}</span>
                              <span>{formatCurrency(latest)}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          {agentsLoaded ? (
                            <select
                              className="form-control form-control-sm"
                              value={listing.assignedAgentId ?? ""}
                              disabled={!agents.length || agentUpdatingId === listing.id}
                              onChange={(event) =>
                                handleAssignAgent(listing.id, event.target.value)
                              }
                            >
                              <option value="">Sem agente</option>
                              {agents.map((agent) => (
                                <option key={agent.id} value={agent.id}>
                                  {agent.name ?? agent.email ?? "Agente"}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-muted text-sm">Sem equipe</span>
                          )}
                          {agentUpdatingId === listing.id ? (
                            <div className="text-muted text-sm">A atualizar...</div>
                          ) : null}
                        </td>
                        <td>
                          <div className="d-flex align-items-center">
                            <span
                              className={`badge ${
                                (listing.status ?? "ACTIVE") === "ACTIVE"
                                  ? "badge-success"
                                  : "badge-secondary"
                              }`}
                            >
                              {statusLabels[listing.status ?? "ACTIVE"] ??
                                listing.status ??
                                "Ativo"}
                            </span>
                            <div className="custom-control custom-switch ml-3">
                              <input
                                type="checkbox"
                                className="custom-control-input"
                                id={`status-${listing.id}`}
                                checked={(listing.status ?? "ACTIVE") === "ACTIVE"}
                                disabled={statusUpdatingId === listing.id}
                                onChange={() => toggleListingStatus(listing)}
                              />
                              <label
                                className="custom-control-label"
                                htmlFor={`status-${listing.id}`}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="text-right">
                          <div className="btn-group">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary"
                              aria-label="Promover imovel"
                            >
                              <Star className="h-4 w-4" />
                            </button>
                            <a
                              className="btn btn-sm btn-outline-secondary"
                              href={`/anunciante/imoveis/${listing.id}/editar`}
                              aria-label="Editar imovel"
                            >
                              <Pencil className="h-4 w-4" />
                            </a>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => handleDelete(listing.id)}
                              aria-label="Remover imovel"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="d-flex flex-wrap align-items-center justify-content-between mt-4">
              <span className="text-muted">
                Mostrando {sortedListings.length ? startIndex + 1 : 0}-
                {Math.min(startIndex + pageSize, sortedListings.length)} de{" "}
                {sortedListings.length}
              </span>
              <div className="d-flex align-items-center">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  disabled={currentPage === 1}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                >
                  Anterior
                </button>
                <span className="mx-3 text-muted">
                  Página {currentPage} de {totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  disabled={currentPage === totalPages}
                  onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                >
                  Próxima
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast ? (
        <div
          className={`alert ${
            toast.type === "success" ? "alert-success" : "alert-danger"
          }`}
          role="alert"
          style={{
            position: "fixed",
            top: 20,
            right: 20,
            zIndex: 1050,
            minWidth: 240,
          }}
        >
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
