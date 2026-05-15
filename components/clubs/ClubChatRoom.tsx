"use client";

import * as React from "react";
import Pusher from "pusher-js";
import type PresenceChannel from "pusher-js/types/src/core/channels/presence_channel";
import { AlertTriangle, Calendar, Clock, Loader2, MessageSquare, Send, Users, Wifi, WifiOff } from "lucide-react";
import Link from "next/link";
import { CLUB_CHAT_CHANNEL_PREFIX, CLUB_CHAT_MESSAGE_EVENT } from "@/lib/pusher-constants";
import { ScrollArea } from "@/components/ui/scroll-area";

type Role = "PRESIDENT" | "VICE_PRESIDENT" | "MODERATOR" | "MEMBER";
type RealtimeState = "idle" | "connecting" | "connected" | "missing-config" | "error";

interface UserSummary {
  id: string;
  name: string | null;
  image: string | null;
}

interface ClubMember {
  id: string;
  role: Role;
  user: UserSummary;
}

interface ClubSummary {
  id: string;
  name: string;
  logo?: string | null;
  members: ClubMember[];
}

interface ClubEventSummary {
  id: string;
  title: string;
  startsAt: string;
  location?: string | null;
  locationType: string;
}

interface ClubChatMessage {
  id: string;
  content: string;
  createdAt: string;
  author: UserSummary;
}

interface OnlineMember extends UserSummary {
  role?: Role | null;
}

const roleLabels: Record<Role, string> = {
  PRESIDENT: "Başkan",
  VICE_PRESIDENT: "Başkan Yardımcısı",
  MODERATOR: "Moderatör",
  MEMBER: "Üye",
};

const roleColors: Record<Role, string> = {
  PRESIDENT: "bg-yellow-100 text-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-300",
  VICE_PRESIDENT: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  MODERATOR: "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300",
  MEMBER: "bg-black/5 text-neutral-700 dark:bg-white/10 dark:text-neutral-300",
};

