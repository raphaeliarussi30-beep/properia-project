"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { io, type Socket } from "socket.io-client";
import {
  CalendarClock,
  CloudSun,
  ClipboardList,
  Flame,
  Hand,
  Info,
  Snowflake,
} from "lucide-react";


type ConversationItem = {
  id: string;
  organizationId: string | null;
  assignedAgent: { id: string; name: string | null; image?: string | null } | null;
  aiSummary: string | null;
  aiLeadScore: number | null;
  aiPreferences: Record<string, unknown> | null;
  status: string;
  nextFollowUpAt?: string | null;
  nextVisitAt?: string | null;
  listing: { id: string; title: string; price?: number | null };
  client: { id: string; name: string | null; email?: string | null; image?: string | null };
  lastMessage: string | null;
  lastMessageAt: string | null;
  lastMessageSenderId: string | null;
  unread?: boolean;
};

type ChatMessage = {
  id: string;
  conversationId?: string;
  senderId: string;
  body: string;
  createdAt: string;
  isAuto?: boolean;
};

const socketUrl =
  process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:3001";
const SLA_THRESHOLD_MINUTES = 2;

const formatTime = (value: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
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

const formatDaysUntil = (value: string | null | undefined) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTarget = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );
  const diffMs = startOfTarget.getTime() - startOfToday.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return " (hoje)";
  if (diffDays > 0) return ` (em ${diffDays} dia${diffDays > 1 ? "s" : ""})`;
  const pastDays = Math.abs(diffDays);
  return ` (atrasado ${pastDays} dia${pastDays > 1 ? "s" : ""})`;
};

const formatDateInput = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatTimeInput = (date: Date) => {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
};

const scoreTone = (score: number) => {
  if (score >= 61) return "bg-sky-100 text-sky-700";
  if (score >= 31) return "bg-amber-100 text-amber-700";
  return "bg-zinc-200 text-zinc-600";
};

const getAvatarSrc = (image: string | null | undefined) => {
  if (!image) return "/admin/img/dummy.png";
  const trimmed = image.trim();
  return trimmed.length ? trimmed : "/admin/img/dummy.png";
};

const statusLabels: Record<string, string> = {
  NEW: "Novo",
  ACTIVE: "Ativo",
  COLD: "Frio",
  VISIT: "Visita",
  OFFER: "Proposta",
  WON: "Ganho",
  LOST: "Perdido",
  ARCHIVED: "Arquivado",
};

const statusTone = (status: string) => {
  switch (status) {
    case "WON":
      return "bg-sky-100 text-sky-700";
    case "LOST":
      return "bg-rose-100 text-rose-700";
    case "OFFER":
      return "bg-sky-100 text-sky-700";
    case "VISIT":
      return "bg-amber-100 text-amber-700";
    case "COLD":
      return "bg-zinc-200 text-zinc-600";
    case "ACTIVE":
      return "bg-sky-50 text-sky-700";
    default:
      return "bg-zinc-100 text-zinc-600";
  }
};

const getMinutesSince = (value: string | null) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const diffMs = Date.now() - date.getTime();
  return Math.max(0, Math.floor(diffMs / 60000));
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-PT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(value);

const parseCurrencyInput = (value: string) => {
  const digits = value.replace(/[^\d]/g, "");
  if (!digits) return 0;
  return Number(digits);
};

const parseNumberWithSuffix = (input: string) => {
  const cleaned = input.replace(",", ".").toLowerCase();
  const value = Number(cleaned.replace(/[^\d.]/g, ""));
  if (Number.isNaN(value)) return null;
  if (cleaned.includes("m")) return Math.round(value * 1_000_000);
  if (cleaned.includes("k")) return Math.round(value * 1_000);
  return Math.round(value);
};

const extractEntryFromText = (text: string | null) => {
  if (!text) return null;
  if (!text.toLowerCase().includes("entrada")) return null;
  const match = text.match(/(\d+[.,]?\d*)\s*(k|m)?/i);
  if (!match) return null;
  return parseNumberWithSuffix(match[0]);
};

const getLeadScore = (
  conversation: ConversationItem,
  currentUserId?: string
) => {
  const preferences = (conversation.aiPreferences ??
    {}) as Record<string, unknown>;
  let score = 0;

  const requestedVisit =
    preferences.requestedVisit === true ||
    Boolean(conversation.lastMessage?.toLowerCase().includes("visita"));
  if (requestedVisit) score += 30;

  const budget =
    typeof preferences.budget === "number" ||
    typeof preferences.entrada === "number" ||
    typeof preferences.downPayment === "number" ||
    Boolean(extractEntryFromText(conversation.aiSummary ?? null)) ||
    Boolean(extractEntryFromText(conversation.lastMessage ?? null));
  if (budget) score += 25;

  const respondedInChat =
    Boolean(conversation.lastMessageSenderId) &&
    conversation.lastMessageSenderId !== currentUserId;
  if (respondedInChat) score += 20;

  if (preferences.openedListing === true) score += 15;
  if (preferences.simulatedFinance === true) score += 15;

  const timeOnPageSeconds =
    typeof preferences.timeOnPageSeconds === "number"
      ? preferences.timeOnPageSeconds
      : null;
  if (timeOnPageSeconds && timeOnPageSeconds > 120) score += 10;

  if (preferences.returnedListing === true) score += 10;
  if (preferences.sentDocuments === true) score += 10;
  if (preferences.clickedSchedule === true) score += 10;

  const lastMessageAt = conversation.lastMessageAt
    ? new Date(conversation.lastMessageAt)
    : null;
  const waitingClient =
    conversation.lastMessageSenderId === currentUserId &&
    lastMessageAt &&
    Date.now() - lastMessageAt.getTime() >= 48 * 60 * 60 * 1000;
  if (waitingClient) score -= 20;

  if (preferences.genericQuestions === true) score -= 10;
  if (preferences.manyListings === true) score -= 10;

  return Math.max(0, Math.min(100, score));
};

const getLeadTier = (score: number) => {
  if (score >= 61) return "hot";
  if (score >= 31) return "warm";
  return "cold";
};

