"use client";

import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { io } from "socket.io-client";
import { cn } from "@/lib/utils";

type NotificationItem = {
  id: string;
  type: "message" | "visit";
  title: string;
  body: string;
  clientName?: string | null;
  listingTitle?: string | null;
  href?: string;
  createdAt: string;
  unread: boolean;
};

type NavItem = {
  label: string;
  href: string;
  iconClass: string;
};

type NavSection = {
  title: string;
  items: NavItem[];
};

const navSections: NavSection[] = [
  {
    title: "Imoveis",
    items: [
      { label: "Meus imoveis", href: "/anunciante/imoveis", iconClass: "icon-home" },
    ],
  },  
  {
    title: "Principal",
    items: [
      { label: "Acesso rapido", href: "/anunciante/atalhos", iconClass: "icon-speedometer" },
      { label: "Dashboard", href: "/anunciante/dashboard", iconClass: "icon-grid" },
      { label: "Tarefas", href: "/anunciante/tarefas", iconClass: "icon-check" },
      { label: "Follow-ups", href: "/anunciante/followups", iconClass: "icon-loop" },
      { label: "Leads (chat)", href: "/leads", iconClass: "icon-bubbles" },
      { label: "Insights", href: "/anunciante/insights", iconClass: "icon-graph" },
    ],
  },
  {
    title: "Operacao",
    items: [
      { label: "Calendario", href: "/anunciante/calendario", iconClass: "icon-calendar" },
      { label: "Financeiro", href: "/anunciante/financeiro", iconClass: "icon-wallet" },
      { label: "Equipe", href: "/anunciante/equipe", iconClass: "icon-people" },
    ],
  }
];

const isActiveLink = (pathname: string, href: string) => {
  if (href === "/leads") return pathname === "/leads";
  if (href === "/anunciante/imoveis") {
    return pathname === href || pathname.startsWith(`${href}/`);
  }
  return pathname === href || pathname.startsWith(`${href}/`);
};

