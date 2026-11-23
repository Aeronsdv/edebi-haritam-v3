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
  PenSquare,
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
    <div className="flex h-full min-h-0 flex-col overflow-hidden overscroll-contain bg-white dark:bg-neutral-950">
      {/* Arama, yeni sohbet ve sekmeler */}
      <div className="space-y-2.5 px-3 pb-2.5 pt-3">
        <div className="flex items-center gap-2">
          <label className="flex h-9 min-w-0 flex-1 items-center rounded-[11px] bg-black/[0.05] px-2.5 dark:bg-white/[0.08]">
            <Search className="size-[15px] shrink-0 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ara"
              className="h-full min-w-0 flex-1 bg-transparent px-2 text-[16px] outline-none placeholder:text-neutral-400 sm:text-[14px]"
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery("")} aria-label="Temizle" className="flex size-[18px] items-center justify-center rounded-full bg-neutral-400/60 text-white">
                <X className="size-3" />
              </button>
            )}
          </label>
          <button
            type="button"
            onClick={onOpenNewChat}
            title="Yeni sohbet"
            aria-label="Yeni sohbet"
            className="press flex size-9 shrink-0 items-center justify-center rounded-full text-blue-600 hover:bg-blue-600/10 dark:text-blue-400"
          >
            <PenSquare className="size-[18px]" />
          </button>
        </div>

        <div className="grid grid-cols-2 rounded-[10px] bg-black/[0.05] p-0.5 dark:bg-white/[0.08]">
          {([
            { key: "chats", label: "Sohbetler" },
            { key: "requests", label: "İstekler" },
          ] as const).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => onTabChange(t.key)}
              className={`flex h-7 items-center justify-center gap-1.5 rounded-[8px] text-[13px] font-medium transition-colors ${
                activeTab === t.key
                  ? "bg-white text-neutral-900 shadow-[0_1px_3px_rgba(0,0,0,0.12)] dark:bg-white/[0.16] dark:text-white"
                  : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
              }`}
            >
              {t.label}
              {t.key === "requests" && requestsCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-semibold tabular-nums text-white">{requestsCount}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Liste */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {loading ? (
          <div className="flex flex-col">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 px-3 py-2.5">
                <div className="size-11 shrink-0 animate-pulse rounded-full bg-black/[0.06] dark:bg-white/[0.08]" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 w-1/3 animate-pulse rounded bg-black/[0.06] dark:bg-white/[0.08]" />
                  <div className="h-3 w-2/3 animate-pulse rounded bg-black/[0.04] dark:bg-white/[0.05]" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredConversations.length > 0 ? (
          <ul>
            {filteredConversations.map((conv) => {
              const other = conv.otherUser;
              const lastMsg = conv.lastMessage;
              const hasUnread = conv.unreadCount > 0;
              const isTyping = Boolean(conv.id && typingConversationIds?.has(conv.id));
              const online = Boolean(other?.id && onlineUserIds?.has(other.id));

              return (
                <li key={conv.id} className="group">
                  <button
                    type="button"
                    onClick={() => onSelectConversation(conv)}
                    className="relative flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-black/[0.03] active:bg-black/[0.05] dark:hover:bg-white/[0.04] dark:active:bg-white/[0.06]"
                  >
                    {/* Okunmadı noktası */}
                    <span className={`absolute left-1 top-1/2 size-[7px] -translate-y-1/2 rounded-full bg-blue-600 ${hasUnread ? "" : "invisible"}`} aria-hidden />

                    <div className="relative ml-1.5 shrink-0">
                      <DMAvatar src={other?.image} name={other?.name} />
                      {online && <span className="absolute bottom-0 right-0 size-3 rounded-full bg-[#30d158] ring-2 ring-white dark:ring-neutral-950" />}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className={`flex min-w-0 items-center gap-1 text-[15px] ${hasUnread ? "font-semibold" : "font-medium"}`}>
                          <span className="truncate">{other?.name || "İsimsiz kullanıcı"}</span>
                          {other?.verified && <ShieldCheck className="size-3.5 shrink-0 text-blue-600 dark:text-blue-400" />}
                        </p>
                        <span className={`shrink-0 text-[12px] tabular-nums ${hasUnread ? "text-blue-600 dark:text-blue-400" : "text-neutral-400"}`}>
                          {formatConversationTime(conv.lastMessageAt)}
                        </span>
                      </div>

                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        {isTyping ? (
                          <p className="text-[13.5px] italic text-blue-600 dark:text-blue-400">yazıyor…</p>
                        ) : (
                          <p className={`flex min-w-0 items-center gap-1 text-[13.5px] ${hasUnread ? "text-neutral-900 dark:text-neutral-100" : "text-neutral-500"}`}>
                            {lastMsg && lastMsg.senderId !== other?.id && (
                              lastMsg.isSeen ? <CheckCheck className="size-3.5 shrink-0 text-blue-600 dark:text-blue-400" /> : <Check className="size-3.5 shrink-0 text-neutral-400" />
                            )}
                            {lastMsg?.mediaType === "IMAGE" && <ImageIcon className="size-3.5 shrink-0" />}
                            {lastMsg?.mediaType === "FILE" && <FileText className="size-3.5 shrink-0" />}
                            {lastMsg?.mediaType === "STICKER" && <Smile className="size-3.5 shrink-0" />}
                            <span className="truncate">
                              {lastMsg ? lastMsg.content || (lastMsg.mediaType === "IMAGE" ? "Fotoğraf" : lastMsg.mediaType === "FILE" ? "Dosya" : "Çıkartma") : "Sohbet başlatıldı"}
                            </span>
                          </p>
                        )}
                        {hasUnread ? (
                          <span className="flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[11px] font-semibold tabular-nums text-white">{conv.unreadCount}</span>
                        ) : conv.isRequest ? (
                          <span className="shrink-0 text-[11.5px] font-medium text-amber-600 dark:text-amber-400">İstek</span>
                        ) : null}
                      </div>
                    </div>
                  </button>
                  <div className="ml-[4.25rem] h-px bg-black/[0.06] group-last:hidden dark:bg-white/[0.07]" />
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-black/[0.04] text-neutral-400 dark:bg-white/[0.06]">
              {activeTab === "requests" ? <Inbox className="size-5" /> : <MessageSquare className="size-5" />}
            </span>
            <p className="mt-3 text-[15px] font-semibold">
              {searchQuery ? "Sonuç yok" : activeTab === "requests" ? "Bekleyen istek yok" : "Henüz sohbet yok"}
            </p>
            <p className="mt-1 text-[13px] text-neutral-500">
              {searchQuery
                ? "Farklı bir isim dene."
                : activeTab === "requests"
                ? "Takip etmediğin kişilerden gelen mesajlar burada görünür."
                : "Birine yazarak ilk sohbetini başlat."}
            </p>
            {activeTab === "chats" && !searchQuery && (
              <button type="button" onClick={onOpenNewChat} className="press mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-blue-600 px-4 text-[13.5px] font-medium text-white hover:bg-blue-500">
                <Plus className="size-4" /> Yeni sohbet
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Profil fotoğrafı; yoksa veya yüklenemezse baş harfler */
export function DMAvatar({ src, name, className = "size-11 text-[15px]" }: { src?: string | null; name?: string | null; className?: string }) {
  const [broken, setBroken] = React.useState(false);
  const initials = (name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toLocaleUpperCase("tr-TR"))
    .join("");
  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-b from-neutral-300 to-neutral-400 font-semibold text-white dark:from-neutral-600 dark:to-neutral-700 ${className}`}>
      {src && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-cover" onError={() => setBroken(true)} />
      ) : (
        initials
      )}
    </span>
  );
}
