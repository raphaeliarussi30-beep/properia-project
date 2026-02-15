"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { useSession } from "next-auth/react";

import { Button } from "@/components/ui/button";

type ChatMessage = {
  id: string;
  conversationId?: string;
  senderId: string;
  body: string;
  createdAt: string;
};

type ListingContactChatProps = {
  title: string;
  listingId: string;
  advertiserId?: string | null;
  variant?: "default" | "compact";
  hideHeader?: boolean;
  mobileModal?: boolean;
};

const quickReplies = [
  "Quero agendar visita",
  "Quais sao os custos mensais?",
  "O imovel aceita proposta?",
  "Tem garagem?",
];

const socketUrl =
  process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:3001";

export function ListingContactChat({
  title,
  listingId,
  advertiserId,
  variant = "default",
  hideHeader = false,
  mobileModal = false,
}: ListingContactChatProps) {
  const { data: session, status } = useSession();
  const isAuthenticated = status === "authenticated";
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const conversationRef = useRef<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const canChat = isAuthenticated && Boolean(advertiserId);

  const displayMessages = useMemo(() => {
    if (!messages.length) {
      return [
        {
          id: "welcome",
          senderId: advertiserId ?? "agent",
          body: `Ola! Posso ajudar com o imovel ${title}.`,
          createdAt: new Date().toISOString(),
        },
      ];
    }
    return messages;
  }, [advertiserId, messages, title]);

  useEffect(() => {
    if (!canChat || !session?.user?.id || !advertiserId) return;

    const socket = io(socketUrl, {
      transports:
        process.env.NODE_ENV === "development"
          ? ["polling"]
          : ["websocket", "polling"],
      withCredentials: true,
    });
    socketRef.current = socket;

    socket.emit(
      "joinConversation",
      {
        listingId,
        clientId: session.user.id,
        advertiserId,
        createIfMissing: false,
      },
      (
        payload: { conversationId?: string; messages?: ChatMessage[]; error?: string }
      ) => {
        if (payload?.error) {
          setError(payload.error);
          return;
        }
        if (payload?.conversationId) {
          setConversationId(payload.conversationId);
          conversationRef.current = payload.conversationId;
        }
        if (payload?.messages) {
          setMessages(payload.messages);
        }
      }
    );

    socket.on("message", (message: ChatMessage) => {
      if (
        message.conversationId &&
        message.conversationId !== conversationRef.current
      ) {
        return;
      }
      setMessages((prev) => [...prev, message]);
    });

    socket.on(
      "typing",
      (payload: { conversationId?: string; senderId?: string; isTyping?: boolean }) => {
        if (!payload?.conversationId) return;
        if (payload.conversationId !== conversationRef.current) return;
        if (payload.senderId === session?.user?.id) return;
        setIsTyping(Boolean(payload.isTyping));
      }
    );

    socket.on("connect_error", () => {
      setError("Nao foi possivel conectar ao chat.");
    });

    return () => {
      socket.disconnect();
    };
  }, [advertiserId, canChat, listingId, session?.user?.id]);

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !socketRef.current || !session?.user?.id) return;
    setInput("");

    const emitMessage = (id: string) => {
      socketRef.current?.emit(
        "sendMessage",
        {
          conversationId: id,
          senderId: session.user.id,
          body: trimmed,
        },
        (payload: { error?: string }) => {
          if (payload?.error) setError(payload.error);
        }
      );
    };

    if (conversationId) {
      emitMessage(conversationId);
      return;
    }

    socketRef.current.emit(
      "joinConversation",
      {
        listingId,
        clientId: session.user.id,
        advertiserId,
        createIfMissing: true,
      },
      (
        payload: { conversationId?: string; messages?: ChatMessage[]; error?: string }
      ) => {
        if (payload?.error) {
          setError(payload.error);
          return;
        }
        if (payload?.conversationId) {
          setConversationId(payload.conversationId);
          conversationRef.current = payload.conversationId;
          if (payload?.messages) {
            setMessages(payload.messages);
          }
          emitMessage(payload.conversationId);
        }
      }
    );
  };

  const handleTyping = (value: string) => {
    setInput(value);
    if (!socketRef.current || !conversationRef.current || !session?.user?.id) {
      return;
    }
    socketRef.current.emit("typing", {
      conversationId: conversationRef.current,
      senderId: session.user.id,
      isTyping: true,
    });
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      socketRef.current?.emit("typing", {
        conversationId: conversationRef.current,
        senderId: session.user.id,
        isTyping: false,
      });
    }, 900);
  };

  const isCompact = variant === "compact";
  const quickRepliesToShow =
    isCompact || mobileModal ? quickReplies.slice(0, 2) : quickReplies;

  return (
    <div
      className={
        mobileModal
          ? "surface-card flex h-[70vh] flex-col p-4"
          : isCompact
            ? "surface-card p-4"
            : "surface-card p-6"
      }
    >
      {!hideHeader ? (
        <>
          <h3 className={isCompact ? "text-base font-semibold" : "text-lg font-semibold"}>
            Chat com o agente
          </h3>
          <p className={isCompact ? "mt-1 text-xs text-zinc-600" : "mt-2 text-sm text-zinc-600"}>
            Converse em tempo real para esclarecer duvidas.
          </p>
        </>
      ) : null}
      {!isAuthenticated ? (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Entre na sua conta para iniciar o chat.
        </div>
      ) : null}
      {isAuthenticated && !advertiserId ? (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Este anuncio ainda nao tem anunciante vinculado.
        </div>
      ) : null}
      {error ? (
        <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      ) : null}
      <div
        className={`${isCompact ? "mt-3" : "mt-4"} flex flex-1 flex-col gap-3 ${hideHeader ? "mt-1" : ""}`}
      >
        <div
          className={`flex ${
            mobileModal
              ? "flex-1 p-3 text-xs"
              : isCompact
                ? "max-h-40 p-3 text-xs"
                : "max-h-[50vh] p-4 text-sm"
          } flex-col gap-3 overflow-y-auto rounded-2xl border border-white/70 bg-white/90 shadow-inner`}
        >
          {displayMessages.map((message) => (
            <div
              key={message.id}
              className={
                message.senderId === session?.user?.id
                  ? "ml-auto max-w-[80%] rounded-2xl bg-zinc-900 px-3 py-2 text-white"
                  : "mr-auto max-w-[80%] rounded-2xl bg-sky-50 px-3 py-2 text-sky-900"
              }
            >
              {message.body}
            </div>
          ))}
          {isTyping ? (
            <div className="mr-auto max-w-[50%] rounded-2xl bg-sky-50 px-3 py-2 text-sky-900">
              <span className="typing-dots">Digitando</span>
            </div>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2 text-[11px] text-zinc-600">
          {quickRepliesToShow.map((reply) => (
            <button
              key={reply}
              type="button"
              className="rounded-full border border-sky-100 bg-white px-3 py-1 text-sky-900 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={!canChat}
              onClick={() => sendMessage(reply)}
            >
              {reply}
            </button>
          ))}
        </div>
        <div className={`flex gap-2 ${mobileModal ? "mt-auto" : ""}`}>
          <input
            className="h-10 flex-1 rounded-xl border border-sky-100 bg-white px-3 text-sm disabled:cursor-not-allowed disabled:opacity-60"
            placeholder="Escreva sua mensagem..."
            disabled={!canChat}
            value={input}
            onChange={(event) => handleTyping(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") sendMessage(input);
            }}
          />
          <Button
            className="rounded-full px-4"
            disabled={!canChat}
            onClick={() => sendMessage(input)}
          >
            Enviar
          </Button>
        </div>
      </div>
    </div>
  );
}