export function AdvertiserShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [pendingTasksCount, setPendingTasksCount] = useState(0);
  const unreadCount = useMemo(
    () => notifications.filter((item) => item.unread).length,
    [notifications]
  );
  const unreadNotifications = useMemo(
    () => notifications.filter((item) => item.unread),
    [notifications]
  );

  useEffect(() => {
    if (!session?.user?.id) return;
    const loadNotifications = async () => {
      try {
        const response = await fetch("/api/notifications");
        if (!response.ok) return;
        const data = (await response.json()) as {
          notifications: Array<
            Omit<NotificationItem, "unread"> & { readAt: string | null }
          >;
        };
        setNotifications(
          data.notifications.map((item) => ({
            ...item,
            unread: !item.readAt,
          }))
        );
      } catch {
        // ignore
      }
    };
    loadNotifications();
  }, [session?.user?.id]);

  useEffect(() => {
    if (!session?.user?.id) return;
    const loadPendingTasks = async () => {
      try {
        const response = await fetch("/api/advertiser/tasks?period=30");
        if (!response.ok) return;
        const data = (await response.json()) as { tasks?: unknown[] };
        setPendingTasksCount(data.tasks?.length ?? 0);
      } catch {
        setPendingTasksCount(0);
      }
    };
    loadPendingTasks();
  }, [session?.user?.id]);

  useEffect(() => {
    if (!session?.user?.id) return;
    const socketUrl =
      process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:3001";
    const socket = io(socketUrl, {
      transports: ["websocket", "polling"],
      withCredentials: true,
    });
    socket.emit("joinUserRoom", { userId: session.user.id });
    socket.on("notification", (payload: NotificationItem) => {
      setNotifications((prev) => [
        { ...payload, unread: true },
        ...prev,
      ]);
    });
    return () => {
      socket.disconnect();
    };
  }, [session?.user?.id]);

  const markAsRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, unread: false } : item))
    );
    try {
      await fetch(`/api/notifications/${id}/read`, { method: "PATCH" });
    } catch {
      // ignore
    }
  };

  const handleMarkAsRead = async (
    event: React.MouseEvent<HTMLButtonElement>,
    id: string
  ) => {
    event.preventDefault();
    event.stopPropagation();
    await markAsRead(id);
  };

  return (
    <div
      className={cn(
        "wrapper",
        isSidebarCollapsed && "aside-collapsed",
        sidebarOpen && "aside-toggled"
      )}
    >
      {sidebarOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-20 bg-slate-950/40 d-md-none"
          onClick={() => setSidebarOpen(false)}
          aria-label="Fechar menu"
        />
      ) : null}

      <header className="topnavbar-wrapper">
        <nav className="navbar topnavbar">
          <div className="navbar-header">
            <Link className="navbar-brand" href="/anunciante/dashboard">
              <div className="brand-logo">
                <img className="img-fluid" src="/admin/img/logo.png" alt="Logo" />
              </div>
              <div className="brand-logo-collapsed">
                <img
                  className="img-fluid"
                  src="/admin/img/logo-single.png"
                  alt="Logo"
                />
              </div>
            </Link>
          </div>

          <ul className="navbar-nav mr-auto flex-row">
            <li className="nav-item">
              <a
                href="#"
                className="nav-link d-none d-md-block d-lg-block d-xl-block"
                onClick={(event) => {
                  event.preventDefault();
                  setIsSidebarCollapsed((prev) => !prev);
                }}
                data-toggle-state="aside-collapsed"
                data-trigger-resize=""
              >
                <em className="fas fa-bars" />
              </a>
              <a
                href="#"
                className="nav-link sidebar-toggle d-md-none"
                onClick={(event) => {
                  event.preventDefault();
                  setSidebarOpen(true);
                }}
                data-toggle-state="aside-toggled"
                data-no-persist="true"
              >
                <em className="fas fa-bars" />
              </a>
            </li>
            <li className="nav-item d-none d-md-block">
              <a className="nav-link" id="user-block-toggle" href="#user-block" data-toggle="collapse">
                <em className="icon-user" />
              </a>
            </li>
            <li className="nav-item d-none d-md-block">
              <a className="nav-link" href="#" title="Lock screen">
                <em className="icon-lock" />
              </a>
            </li>
          </ul>

          <ul className="navbar-nav flex-row">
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
            <li className="nav-item dropdown dropdown-list">
              <a
                href="#"
                className="nav-link dropdown-toggle dropdown-toggle-nocaret"
                data-toggle="dropdown"
                onClick={(event) => {
                  event.preventDefault();
                  setIsNotificationsOpen((prev) => !prev);
                }}
              >
                <em className="icon-bell" />
                {unreadCount > 0 ? (
                  <span className="badge badge-danger">{unreadCount}</span>
                ) : null}
              </a>
              {isNotificationsOpen ? (
                <div className="dropdown-menu dropdown-menu-right animated flipInX show">
                  <div className="dropdown-item">
                    <div className="list-group">
                      {unreadNotifications.length ? (
                        unreadNotifications.slice(0, 5).map((item) => (
                          <a
                            key={item.id}
                            href={item.href ?? "/leads"}
                            className="list-group-item list-group-item-action"
                            onClick={(event) => {
                              event.preventDefault();
                              markAsRead(item.id);
                            }}
                          >
                            <div className="media">
                              <div className="align-self-start mr-2">
                                <em
                                  className={`fa fa-${
                                    item.type === "visit" ? "calendar" : "comment"
                                  } fa-2x text-info`}
                                />
                              </div>
                              <div className="media-body">
                                <p className="m-0">{item.title}</p>
                                <p className="m-0 text-muted text-sm">
                                  {item.body}
                                </p>
                              </div>
                            </div>
                          </a>
                        ))
                      ) : (
                        <div className="list-group-item list-group-item-action">
                          <div className="media">
                            <div className="media-body">
                              <p className="m-0">Sem novas notificações</p>
                              <p className="m-0 text-muted text-sm">
                                Tudo atualizado por aqui.
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                      {unreadNotifications.length > 5 ? (
                        <div className="list-group-item list-group-item-action">
                          <span className="d-flex align-items-center">
                            <span className="text-sm">Mais notificações</span>
                            <span className="badge badge-danger ml-auto">
                              {unreadNotifications.length}
                            </span>
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              ) : null}
            </li>
            <li className="nav-item">
              <a
                className="nav-link"
                href="#"
                data-toggle-state="offsidebar-open"
                data-no-persist="true"
              >
                <em className="icon-notebook" />
              </a>
            </li>
          </ul>

          <form className="navbar-form" role="search">
            <div className="form-group">
              <input className="form-control" type="text" placeholder="Type and hit enter ..." />
              <div className="fas fa-times navbar-form-close" data-search-dismiss="" />
            </div>
            <button className="d-none" type="submit">
              Submit
            </button>
          </form>
        </nav>
      </header>

      <aside className="aside-container">
        <div className="aside-inner">
          <nav className="sidebar" data-sidebar-anyclick-close="">
            <ul className="sidebar-nav">
              <li className="nav-heading">
                <span>Atalhos</span>
              </li>
              <li className={isActiveLink(pathname, "/anunciante/imoveis/novo") ? "active" : ""}>
                <Link href="/anunciante/imoveis/novo">
                  <em className="icon-plus" />
                  <span>Novo anuncio</span>
                </Link>
              </li>

              {navSections.map((section) => (
                <Fragment key={section.title}>
                  <li className="nav-heading">
                    <span>{section.title}</span>
                  </li>
                  {section.items.map((item) => {
                    const active = isActiveLink(pathname, item.href);
                    const showTaskBadge =
                      item.href === "/anunciante/tarefas" &&
                      pendingTasksCount > 0;
                    return (
                      <li key={item.href} className={active ? "active" : ""}>
                        <Link href={item.href}>
                          {showTaskBadge ? (
                            <div className="float-right badge badge-warning">
                              {pendingTasksCount}
                            </div>
                          ) : null}
                          <em className={item.iconClass} />
                          <span>{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </Fragment>
              ))}
            </ul>
          </nav>
        </div>
      </aside>

      <section className="section-container">
        <div className="content-wrapper">{children}</div>
      </section>

      <footer className="footer-container">
        <span>&copy; 2026 ProperIA</span>
      </footer>
    </div>
  );
}