function getInitials(name?: string | null) {
  if (!name) return "EH";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function formatDate(value?: string | null, withTime = false) {
  if (!value) return "Bilinmiyor";

  return new Date(value).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getMinuteKey(value: string) {
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return value.slice(0, 16);
  return String(Math.floor(time / 60000));
}

function Avatar({ user, className = "h-10 w-10 rounded-xl" }: { user: UserSummary; className?: string }) {
  return (
    <div className={`${className} flex shrink-0 items-center justify-center overflow-hidden bg-neutral-900 text-xs font-bold text-white dark:bg-white dark:text-neutral-900`}>
      {user.image ? (
        <img src={user.image} alt={user.name || "Kullanıcı"} className="h-full w-full object-cover" />
      ) : (
        <span>{getInitials(user.name)}</span>
      )}
    </div>
  );
}

function getPresenceMembers(channel: PresenceChannel) {
  const members: OnlineMember[] = [];

  channel.members.each((member: { id: string; info?: { name?: string | null; image?: string | null; role?: Role | null } }) => {
    members.push({
      id: member.id,
      name: member.info?.name ?? null,
      image: member.info?.image ?? null,
      role: member.info?.role ?? null,
    });
  });

  return members.sort((a, b) => (a.name || "").localeCompare(b.name || "", "tr"));
}

function getRealtimeMeta(state: RealtimeState) {
  if (state === "connected") {
    return {
      icon: Wifi,
      label: "Canlı",
      className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    };
  }

  if (state === "connecting" || state === "idle") {
    return {
      icon: Loader2,
      label: "Bağlanıyor",
      className: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
    };
  }

  return {
    icon: WifiOff,
    label: "Çevrimdışı",
    className: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  };
}

export function ClubChatRoom({
  club,
  currentUser,
  userRole,
  nextEvent,
}: {
  club: ClubSummary;
  currentUser: UserSummary;
  userRole: Role | null;
  nextEvent: ClubEventSummary | null;
}) {
  const [messages, setMessages] = React.useState<ClubChatMessage[]>([]);
  const [messageInput, setMessageInput] = React.useState("");
  const [messagesLoading, setMessagesLoading] = React.useState(true);
  const [messagesError, setMessagesError] = React.useState<string | null>(null);
  const [sending, setSending] = React.useState(false);
  const [realtimeState, setRealtimeState] = React.useState<RealtimeState>("idle");
  const [onlineMembers, setOnlineMembers] = React.useState<OnlineMember[]>([]);
  const [socketId, setSocketId] = React.useState<string | null>(null);
  const [sidebarHeight, setSidebarHeight] = React.useState<number | null>(null);
  const sidebarRef = React.useRef<HTMLElement | null>(null);
  const messagesEndRef = React.useRef<HTMLDivElement | null>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);

  const realtimeMeta = getRealtimeMeta(realtimeState);
  const RealtimeIcon = realtimeMeta.icon;

  React.useEffect(() => {
    let cancelled = false;

    setMessagesLoading(true);
    setMessagesError(null);

    fetch(`/api/clubs/${encodeURIComponent(club.id)}/messages`)
      .then(async (res) => {
        const payload = await res.json();
        if (!res.ok) {
          throw new Error(payload.error || "Mesajlar yüklenemedi.");
        }
        return payload.messages as ClubChatMessage[];
      })
      .then((items) => {
        if (!cancelled) setMessages(items || []);
      })
      .catch((error) => {
        if (!cancelled) setMessagesError(error instanceof Error ? error.message : "Mesajlar yüklenemedi.");
      })
      .finally(() => {
        if (!cancelled) setMessagesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [club.id]);

  React.useEffect(() => {
    const key = process.env.NEXT_PUBLIC_PUSHER_KEY;
    const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER;

    if (!key || !cluster) {
      setRealtimeState("missing-config");
      setOnlineMembers([{ ...currentUser, role: userRole }]);
      return;
    }

    setRealtimeState("connecting");

    const pusher = new Pusher(key, {
      cluster,
      forceTLS: true,
      channelAuthorization: {
        endpoint: "/api/pusher/auth",
        transport: "ajax",
      },
    });

    const channel = pusher.subscribe(`${CLUB_CHAT_CHANNEL_PREFIX}${club.id}`) as PresenceChannel;
    const syncMembers = () => setOnlineMembers(getPresenceMembers(channel));
    const handleMessage = (payload: { message?: ClubChatMessage }) => {
      const message = payload.message;
      if (!message?.id) return;
      setMessages((current) => {
        if (current.some((item) => item.id === message.id)) return current;
        return [...current, message];
      });
    };

    (pusher.connection as any).bind("connected", () => {
      setSocketId(pusher.connection.socket_id || null);
    });

    (pusher.connection as any).bind("unavailable", () => {
      setRealtimeState("error");
    });

    channel.bind("pusher:subscription_succeeded", () => {
      setRealtimeState("connected");
      setSocketId(pusher.connection.socket_id || null);
      syncMembers();
    });
    channel.bind("pusher:subscription_error", () => {
      setRealtimeState("error");
    });
    channel.bind("pusher:member_added", syncMembers);
    channel.bind("pusher:member_removed", syncMembers);
    channel.bind(CLUB_CHAT_MESSAGE_EVENT, handleMessage);

    return () => {
      channel.unbind("pusher:subscription_succeeded");
      channel.unbind("pusher:subscription_error");
      channel.unbind("pusher:member_added", syncMembers);
      channel.unbind("pusher:member_removed", syncMembers);
      channel.unbind(CLUB_CHAT_MESSAGE_EVENT, handleMessage);
      pusher.unsubscribe(`${CLUB_CHAT_CHANNEL_PREFIX}${club.id}`);
      pusher.disconnect();
    };
  }, [club.id, currentUser.id, currentUser.image, currentUser.name, userRole]);

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  React.useEffect(() => {
    const sidebar = sidebarRef.current;
    if (!sidebar) return;

    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    let frame: number | null = null;

    const updateHeight = () => {
      if (!mediaQuery.matches) {
        setSidebarHeight(null);
        return;
      }

      setSidebarHeight(Math.ceil(sidebar.getBoundingClientRect().height));
    };

    const scheduleUpdate = () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(updateHeight);
    };

    updateHeight();

    const resizeObserver = new ResizeObserver(scheduleUpdate);
    resizeObserver.observe(sidebar);
    window.addEventListener("resize", scheduleUpdate);
    mediaQuery.addEventListener("change", scheduleUpdate);

    return () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener("resize", scheduleUpdate);
      mediaQuery.removeEventListener("change", scheduleUpdate);
    };
  }, [onlineMembers.length, nextEvent?.id, realtimeState, userRole]);

  const sendMessage = async () => {
    const content = messageInput.trim();
    if (!content || sending) return;

    setSending(true);
    setMessagesError(null);

    try {
      const res = await fetch(`/api/clubs/${encodeURIComponent(club.id)}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, socketId }),
      });
      const payload = await res.json();

      if (!res.ok) {
        throw new Error(payload.error || "Mesaj gönderilemedi.");
      }

      setMessages((current) => {
        if (current.some((item) => item.id === payload.message.id)) return current;
        return [...current, payload.message];
      });
      setMessageInput("");
      textareaRef.current?.focus();
    } catch (error) {
      setMessagesError(error instanceof Error ? error.message : "Mesaj gönderilemedi.");
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    sendMessage();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  return (
    <section className="mb-10 flex flex-col gap-4 pb-6 md:mb-0 md:pb-0 lg:flex-row lg:items-start">
      <aside ref={sidebarRef} className="order-first min-w-0 lg:order-1 lg:w-72 lg:shrink-0 lg:sticky lg:top-6 lg:self-start">
        <div className="flex flex-col gap-4">
          <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
            <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
              <MessageSquare size={18} className="text-blue-500" />
              Sohbet Özeti
            </h2>

            <div className="flex items-center gap-3 rounded-2xl bg-black/5 p-3 dark:bg-white/5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-900">
                {club.logo ? <img src={club.logo} alt={club.name} className="h-full w-full object-cover" /> : <Users size={23} />}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-black">{club.name}</p>
                <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">Sohbet Odası</p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-xl bg-black/5 p-3 dark:bg-white/5">
                <p className="text-xs text-neutral-500">Üye</p>
                <p className="font-black">{club.members.length.toLocaleString("tr-TR")}</p>
              </div>
              <div className="rounded-xl bg-black/5 p-3 dark:bg-white/5">
                <p className="text-xs text-neutral-500">Online</p>
                <p className="font-black">{onlineMembers.length.toLocaleString("tr-TR")}</p>
              </div>
            </div>

            {userRole && (
              <span className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-bold ${roleColors[userRole]}`}>
                {roleLabels[userRole]}
              </span>
            )}
          </div>

          <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-base font-bold">
                <Users size={18} className="text-blue-500" />
                Online Üyeler
              </h2>
              <span className="rounded-full bg-black/5 px-2.5 py-1 text-xs font-black dark:bg-white/10">{onlineMembers.length}</span>
            </div>

            <ScrollArea type="always" className="h-56 rounded-2xl">
              <div className="flex flex-col gap-2 pr-3">
                {onlineMembers.length > 0 ? (
                  onlineMembers.map((member) => (
                    <Link
                      key={member.id}
                      href={`/kullanicilar/${member.id}`}
                      className="flex min-w-0 items-center gap-3 rounded-xl bg-black/5 p-3 transition-colors hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10"
                    >
                      <div className="relative shrink-0">
                        <Avatar user={member} className="h-10 w-10 rounded-xl" />
                        <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 dark:border-neutral-950" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{member.name || "İsimsiz kullanıcı"}</p>
                        <p className="truncate text-xs text-neutral-500">{member.role ? roleLabels[member.role] : "Üye"}</p>
                      </div>
                    </Link>
                  ))
                ) : (
                  <div className="rounded-2xl border-2 border-dashed border-black/10 p-4 text-sm dark:border-white/10">
                    <p className="font-bold">Online üye yok</p>
                    <p className="mt-1 text-xs leading-5 text-neutral-500 dark:text-neutral-400">Bağlantı kurulunca aktif üyeler burada görünür.</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>

          <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
            <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
              <Calendar size={18} className="text-blue-500" />
              Sıradaki Etkinlik
            </h2>
            {nextEvent ? (
              <div className="rounded-2xl bg-black/5 p-4 text-sm dark:bg-white/5">
                <p className="line-clamp-2 font-bold">{nextEvent.title}</p>
                <p className="mt-2 text-xs leading-5 text-neutral-500 dark:text-neutral-400">
                  {formatDate(nextEvent.startsAt, true)}
                  {nextEvent.location ? ` · ${nextEvent.location}` : ""}
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-black/10 p-4 text-sm dark:border-white/10">
                <p className="font-bold">Yaklaşan etkinlik yok</p>
                <p className="mt-1 text-xs leading-5 text-neutral-500 dark:text-neutral-400">Yeni etkinlik oluşturulduğunda burada görünür.</p>
              </div>
            )}
          </div>

          <div className="rounded-3xl border-2 border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5">
            <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
              <RealtimeIcon size={18} className="text-blue-500" />
              Bağlantı
            </h2>
            <div className={`rounded-2xl p-4 text-sm font-bold ${realtimeMeta.className}`}>
              <div className="flex items-center gap-2">
                <RealtimeIcon size={18} className={realtimeState === "connecting" || realtimeState === "idle" ? "animate-spin" : ""} />
                {realtimeMeta.label}
              </div>
            </div>
          </div>
        </div>
      </aside>

      <div
        className="flex min-w-0  lg:min-h-0 lg:flex-1"
        style={sidebarHeight ? { height: sidebarHeight } : undefined}
      >
        <div className="flex w-full min-w-0 flex-1 flex-col overflow-hidden rounded-3xl border-2 border-black/10 bg-white/50 backdrop-blur-3xl dark:border-white/10 dark:bg-black/50 sm:rounded-3xl lg:min-h-0">
          <div className="border-b-2 border-black/10 p-3 dark:border-white/10 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 className="flex min-w-0 items-center gap-2 text-base font-black sm:text-xl">
                  <span className="line-clamp-2 break-words sm:truncate">{club.name}</span>
                </h2>
                <p className="mt-1 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 sm:text-xs">
                  {club.members.length.toLocaleString("tr-TR")} üye · {onlineMembers.length.toLocaleString("tr-TR")} online
                </p>
              </div>
            </div>
          </div>

          <div className="flex min-h-0 flex-1 flex-col">
            <ScrollArea className="h-[clamp(18rem,56dvh,24rem)] min-h-0 overflow-x-hidden sm:h-[24rem] lg:h-auto lg:flex-1">
              <div className="w-full max-w-full overflow-x-hidden px-2.5 py-4 sm:px-5 sm:py-5">
                {messagesLoading ? (
                  <div className="flex min-h-[20rem] items-center justify-center sm:min-h-[22rem] lg:min-h-[18rem]">
                    <div className="flex items-center gap-3 rounded-2xl bg-black/5 px-4 py-3 text-sm font-bold text-neutral-500 dark:bg-white/5">
                      <Loader2 size={18} className="animate-spin text-blue-500" />
                      Mesajlar yükleniyor
                    </div>
                  </div>
                ) : messages.length > 0 ? (
                  <div className="flex w-full min-w-0 flex-col gap-3 sm:gap-4">
                    {messages.map((message, index) => {
                      const isMine = message.author.id === currentUser.id;
                      const previousMessage = messages[index - 1];
                      const isSameAuthorAsPrevious = previousMessage?.author.id === message.author.id;
                      const showMessageMeta =
                        !previousMessage ||
                        !isSameAuthorAsPrevious ||
                        getMinuteKey(previousMessage.createdAt) !== getMinuteKey(message.createdAt);
                      const messageSpacing = showMessageMeta ? (isSameAuthorAsPrevious ? "mt-1" : "mt-4") : "-mt-2";

                      return (
                        <div
                          key={message.id}
                          className={`flex w-full min-w-0 items-end gap-2 overflow-hidden sm:gap-3 ${messageSpacing} ${isMine ? "justify-end pl-6 sm:pl-0" : "justify-start pr-2 sm:pr-0"}`}
                        >
                          {!isMine && <Avatar user={message.author} className="h-7 w-7 rounded-lg sm:h-10 sm:w-10 sm:rounded-xl" />}
                          <div
                            className={`flex min-w-0 flex-col ${
                              isMine
                                ? "max-w-[86%] items-end sm:max-w-[min(38rem,82%)]"
                                : "max-w-[calc(100%_-_2.25rem)] items-start sm:max-w-[min(38rem,82%)]"
                            }`}
                          >
                            {showMessageMeta && (
                              <div className={`mb-1 flex max-w-full items-center gap-2 text-[11px] text-neutral-500 sm:text-xs ${isMine ? "justify-end" : "justify-start"}`}>
                                {!isMine && <span className="min-w-0 max-w-36 truncate font-bold sm:max-w-40">{message.author.name || "İsimsiz kullanıcı"}</span>}
                                <span className="inline-flex items-center gap-1">
                                  <Clock size={12} />
                                  {formatTime(message.createdAt)}
                                </span>
                              </div>
                            )}
                            <div
                              className={`max-w-full whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-[13px] leading-5 shadow-sm [overflow-wrap:anywhere] [word-break:break-word] sm:px-4 sm:py-3 sm:text-sm sm:leading-6 ${
                                isMine
                                  ? "rounded-br-md bg-blue-600 text-white"
                                  : "rounded-bl-md bg-black/5 text-neutral-900 dark:bg-white/10 dark:text-neutral-100"
                              }`}
                          >
                            {message.content}
                          </div>
                        </div>
                          {isMine && <Avatar user={message.author} className="hidden h-10 w-10 rounded-xl sm:flex" />}
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>
                ) : (
                  <div className="flex min-h-[20rem] items-center justify-center sm:min-h-[22rem] lg:min-h-[18rem]">
                    <div className="max-w-sm rounded-3xl border-2 border-dashed border-black/10 p-5 text-center dark:border-white/10 sm:p-7">
                      <MessageSquare size={34} className="mx-auto text-neutral-400" />
                      <p className="mt-3 font-black">Henüz mesaj yok</p>
                      <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">İlk sohbet mesajı burada görünecek.</p>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            <form onSubmit={handleSubmit} className="shrink-0 border-t border-black/5 p-2.5 dark:border-white/10 sm:p-5">
              {messagesError && (
                <div className="mb-3 flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                  <AlertTriangle size={17} className="mt-0.5 shrink-0" />
                  <span>{messagesError}</span>
                </div>
              )}

              <div className="flex min-w-0 items-end gap-2">
                <textarea
                  ref={textareaRef}
                  value={messageInput}
                  onChange={(event) => setMessageInput(event.target.value)}
                  onKeyDown={handleKeyDown}
                  maxLength={1000}
                  rows={1}
                  placeholder="Mesaj yaz..."
                  className="max-h-28 min-h-10 min-w-0 flex-1 resize-none rounded-xl border-2 border-black/5 bg-black/5 px-3 py-2 text-sm leading-6 outline-none transition-colors focus:border-blue-500/50 dark:border-white/10 dark:bg-white/5 sm:max-h-32 sm:min-h-12 sm:rounded-2xl sm:px-4 sm:py-3"
                />
                <button
                  type="submit"
                  disabled={!messageInput.trim() || sending}
                  aria-label="Mesaj gönder"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition-all hover:bg-blue-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:h-12 sm:w-12 sm:rounded-2xl"
                >
                  {sending ? <Loader2 size={19} className="animate-spin" /> : <Send size={19} />}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
