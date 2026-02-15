"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";

export function AdminShell({ children }: { children: ReactNode }) {
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const notificationsRef = useRef<HTMLLIElement | null>(null);
  const notifications = [
    {
      id: "lead-1",
      type: "comment",
      title: "Novo lead recebido",
      body: "Apartamento T2 · agora",
      href: "/anunciante/leads",
    },
    {
      id: "visit-1",
      type: "calendar",
      title: "Visita confirmada",
      body: "Hoje, 16:30",
      href: "/anunciante/calendario",
    },
    {
      id: "lead-2",
      type: "comment",
      title: "Lead sem resposta",
      body: "Há 15 min",
      href: "/anunciante/leads",
    },
  ];

  useEffect(() => {
    if (!isNotificationsOpen) return;
    const handleClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (notificationsRef.current && !notificationsRef.current.contains(target)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [isNotificationsOpen]);
  return (
    <div className="wrapper">
      <header className="topnavbar-wrapper">
        <nav className="navbar topnavbar">
          <div className="navbar-header">
            <Link className="navbar-brand" href="/anunciante/hello">
              <span
                className="text-uppercase font-weight-bold"
                style={{ letterSpacing: "0.18em", fontSize: 16 }}
              >
                Properia
              </span>
            </Link>
          </div>

          <ul className="navbar-nav mr-auto flex-row">
            <li className="nav-item">
              <button className="nav-link d-md-none" type="button" data-toggle-state="aside-toggled">
                <em className="icon-menu" />
              </button>
            </li>
            <li className="nav-item">
              <button className="nav-link d-none d-md-block" type="button" data-toggle-state="aside-collapsed">
                <em className="icon-menu" />
              </button>
            </li>
          </ul>

          <ul className="navbar-nav flex-row mr-3">
            <li className="nav-item">
              <a className="nav-link" href="#" data-search-open="">
                <em className="icon-magnifier" />
              </a>
            </li>
            <li className="nav-item d-none d-md-block">
              <a className="nav-link" href="#" data-toggle-fullscreen="">
                <em className="fas fa-expand" />
              </a>
            </li>
            <li className="nav-item dropdown dropdown-list" ref={notificationsRef}>
              <a
                href="#"
                className="nav-link dropdown-toggle dropdown-toggle-nocaret"
                onClick={(event) => {
                  event.preventDefault();
                  setIsNotificationsOpen((prev) => !prev);
                }}
              >
                <em className="icon-bell" />
                <span className="badge badge-danger">{notifications.length}</span>
              </a>
              {isNotificationsOpen ? (
                <div className="dropdown-menu dropdown-menu-right animated flipInX show">
                  <div className="dropdown-item">
                    <div className="list-group">
                      {notifications.map((item) => (
                        <a
                          key={item.id}
                          href={item.href}
                          className="list-group-item list-group-item-action"
                          onClick={(event) => {
                            event.preventDefault();
                            setIsNotificationsOpen(false);
                          }}
                        >
                          <div className="media">
                            <div className="align-self-start mr-2">
                              <em className={`fa fa-${item.type} fa-2x text-info`} />
                            </div>
                            <div className="media-body">
                              <p className="m-0">{item.title}</p>
                              <p className="m-0 text-muted text-sm">{item.body}</p>
                            </div>
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}
            </li>
            <li className="nav-item">
              <button
                className="nav-link"
                type="button"
                onClick={() => signOut({ callbackUrl: "/" })}
                aria-label="Sair"
              >
                <em className="icon-logout" />
              </button>
            </li>
          </ul>
        </nav>
      </header>

      <aside className="aside-container">
        <div className="aside-inner">
          <nav className="sidebar">
            <ul className="sidebar-nav">
              <li className="nav-heading">Início</li>
              <li>
                <Link href="/anunciante/hello" className="nav-link">
                  <em className="icon-home" />
                  <span>Hello</span>
                </Link>
              </li>
              <li className="nav-heading">Meu negócio</li>
              <li>
                <Link href="/anunciante/dashboard" className="nav-link">
                  <em className="icon-speedometer" />
                  <span>Dashboard</span>
                </Link>
              </li>
              <li className="nav-heading">Imóveis</li>
              <li>
                <Link href="/anunciante/imoveis" className="nav-link">
                  <em className="icon-list" />
                  <span>Meus imóveis</span>
                </Link>
              </li>
              <li>
                <Link href="/anunciante/imoveis/novo" className="nav-link">
                  <em className="icon-plus" />
                  <span>Cadastrar imóvel</span>
                </Link>
              </li>
              <li className="nav-heading">Relacionamento</li>
              <li>
                <Link href="/anunciante/leads" className="nav-link">
                  <em className="icon-bubbles" />
                  <span>Leads (chat)</span>
                </Link>
              </li>
              <li>
                <Link href="/anunciante/tarefas" className="nav-link">
                  <em className="icon-list" />
                  <span>Tarefas</span>
                </Link>
              </li>
              <li>
                <Link href="/anunciante/calendario" className="nav-link">
                  <em className="icon-calendar" />
                  <span>Calendário</span>
                </Link>
              </li>
              <li className="nav-heading">Performance</li>
              <li>
                <Link href="/anunciante/insights" className="nav-link">
                  <em className="icon-graph" />
                  <span>Insights</span>
                </Link>
              </li>
              <li className="nav-heading">Equipe e financeiro</li>
              <li>
                <Link href="/anunciante/equipe" className="nav-link">
                  <em className="icon-people" />
                  <span>Equipe</span>
                </Link>
              </li>
              <li>
                <Link href="/anunciante/financeiro" className="nav-link">
                  <em className="icon-wallet" />
                  <span>Financeiro</span>
                </Link>
              </li>
              <li>
                <Link href="/anunciante/planos" className="nav-link">
                  <em className="icon-star" />
                  <span>Planos</span>
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </aside>

      <section className="section-container">
        <main>{children}</main>
      </section>

      <footer className="footer-container">
        <span>© Properia Admin</span>
      </footer>
    </div>
  );
}
