"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getProviders, getSession, signIn } from "next-auth/react";

import { Logo } from "@/components/branding/Logo";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<"cliente" | "anunciante">("cliente");
  const [advertiserType, setAdvertiserType] = useState<
    "independent" | "organization" | "join"
  >("independent");
  const [organizationName, setOrganizationName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegister, setIsRegister] = useState(false);
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [socialLoadingProvider, setSocialLoadingProvider] = useState<
    "google" | "facebook" | null
  >(null);
  const [socialProviders, setSocialProviders] = useState({
    google: false,
    facebook: false,
  });

  useEffect(() => {
    let mounted = true;
    getProviders()
      .then((providers) => {
        if (!mounted || !providers) return;
        setSocialProviders({
          google: Boolean(providers.google),
          facebook: Boolean(providers.facebook),
        });
      })
      .catch(() => {
        if (!mounted) return;
        setSocialProviders({ google: false, facebook: false });
      });

    return () => {
      mounted = false;
    };
  }, []);

  const handleSocialSignIn = async (provider: "google" | "facebook") => {
    if (!socialProviders[provider]) {
      setError(
        provider === "google"
          ? "Login com Google indisponivel. Configure GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET."
          : "Login com Facebook indisponivel. Configure FACEBOOK_CLIENT_ID/FACEBOOK_CLIENT_SECRET."
      );
      return;
    }
    setError(null);
    setSocialLoadingProvider(provider);
    try {
      await signIn(provider, { callbackUrl: "/anunciante/dashboard" });
    } catch {
      setError("Nao foi possivel autenticar com a conta social.");
      setSocialLoadingProvider(null);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!email || !password) {
      setError("Preencha email e senha.");
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        const response = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: fullName,
            email,
            password,
            role: role === "anunciante" ? "ADVERTISER" : "CLIENT",
            advertiserType,
            organizationName,
            inviteCode,
          }),
        });

        if (!response.ok) {
          const data = (await response.json()) as { error?: string };
          setError(data.error ?? "Nao foi possivel criar a conta.");
          return;
        }
      }

      const result = await signIn("credentials", {
        redirect: false,
        email,
        password,
      });

      if (result?.error) {
        setError("Credenciais invalidas.");
        return;
      }

      const session = await getSession();
      const userRole = session?.user?.role;
      router.push(
        userRole === "ADVERTISER" ? "/anunciante/dashboard" : "/imoveis"
      );
      router.refresh();
    } catch {
      setError("Erro ao autenticar. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#f7f4ef] text-zinc-900">
      <div
        aria-hidden
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/home-hero.jpg')" }}
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-b from-white/75 via-[#f7f4ef]/70 to-[#f7f4ef]/85"
      />

      <div className="relative z-10">
        <header className="sticky top-0 z-20 border-b border-white/40 bg-white/70 backdrop-blur">
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
            <Logo />
            <Button variant="outline" asChild>
              <Link href="/imoveis">Explorar imoveis</Link>
            </Button>
          </div>
        </header>

        <main className="page-ambient mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-12">
          <section className="surface-card mx-auto w-full max-w-2xl bg-white/80 p-8 backdrop-blur-sm">
          <p className="text-xs uppercase tracking-[0.3em] text-sky-700">
            Acesso
          </p>
          <h1 className="mt-3 text-3xl font-semibold">
            {isRegister ? "Criar conta" : "Entrar na ProperIA"}
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            {isRegister
              ? "Complete o cadastro para anunciar ou salvar imoveis."
              : "Entre para continuar."}
          </p>
          <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit}>
            {isRegister ? (
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-zinc-700">Perfil</span>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex items-center gap-2 rounded-2xl border border-sky-100 bg-white px-4 py-3 text-sm">
                    <input
                      type="radio"
                      name="role"
                      value="cliente"
                      checked={role === "cliente"}
                      onChange={() => setRole("cliente")}
                    />
                    Cliente
                  </label>
                  <label className="flex items-center gap-2 rounded-2xl border border-sky-100 bg-white px-4 py-3 text-sm">
                    <input
                      type="radio"
                      name="role"
                      value="anunciante"
                      checked={role === "anunciante"}
                      onChange={() => setRole("anunciante")}
                    />
                    Anunciante
                  </label>
                </div>
              </div>
            ) : null}

            {isRegister ? (
              <label className="flex flex-col gap-2 text-sm">
                Nome completo
                <input
                  className="h-11 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                  type="text"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Seu nome"
                />
              </label>
            ) : null}

            {isRegister && role === "anunciante" ? (
              <div className="flex flex-col gap-3 text-sm">
                <span className="text-sm font-medium text-zinc-700">
                  Tipo de anunciante
                </span>
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="flex items-center gap-2 rounded-2xl border border-sky-100 bg-white px-3 py-3 text-sm">
                    <input
                      type="radio"
                      name="advertiserType"
                      value="independent"
                      checked={advertiserType === "independent"}
                      onChange={() => setAdvertiserType("independent")}
                    />
                    Independente
                  </label>
                  <label className="flex items-center gap-2 rounded-2xl border border-sky-100 bg-white px-3 py-3 text-sm">
                    <input
                      type="radio"
                      name="advertiserType"
                      value="organization"
                      checked={advertiserType === "organization"}
                      onChange={() => setAdvertiserType("organization")}
                    />
                    Imobiliaria
                  </label>
                  <label className="flex items-center gap-2 rounded-2xl border border-sky-100 bg-white px-3 py-3 text-sm">
                    <input
                      type="radio"
                      name="advertiserType"
                      value="join"
                      checked={advertiserType === "join"}
                      onChange={() => setAdvertiserType("join")}
                    />
                    Tenho convite
                  </label>
                </div>
                {advertiserType === "organization" ? (
                  <label className="flex flex-col gap-2">
                    Nome da imobiliaria
                    <input
                      className="h-11 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                      type="text"
                      value={organizationName}
                      onChange={(event) => setOrganizationName(event.target.value)}
                      placeholder="Imobiliaria Exemplo"
                    />
                  </label>
                ) : null}
                {advertiserType === "join" ? (
                  <label className="flex flex-col gap-2">
                    Codigo de convite
                    <input
                      className="h-11 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                      type="text"
                      value={inviteCode}
                      onChange={(event) => setInviteCode(event.target.value)}
                      placeholder="ABC123"
                    />
                  </label>
                ) : null}
              </div>
            ) : null}

            <label className="flex flex-col gap-2 text-sm">
              Email
              <input
                className="h-11 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="voce@email.com"
              />
            </label>
            <label className="flex flex-col gap-2 text-sm">
              Senha
              <input
                className="h-11 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="********"
              />
            </label>
            <div className="space-y-3 pt-1">
              <p className="text-center text-xs uppercase tracking-[0.2em] text-zinc-400">
                ou continue com
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 rounded-full"
                  disabled={
                    loading ||
                    Boolean(socialLoadingProvider) ||
                    !socialProviders.google
                  }
                  onClick={() => void handleSocialSignIn("google")}
                >
                  {socialLoadingProvider === "google"
                    ? "Aguarde..."
                    : socialProviders.google
                    ? (
                        <span className="inline-flex items-center gap-2">
                          <svg
                            aria-hidden
                            viewBox="0 0 24 24"
                            className="h-4 w-4"
                          >
                            <path
                              fill="#EA4335"
                              d="M12 10.2v3.9h5.4c-.2 1.3-1.6 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.8 0 3 .8 3.7 1.5l2.5-2.4C16.6 3.6 14.5 2.8 12 2.8 6.9 2.8 2.8 6.9 2.8 12S6.9 21.2 12 21.2c6.9 0 8.6-4.8 8.6-7.3 0-.5-.1-.9-.1-1.2H12z"
                            />
                            <path
                              fill="#34A853"
                              d="M2.8 7.4l3.2 2.4C6.8 8.2 9.2 6.4 12 6.4c1.8 0 3 .8 3.7 1.5l2.5-2.4C16.6 3.6 14.5 2.8 12 2.8 8.1 2.8 4.8 5 2.8 7.4z"
                            />
                            <path
                              fill="#FBBC05"
                              d="M12 21.2c2.4 0 4.5-.8 6-2.3l-2.8-2.3c-.8.6-1.9 1.1-3.2 1.1-3.7 0-5.1-2.5-5.4-3.8l-3.1 2.4c2 2.5 5.1 4.9 8.5 4.9z"
                            />
                            <path
                              fill="#4285F4"
                              d="M20.6 12.7c0-.5-.1-.9-.1-1.3H12v3.9h5.4c-.2 1.1-1 2.2-2.2 3l2.8 2.3c1.7-1.5 2.6-3.9 2.6-6.9z"
                            />
                          </svg>
                          Criar conta com Google
                        </span>
                      )
                    : "Google indisponivel"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 rounded-full"
                  disabled={
                    loading ||
                    Boolean(socialLoadingProvider) ||
                    !socialProviders.facebook
                  }
                  onClick={() => void handleSocialSignIn("facebook")}
                >
                  {socialLoadingProvider === "facebook"
                    ? "Aguarde..."
                    : socialProviders.facebook
                    ? "Criar conta com Facebook"
                    : "Facebook indisponivel"}
                </Button>
              </div>
            </div>
            {error ? <p className="text-xs text-red-600">{error}</p> : null}
            <Button className="h-11 rounded-full" disabled={loading}>
              {loading ? "Aguarde..." : isRegister ? "Criar conta" : "Entrar"}
            </Button>
            <button
              type="button"
              className="text-xs text-sky-700 underline"
              onClick={() => {
                setIsRegister((prev) => !prev);
                setError(null);
              }}
            >
              {isRegister
                ? "Ja tenho conta, quero entrar"
                : "Nao tenho conta, quero criar"}
            </button>
          </form>
          </section>
        </main>
      </div>
    </div>
  );
}