const leadScoreTooltip =
  "Cálculo do score: +30 visita solicitada, +25 orçamento/entrada, +20 cliente respondeu, +15 abriu anúncio, +15 simulou financiamento, +10 tempo na página >2 min, +10 voltou ao anúncio, +10 enviou documentos, +10 clicou em agendar. Penalidades: -20 se está esperando cliente há 48h, -10 perguntas genéricas, -10 muitos anúncios. Faixas: quente ≥61, morno 31–60, frio ≤30.";

export default function LeadsPage() {
  const { data: session, status } = useSession();
  const searchParams = useSearchParams();
  const isAuthenticated = status === "authenticated";
  const [mobileTab, setMobileTab] = useState<"list" | "chat">("list");
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageInput, setMessageInput] = useState("");
  const [listingFilter, setListingFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [assignableMembers, setAssignableMembers] = useState<
    { id: string; name: string | null }[]
  >([]);
  const [canAssign, setCanAssign] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [pendingAssignedAgentId, setPendingAssignedAgentId] = useState("");
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");
  const [scheduleNotes, setScheduleNotes] = useState("");
  const [scheduleClientEmail, setScheduleClientEmail] = useState("");
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [scheduleSuccess, setScheduleSuccess] = useState(false);
  const [isFinanceOpen, setIsFinanceOpen] = useState(false);
  const [financeConsent, setFinanceConsent] = useState(false);
  const [closeLeadOpen, setCloseLeadOpen] = useState(false);
  const [closeLeadStatus, setCloseLeadStatus] = useState<"WON" | "LOST" | "ARCHIVED">(
    "WON"
  );
  const [financeEntry, setFinanceEntry] = useState("");
  const [financeYears, setFinanceYears] = useState("30");
  const [financeRate, setFinanceRate] = useState("4.5");
  const [isFollowupOpen, setIsFollowupOpen] = useState(false);
  const [followupDate, setFollowupDate] = useState("");
  const [followupTime, setFollowupTime] = useState("");
  const [followupError, setFollowupError] = useState<string | null>(null);
  const [followupSuccess, setFollowupSuccess] = useState(false);
  const [showLeadDetails, setShowLeadDetails] = useState(false);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoReplySentRef = useRef<Set<string>>(new Set());

  const activeConversation = useMemo(
    () => conversations.find((item) => item.id === activeConversationId),
    [activeConversationId, conversations]
  );

  useEffect(() => {
    setPendingAssignedAgentId(activeConversation?.assignedAgent?.id ?? "");
  }, [activeConversation?.assignedAgent?.id, activeConversationId]);

  const listingOptions = useMemo(() => {
    const unique = new Map<string, string>();
    conversations.forEach((item) => {
      if (!unique.has(item.listing.id)) {
        unique.set(item.listing.id, item.listing.title);
      }
    });
    return Array.from(unique.entries()).map(([id, title]) => ({ id, title }));
  }, [conversations]);

  const filteredConversations = useMemo(() => {
    return conversations.filter((item) => {
      if (listingFilter !== "all" && item.listing.id !== listingFilter) {
        return false;
      }
      if (statusFilter === "all") return true;
      const hasUnread = Boolean(item.unread);
      return statusFilter === "unread" ? hasUnread : !hasUnread;
    });
  }, [conversations, listingFilter, session?.user?.id, statusFilter]);

  const sortedConversations = useMemo(() => {
    const scored = filteredConversations.map((item) => {
      const minutesSince = getMinutesSince(item.lastMessageAt);
      const lastSenderIsClient =
        item.lastMessageSenderId &&
        item.lastMessageSenderId !== session?.user?.id;
      const slaOverdue =
        lastSenderIsClient &&
        minutesSince !== null &&
        minutesSince >= SLA_THRESHOLD_MINUTES;
      const score = getLeadScore(item, session?.user?.id);
      const recency = item.lastMessageAt
        ? new Date(item.lastMessageAt).getTime()
        : 0;
      const priority =
        (item.unread ? 1000 : 0) +
        (slaOverdue ? 600 : 0) +
        score +
        recency / 100000000;
      return { item, priority };
    });
    return scored
      .sort((a, b) => b.priority - a.priority)
      .map((entry) => entry.item);
  }, [filteredConversations, session?.user?.id]);

  const quickActions = [
    {
      label: "Agendar visita",
      message: "Podemos agendar uma visita? Qual o melhor dia e horario?",
      type: "schedule",
      icon: CalendarClock,
    },
    {
      label: "Agendar follow-up",
      message: "Combinado! Vou te chamar novamente no dia combinado.",
      type: "followup",
      icon: CalendarClock,
    },
    {
      label: "Ver lead",
      message: "",
      type: "details",
      icon: ClipboardList,
    },
    {
      label: "Simular financiamento",
      message:
        "Posso simular o financiamento? Me envie renda aproximada e entrada.",
      type: "finance",
      icon: Hand,
    },
    {
      label: "Enviar ficha",
      message:
        "Vou enviar a ficha completa do imovel. Prefere email ou WhatsApp?",
      icon: Hand,
    },
  ];

  const openScheduleModal = () => {
    setScheduleDate("");
    setScheduleTime("");
    setScheduleNotes("");
    setScheduleClientEmail(activeConversation?.client.email ?? "");
    setScheduleError(null);
    setScheduleSuccess(false);
    setIsScheduleOpen(true);
  };

  const openFinanceModal = () => {
    const preferences = (activeConversation?.aiPreferences ??
      {}) as Record<string, unknown>;
    const entryFromAi =
      typeof preferences.entrada === "number"
        ? preferences.entrada
        : typeof preferences.downPayment === "number"
          ? preferences.downPayment
          : extractEntryFromText(activeConversation?.aiSummary ?? null) ??
            extractEntryFromText(activeConversation?.lastMessage ?? null);
    const entryValue =
      entryFromAi && entryFromAi > 0 ? formatCurrency(entryFromAi) : "";
    setFinanceEntry(entryValue);
    setFinanceYears("30");
    setFinanceRate("4.5");
    setFinanceConsent(false);
    setIsFinanceOpen(true);
  };

  const openFollowupModal = () => {
    const current = activeConversation?.nextFollowUpAt
      ? new Date(activeConversation.nextFollowUpAt)
      : null;
    setFollowupDate(current ? formatDateInput(current) : "");
    setFollowupTime(current ? formatTimeInput(current) : "");
    setFollowupError(null);
    setFollowupSuccess(false);
    setIsFollowupOpen(true);
  };

  const handleFollowupSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeConversationId) return;
    if (!followupDate || !followupTime) {
      setFollowupError("Selecione data e horario.");
      return;
    }
    setFollowupError(null);

    const followupAt = new Date(`${followupDate}T${followupTime}:00`);
    if (Number.isNaN(followupAt.getTime())) {
      setFollowupError("Data invalida.");
      return;
    }

    const response = await fetch(
      `/api/advertiser/conversations/${activeConversationId}/followup`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nextFollowUpAt: followupAt.toISOString() }),
      }
    );

    if (!response.ok) {
      setFollowupError("Nao foi possivel salvar o follow-up.");
      return;
    }

    setConversations((prev) =>
      prev.map((item) =>
        item.id === activeConversationId
          ? { ...item, nextFollowUpAt: followupAt.toISOString() }
          : item
      )
    );
    setFollowupSuccess(true);
    setIsFollowupOpen(false);
    setToast({
      type: "success",
      message: `Follow-up criado para ${formatDateTime(
        followupAt.toISOString()
      )}.`,
    });
    setTimeout(() => setToast(null), 3000);
  };

  const clearFollowup = async () => {
    if (!activeConversationId) return;
    const response = await fetch(
      `/api/advertiser/conversations/${activeConversationId}/followup`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nextFollowUpAt: null }),
      }
    );
    if (!response.ok) {
      setFollowupError("Nao foi possivel remover o follow-up.");
      return;
    }
    setConversations((prev) =>
      prev.map((item) =>
        item.id === activeConversationId
          ? { ...item, nextFollowUpAt: null }
          : item
      )
    );
    setFollowupSuccess(true);
    setIsFollowupOpen(false);
  };

  const handleScheduleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeConversation?.listing.id) return;
    if (!scheduleClientEmail) {
      setScheduleError("Informe o email do cliente.");
      return;
    }
    if (!scheduleDate || !scheduleTime) {
      setScheduleError("Selecione data e horario.");
      return;
    }
    setScheduleError(null);

    const scheduledAt = new Date(`${scheduleDate}T${scheduleTime}:00`);
    if (Number.isNaN(scheduledAt.getTime())) {
      setScheduleError("Data ou horario invalidos.");
      return;
    }

    const response = await fetch("/api/advertiser/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingId: activeConversation.listing.id,
        clientEmail: scheduleClientEmail,
        scheduledAt: scheduledAt.toISOString(),
        notes: scheduleNotes || null,
      }),
    });

    if (!response.ok) {
      setScheduleError("Nao foi possivel agendar a visita.");
      return;
    }

    const formattedDate = scheduledAt.toLocaleDateString("pt-PT", {
      day: "2-digit",
      month: "long",
    });
    const formattedTime = scheduledAt.toLocaleTimeString("pt-PT", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const confirmationMessage = `Visita agendada para ${formattedDate} as ${formattedTime}.${
      scheduleNotes ? ` Observacoes: ${scheduleNotes}` : ""
    }`;
    if (socketRef.current && session?.user?.id) {
      socketRef.current.emit("sendMessage", {
        conversationId: activeConversation.id,
        senderId: session.user.id,
        body: confirmationMessage,
      });
    }

    setScheduleSuccess(true);
    setIsScheduleOpen(false);
    setToast({
      type: "success",
      message: `Visita agendada com sucesso: ${
        activeConversation?.client.name ?? "Cliente"
      } • ${
        activeConversation?.listing.title ?? "Imovel"
      } • ${formattedDate} as ${formattedTime}.`,
    });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    const loadConversations = async () => {
      const response = await fetch("/api/advertiser/conversations");
      if (!response.ok) return;
      const data = (await response.json()) as {
        conversations?: ConversationItem[];
      };
      if (!active) return;
      setConversations(data.conversations ?? []);
      if (!activeConversationId && data.conversations?.length) {
        setActiveConversationId(data.conversations[0].id);
      }
    };
    loadConversations();
    return () => {
      active = false;
    };
  }, [activeConversationId, isAuthenticated]);

  useEffect(() => {
    const targetId = searchParams.get("conversationId");
    if (!targetId || !conversations.length) return;
    if (activeConversationId === targetId) return;
    const exists = conversations.some((item) => item.id === targetId);
    if (!exists) return;
    setActiveConversationId(targetId);
  }, [activeConversationId, conversations, searchParams]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    const loadMembers = async () => {
      const response = await fetch("/api/organization/members");
      if (!response.ok) {
        if (active) {
          setCanAssign(false);
          setAssignableMembers([]);
        }
        return;
      }
      const data = (await response.json()) as {
        members?: { user: { id: string; name: string | null } }[];
      };
      if (!active) return;
      const members =
        data.members?.map((member) => ({
          id: member.user.id,
          name: member.user.name,
        })) ?? [];
      setAssignableMembers(members);
      setCanAssign(true);
    };
    loadMembers();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !session?.user?.id) return;
    const socket = io(socketUrl, {
      transports: ["websocket", "polling"],
      withCredentials: true,
    });
    socketRef.current = socket;

    socket.on("message", (message: ChatMessage) => {
      if (!message.conversationId) return;
      setConversations((prev) =>
        prev.map((item) =>
          item.id === message.conversationId
            ? {
                ...item,
                lastMessage: message.body,
                lastMessageAt: message.createdAt,
                lastMessageSenderId: message.senderId,
              }
            : item
        )
      );
      if (message.conversationId === activeConversationId) {
        setMessages((prev) => [...prev, message]);
      }
    });

    socket.on(
      "typing",
      (payload: { conversationId?: string; senderId?: string; isTyping?: boolean }) => {
        if (!payload?.conversationId) return;
        if (payload.conversationId !== activeConversationId) return;
        if (payload.senderId === session?.user?.id) return;
        setIsTyping(Boolean(payload.isTyping));
      }
    );

    return () => {
      socket.disconnect();
    };
  }, [activeConversationId, isAuthenticated, session?.user?.id]);

  useEffect(() => {
    if (!activeConversation || !activeConversationId || !session?.user?.id) {
      return;
    }
    const lastSenderIsClient =
      activeConversation.lastMessageSenderId &&
      activeConversation.lastMessageSenderId !== session.user.id;
    if (!lastSenderIsClient || !activeConversation.lastMessageAt) {
      return;
    }
    const minutesSince = getMinutesSince(activeConversation.lastMessageAt);
    if (minutesSince === null) return;

    const sendAutoReply = () => {
      if (autoReplySentRef.current.has(activeConversationId)) return;
      autoReplySentRef.current.add(activeConversationId);
      setMessages((prev) => [
        ...prev,
        {
          id: `auto-${activeConversationId}`,
          conversationId: activeConversationId,
          senderId: "system",
          body:
            "Mensagem automatica: ja recebemos sua solicitacao e vamos responder em instantes.",
          createdAt: new Date().toISOString(),
          isAuto: true,
        },
      ]);
    };

    if (minutesSince >= SLA_THRESHOLD_MINUTES) {
      sendAutoReply();
      return;
    }

    const delayMs =
      (SLA_THRESHOLD_MINUTES - minutesSince) * 60 * 1000 + 250;
    const timeout = setTimeout(sendAutoReply, delayMs);
    return () => clearTimeout(timeout);
  }, [
    activeConversation,
    activeConversationId,
    session?.user?.id,
  ]);

  useEffect(() => {
    if (
      !socketRef.current ||
      !activeConversationId ||
      !session?.user?.id ||
      !isAuthenticated
    ) {
      return;
    }

    socketRef.current.emit(
      "joinConversationById",
      {
        conversationId: activeConversationId,
        userId: session.user.id,
      },
      (payload: { messages?: ChatMessage[] }) => {
        setMessages(payload?.messages ?? []);
      }
    );
    setConversations((prev) =>
      prev.map((item) =>
        item.id === activeConversationId ? { ...item, unread: false } : item
      )
    );
  }, [activeConversationId, isAuthenticated, session?.user?.id]);

  const handleSend = () => {
    if (!messageInput.trim() || !socketRef.current || !session?.user?.id) return;
    if (!activeConversationId) return;
    socketRef.current.emit("sendMessage", {
      conversationId: activeConversationId,
      senderId: session.user.id,
      body: messageInput.trim(),
    });
    setMessageInput("");
  };

  const handleTyping = (value: string) => {
    setMessageInput(value);
    if (!socketRef.current || !session?.user?.id || !activeConversationId) return;
    socketRef.current.emit("typing", {
      conversationId: activeConversationId,
      senderId: session.user.id,
      isTyping: true,
    });
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      socketRef.current?.emit("typing", {
        conversationId: activeConversationId,
        senderId: session.user.id,
        isTyping: false,
      });
    }, 900);
  };

  const updateConversation = async (payload: {
    assignedAgentId?: string | null;
    status?: string;
  }) => {
    if (!activeConversationId) return;
    setAssigning(true);
    const response = await fetch(
      `/api/advertiser/conversations/${activeConversationId}/assign`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    if (response.ok) {
      const data = (await response.json()) as {
        conversation?: {
          id: string;
          status?: string;
          assignedAgent: { id: string; name: string | null } | null;
        };
      };
      setConversations((prev) =>
        prev.map((item) =>
          item.id === activeConversationId
            ? {
                ...item,
                assignedAgent: data.conversation?.assignedAgent ?? item.assignedAgent,
                status: data.conversation?.status ?? item.status,
              }
            : item
        )
      );
    }
    setAssigning(false);
  };

  const requestCloseLead = (status: "WON" | "LOST" | "ARCHIVED") => {
    setCloseLeadStatus(status);
    setCloseLeadOpen(true);
  };

  const handleStatusChange = (nextStatus: string) => {
    if (!nextStatus) return;
    if (nextStatus === "WON" || nextStatus === "LOST" || nextStatus === "ARCHIVED") {
      requestCloseLead(nextStatus);
      return;
    }
    updateConversation({ status: nextStatus });
  };

  return (
    <div className="content-wrapper">
      <div className="content-heading">
        <div>
          Leads
          <small>Conversas e mensagens com clientes</small>
        </div>
      </div>

      <div className="card card-default d-md-none">
        <div className="card-body">
          <div className="btn-group btn-group-toggle d-flex">
            <button
              type="button"
              className={`btn ${mobileTab === "list" ? "btn-primary" : "btn-outline-primary"}`}
              onClick={() => setMobileTab("list")}
            >
              Conversas
            </button>
            <button
              type="button"
              className={`btn ${mobileTab === "chat" ? "btn-primary" : "btn-outline-primary"}`}
              onClick={() => setMobileTab("chat")}
            >
              Chat
            </button>
          </div>
        </div>
      </div>

      <div className="row">
        <div className={`col-xl-4 ${mobileTab === "chat" ? "d-none d-md-block" : ""}`}>
          <div className="card card-default">
            <div className="card-body d-flex flex-column" style={{ minHeight: 520 }}>
              <div className="d-flex align-items-center justify-content-between mb-3">
                <h3 className="h5 m-0">Conversas</h3>
                <span className="text-muted text-sm">
                  {filteredConversations.length} conversas
                </span>
              </div>
              <div className="form-row">
                <div className="form-group col-md-6">
                  <label>Imóvel</label>
                  <select
                    className="form-control form-control-sm"
                    value={listingFilter}
                    onChange={(event) => setListingFilter(event.target.value)}
                    aria-label="Filtrar por imovel"
                  >
                    <option value="all">Todos</option>
                    {listingOptions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group col-md-6">
                  <label>Status</label>
                  <select
                    className="form-control form-control-sm"
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    aria-label="Filtrar por status"
                  >
                    <option value="all">Todos</option>
                    <option value="unread">Não lidas</option>
                    <option value="answered">Respondidas</option>
                  </select>
                </div>
              </div>
              <div className="list-group" style={{ flex: 1, overflowY: "auto", maxHeight: "calc(100vh - 360px)" }}>
                {sortedConversations.map((item) => {
                  const isActive = activeConversationId === item.id;
                  const isNew = Boolean(item.unread);
                  const minutesSince = getMinutesSince(item.lastMessageAt);
                  const showSla =
                    minutesSince !== null &&
                    item.lastMessageSenderId !== session?.user?.id &&
                    minutesSince >= SLA_THRESHOLD_MINUTES;
                  const leadScore = getLeadScore(item, session?.user?.id);
                  const mutedText = isActive ? "text-white" : "text-muted";
                  return (
                    <button
                      key={item.id}
                      className={`list-group-item list-group-item-action ${isActive ? "bg-info text-white border-info" : ""}`}
                      onClick={() => {
                        setActiveConversationId(item.id);
                        setMobileTab("chat");
                      }}
                    >
                      <div className="media">
                        <img
                          className="align-self-center mr-3 rounded-circle thumb48"
                          src={getAvatarSrc(item.client.image)}
                          alt="Cliente"
                        />
                        <div className={`media-body text-truncate ${isActive ? "text-white" : ""}`}>
                          <div className="d-flex justify-content-between">
                            <strong>{item.client.name ?? "Cliente"}</strong>
                            <small className={mutedText}>
                              {formatTime(item.lastMessageAt)}
                            </small>
                          </div>
                          <small className={`${mutedText} d-block text-truncate`}>
                            {item.listing.title}
                          </small>
                          <div className="mt-2">
                            {showSla ? (
                              <span className="badge badge-warning mr-2">
                                Sem resposta há {minutesSince} min
                              </span>
                            ) : null}
                            <span className={`badge ${isActive ? "badge-light text-info" : "badge-info"} mr-2`}>
                              {statusLabels[item.status] ?? item.status}
                            </span>
                            <span className={`badge ${isActive ? "badge-light text-dark" : "badge-secondary"}`}>
                              Score {leadScore}%
                            </span>
                            {isNew ? <span className="badge badge-primary ml-2">Novo</span> : null}
                          </div>
                          {item.organizationId && item.assignedAgent ? (
                            <div className={`${mutedText} text-xs mt-2`}>
                              Atribuído a {item.assignedAgent.name ?? "Sem nome"}
                            </div>
                          ) : null}
                          <div className={`${mutedText} text-sm mt-2 text-truncate`}>
                            {item.lastMessage ?? "Sem mensagens ainda"}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
                {!filteredConversations.length ? (
                  <div className="list-group-item text-muted">Nenhuma conversa ainda.</div>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        <div className={`col-xl-8 ${mobileTab === "list" ? "d-none d-md-block" : ""}`}>
          <div className="card card-default">
            <div className="card-header">
              <div className="d-flex flex-wrap justify-content-between align-items-start">
                <div>
                  <h4 className="m-0">
                    {activeConversation?.client.name ?? "Selecione uma conversa"}
                  </h4>
                  <small className="text-muted">
                    {activeConversation?.listing.title ?? ""}
                  </small>
                </div>
                {activeConversation ? (
                  <div className="d-flex flex-wrap align-items-center mt-2 mt-md-0">
                    <span className="badge badge-warning mr-2">
                      {activeConversation.nextFollowUpAt
                        ? `Follow-up: ${formatDateTime(activeConversation.nextFollowUpAt)}${formatDaysUntil(activeConversation.nextFollowUpAt)}`
                        : "Sem follow-up"}
                    </span>
                    <span className="badge badge-info mr-2">
                      {activeConversation.nextVisitAt
                        ? `Visita: ${formatDateTime(activeConversation.nextVisitAt)}`
                        : "Sem visita"}
                    </span>
                    <select
                      className="form-control form-control-sm w-auto mr-2"
                      value={activeConversation.status}
                      onChange={(event) => handleStatusChange(event.target.value)}
                      aria-label="Atualizar status do lead"
                    >
                      <option value="NEW">Novo</option>
                      <option value="ACTIVE">Ativo</option>
                      <option value="COLD">Frio</option>
                      <option value="VISIT">Visita</option>
                      <option value="OFFER">Proposta</option>
                      <option value="WON">Ganho</option>
                      <option value="LOST">Perdido</option>
                      <option value="ARCHIVED">Arquivado</option>
                    </select>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary"
                      onClick={() => requestCloseLead("WON")}
                    >
                      Fechar lead
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
            <div className="card-body d-flex flex-column" style={{ minHeight: 520 }}>
              <div style={{ flex: 1, overflowY: "auto", maxHeight: "calc(100vh - 360px)" }}>
                {messages.map((message) => {
                  const isMine = message.senderId === session?.user?.id;
                  return (
                    <div
                      key={message.id}
                      className={`d-flex mb-3 ${isMine ? "flex-row-reverse text-right" : ""}`}
                    >
                      <img
                        className="rounded-circle thumb32 mx-2"
                        src={
                          isMine
                            ? getAvatarSrc(session?.user?.image)
                            : getAvatarSrc(
                                activeConversation?.client.image
                              )
                        }
                        alt="user"
                      />
                      <div style={{ maxWidth: "80%" }}>
                        {message.isAuto ? (
                          <div className="text-uppercase text-muted text-xs mb-1">Fallback automático</div>
                        ) : null}
                        <div
                          className={`p-2 rounded ${
                            isMine
                              ? "bg-primary text-white"
                              : message.isAuto
                                ? "bg-warning text-dark"
                                : "bg-light"
                          }`}
                        >
                          {message.body}
                        </div>
                        <small className="text-muted">{formatTime(message.createdAt)}</small>
                      </div>
                    </div>
                  );
                })}
                {isTyping ? (
                  <div className="d-flex mb-3">
                    <div className="p-2 rounded bg-light">
                      <span className="typing-dots">Digitando</span>
                    </div>
                  </div>
                ) : null}
                {!messages.length ? (
                  <div className="text-muted">Ainda não há mensagens nesta conversa.</div>
                ) : null}
              </div>
              <div className="border-top pt-3">
                <div className="text-uppercase text-muted text-xs mb-2">Ações rápidas</div>
                <div className="btn-group btn-group-sm flex-wrap mb-2">
                  {quickActions.map((action) => (
                    <button
                      key={action.label}
                      type="button"
                      className="btn btn-outline-primary"
                      disabled={
                        (action.type === "schedule" && Boolean(activeConversation?.nextVisitAt)) ||
                        (action.type === "followup" && Boolean(activeConversation?.nextFollowUpAt))
                      }
                      onClick={() => {
                        if (action.type === "schedule") {
                          openScheduleModal();
                          return;
                        }
                        if (action.type === "followup") {
                          openFollowupModal();
                          return;
                        }
                        if (action.type === "details") {
                          setShowLeadDetails(true);
                          return;
                        }
                        if (action.type === "finance") {
                          openFinanceModal();
                          return;
                        }
                        handleTyping(action.message);
                      }}
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
                <div className="input-group">
                  <input
                    className="form-control"
                    placeholder="Escreva sua resposta..."
                    value={messageInput}
                    onChange={(event) => handleTyping(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") handleSend();
                    }}
                  />
                  <div className="input-group-append">
                    <button className="btn btn-primary" type="button" onClick={handleSend}>
                      Enviar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
        {isScheduleOpen ? (
          <>
            <div className="modal d-block" role="dialog">
              <div className="modal-dialog modal-dialog-centered modal-lg" role="document">
                <div className="modal-content">
                  <div className="modal-header">
                    <div>
                      <h5 className="modal-title">Agendar visita</h5>
                      <small className="text-muted">
                        Confirme os dados do cliente e selecione data e horario.
                      </small>
                    </div>
                    <button type="button" className="close" onClick={() => setIsScheduleOpen(false)}>
                      <span>&times;</span>
                    </button>
                  </div>
                  <form onSubmit={handleScheduleSubmit}>
                    <div className="modal-body">
                      <div className="form-row">
                        <div className="form-group col-md-6">
                          <label>Cliente</label>
                          <input
                            className="form-control"
                            type="text"
                            value={activeConversation?.client.name ?? "Cliente"}
                            readOnly
                          />
                        </div>
                        <div className="form-group col-md-6">
                          <label>Imovel</label>
                          <input
                            className="form-control"
                            type="text"
                            value={activeConversation?.listing.title ?? "Imovel"}
                            readOnly
                          />
                        </div>
                      </div>

                      <div className="form-group">
                        <label>Email do cliente</label>
                        <input
                          className="form-control"
                          type="email"
                          value={scheduleClientEmail}
                          onChange={(event) => {
                            setScheduleClientEmail(event.target.value);
                            setScheduleError(null);
                          }}
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label>Anunciante</label>
                        <input
                          className="form-control"
                          type="text"
                          value={activeConversation?.assignedAgent?.name ?? "Nao atribuido"}
                          readOnly
                        />
                      </div>

                      <div className="form-row">
                        <div className="form-group col-md-6">
                          <label>Data</label>
                          <input
                            className="form-control"
                            type="date"
                            value={scheduleDate}
                            onChange={(event) => {
                              setScheduleDate(event.target.value);
                              setScheduleSuccess(false);
                            }}
                            required
                          />
                        </div>
                        <div className="form-group col-md-6">
                          <label>Horario</label>
                          <input
                            className="form-control"
                            type="time"
                            value={scheduleTime}
                            onChange={(event) => {
                              setScheduleTime(event.target.value);
                              setScheduleSuccess(false);
                            }}
                            required
                          />
                        </div>
                      </div>

                      <div className="form-group">
                        <label>Observacoes</label>
                        <textarea
                          className="form-control"
                          rows={3}
                          value={scheduleNotes}
                          onChange={(event) => {
                            setScheduleNotes(event.target.value);
                            setScheduleSuccess(false);
                          }}
                          placeholder="Ex: levar documentos, confirmar portaria, etc."
                        />
                      </div>

                      {scheduleSuccess ? (
                        <div className="alert alert-info mb-0">
                          Visita agendada. Voce pode enviar a confirmacao no chat.
                        </div>
                      ) : null}
                      {scheduleError ? (
                        <div className="alert alert-danger mb-0">{scheduleError}</div>
                      ) : null}
                    </div>
                    <div className="modal-footer">
                      <button type="button" className="btn btn-outline-secondary" onClick={() => setIsScheduleOpen(false)}>
                        Cancelar
                      </button>
                      <button className="btn btn-primary" type="submit">
                        Confirmar
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
            <div className="modal-backdrop show" />
          </>
        ) : null}

        {showLeadDetails && activeConversation ? (
          <>
            <div className="modal d-block" role="dialog">
              <div className="modal-dialog modal-dialog-centered modal-lg" role="document">
                <div className="modal-content">
                  <div className="modal-header">
                    <div>
                      <h5 className="modal-title">Detalhes do lead</h5>
                      <small className="text-muted">
                        Informacoes do cliente, imovel e status do lead.
                      </small>
                    </div>
                    <button type="button" className="close" onClick={() => setShowLeadDetails(false)}>
                      <span>&times;</span>
                    </button>
                  </div>
                  <div className="modal-body">
                    <div className="row">
                      <div className="col-lg-6 mb-3">
                        <div className="card card-default h-100">
                          <div className="card-body">
                            <div className="d-flex align-items-center mb-3">
                              <img
                                className="rounded-circle mr-3"
                                src={getAvatarSrc(activeConversation.client.image)}
                                alt="Cliente"
                                style={{ width: 44, height: 44, objectFit: "cover" }}
                              />
                              <div>
                                <div className="text-muted text-uppercase text-xs">Cliente</div>
                                <div className="font-weight-bold">
                                  {activeConversation.client.name ?? "Cliente"}
                                </div>
                                <div className="text-muted text-sm">
                                  {activeConversation.client.email ?? "Sem email"}
                                </div>
                              </div>
                            </div>
                            <div className="list-group list-group-flush">
                              <div className="list-group-item px-0">
                                <div className="text-muted text-xs text-uppercase">Última mensagem</div>
                                <div className="text-sm">
                                  {formatTime(activeConversation.lastMessageAt) || "Sem mensagens"}
                                </div>
                              </div>
                              <div className="list-group-item px-0">
                                <div className="text-muted text-xs text-uppercase">Status</div>
                                <span className="badge badge-info">
                                  {statusLabels[activeConversation.status] ?? activeConversation.status}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="col-lg-6 mb-3">
                        <div className="card card-default h-100">
                          <div className="card-body">
                            <div className="text-muted text-uppercase text-xs">Imóvel</div>
                            <div className="font-weight-bold mb-1">
                              {activeConversation.listing.title}
                            </div>
                            <div className="text-muted text-sm mb-3">
                              {activeConversation.listing.price
                                ? formatCurrency(activeConversation.listing.price)
                                : "Preço não informado"}
                            </div>
                            <div className="d-flex align-items-center justify-content-between">
                              <div>
                                <div className="text-muted text-uppercase text-xs">Follow-up</div>
                                <div className="text-sm">
                                  {activeConversation.nextFollowUpAt
                                    ? formatDateTime(activeConversation.nextFollowUpAt)
                                    : "Sem follow-up"}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-muted text-uppercase text-xs">Visita</div>
                                <div className="text-sm">
                                  {activeConversation.nextVisitAt
                                    ? formatDateTime(activeConversation.nextVisitAt)
                                    : "Sem visita"}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="col-lg-12">
                        <div className="card card-default">
                          <div className="card-body">
                            <div className="d-flex flex-wrap align-items-center justify-content-between">
                              <div>
                                <div className="text-muted text-uppercase text-xs">Atendimento</div>
                                <div className="text-sm">
                                  {activeConversation.assignedAgent?.name
                                    ? `Atribuído a ${activeConversation.assignedAgent.name}`
                                    : "Não atribuído"}
                                </div>
                              </div>
                              {(() => {
                                const leadScore = getLeadScore(
                                  activeConversation,
                                  session?.user?.id
                                );
                                const leadTier = getLeadTier(leadScore);
                                return (
                                  <div className="d-flex align-items-center mt-2 mt-md-0">
                                    <span className={`badge ${leadTier === "hot" ? "badge-danger" : leadTier === "warm" ? "badge-warning" : "badge-secondary"} mr-2`}>
                                      Lead score {leadScore}%
                                    </span>
                                    <span className="text-muted text-xs">
                                      {leadTier === "cold"
                                        ? "Frio"
                                        : leadTier === "warm"
                                          ? "Morno"
                                          : "Quente"}
                                    </span>
                                  </div>
                                );
                              })()}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {activeConversation.aiSummary ? (
                      <div className="alert alert-info mt-3 mb-0">
                        <div className="text-uppercase text-xs font-weight-bold">Resumo IA</div>
                        <div className="text-sm mt-2">{activeConversation.aiSummary}</div>
                      </div>
                    ) : null}
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-outline-secondary" onClick={() => setShowLeadDetails(false)}>
                      Fechar
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-backdrop show" />
          </>
        ) : null}

        {toast ? (
          <div
            className={`fixed right-6 top-6 z-50 rounded-2xl px-4 py-3 text-sm text-white shadow-lg ${
              toast.type === "success" ? "bg-emerald-600" : "bg-rose-600"
            }`}
          >
            {toast.message}
          </div>
        ) : null}

        {closeLeadOpen ? (
          <>
            <div className="modal d-block" role="dialog">
              <div className="modal-dialog modal-dialog-centered" role="document">
                <div className="modal-content">
                  <div className="modal-header">
                    <div>
                      <h5 className="modal-title">Fechar lead</h5>
                      <small className="text-muted">
                        Escolha o resultado desta negociação.
                      </small>
                    </div>
                    <button type="button" className="close" onClick={() => setCloseLeadOpen(false)}>
                      <span>&times;</span>
                    </button>
                  </div>
                  <div className="modal-body">
                    <div className="list-group">
                      <button
                        type="button"
                        className={`list-group-item list-group-item-action ${
                          closeLeadStatus === "WON" ? "active" : ""
                        }`}
                        onClick={() => setCloseLeadStatus("WON")}
                      >
                        <div className="font-weight-semibold">Ganho</div>
                        <small>Lead convertido em negócio.</small>
                      </button>
                      <button
                        type="button"
                        className={`list-group-item list-group-item-action ${
                          closeLeadStatus === "LOST" ? "active" : ""
                        }`}
                        onClick={() => setCloseLeadStatus("LOST")}
                      >
                        <div className="font-weight-semibold">Perdido</div>
                        <small>Oportunidade não avançou.</small>
                      </button>
                      <button
                        type="button"
                        className={`list-group-item list-group-item-action ${
                          closeLeadStatus === "ARCHIVED" ? "active" : ""
                        }`}
                        onClick={() => setCloseLeadStatus("ARCHIVED")}
                      >
                        <div className="font-weight-semibold">Arquivado</div>
                        <small>Fechar sem resultado imediato.</small>
                      </button>
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-outline-secondary" onClick={() => setCloseLeadOpen(false)}>
                      Cancelar
                    </button>
                    <button
                      className="btn btn-primary"
                      onClick={() => {
                        updateConversation({ status: closeLeadStatus });
                        setCloseLeadOpen(false);
                      }}
                    >
                      Confirmar
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-backdrop show" />
          </>
        ) : null}

        {isFollowupOpen ? (
          <>
            <div className="modal d-block" role="dialog">
              <div className="modal-dialog modal-dialog-centered" role="document">
                <div className="modal-content">
                  <div className="modal-header">
                    <div>
                      <h5 className="modal-title">Agendar follow-up</h5>
                      <small className="text-muted">
                        Defina quando voce vai falar com este lead de novo.
                      </small>
                    </div>
                    <button type="button" className="close" onClick={() => setIsFollowupOpen(false)}>
                      <span>&times;</span>
                    </button>
                  </div>
                  <form onSubmit={handleFollowupSubmit}>
                    <div className="modal-body">
                      <div className="form-group">
                        <label>Lead</label>
                        <input
                          className="form-control"
                          type="text"
                          value={activeConversation?.client.name ?? "Cliente"}
                          readOnly
                        />
                      </div>

                      <div className="form-row">
                        <div className="form-group col-md-6">
                          <label>Data</label>
                          <input
                            className="form-control"
                            type="date"
                            value={followupDate}
                            onChange={(event) => {
                              setFollowupDate(event.target.value);
                              setFollowupSuccess(false);
                            }}
                            required
                          />
                        </div>
                        <div className="form-group col-md-6">
                          <label>Horario</label>
                          <input
                            className="form-control"
                            type="time"
                            value={followupTime}
                            onChange={(event) => {
                              setFollowupTime(event.target.value);
                              setFollowupSuccess(false);
                            }}
                            required
                          />
                        </div>
                      </div>

                      {followupSuccess ? (
                        <div className="alert alert-info mb-0">Follow-up agendado.</div>
                      ) : null}
                      {followupError ? (
                        <div className="alert alert-danger mb-0">{followupError}</div>
                      ) : null}
                    </div>
                    <div className="modal-footer">
                      <button type="button" className="btn btn-link text-muted mr-auto" onClick={() => clearFollowup()}>
                        Remover follow-up
                      </button>
                      <button type="button" className="btn btn-outline-secondary" onClick={() => setIsFollowupOpen(false)}>
                        Cancelar
                      </button>
                      <button className="btn btn-primary" type="submit">
                        Salvar
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
            <div className="modal-backdrop show" />
          </>
        ) : null}

        {isFinanceOpen ? (
          <>
            <div className="modal d-block" role="dialog">
              <div className="modal-dialog modal-dialog-centered modal-lg" role="document">
                <div className="modal-content">
                  <div className="modal-header">
                    <div>
                      <h5 className="modal-title">Simular financiamento</h5>
                      <small className="text-muted">
                        Estimativa rapida para responder em segundos.
                      </small>
                    </div>
                    <button type="button" className="close" onClick={() => setIsFinanceOpen(false)}>
                      <span>&times;</span>
                    </button>
                  </div>

                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      const price = activeConversation?.listing.price ?? 0;
                      if (!price || !session?.user?.id) return;
                      const entryValue = parseCurrencyInput(financeEntry);
                      const years = Math.max(1, Number(financeYears) || 30);
                      const rate = Math.max(0, Number(financeRate) || 0);
                      const months = years * 12;
                      const financed = Math.max(price - entryValue, 0);
                      const monthlyRate = rate / 100 / 12;
                      const monthly =
                        monthlyRate === 0
                          ? financed / months
                          : financed *
                            (monthlyRate / (1 - Math.pow(1 + monthlyRate, -months)));
                      const requiredEntry = Math.round(price * 0.2);
                      const confirmation = `Simulacao estimada: Imovel ${formatCurrency(
                        price
                      )}, Entrada ${formatCurrency(
                        entryValue
                      )}, Prazo ${years} anos, Taxa ${rate.toFixed(
                        2
                      )}%. Prestacao mensal ~ ${formatCurrency(
                        Math.round(monthly)
                      )}. Valor financiado ${formatCurrency(
                        financed
                      )}. Entrada necessaria (20%): ${formatCurrency(
                        requiredEntry
                      )}.`;
                      socketRef.current?.emit("sendMessage", {
                        conversationId: activeConversation?.id,
                        senderId: session.user.id,
                        body: confirmation,
                      });
                      setIsFinanceOpen(false);
                    }}
                  >
                    <div className="modal-body">
                      <div className="alert alert-info">
                        ⏱️ 10 segundos pra usar. Estimativa simples (nao oficial).
                      </div>
                      <div className="form-group">
                        <label>Valor do imovel</label>
                        <input
                          className="form-control"
                          type="text"
                          value={
                            activeConversation?.listing.price
                              ? formatCurrency(activeConversation.listing.price)
                              : "Nao informado"
                          }
                          readOnly
                        />
                      </div>
                      <div className="form-row">
                        <div className="form-group col-md-4">
                          <label>Entrada</label>
                          <input
                            className="form-control"
                            type="text"
                            value={financeEntry}
                            onChange={(event) => setFinanceEntry(event.target.value)}
                            placeholder="Ex: 20.000"
                          />
                        </div>
                        <div className="form-group col-md-4">
                          <label>Prazo (anos)</label>
                          <input
                            className="form-control"
                            type="number"
                            min="1"
                            value={financeYears}
                            onChange={(event) => setFinanceYears(event.target.value)}
                          />
                        </div>
                        <div className="form-group col-md-4">
                          <label>Taxa estimada (% a.a.)</label>
                          <input
                            className="form-control"
                            type="number"
                            step="0.1"
                            min="0"
                            value={financeRate}
                            onChange={(event) => setFinanceRate(event.target.value)}
                          />
                        </div>
                      </div>

                      {activeConversation?.listing.price ? (
                        <div className="card card-default">
                          <div className="card-body">
                            {(() => {
                              const price = activeConversation.listing.price ?? 0;
                              const entryValue = parseCurrencyInput(financeEntry);
                              const years = Math.max(1, Number(financeYears) || 30);
                              const rate = Math.max(0, Number(financeRate) || 0);
                              const months = years * 12;
                              const financed = Math.max(price - entryValue, 0);
                              const monthlyRate = rate / 100 / 12;
                              const monthly =
                                monthlyRate === 0
                                  ? financed / months
                                  : financed *
                                    (monthlyRate /
                                      (1 - Math.pow(1 + monthlyRate, -months)));
                              const requiredEntry = Math.round(price * 0.2);
                              return (
                                <div className="row">
                                  <div className="col-md-4">
                                    <div className="text-muted text-uppercase small">
                                      Prestacao mensal
                                    </div>
                                    <div className="font-weight-semibold text-info">
                                      {formatCurrency(Math.round(monthly))}
                                    </div>
                                  </div>
                                  <div className="col-md-4">
                                    <div className="text-muted text-uppercase small">
                                      Valor financiado
                                    </div>
                                    <div className="font-weight-semibold">
                                      {formatCurrency(financed)}
                                    </div>
                                  </div>
                                  <div className="col-md-4">
                                    <div className="text-muted text-uppercase small">
                                      Entrada necessaria
                                    </div>
                                    <div className="font-weight-semibold">
                                      {formatCurrency(requiredEntry)}
                                    </div>
                                  </div>
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      ) : null}

                      <div className="custom-control custom-checkbox mt-3">
                        <input
                          type="checkbox"
                          className="custom-control-input"
                          id="financeConsent"
                          checked={financeConsent}
                          onChange={(event) => setFinanceConsent(event.target.checked)}
                          required
                        />
                        <label className="custom-control-label" htmlFor="financeConsent">
                          Autorizo o tratamento dos meus dados para simulação de financiamento e contato sobre esta simulação.
                        </label>
                      </div>
                    </div>
                    <div className="modal-footer">
                      <button type="button" className="btn btn-outline-secondary" onClick={() => setIsFinanceOpen(false)}>
                        Cancelar
                      </button>
                      <button className="btn btn-primary" type="submit" disabled={!activeConversation?.listing.price || !financeConsent}>
                        Enviar simulacao
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
            <div className="modal-backdrop show" />
          </>
        ) : null}
    </div>
  );
}
