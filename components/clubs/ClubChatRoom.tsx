"use client";

import { islandConfirm } from "@/lib/island";
import * as React from "react";
import Pusher from "pusher-js";
import type PresenceChannel from "pusher-js/types/src/core/channels/presence_channel";
import {
  AlertTriangle,
  AtSign,
  BookmarkPlus,
  Calendar,
  Check,
  Clock,
  CornerUpLeft,
  Download,
  File,
  FileArchive,
  FileCode,
  FileText,
  Film,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  Minimize2,
  MessageSquare,
  MoreVertical,
  Paperclip,
  Reply,
  Send,
  ShieldAlert,
  Smile,
  Sparkles,
  Trash2,
  Users,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  CLUB_CHAT_CHANNEL_PREFIX,
  CLUB_CHAT_MESSAGE_EVENT,
  CLUB_CHAT_MESSAGE_DELETED_EVENT,
} from "@/lib/pusher-constants";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MediaPickerPopover } from "@/components/clubs/MediaPickerPopover";
import { StickerMakerModal } from "@/components/clubs/StickerMakerModal";
import { MediaLightboxModal } from "@/components/clubs/MediaLightboxModal";

type Role = "PRESIDENT" | "VICE_PRESIDENT" | "MODERATOR" | "MEMBER";
type RealtimeState = "idle" | "connecting" | "connected" | "missing-config" | "error";

interface UserSummary {
  id: string;
  name: string | null;
  image: string | null;
  isAdmin?: boolean;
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
  endsAt?: string | null;
  status?: string;
  location?: string | null;
  locationType: string;
}

interface QuotedMessage {
  id: string;
  content: string;
  mediaUrl?: string | null;
  mediaType?: "IMAGE" | "GIF" | "STICKER" | "FILE" | null;
  author: {
    id: string;
    name: string | null;
  };
}

export interface ClubChatMessage {
  id: string;
  content: string;
  createdAt: string;
  mediaUrl?: string | null;
  mediaType?: "IMAGE" | "GIF" | "STICKER" | "FILE" | null;
  fileName?: string | null;
  fileSize?: number | null;
  fileExt?: string | null;
  author: UserSummary;
  replyTo?: QuotedMessage | null;
}

interface OnlineMember extends UserSummary {
  role?: Role | null;
}

interface StagedAttachment {
  file?: File;
  previewUrl: string;
  fileName: string;
  fileSize?: number;
  fileExt?: string;
  mediaType: "IMAGE" | "GIF" | "STICKER" | "FILE";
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
  MODERATOR: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  MEMBER: "bg-black/5 text-neutral-700 dark:bg-white/10 dark:text-neutral-300",
};

