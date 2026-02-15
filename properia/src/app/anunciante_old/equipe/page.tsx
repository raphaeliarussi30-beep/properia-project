"use client";

import { useEffect, useMemo, useState } from "react";
import { AdminBreadcrumb } from "@/components/advertiser/AdminBreadcrumb";
import { Button } from "@/components/ui/button";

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

export default function OrganizationTeamPage() {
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

  const roleOptions = ["ADMIN", "MANAGER", "AGENT"] as const;

  const handleRoleChange = async (memberId: string, role: Member["role"]) => {
    const response = await fetch(`/api/organization/members/${memberId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    if (!response.ok) return;
    setMembers((prev) =>
      prev.map((member) =>
        member.id === memberId ? { ...member, role } : member
      )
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
      prev.map((member) =>
        member.id === memberId ? { ...member, region } : member
      )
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

  return (
    <div className="flex flex-col gap-6">
      <AdminBreadcrumb label="Equipe" />
      <section className="surface-card animate-float-in p-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
                Gestao de equipe
              </p>
              <h2 className="mt-2 text-3xl font-semibold">
                {organizationName || "Equipe da imobiliaria"}
              </h2>
              <p className="mt-2 text-sm text-zinc-600">
                Controle roles e regioes de cada corretor.
              </p>
            </div>
            <Button variant="outline" className="rounded-full">
              Exportar lista
            </Button>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {(["ADMIN", "MANAGER", "AGENT"] as const).map((role) => (
            <div key={role} className="surface-card animate-float-in p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
                {role}
              </p>
              <p className="mt-3 text-3xl font-semibold">{stats[role]}</p>
            </div>
          ))}
        </section>

        <section className="surface-card animate-float-in p-6">
          {loading ? (
            <p className="text-sm text-zinc-500">A carregar equipa...</p>
          ) : null}
          {error ? (
            <p className="text-sm text-rose-600">{error}</p>
          ) : null}
          {!loading && !error ? (
            <div className="mt-2 overflow-hidden rounded-2xl border border-sky-100 bg-white">
              <div className="grid grid-cols-[1.6fr_1fr_1fr_0.6fr] gap-2 border-b border-sky-100 bg-sky-50/50 px-4 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
                <span>Corretor</span>
                <span>Role</span>
                <span>Regiao</span>
                <span>Acoes</span>
              </div>
              <div className="divide-y divide-sky-100 text-sm">
                {members.map((member) => (
                  <div
                    key={member.id}
                    className="grid grid-cols-[1.6fr_1fr_1fr_0.6fr] gap-2 px-4 py-3"
                  >
                    <div>
                      <p className="font-semibold text-zinc-800">
                        {member.user.name ?? "Sem nome"}
                      </p>
                      <p className="text-xs text-zinc-500">{member.user.email}</p>
                    </div>
                    <div>
                      <select
                        className="w-full rounded-full border border-sky-100 bg-white px-3 py-2 text-xs"
                        value={member.role}
                        onChange={(event) =>
                          handleRoleChange(member.id, event.target.value as Member["role"])
                        }
                      >
                        {roleOptions.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <input
                        className="w-full rounded-full border border-sky-100 bg-white px-3 py-2 text-xs"
                        placeholder="Lisboa, Porto..."
                        value={member.region ?? ""}
                        onChange={(event) =>
                          handleRegionChange(member.id, event.target.value)
                        }
                      />
                    </div>
                    <div className="flex items-center">
                      <Button
                        variant="outline"
                        className="rounded-full text-xs"
                        onClick={() => handleRemove(member.id)}
                      >
                        Remover
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>
    </div>
  );
}
