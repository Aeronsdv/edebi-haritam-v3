"use client";

import * as React from "react";
import {
  MessageSquare,
  Plus,
  Search,
  Check,
  CheckCheck,
  Image as ImageIcon,
  FileText,
  Smile,
  ShieldCheck,
  Loader2,
  Inbox,
  X,
} from "lucide-react";
import { DMConversation } from "./types";

interface ConversationsListProps {
  conversations: DMConversation[];
  loading: boolean;
  requestsCount: number;
  activeTab: "chats" | "requests";
  onlineUserIds?: Set<string>;
  typingConversationIds?: Set<string>;
  onTabChange: (tab: "chats" | "requests") => void;
  onSelectConversation: (conversation: DMConversation) => void;
  onOpenNewChat: () => void;
}

function formatConversationTime(dateString?: string | null) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (isToday) {
    return date.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear()
  ) {
    return "Dün";
  }

  return date.toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
}

export function ConversationsList({
  conversations,
  loading,
  requestsCount,
  activeTab,
  onlineUserIds,
  typingConversationIds,
  onTabChange,
  onSelectConversation,
  onOpenNewChat,
}: ConversationsListProps) {
  const [searchQuery, setSearchQuery] = React.useState("");

  const filteredConversations = React.useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    const q = searchQuery.toLowerCase();
    return conversations.filter((c) => {
      const name = c.otherUser?.name?.toLowerCase() || "";
      const lastMsg = c.lastMessage?.content?.toLowerCase() || "";
      return name.includes(q) || lastMsg.includes(q);
    });
  }, [conversations, searchQuery]);

  return (
    <div className="flex h-full min-h-0 flex-col bg-white dark:bg-[#0c0d14] overflow-hidden overscroll-contain">
      {/* Top Action Bar & Tabs */}
      <div className="p-2.5 pb-2 border-b border-black/5 dark:border-white/5 space-y-2 bg-black/[0.015] dark:bg-white/[0.015]">
        {/* Search & New Chat Button */}
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Sohbetlerde ara..."
              className="w-full rounded-xl border border-black/10 bg-black/5 py-1.5 pl-7.5 pr-2.5 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-blue-500 focus:outline-none dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-blue-500"
            />
          </div>
          <button
            type="button"
            onClick={onOpenNewChat}
            title="Yeni Sohbet"
            className="flex h-[31px] w-[31px] shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm hover:bg-blue-700 active:scale-95 transition-all"
          >
            <Plus size={15} />
          </button>
        </div>

        {/* Chats / Requests Tabs */}
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-black/5 p-0.5 text-xs font-semibold dark:bg-white/5">
          <button
            type="button"
            onClick={() => onTabChange("chats")}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-1 transition-all ${
              activeTab === "chats"
                ? "bg-white text-neutral-900 shadow-xs dark:bg-neutral-800 dark:text-white"
                : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-white"
            }`}
          >
            <MessageSquare size={12} />
            <span>Sohbetler</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange("requests")}
            className={`relative flex items-center justify-center gap-1.5 rounded-lg py-1 transition-all ${
              activeTab === "requests"
                ? "bg-white text-neutral-900 shadow-xs dark:bg-neutral-800 dark:text-white"
                : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-white"
            }`}
          >
            <Inbox size={12} />
            <span>İstekler</span>
            {requestsCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[9px] font-bold text-white">
                {requestsCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Conversations Scroll Area */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-1.5 space-y-0.5">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 text-neutral-400">
            <Loader2 size={20} className="animate-spin text-blue-500" />
            <p className="mt-2 text-xs font-medium">Sohbetler yükleniyor...</p>
          </div>
        ) : filteredConversations.length > 0 ? (
          filteredConversations.map((conv) => {
            const other = conv.otherUser;
            const lastMsg = conv.lastMessage;
            const hasUnread = conv.unreadCount > 0;
            const isTyping = Boolean(conv.id && typingConversationIds?.has(conv.id));

            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => onSelectConversation(conv)}
                className={`group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-all active:scale-[0.99] ${
                  hasUnread
                    ? "bg-blue-50/80 dark:bg-blue-950/25 hover:bg-blue-100/70 dark:hover:bg-blue-900/35"
                    : "hover:bg-black/5 dark:hover:bg-white/5"
                }`}
              >
                {/* Compact Avatar */}
                <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-xs font-bold text-white shadow-sm dark:bg-neutral-800">
                  <div className="h-full w-full overflow-hidden rounded-full flex items-center justify-center">
                    {other?.image ? (
                      <img src={other.image} alt={other.name || "Kullanıcı"} className="h-full w-full object-cover" />
                    ) : (
                      <span>{(other?.name || "EH").slice(0, 2).toUpperCase()}</span>
                    )}
                  </div>
                  {Boolean(other?.id && onlineUserIds?.has(other.id)) && (
                    <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-neutral-900 animate-pulse" />
                  )}
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1 min-w-0">
                      <p className={`truncate text-xs font-bold ${hasUnread ? "text-neutral-950 dark:text-white" : "text-neutral-800 dark:text-neutral-200"}`}>
                        {other?.name || "İsimsiz kullanıcı"}
                      </p>
                      {other?.verified && (
                        <ShieldCheck size={12} className="shrink-0 text-blue-500" />
                      )}
                    </div>
                    <span className="shrink-0 text-[10px] font-medium text-neutral-400">
                      {formatConversationTime(conv.lastMessageAt)}
                    </span>
                  </div>

                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    {isTyping ? (
                      <div className="flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                        <span className="flex gap-0.5 items-center">
                          <span className="h-1 w-1 rounded-full bg-blue-500 animate-bounce [animation-delay:-0.3s]" />
                          <span className="h-1 w-1 rounded-full bg-blue-500 animate-bounce [animation-delay:-0.15s]" />
                          <span className="h-1 w-1 rounded-full bg-blue-500 animate-bounce" />
                        </span>
                        <span>yazıyor...</span>
                      </div>
                    ) : (
                      <div className="flex min-w-0 items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                        {lastMsg?.senderId !== other?.id && lastMsg && (
                          <span className="shrink-0 text-neutral-400">
                            {lastMsg.isSeen ? (
                              <CheckCheck size={12} className="text-blue-500 inline" />
                            ) : (
                              <Check size={12} className="inline" />
                            )}
                          </span>
                        )}
                        {lastMsg?.mediaType === "IMAGE" && <ImageIcon size={11} className="shrink-0 text-blue-500" />}
                        {lastMsg?.mediaType === "FILE" && <FileText size={11} className="shrink-0 text-amber-500" />}
                        {lastMsg?.mediaType === "STICKER" && <Smile size={11} className="shrink-0 text-pink-500" />}
                        <p className={`truncate text-[11px] ${hasUnread ? "font-semibold text-neutral-900 dark:text-neutral-100" : ""}`}>
                          {lastMsg
                            ? lastMsg.content || (lastMsg.mediaType === "IMAGE" ? "Fotoğraf" : lastMsg.mediaType === "FILE" ? "Dosya" : "Çıkartma")
                            : "Sohbet başlatıldı"}
                        </p>
                      </div>
                    )}

                    {/* Unread Counter Badge / Request Badge */}
                    {hasUnread ? (
                      <span className="flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-blue-600 px-1 text-[9px] font-black text-white shadow-sm">
                        {conv.unreadCount}
                      </span>
                    ) : conv.isRequest ? (
                      <span className="shrink-0 rounded-full bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-bold text-amber-600 dark:text-amber-400">
                        İstek
                      </span>
                    ) : null}
                  </div>
                </div>
              </button>
            );
          })
        ) : (
          <div className="flex flex-col items-center justify-center py-14 text-center text-neutral-400 px-4">
            {activeTab === "requests" ? (
              <>
                <Inbox size={30} className="text-neutral-300 dark:text-neutral-600 stroke-[1.5]" />
                <p className="mt-2 text-xs font-bold text-neutral-700 dark:text-neutral-300">
                  Bekleyen Mesaj İsteği Yok
                </p>
                <p className="mt-0.5 text-[11px] text-neutral-400">
                  Takip etmediğiniz kişilerden gelen istekler burada listelenir.
                </p>
              </>
            ) : (
              <>
                <MessageSquare size={30} className="text-neutral-300 dark:text-neutral-600 stroke-[1.5]" />
                <p className="mt-2 text-xs font-bold text-neutral-700 dark:text-neutral-300">
                  Henüz Sohbet Yok
                </p>
                <p className="mt-0.5 text-[11px] text-neutral-400">
                  Yeni bir mesaj başlatarak iletişime geçin.
                </p>
                <button
                  type="button"
                  onClick={onOpenNewChat}
                  className="mt-3 flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition-transform hover:bg-blue-700 active:scale-95"
                >
                  <Plus size={13} />
                  Yeni Sohbet
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