function formatBytes(bytes?: number | null, decimals = 1) {
  if (!bytes) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

function getFileIcon(ext?: string | null) {
  const e = (ext || "").toLowerCase();
  if (["pdf"].includes(e)) return FileText;
  if (["zip", "rar", "tar", "gz", "7z"].includes(e)) return FileArchive;
  if (["js", "ts", "jsx", "tsx", "html", "css", "py", "json"].includes(e)) return FileCode;
  return File;
}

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

function formatMessageDateSeparator(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  if (
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear()
  ) {
    return "Bugün";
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

  return date.toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

function getMinuteKey(value: string) {
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return value.slice(0, 16);
  return String(Math.floor(time / 60000));
}

function Avatar({ user, className = "h-10 w-10 rounded-xl" }: { user: UserSummary; className?: string }) {
  return (
    <div
      className={`${className} flex shrink-0 items-center justify-center overflow-hidden bg-neutral-900 text-xs font-semibold text-white dark:bg-white dark:text-neutral-900`}
    >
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

function escapeRegExp(string: string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function renderMessageText(content: string, isMine: boolean, candidateNames: string[] = []) {
  if (!content) return null;

  const validNames = Array.from(new Set(candidateNames.filter((n) => Boolean(n && n.trim())))).sort(
    (a, b) => b.length - a.length
  );

  let regex: RegExp;
  if (validNames.length > 0) {
    const namesPattern = validNames.map(escapeRegExp).join("|");
    regex = new RegExp(`(@(?:${namesPattern}|[a-zA-Z0-9ığüşöçİĞÜŞÖÇ_.-]+))`, "gi");
  } else {
    regex = /(@[a-zA-Z0-9ığüşöçİĞÜŞÖÇ_.-]+)/g;
  }

  const parts = content.split(regex);
  return parts.map((part, index) => {
    if (part.startsWith("@") && part.length > 1) {
      return (
        <span
          key={`mention-${index}-${part}`}
          className={`inline-flex items-center font-semibold px-1.5 py-0.5 rounded-lg text-[12px] sm:text-[13px] mx-0.5 ${
            isMine ? "bg-white/20 text-white" : "bg-blue-500/15 text-blue-600 dark:bg-blue-500/25 dark:text-blue-300"
          }`}
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={`text-${index}`}>{part}</React.Fragment>;
  });
}

interface SwipeableMessageItemProps {
  message: ClubChatMessage;
  isMine: boolean;
  currentUser: UserSummary;
  userRole: Role | null;
  showMessageMeta: boolean;
  messageSpacing: string;
  isHighlighted: boolean;
  candidateNames: string[];
  onReply: (message: ClubChatMessage) => void;
  onQuoteClick: (replyToId: string) => void;
  onOpenLightbox: (media: {
    url: string;
    mediaType?: string | null;
    fileName?: string | null;
    authorName?: string | null;
    createdAt?: string | null;
    messageId: string;
    authorId: string;
  }) => void;
  onDeleteMessage: (messageId: string) => Promise<void>;
  onSaveSticker: (stickerUrl: string, name?: string) => Promise<void>;
}

function SwipeableMessageItem({
  message,
  isMine,
  currentUser,
  userRole,
  showMessageMeta,
  messageSpacing,
  isHighlighted,
  candidateNames,
  onReply,
  onQuoteClick,
  onOpenLightbox,
  onDeleteMessage,
  onSaveSticker,
}: SwipeableMessageItemProps) {
  const [dragOffset, setDragOffset] = React.useState(0);
  const [isSwiping, setIsSwiping] = React.useState(false);
  const [showOptionsMenu, setShowOptionsMenu] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [savingThisSticker, setSavingThisSticker] = React.useState(false);
  const [savedThisSticker, setSavedThisSticker] = React.useState(false);

  const touchStartRef = React.useRef<{ x: number; y: number } | null>(null);
  const mouseStartRef = React.useRef<number | null>(null);
  const hasTriggeredHapticRef = React.useRef(false);

  const SWIPE_THRESHOLD = 50;
  const MAX_DRAG = 75;

  const canDelete =
    isMine ||
    userRole === "PRESIDENT" ||
    userRole === "VICE_PRESIDENT" ||
    userRole === "MODERATOR" ||
    Boolean(currentUser.isAdmin);

  // Touch swipe handling
  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    hasTriggeredHapticRef.current = false;
    setIsSwiping(false);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const touch = e.touches[0];
    if (!touch) return;

    const diffX = touch.clientX - touchStartRef.current.x;
    const diffY = touch.clientY - touchStartRef.current.y;

    if (diffX > 5 && Math.abs(diffX) > Math.abs(diffY)) {
      setIsSwiping(true);
      const clamped = Math.min(diffX * 0.65, MAX_DRAG);
      setDragOffset(clamped);

      if (clamped >= SWIPE_THRESHOLD && !hasTriggeredHapticRef.current) {
        hasTriggeredHapticRef.current = true;
        if (typeof window !== "undefined" && window.navigator?.vibrate) {
          window.navigator.vibrate(15);
        }
      }
    }
  };

  const handleTouchEnd = () => {
    if (dragOffset >= SWIPE_THRESHOLD) {
      onReply(message);
    }
    setDragOffset(0);
    setIsSwiping(false);
    touchStartRef.current = null;
    hasTriggeredHapticRef.current = false;
  };

  // Mouse drag handling (PC)
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    mouseStartRef.current = e.clientX;
    hasTriggeredHapticRef.current = false;

    const onMouseMove = (moveEvent: MouseEvent) => {
      if (mouseStartRef.current === null) return;
      const diffX = moveEvent.clientX - mouseStartRef.current;
      if (diffX > 5) {
        setIsSwiping(true);
        const clamped = Math.min(diffX * 0.6, MAX_DRAG);
        setDragOffset(clamped);
      }
    };

    const onMouseUp = (upEvent: MouseEvent) => {
      if (mouseStartRef.current !== null) {
        const diffX = upEvent.clientX - mouseStartRef.current;
        if (diffX * 0.6 >= SWIPE_THRESHOLD) {
          onReply(message);
        }
      }
      setDragOffset(0);
      setIsSwiping(false);
      mouseStartRef.current = null;
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  const isPastThreshold = dragOffset >= SWIPE_THRESHOLD;

  const handleDelete = async () => {
    if (isDeleting) return;
    const ok = (await islandConfirm("Bu mesajı / medyayı sohbetten silmek istediğinize emin misiniz?"));
    if (!ok) return;

    setIsDeleting(true);
    try {
      await onDeleteMessage(message.id);
    } catch (err) {
      console.error("Delete error:", err);
    } finally {
      setIsDeleting(false);
      setShowOptionsMenu(false);
    }
  };

  const isSticker = message.mediaType === "STICKER";
  const isImageOrGif = message.mediaType === "IMAGE" || message.mediaType === "GIF";
  const isFile = message.mediaType === "FILE";

  const FileIconComponent = getFileIcon(message.fileExt);

  return (
    <div
      id={`club-msg-${message.id}`}
      className={`group relative flex w-full min-w-0 items-end gap-2 sm:gap-3 ${messageSpacing} ${
        isMine ? "justify-end pl-6 sm:pl-0" : "justify-start pr-2 sm:pr-0"
      }`}
    >
      {/* Swipe reply indicator */}
      <motion.div
        className={`pointer-events-none absolute top-1/2 flex items-center justify-center transition-opacity ${
          isMine ? "left-2" : "right-2 sm:right-4"
        }`}
        initial={false}
        animate={{
          x: isMine ? Math.min(dragOffset * 0.65, 36) : Math.max(-dragOffset * 0.65, -36),
          y: "-50%",
          scale: Math.min(0.4 + (dragOffset / SWIPE_THRESHOLD) * 0.6, 1.1),
          opacity: dragOffset > 10 ? Math.min(dragOffset / SWIPE_THRESHOLD, 1) : 0,
        }}
        transition={{ duration: 0 }}
      >
        <div
          className={`flex h-8 w-8 items-center justify-center rounded-full shadow-md transition-colors ${
            isPastThreshold
              ? "bg-blue-600 text-white ring-2 ring-blue-400"
              : "bg-black/10 text-neutral-600 dark:bg-white/15 dark:text-neutral-300"
          }`}
        >
          <Reply size={16} />
        </div>
      </motion.div>

      {/* Avatar for other users (on left) */}
      {!isMine && <Avatar user={message.author} className="h-7 w-7 rounded-lg sm:h-10 sm:w-10 sm:rounded-xl shrink-0" />}

      {/* Quick reply and admin options on PC hover for my messages (on left) */}
      {isMine && (
        <div className="hidden items-center opacity-0 transition-opacity group-hover:opacity-100 sm:flex mr-1 shrink-0 gap-1">
          <button
            type="button"
            onClick={() => onReply(message)}
            title="Yanıtla"
            aria-label="Mesaja yanıt ver"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-black/5 text-neutral-500 hover:bg-blue-500 hover:text-white dark:bg-white/10 dark:text-neutral-400 dark:hover:bg-blue-600 dark:hover:text-white transition-all active:scale-90"
          >
            <Reply size={13} />
          </button>

          {canDelete && (
            <button
              type="button"
              onClick={handleDelete}
              title="Mesajı Sil"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-black/5 text-neutral-400 hover:bg-red-500 hover:text-white dark:bg-white/10 dark:hover:bg-red-600 dark:hover:text-white transition-all active:scale-90"
            >
              {isDeleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
            </button>
          )}
        </div>
      )}

      {/* Message Bubble Container */}
      <motion.div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onMouseDown={handleMouseDown}
        initial={false}
        animate={{ x: dragOffset }}
        transition={isSwiping ? { duration: 0 } : { duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
        className={`flex min-w-0 flex-col select-text ${
          isMine
            ? "max-w-[86%] items-end sm:max-w-[min(38rem,82%)]"
            : "max-w-[calc(100%_-_2.25rem)] items-start sm:max-w-[min(38rem,82%)]"
        }`}
      >
        {showMessageMeta && (
          <div
            className={`mb-1 flex max-w-full items-center gap-2 text-[11px] text-neutral-500 sm:text-xs ${
              isMine ? "justify-end" : "justify-start"
            }`}
          >
            {!isMine && (
              <span className="min-w-0 max-w-36 truncate font-semibold sm:max-w-40">
                {message.author.name || "İsimsiz kullanıcı"}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock size={12} />
              {formatTime(message.createdAt)}
            </span>
          </div>
        )}

        {/* Sticker message rendering (no heavy bubble) */}
        {isSticker && message.mediaUrl ? (
          <div className="relative group/sticker my-1 flex flex-col items-center">
            <div className="relative">
              <img
                src={message.mediaUrl}
                alt="Çıkartma"
                className="max-h-40 max-w-40 sm:max-h-48 sm:max-w-48 object-contain filter drop-shadow-xl select-none transition-transform cursor-pointer"
                onClick={() =>
                  onOpenLightbox({
                    url: message.mediaUrl!,
                    mediaType: message.mediaType,
                    fileName: message.fileName,
                    authorName: message.author.name,
                    createdAt: message.createdAt,
                    messageId: message.id,
                    authorId: message.author.id,
                  })
                }
              />
              {/* Quick Save Sticker Button for any user */}
              <button
                type="button"
                onClick={async (e) => {
                  e.stopPropagation();
                  setSavingThisSticker(true);
                  try {
                    await onSaveSticker(message.mediaUrl!, message.fileName || "Çıkartma");
                    setSavedThisSticker(true);
                    setTimeout(() => setSavedThisSticker(false), 2500);
                  } catch (err) {
                    console.error("Save sticker error:", err);
                  } finally {
                    setSavingThisSticker(false);
                  }
                }}
                disabled={savingThisSticker || savedThisSticker}
                title={savedThisSticker ? "Çıkartmalarıma Kaydedildi" : "Çıkartmalarıma Kaydet"}
                className={`absolute -bottom-2 -right-2 flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-lg transition-all ${
                  savedThisSticker
                    ? "bg-emerald-500 text-white scale-100 opacity-100 ring-2 ring-white dark:ring-neutral-900"
                    : "bg-white/95 text-neutral-800 hover:bg-white hover:text-amber-600 dark:bg-neutral-800/95 dark:text-neutral-200 dark:hover:text-amber-400 opacity-0 group-hover/sticker:opacity-100 active:scale-[0.97] border border-black/10 dark:border-white/15"
                }`}
              >
                {savingThisSticker ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : savedThisSticker ? (
                  <Check size={12} />
                ) : (
                  <BookmarkPlus size={12} className="text-amber-500" />
                )}
                <span>{savedThisSticker ? "Kaydedildi" : "Kaydet"}</span>
              </button>
            </div>
            {message.content && (
              <div
                className={`mt-1 rounded-xl px-2.5 py-1 text-xs font-semibold shadow-sm ${
                  isMine ? "bg-blue-600 text-white" : "bg-black/5 text-neutral-900 dark:bg-white/10 dark:text-neutral-100"
                }`}
              >
                {renderMessageText(message.content, isMine, candidateNames)}
              </div>
            )}
          </div>
        ) : (
          <div
            className={`relative max-w-full rounded-2xl p-2.5 text-[13px] leading-5 shadow-sm [overflow-wrap:anywhere] [word-break:break-word] sm:text-sm transition-all duration-300 ${
              isMine
                ? "rounded-br-md bg-blue-600 text-white"
                : "rounded-bl-md bg-black/5 text-neutral-900 dark:bg-white/10 dark:text-neutral-100"
            } ${isHighlighted ? "ring-4 ring-blue-500 ring-offset-2 scale-[1.02] shadow-xl" : ""}`}
          >
            {/* WhatsApp-style quoted reply box */}
            {message.replyTo && (
              <div
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onQuoteClick(message.replyTo!.id);
                  }
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuoteClick(message.replyTo!.id);
                }}
                className={`mb-2 flex flex-col rounded-lg border-l-4 border-white-400 p-2 text-xs transition-all dark:bg-black/20 bg-white/20 cursor-pointer select-none hover:opacity-90 active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-blue-400 ${
                  isMine ? "bg-black/25 text-white shadow-inner" : "bg-black/5 dark:bg-white/10 text-neutral-800 dark:text-neutral-200"
                }`}
              >
                <div className="flex items-center gap-1 font-semibold text-[11px] sm:text-xs">
                  <span className="truncate max-w-40 sm:max-w-64">
                    {message.replyTo.author.id === currentUser.id
                      ? "Sen"
                      : message.replyTo.author.name || "İsimsiz kullanıcı"}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 opacity-90">
                  {message.replyTo.mediaType === "IMAGE" && <ImageIcon size={12} className="shrink-0" />}
                  {message.replyTo.mediaType === "GIF" && <Film size={12} className="shrink-0" />}
                  {message.replyTo.mediaType === "STICKER" && <Smile size={12} className="shrink-0" />}
                  {message.replyTo.mediaType === "FILE" && <FileText size={12} className="shrink-0" />}
                  <p className="line-clamp-2 text-[11px] leading-4 break-words">
                    {message.replyTo.content ||
                      (message.replyTo.mediaType === "IMAGE"
                        ? "Fotoğraf"
                        : message.replyTo.mediaType === "GIF"
                        ? "GIF"
                        : message.replyTo.mediaType === "FILE"
                        ? "Dosya"
                        : "Çıkartma")}
                  </p>
                </div>
              </div>
            )}

            {/* Image / GIF Media Card */}
            {isImageOrGif && message.mediaUrl && (
              <div
                className="group/media relative mb-2 max-w-sm overflow-hidden rounded-lg bg-black/10 cursor-pointer select-none"
                onClick={() =>
                  onOpenLightbox({
                    url: message.mediaUrl!,
                    mediaType: message.mediaType,
                    fileName: message.fileName,
                    authorName: message.author.name,
                    createdAt: message.createdAt,
                    messageId: message.id,
                    authorId: message.author.id,
                  })
                }
              >
                <img
                  src={message.mediaUrl}
                  alt={message.fileName || "Medya"}
                  loading="lazy"
                  className="max-h-72 w-full object-cover rounded-lg transition-transform group-hover/media:scale-[1.02]"
                />
                {message.mediaType === "GIF" && (
                  <span className="absolute bottom-2 left-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-white backdrop-blur-sm">
                    GIF
                  </span>
                )}
                <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover/media:opacity-100 transition-opacity pointer-events-none">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white shadow-md">
                    <Maximize2 size={16} />
                  </div>
                </div>
              </div>
            )}

            {/* Document / File Card */}
            {isFile && message.mediaUrl && (
              <div
                className={`mb-2 flex items-center justify-between gap-3 rounded-xl p-3 text-xs transition-all ${
                  isMine
                    ? "bg-black/20 text-white"
                    : "bg-white/70 dark:bg-black/40 text-neutral-900 dark:text-neutral-100 border border-black/5 dark:border-white/10"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isMine ? "bg-white/20 text-white" : "bg-blue-500/15 text-blue-600 dark:text-blue-400"
                    }`}
                  >
                    <FileIconComponent size={20} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-xs sm:text-sm">{message.fileName || "Belge"}</p>
                    <p className="text-[11px] opacity-75">{formatBytes(message.fileSize)}</p>
                  </div>
                </div>

                <a
                  href={message.mediaUrl}
                  download={message.fileName || "indir"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-transform active:scale-[0.97] ${
                    isMine
                      ? "bg-white text-blue-600 hover:bg-white/90"
                      : "bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
                  }`}
                  title="Dosyayı İndir"
                >
                  <Download size={14} />
                </a>
              </div>
            )}

            {/* Text Content */}
            {message.content && (
              <div className="whitespace-pre-wrap leading-6">{renderMessageText(message.content, isMine, candidateNames)}</div>
            )}
          </div>
        )}
      </motion.div>

      {/* Quick reply and admin options on PC hover for other users' messages (on right) */}
      {!isMine && (
        <div className="hidden items-center opacity-0 transition-opacity group-hover:opacity-100 sm:flex ml-1 shrink-0 gap-1">
          <button
            type="button"
            onClick={() => onReply(message)}
            title="Yanıtla"
            aria-label="Mesaja yanıt ver"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-black/5 text-neutral-500 hover:bg-blue-500 hover:text-white dark:bg-white/10 dark:text-neutral-400 dark:hover:bg-blue-600 dark:hover:text-white transition-all active:scale-90"
          >
            <Reply size={13} />
          </button>

          {canDelete && (
            <button
              type="button"
              onClick={handleDelete}
              title="Mesajı / Medyayı Sil (Yönetici)"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-black/5 text-neutral-400 hover:bg-red-500 hover:text-white dark:bg-white/10 dark:hover:bg-red-600 dark:hover:text-white transition-all active:scale-90"
            >
              {isDeleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
            </button>
          )}
        </div>
      )}

      {/* Avatar for my messages (on right) */}
      {isMine && <Avatar user={message.author} className="hidden h-10 w-10 rounded-xl sm:flex shrink-0" />}
    </div>
  );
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
  const chatBoxRef = React.useRef<HTMLDivElement | null>(null);

  // Reply states
  const [replyingTo, setReplyingTo] = React.useState<ClubChatMessage | null>(null);
  const [highlightedMessageId, setHighlightedMessageId] = React.useState<string | null>(null);

  // Mention states
  const [mentionOpen, setMentionOpen] = React.useState(false);
  const [mentionQuery, setMentionQuery] = React.useState("");
  const [mentionCursorIndex, setMentionCursorIndex] = React.useState<number | null>(null);
  const [selectedMentionIndex, setSelectedMentionIndex] = React.useState(0);

  // Media Attachment States
  const [stagedAttachment, setStagedAttachment] = React.useState<StagedAttachment | null>(null);
  const [uploadingMedia, setUploadingMedia] = React.useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = React.useState(false);
  const [mediaPickerTab, setMediaPickerTab] = React.useState<"gifs" | "stickers">("gifs");
  const [stickerMakerOpen, setStickerMakerOpen] = React.useState(false);
  const [isFullscreen, setIsFullscreen] = React.useState(false);

  // Lightbox Media
  const [activeLightboxMedia, setActiveLightboxMedia] = React.useState<{
    url: string;
    mediaType?: string | null;
    fileName?: string | null;
    authorName?: string | null;
    createdAt?: string | null;
    messageId: string;
    authorId: string;
  } | null>(null);

  // Handle escape key to exit fullscreen chat mode
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFullscreen]);

  // Body scroll lock during fullscreen chat mode
  React.useEffect(() => {
    if (isFullscreen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isFullscreen]);

  const sidebarRef = React.useRef<HTMLElement | null>(null);
  const messagesEndRef = React.useRef<HTMLDivElement | null>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);
  const mentionListRef = React.useRef<HTMLDivElement | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const realtimeMeta = getRealtimeMeta(realtimeState);
  const RealtimeIcon = realtimeMeta.icon;

  // Aggregate all members for mention autocomplete
  const mentionableMembers = React.useMemo(() => {
    const map = new Map<string, { id: string; name: string | null; image: string | null; role?: Role | null; isOnline?: boolean }>();

    club.members.forEach((m) => {
      map.set(m.user.id, {
        id: m.user.id,
        name: m.user.name,
        image: m.user.image,
        role: m.role,
        isOnline: false,
      });
    });

    onlineMembers.forEach((m) => {
      const existing = map.get(m.id);
      if (existing) {
        existing.isOnline = true;
      } else {
        map.set(m.id, {
          id: m.id,
          name: m.name,
          image: m.image,
          role: m.role,
          isOnline: true,
        });
      }
    });

    const all = Array.from(map.values());
    const q = mentionQuery.trim().toLowerCase();
    if (!q) return all.slice(0, 10);
    return all.filter((m) => (m.name || "").toLowerCase().includes(q)).slice(0, 10);
  }, [club.members, onlineMembers, mentionQuery]);

  // Aggregate candidate member and author names for multi-word mention parsing
  const candidateNames = React.useMemo(() => {
    const set = new Set<string>();
    if (club.name) set.add(club.name);
    if (currentUser.name) set.add(currentUser.name);
    club.members.forEach((m) => {
      if (m.user?.name) set.add(m.user.name);
    });
    onlineMembers.forEach((m) => {
      if (m.name) set.add(m.name);
    });
    messages.forEach((m) => {
      if (m.author?.name) set.add(m.author.name);
      if (m.replyTo?.author?.name) set.add(m.replyTo.author.name);
    });
    return Array.from(set);
  }, [club.members, club.name, currentUser.name, onlineMembers, messages]);

  // Fetch initial messages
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

  // Pusher Realtime Connection & Handlers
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

    const handleMessageDeleted = (payload: { messageId?: string }) => {
      if (!payload.messageId) return;
      setMessages((current) => current.filter((item) => item.id !== payload.messageId));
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
    channel.bind(CLUB_CHAT_MESSAGE_DELETED_EVENT, handleMessageDeleted);

    return () => {
      channel.unbind("pusher:subscription_succeeded");
      channel.unbind("pusher:subscription_error");
      channel.unbind("pusher:member_added", syncMembers);
      channel.unbind("pusher:member_removed", syncMembers);
      channel.unbind(CLUB_CHAT_MESSAGE_EVENT, handleMessage);
      channel.unbind(CLUB_CHAT_MESSAGE_DELETED_EVENT, handleMessageDeleted);
      pusher.unsubscribe(`${CLUB_CHAT_CHANNEL_PREFIX}${club.id}`);
      pusher.disconnect();
    };
  }, [club.id, currentUser.id, currentUser.image, currentUser.name, userRole]);

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  // Sidebar height matching for desktop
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

  const handleStartReply = (message: ClubChatMessage) => {
    setReplyingTo(message);
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 50);
  };

  const handleQuoteClick = (replyToId: string) => {
    const targetEl = document.getElementById(`club-msg-${replyToId}`);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
      setHighlightedMessageId(replyToId);
      setTimeout(() => {
        setHighlightedMessageId((current) => (current === replyToId ? null : current));
      }, 2000);
    }
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = event.target.value;
    setMessageInput(val);

    const cursor = event.target.selectionStart ?? val.length;
    const textBeforeCursor = val.slice(0, cursor);
    const mentionMatch = textBeforeCursor.match(/(?:^|\s)@([a-zA-Z0-9ığüşöçİĞÜŞÖÇ_.-]*(?:\s[a-zA-Z0-9ığüşöçİĞÜŞÖÇ_.-]*)?)$/i);

    if (mentionMatch) {
      setMentionQuery(mentionMatch[1] || "");
      setMentionCursorIndex(cursor);
      setMentionOpen(true);
      setSelectedMentionIndex(0);
    } else {
      setMentionOpen(false);
    }
  };

  // Clipboard Paste listener for instant image pasting
  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.indexOf("image") !== -1) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          const previewUrl = URL.createObjectURL(file);
          setStagedAttachment({
            file,
            previewUrl,
            fileName: file.name || "Ekran Görüntüsü.png",
            fileSize: file.size,
            fileExt: "png",
            mediaType: "IMAGE",
          });
          break;
        }
      }
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileExt = file.name.split(".").pop()?.toLowerCase() || "bin";
    const isImg = ["jpg", "jpeg", "png", "webp", "gif", "svg", "bmp", "avif"].includes(fileExt);
    const isGif = fileExt === "gif";

    const previewUrl = isImg ? URL.createObjectURL(file) : "";

    setStagedAttachment({
      file,
      previewUrl,
      fileName: file.name,
      fileSize: file.size,
      fileExt,
      mediaType: isGif ? "GIF" : isImg ? "IMAGE" : "FILE",
    });

    e.target.value = "";
    textareaRef.current?.focus();
  };

  const insertMention = (member: { name: string | null }) => {
    const name = member.name?.trim() || "kullanıcı";
    const val = messageInput;
    const cursor = mentionCursorIndex || textareaRef.current?.selectionStart || val.length;
    const textBeforeCursor = val.slice(0, cursor);
    const textAfterCursor = val.slice(cursor);

    const mentionStart = textBeforeCursor.lastIndexOf("@");
    if (mentionStart !== -1) {
      const newBefore = textBeforeCursor.slice(0, mentionStart) + `@${name} `;
      const newVal = newBefore + textAfterCursor;
      setMessageInput(newVal);
      setMentionOpen(false);
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          const newCursorPos = newBefore.length;
          textareaRef.current.setSelectionRange(newCursorPos, newCursorPos);
        }
      }, 20);
    }
  };

  // Send GIF directly
  const handleSelectGif = async (gifUrl: string) => {
    setMediaPickerOpen(false);
    setSending(true);
    setMessagesError(null);

    try {
      const res = await fetch(`/api/clubs/${encodeURIComponent(club.id)}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: messageInput.trim(),
          mediaUrl: gifUrl,
          mediaType: "GIF",
          fileName: "Animasyonlu GIF",
          replyToId: replyingTo?.id || null,
          socketId,
        }),
      });

      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || "GIF gönderilemedi.");

      setMessages((current) => {
        if (current.some((item) => item.id === payload.message.id)) return current;
        return [...current, payload.message];
      });

      setMessageInput("");
      setReplyingTo(null);
    } catch (err) {
      setMessagesError(err instanceof Error ? err.message : "GIF gönderilemedi.");
    } finally {
      setSending(false);
    }
  };

  // Send Sticker directly
  const handleSelectSticker = async (stickerUrl: string, name?: string) => {
    setMediaPickerOpen(false);
    setSending(true);
    setMessagesError(null);

    try {
      const res = await fetch(`/api/clubs/${encodeURIComponent(club.id)}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: messageInput.trim(),
          mediaUrl: stickerUrl,
          mediaType: "STICKER",
          fileName: name || "Çıkartma",
          replyToId: replyingTo?.id || null,
          socketId,
        }),
      });

      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || "Çıkartma gönderilemedi.");

      setMessages((current) => {
        if (current.some((item) => item.id === payload.message.id)) return current;
        return [...current, payload.message];
      });

      setMessageInput("");
      setReplyingTo(null);
    } catch (err) {
      setMessagesError(err instanceof Error ? err.message : "Çıkartma gönderilemedi.");
    } finally {
      setSending(false);
    }
  };

  // Send Sticker from Studio Modal
  const handleSendCreatedSticker = async (stickerDataUrl: string, stickerName?: string) => {
    setSending(true);
    setMessagesError(null);

    try {
      // 1. Upload sticker image to server
      const formData = new FormData();
      const blob = await (await fetch(stickerDataUrl)).blob();
      formData.append("file", blob, "sticker.png");
      formData.append("mediaType", "STICKER");

      const uploadRes = await fetch(`/api/clubs/${encodeURIComponent(club.id)}/upload`, {
        method: "POST",
        body: formData,
      });

      const uploadPayload = await uploadRes.json();
      if (!uploadRes.ok) throw new Error(uploadPayload.error || "Çıkartma yüklenemedi.");

      // 2. Post club message
      const res = await fetch(`/api/clubs/${encodeURIComponent(club.id)}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: "",
          mediaUrl: uploadPayload.url,
          mediaType: "STICKER",
          fileName: stickerName || "Özel Çıkartma",
          replyToId: replyingTo?.id || null,
          socketId,
        }),
      });

      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || "Mesaj gönderilemedi.");

      setMessages((current) => {
        if (current.some((item) => item.id === payload.message.id)) return current;
        return [...current, payload.message];
      });

      setReplyingTo(null);
    } catch (err) {
      setMessagesError(err instanceof Error ? err.message : "Çıkartma gönderilemedi.");
    } finally {
      setSending(false);
    }
  };

  // Send regular text message or staged media
  const sendMessage = async () => {
    const content = messageInput.trim();
    if ((!content && !stagedAttachment) || sending) return;

    setSending(true);
    setMessagesError(null);

    try {
      let uploadedMediaUrl: string | null = null;
      let uploadedMediaType = stagedAttachment?.mediaType || null;
      let uploadedFileName = stagedAttachment?.fileName || null;
      let uploadedFileSize = stagedAttachment?.fileSize || null;
      let uploadedFileExt = stagedAttachment?.fileExt || null;

      // If there is a staged file to upload
      if (stagedAttachment?.file) {
        setUploadingMedia(true);
        const formData = new FormData();
        formData.append("file", stagedAttachment.file);
        if (stagedAttachment.mediaType) {
          formData.append("mediaType", stagedAttachment.mediaType);
        }

        const uploadRes = await fetch(`/api/clubs/${encodeURIComponent(club.id)}/upload`, {
          method: "POST",
          body: formData,
        });

        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) {
          throw new Error(uploadData.error || "Dosya yüklenemedi.");
        }

        uploadedMediaUrl = uploadData.url;
        uploadedMediaType = uploadData.mediaType;
        uploadedFileName = uploadData.fileName;
        uploadedFileSize = uploadData.fileSize;
        uploadedFileExt = uploadData.fileExt;
      }

      const res = await fetch(`/api/clubs/${encodeURIComponent(club.id)}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          mediaUrl: uploadedMediaUrl,
          mediaType: uploadedMediaType,
          fileName: uploadedFileName,
          fileSize: uploadedFileSize,
          fileExt: uploadedFileExt,
          replyToId: replyingTo?.id || null,
          socketId,
        }),
      });

      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || "Mesaj gönderilemedi.");

      setMessages((current) => {
        if (current.some((item) => item.id === payload.message.id)) return current;
        return [...current, payload.message];
      });

      setMessageInput("");
      setStagedAttachment(null);
      setReplyingTo(null);
      setMentionOpen(false);
      textareaRef.current?.focus();
    } catch (error) {
      setMessagesError(error instanceof Error ? error.message : "Mesaj gönderilemedi.");
    } finally {
      setSending(false);
      setUploadingMedia(false);
    }
  };

  // Save sticker to user custom stickers collection
  const handleSaveSticker = async (stickerUrl: string, name?: string) => {
    const res = await fetch("/api/stickers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: stickerUrl,
        name: name || "Özel Çıkartma",
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Çıkartma kaydedilemedi.");
  };

  // Save GIF to user custom GIFs collection
  const handleSaveGif = async (gifUrl: string, title?: string) => {
    const res = await fetch("/api/gifs/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: gifUrl,
        title: title || "Kaydedilen GIF",
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "GIF kaydedilemedi.");
  };

  // Delete message handler
  const handleDeleteMessage = async (messageId: string) => {
    const res = await fetch(
      `/api/clubs/${encodeURIComponent(club.id)}/messages/${encodeURIComponent(messageId)}`,
      { method: "DELETE" }
    );
    const payload = await res.json();
    if (!res.ok) {
      throw new Error(payload.error || "Mesaj silinemedi.");
    }
    setMessages((current) => current.filter((item) => item.id !== messageId));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    sendMessage();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (mentionOpen && mentionableMembers.length > 0) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setSelectedMentionIndex((prev) => (prev + 1) % mentionableMembers.length);
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setSelectedMentionIndex((prev) => (prev - 1 + mentionableMembers.length) % mentionableMembers.length);
        return;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        event.preventDefault();
        const target = mentionableMembers[selectedMentionIndex] || mentionableMembers[0];
        if (target) insertMention(target);
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        setMentionOpen(false);
        return;
      }
    }

    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  const StagedFileIcon = stagedAttachment ? getFileIcon(stagedAttachment.fileExt) : File;

  // Sohbet kutusu yüksekliği yan panelle eşleşsin (satır içi stil yazmadan)
  React.useEffect(() => {
    const el = chatBoxRef.current;
    if (!el) return;
    el.style.height = !isFullscreen && sidebarHeight ? `${sidebarHeight}px` : "";
  }, [isFullscreen, sidebarHeight]);

  return (
    <section className="mb-10 flex flex-col gap-4 pb-6 md:mb-0 md:pb-0 lg:flex-row lg:items-start">
      {/* Sidebar */}
      <aside ref={sidebarRef} className="order-first min-w-0 lg:order-1 lg:w-72 lg:shrink-0 lg:sticky lg:top-24 lg:self-start">
        <div className="flex flex-col gap-4">
          <div className="rounded-[24px] p-4 border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
            <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
              <MessageSquare size={18} className="text-blue-500" />
              Sohbet Özeti
            </h2>

            <div className="flex items-center gap-3 rounded-2xl bg-black/[0.03] p-3 dark:bg-white/[0.04]">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-900">
                {club.logo ? <img src={club.logo} alt={club.name} className="h-full w-full object-cover" /> : <Users size={23} />}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{club.name}</p>
                <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">Sohbet Odası</p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-xl bg-black/[0.03] p-3 dark:bg-white/[0.04]">
                <p className="text-xs text-neutral-500">Üye</p>
                <p className="font-semibold">{club.members.length.toLocaleString("tr-TR")}</p>
              </div>
              <div className="rounded-xl bg-black/[0.03] p-3 dark:bg-white/[0.04]">
                <p className="text-xs text-neutral-500">Online</p>
                <p className="font-semibold">{onlineMembers.length.toLocaleString("tr-TR")}</p>
              </div>
            </div>

            {userRole && (
              <span className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${roleColors[userRole]}`}>
                {roleLabels[userRole]}
              </span>
            )}
          </div>

          {/* Online Members */}
          <div className="rounded-[24px] p-4 border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Users size={18} className="text-blue-500" />
                Online Üyeler
              </h2>
              <span className="rounded-full bg-black/5 px-2.5 py-1 text-xs font-semibold dark:bg-white/10">{onlineMembers.length}</span>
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
                        <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border border-white bg-emerald-500 dark:border-neutral-950" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{member.name || "İsimsiz kullanıcı"}</p>
                        <p className="truncate text-xs text-neutral-500">{member.role ? roleLabels[member.role] : "Üye"}</p>
                      </div>
                    </Link>
                  ))
                ) : (
                  <div className="rounded-2xl border border-dashed border-black/10 p-4 text-sm dark:border-white/10">
                    <p className="font-semibold">Online üye yok</p>
                    <p className="mt-1 text-xs leading-5 text-neutral-500 dark:text-neutral-400">Bağlantı kurulunca aktif üyeler burada görünür.</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>

          {/* Next Event */}
          <div className="rounded-[24px] p-4 border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
            <h2 className="mb-3 flex items-center justify-between gap-2 text-base font-semibold">
              <span className="flex items-center gap-2">
                <Calendar size={18} className="text-blue-500" />
                {nextEvent?.status === "ongoing" ? "Aktif Etkinlik" : "Sıradaki Etkinlik"}
              </span>
              {nextEvent?.status === "ongoing" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-semibold">
                  <Sparkles size={10} className="text-yellow-500" />
                  Partileniyor
                </span>
              )}
            </h2>
            {nextEvent ? (
              <div className={`rounded-2xl p-4 text-sm ${nextEvent.status === "ongoing" ? "bg-emerald-500/5 dark:bg-emerald-950/15 border border-emerald-500/20 shadow-md shadow-emerald-500/5" : "bg-black/5 dark:bg-white/5"}`}>
                <p className="line-clamp-2 font-semibold">{nextEvent.title}</p>
                <p className="mt-2 text-xs leading-5 text-neutral-500 dark:text-neutral-400">
                  {formatDate(nextEvent.startsAt, true)}
                  {nextEvent.location ? ` · ${nextEvent.location}` : ""}
                </p>
                {nextEvent.status === "ongoing" && (
                  <div className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    🎉 Şu anda partileniyor!
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-black/10 p-4 text-sm dark:border-white/10">
                <p className="font-semibold">Yaklaşan etkinlik yok</p>
                <p className="mt-1 text-xs leading-5 text-neutral-500 dark:text-neutral-400">Yeni etkinlik oluşturulduğunda burada görünür.</p>
              </div>
            )}
          </div>

          {/* Connection Status */}
          <div className="rounded-[24px] p-4 border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]">
            <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
              <RealtimeIcon size={18} className="text-blue-500" />
              Bağlantı
            </h2>
            <div className={`rounded-2xl p-4 text-sm font-semibold ${realtimeMeta.className}`}>
              <div className="flex items-center gap-2">
                <RealtimeIcon size={18} className={realtimeState === "connecting" || realtimeState === "idle" ? "animate-spin" : ""} />
                {realtimeMeta.label}
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Chat Box */}
      <div
        className={`flex min-w-0 transition-all duration-300 ease-in-out ${
          isFullscreen
            ? "fixed inset-0 z-[90] m-0 h-[100dvh] w-screen bg-black/60 backdrop-blur-xl p-0 sm:p-4 md:p-6 flex flex-col justify-center items-center animate-in fade-in zoom-in-[0.98] duration-300"
            : "lg:min-h-0 lg:flex-1"
        }`}
        ref={chatBoxRef}
      >
        <div
          className={`flex w-full min-w-0 flex-1 flex-col overflow-hidden bg-white/95 dark:bg-neutral-900/95 backdrop-blur-3xl shadow-2xl transition-all duration-300 ${
            isFullscreen
              ? "h-full max-w-5xl rounded-none sm:rounded-[24px] border-0 sm:border border-black/10 dark:border-white/10 ring-1 ring-black/5 dark:ring-white/10"
              : "rounded-[24px] border border-black/10 dark:border-white/10 sm:rounded-[24px] lg:min-h-0"
          }`}
        >
          {/* Chat Room Header */}
          <div className="border-b border-black/10 p-3 dark:border-white/10 sm:p-4 bg-black/[0.02] dark:bg-white/[0.02]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {isFullscreen && club.logo && (
                  <img
                    src={club.logo}
                    alt={club.name}
                    className="h-9 w-9 rounded-xl object-cover shrink-0 shadow-sm border border-black/10 dark:border-white/10"
                  />
                )}
                <div className="min-w-0">
                  <h2 className="flex min-w-0 items-center gap-2 text-sm font-semibold sm:text-base">
                    <span className="truncate">{club.name}</span>
                  </h2>
                  <p className="mt-0.5 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 sm:text-xs">
                    {club.members.length.toLocaleString("tr-TR")} üye · {onlineMembers.length.toLocaleString("tr-TR")} online
                  </p>
                </div>
              </div>

              {/* Fullscreen Toggle Button */}
              <button
                type="button"
                onClick={() => setIsFullscreen((prev) => !prev)}
                title={isFullscreen ? "Tam Ekrandan Çık (Esc)" : "Tam Ekran Yap"}
                aria-label={isFullscreen ? "Tam Ekrandan Çık" : "Tam Ekran Yap"}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all active:scale-[0.97] shrink-0 ${
                  isFullscreen
                    ? "bg-blue-600 text-white shadow-lg"
                    : "bg-black/5 text-neutral-700 hover:bg-black/10 dark:bg-white/10 dark:text-neutral-200 dark:hover:bg-white/15"
                }`}
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 size={14} />
                    <span>Küçült</span>
                  </>
                ) : (
                  <>
                    <Maximize2 size={14} />
                    <span>Tam Ekran</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Messages Scroll Area */}
          <div className="flex min-h-0 flex-1 flex-col">
            <ScrollArea
              className={`min-h-0 overflow-x-hidden ${
                isFullscreen
                  ? "flex-1 h-auto"
                  : "h-[clamp(24rem,70dvh,40rem)] sm:h-[30rem] lg:h-auto lg:flex-1"
              }`}
            >
              <div className="w-full max-w-full overflow-x-hidden px-2.5 py-4 sm:px-5 sm:py-5">
                {messagesLoading ? (
                  <div className="flex min-h-[24rem] items-center justify-center sm:min-h-[28rem] lg:min-h-[20rem]">
                    <div className="flex items-center gap-3 rounded-2xl bg-black/[0.03] px-4 py-3 text-sm font-semibold text-neutral-500 dark:bg-white/[0.04]">
                      <Loader2 size={18} className="animate-spin text-blue-500" />
                      Mesajlar yükleniyor
                    </div>
                  </div>
                ) : messages.length > 0 ? (
                  <div className="flex w-full min-w-0 flex-col gap-3 sm:gap-4">
                    {messages.map((message, index) => {
                      const isMine = message.author.id === currentUser.id;
                      const previousMessage = messages[index - 1];
                      const showDateSeparator =
                        !previousMessage ||
                        new Date(message.createdAt).toDateString() !== new Date(previousMessage.createdAt).toDateString();
                      const isSameAuthorAsPrevious = previousMessage?.author.id === message.author.id;
                      const showMessageMeta =
                        !previousMessage ||
                        !isSameAuthorAsPrevious ||
                        getMinuteKey(previousMessage.createdAt) !== getMinuteKey(message.createdAt);
                      const messageSpacing = showMessageMeta ? (isSameAuthorAsPrevious ? "mt-1" : "mt-4") : "-mt-2";

                      return (
                        <React.Fragment key={message.id}>
                          {showDateSeparator && (
                            <div className="my-2 flex items-center justify-center">
                              <span className="rounded-full bg-black/5 px-2 py-0.5 text-[9px] font-semibold text-neutral-400 dark:bg-white/5 dark:text-neutral-500">
                                {formatMessageDateSeparator(message.createdAt)}
                              </span>
                            </div>
                          )}

                          <SwipeableMessageItem
                            message={message}
                            isMine={isMine}
                            currentUser={currentUser}
                            userRole={userRole}
                            showMessageMeta={showMessageMeta}
                            messageSpacing={messageSpacing}
                            isHighlighted={highlightedMessageId === message.id}
                            candidateNames={candidateNames}
                            onReply={handleStartReply}
                            onQuoteClick={handleQuoteClick}
                            onOpenLightbox={setActiveLightboxMedia}
                            onDeleteMessage={handleDeleteMessage}
                            onSaveSticker={handleSaveSticker}
                          />
                        </React.Fragment>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>
                ) : (
                  <div className="flex min-h-[24rem] items-center justify-center sm:min-h-[28rem] lg:min-h-[20rem]">
                    <div className="max-w-sm rounded-[24px] border border-dashed border-black/10 p-5 text-center dark:border-white/10 sm:p-7">
                      <MessageSquare size={34} className="mx-auto text-neutral-400" />
                      <p className="mt-3 font-semibold">Henüz mesaj yok</p>
                      <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">İlk sohbet mesajı veya medyasını paylaşın.</p>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Chat Input & Media Form */}
            <form onSubmit={handleSubmit} className="relative z-40 shrink-0 border-t border-black/5 p-2.5 dark:border-white/10 sm:p-4">
              {/* Hidden File Picker Input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.pdf,.doc,.docx,.txt,.zip,.rar,.epub,.mp3"
                onChange={handleFileSelect}
                className="hidden"
              />

              {/* @ Mention Autocomplete Popover */}
              {mentionOpen && mentionableMembers.length > 0 && (
                <div
                  ref={mentionListRef}
                  className="absolute bottom-full left-2.5 right-2.5 mb-2 sm:left-4 sm:right-4 z-50 max-h-56 overflow-y-auto rounded-2xl border border-black/10 bg-white p-1.5 shadow-2xl dark:border-white/15 dark:bg-neutral-900 ring-2 ring-black/5 dark:ring-white/10"
                >
                  <div className="mb-1 flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-neutral-400">
                    <AtSign size={12} className="text-blue-500" />
                    <span>Üye Etiketle</span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    {mentionableMembers.map((member, idx) => {
                      const isSelected = idx === selectedMentionIndex;
                      return (
                        <button
                          key={member.id}
                          type="button"
                          data-index={idx}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            insertMention(member);
                          }}
                          className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition-all ${
                            isSelected
                              ? "bg-blue-600 text-white font-semibold"
                              : "hover:bg-black/5 dark:hover:bg-white/10 text-neutral-800 dark:text-neutral-200"
                          }`}
                        >
                          <div className="relative shrink-0">
                            <Avatar user={member} className="h-7 w-7 rounded-lg" />
                            {member.isOnline && (
                              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border border-white bg-emerald-500 dark:border-neutral-900" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold">{member.name || "İsimsiz üye"}</p>
                            {member.role && (
                              <span className={`text-[10px] ${isSelected ? "text-blue-100" : "text-neutral-400"}`}>
                                {roleLabels[member.role]}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* GIF & Sticker Popover */}
              <MediaPickerPopover
                isOpen={mediaPickerOpen}
                onClose={() => setMediaPickerOpen(false)}
                initialTab={mediaPickerTab}
                onSelectGif={handleSelectGif}
                onSelectSticker={handleSelectSticker}
                onOpenStickerMaker={() => setStickerMakerOpen(true)}
              />

              {/* WhatsApp Reply Preview Box */}
              {replyingTo && (
                <div className="mb-2 flex items-center justify-between gap-3 rounded-2xl border-blue-500 bg-blue-500/10 px-3.5 py-2.5 text-xs text-neutral-800 dark:bg-blue-500/15 dark:text-neutral-200 transition-all">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 font-semibold text-blue-600 dark:text-blue-400">
                      <CornerUpLeft size={13} />
                      <span>
                        {replyingTo.author.id === currentUser.id
                          ? "Kendine yanıt veriyorsun"
                          : `${replyingTo.author.name || "Kullanıcı"} adlı kişiye yanıt veriyorsun`}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-neutral-600 dark:text-neutral-300">
                      {replyingTo.content || (replyingTo.mediaType === "IMAGE" ? "Fotoğraf" : replyingTo.mediaType === "GIF" ? "GIF" : "Dosya")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyingTo(null)}
                    aria-label="Yanıtı iptal et"
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black/5 hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/20 text-neutral-500 hover:text-neutral-800 dark:hover:text-white transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              {/* Attachment Staging Preview Bar */}
              {stagedAttachment && (
                <div className="mb-2 flex items-center justify-between gap-3 rounded-2xl border border-blue-500/30 bg-blue-500/10 p-2 text-xs text-neutral-800 dark:bg-blue-500/15 dark:text-neutral-200 animate-in slide-in-from-bottom-1 duration-150">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {stagedAttachment.previewUrl ? (
                      <img
                        src={stagedAttachment.previewUrl}
                        alt="Önizleme"
                        className="h-10 w-10 shrink-0 rounded-lg object-cover shadow-sm"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                        <StagedFileIcon size={20} />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-xs">{stagedAttachment.fileName}</p>
                      <p className="text-[11px] opacity-75">{formatBytes(stagedAttachment.fileSize)}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStagedAttachment(null)}
                    aria-label="Eki Kaldır"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/5 hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/20 text-neutral-500 hover:text-neutral-800 dark:hover:text-white transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              {/* Error Box */}
              {messagesError && (
                <div className="mb-3 flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                  <AlertTriangle size={17} className="mt-0.5 shrink-0" />
                  <span>{messagesError}</span>
                </div>
              )}

              {/* Input & Toolbar Container */}
              <div className="flex flex-col gap-2">
                <div className="flex min-w-0 items-end gap-2">
                  <textarea
                    ref={textareaRef}
                    value={messageInput}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDown}
                    onPaste={handlePaste}
                    maxLength={2000}
                    rows={1}
                    aria-label="Mesaj yaz"
                    placeholder={
                      replyingTo
                        ? "Yanıtınızı yazın..."
                        : stagedAttachment
                        ? "Açıklama ekleyin (isteğe bağlı)..."
                        : "Mesaj yaz... (@ ile etiketle, Ctrl+V ile resim yapıştır)"
                    }
                    className="max-h-28 min-h-10 min-w-0 flex-1 resize-none rounded-xl border border-black/5 bg-black/[0.03] px-3 py-2 text-sm leading-6 outline-none transition-colors focus:border-blue-500/50 dark:border-white/10 dark:bg-white/[0.04] sm:max-h-32 sm:min-h-12 sm:rounded-2xl sm:px-4 sm:py-3"
                  />
                  <button
                    type="submit"
                    disabled={(!messageInput.trim() && !stagedAttachment) || sending}
                    aria-label="Mesaj gönder"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition-all hover:bg-blue-700 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 sm:h-12 sm:w-12 sm:rounded-2xl shadow-md"
                  >
                    {sending ? <Loader2 size={19} className="animate-spin" /> : <Send size={19} />}
                  </button>
                </div>

                {/* Media Actions Toolbar */}
                <div className="flex items-center gap-1.5 px-1">
                  {/* File & Image Upload button */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Dosya veya Resim Ekle"
                    className="flex items-center gap-1.5 rounded-xl border border-black/5 bg-black/5 px-2.5 py-1.5 text-xs font-semibold text-neutral-600 hover:bg-black/10 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300 dark:hover:bg-white/10 transition-colors"
                  >
                    <Paperclip size={14} className="text-blue-500" />
                    <span>Dosya/Resim</span>
                  </button>

                  {/* GIF Picker button */}
                  <button
                    type="button"
                    onClick={() => {
                      setMediaPickerTab("gifs");
                      setMediaPickerOpen((v) => !v || mediaPickerTab !== "gifs");
                    }}
                    title="GIF Ekle"
                    className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      mediaPickerOpen && mediaPickerTab === "gifs"
                        ? "border-blue-500 bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400 font-semibold"
                        : "border-black/5 bg-black/5 text-neutral-600 hover:bg-black/10 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300 dark:hover:bg-white/10"
                    }`}
                  >
                    <Film size={14} className="text-blue-500" />
                    <span>GIF</span>
                  </button>

                  {/* Stickers Popover button */}
                  <button
                    type="button"
                    onClick={() => {
                      setMediaPickerTab("stickers");
                      setMediaPickerOpen((v) => !v || mediaPickerTab !== "stickers");
                    }}
                    title="Çıkartmalarım & Edebi Çıkartmalar"
                    className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      mediaPickerOpen && mediaPickerTab === "stickers"
                        ? "border-amber-500 bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400 font-semibold"
                        : "border-black/5 bg-black/5 text-neutral-600 hover:bg-black/10 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300 dark:hover:bg-white/10"
                    }`}
                  >
                    <Smile size={14} className="text-amber-500" />
                    <span>Çıkartmalarım</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Interactive Sticker Maker Studio Modal */}
      <StickerMakerModal
        isOpen={stickerMakerOpen}
        onClose={() => setStickerMakerOpen(false)}
        onSendSticker={handleSendCreatedSticker}
        onSaveToCollection={handleSaveSticker}
      />

      {/* Media Fullscreen Lightbox Modal */}
      {activeLightboxMedia && (
        <MediaLightboxModal
          isOpen={Boolean(activeLightboxMedia)}
          onClose={() => setActiveLightboxMedia(null)}
          mediaUrl={activeLightboxMedia.url}
          mediaType={activeLightboxMedia.mediaType}
          fileName={activeLightboxMedia.fileName}
          authorName={activeLightboxMedia.authorName}
          createdAt={activeLightboxMedia.createdAt}
          canDelete={
            currentUser.id === activeLightboxMedia.authorId ||
            userRole === "PRESIDENT" ||
            userRole === "VICE_PRESIDENT" ||
            userRole === "MODERATOR" ||
            Boolean(currentUser.isAdmin)
          }
          onDeleteMessage={async () => {
            if (activeLightboxMedia.messageId) {
              await handleDeleteMessage(activeLightboxMedia.messageId);
            }
          }}
          onSaveSticker={handleSaveSticker}
          onSaveGif={handleSaveGif}
        />
      )}
    </section>
  );
}
