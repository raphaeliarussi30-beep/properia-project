"use client";

import { useEffect, useMemo, useState } from "react";

type Member = {
  id: string;
  role: "ADMIN" | "MANAGER" | "AGENT";
  region: string | null;
  user: {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
  };
};

export default function AdvertiserTeamPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [organizationName, setOrganizationName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadMembers = async () => {
      try {
        const response = await fetch("/api/organization/members");
        if (!response.ok) {
          setError("Sem permissao para ver equipe.");
          return;
        }
        const data = (await response.json()) as {
          organization?: { name: string };
          members?: Member[];
        };
        if (!active) return;
        setOrganizationName(data.organization?.name ?? "");
        setMembers(data.members ?? []);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadMembers();
    return () => {
      active = false;
    };
  }, []);

  const handleRoleChange = async (memberId: string, role: Member["role"]) => {
    const response = await fetch(`/api/organization/members/${memberId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    if (!response.ok) return;
    setMembers((prev) =>
      prev.map((member) => (member.id === memberId ? { ...member, role } : member))
    );
  };

  const handleRegionChange = async (memberId: string, region: string) => {
    const response = await fetch(`/api/organization/members/${memberId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ region }),
    });
    if (!response.ok) return;
    setMembers((prev) =>
      prev.map((member) => (member.id === memberId ? { ...member, region } : member))
    );
  };

  const handleRemove = async (memberId: string) => {
    const response = await fetch(`/api/organization/members/${memberId}`, {
      method: "DELETE",
    });
    if (!response.ok) return;
    setMembers((prev) => prev.filter((member) => member.id !== memberId));
  };

  const stats = useMemo(() => {
    const counts = { ADMIN: 0, MANAGER: 0, AGENT: 0 };
    members.forEach((member) => {
      counts[member.role] += 1;
    });
    return counts;
  }, [members]);

  const roleOptions = ["ADMIN", "MANAGER", "AGENT"] as const;

  return (
    <div className="content-wrapper">
      <div className="content-heading">
        <div>
          Equipe
          <small>Gestao da equipa e roles</small>
        </div>
        <div className="ml-auto">
          <button className="btn btn-outline-secondary btn-sm" type="button">
            Exportar lista
          </button>
        </div>
      </div>

      <div className="row">
        {roleOptions.map((role) => (
          <div key={role} className="col-md-4">
            <div className="card card-default">
              <div className="card-body">
                <p className="text-muted text-xs text-uppercase">{role}</p>
                <div className="d-flex align-items-center justify-content-between">
                  <span className="h3 mb-0">{stats[role]}</span>
                  <span className="badge badge-info">Total</span>
                </div>
                <p className="text-muted text-sm mt-2">
                  {role === "ADMIN"
                    ? "Acesso total ao painel."
                    : role === "MANAGER"
                      ? "Gestao de equipas e anuncios."
                      : "Operacao diaria e visitas."}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card card-default">
        <div className="card-body">
          <div className="d-flex align-items-center justify-content-between">
            <div>
              <h3 className="h5 mb-1">
                {organizationName || "Equipe da imobiliaria"}
              </h3>
              <p className="text-muted text-sm mb-0">
                Controle roles e regioes de cada corretor.
              </p>
            </div>
            <button className="btn btn-primary btn-sm" type="button">
              Convidar membro
            </button>
          </div>

          {loading ? (
            <p className="text-muted text-sm mt-4">A carregar equipa...</p>
          ) : null}
          {error ? <p className="text-danger text-sm mt-4">{error}</p> : null}

          {!loading && !error ? (
            <div className="table-responsive mt-4">
              <table className="table table-striped table-hover">
                <thead>
                  <tr>
                    <th>Corretor</th>
                    <th>Role</th>
                    <th>Regiao</th>
                    <th className="text-right">Acoes</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((member) => (
                    <tr key={member.id}>
                      <td>
                        <div className="font-weight-bold">
                          {member.user.name ?? "Sem nome"}
                        </div>
                        <div className="text-muted text-sm">{member.user.email}</div>
                      </td>
                      <td>
                        <select
                          className="form-control form-control-sm"
                          value={member.role}
                          onChange={(event) =>
                            handleRoleChange(
                              member.id,
                              event.target.value as Member["role"]
                            )
                          }
                        >
                          {roleOptions.map((role) => (
                            <option key={role} value={role}>
                              {role}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <input
                          className="form-control form-control-sm"
                          placeholder="Lisboa, Porto..."
                          value={member.region ?? ""}
                          onChange={(event) =>
                            handleRegionChange(member.id, event.target.value)
                          }
                        />
                      </td>
                      <td className="text-right">
                        <button
                          className="btn btn-outline-danger btn-sm"
                          type="button"
                          onClick={() => handleRemove(member.id)}
                        >
                          Remover
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!members.length ? (
                    <tr>
                      <td colSpan={4} className="text-muted text-sm">
                        Nenhum membro encontrado.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
