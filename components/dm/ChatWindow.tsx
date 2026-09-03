"use client";

import * as React from "react";
import Pusher from "pusher-js";
import type PresenceChannel from "pusher-js/types/src/core/channels/presence_channel";
import {
  ChevronLeft,
  Send,
  Loader2,
  Check,
  CheckCheck,
  ShieldCheck,
  MoreVertical,
  Trash2,
  UserCheck,
  ExternalLink,
  AlertCircle,
  Smile,
  Paperclip,
  Image as ImageIcon,
  FileText,
  Reply,
  X,
  Maximize2,
  FileArchive,
  FileCode,
  File as GenericFile,
  Download,
  Ban,
  RotateCcw,
  Copy,
  MoreHorizontal,
  Clock,
} from "lucide-react";
import Link from "next/link";
import {
  DM_CHAT_CHANNEL_PREFIX,
  USER_DM_CHANNEL_PREFIX,
  DM_MESSAGE_CREATED_EVENT,
  DM_MESSAGE_SEEN_EVENT,
  DM_MESSAGE_DELETED_EVENT,
  DM_TYPING_EVENT,
  DM_CONVERSATION_UPDATED_EVENT,
} from "@/lib/pusher-constants";
import { MediaPickerPopover } from "@/components/clubs/MediaPickerPopover";
import { MediaLightboxModal } from "@/components/clubs/MediaLightboxModal";
import { DMConversation, DirectMessageItem } from "./types";

interface ChatWindowProps {
  conversation: DMConversation;
  currentUserId: string;
  isOtherUserSiteOnline?: boolean;
  incomingLiveMessage?: DirectMessageItem | null;
  onBack: () => void;
  onConversationUpdated?: (updated: Partial<DMConversation>) => void;
  onConversationDeleted?: (conversationId: string) => void;
}

interface StagedAttachment {
  file?: File;
  previewUrl: string;
  fileName: string;
  fileSize?: number;
  fileExt?: string;
  mediaType: "IMAGE" | "GIF" | "STICKER" | "FILE";
}

function formatBytes(bytes?: number | null) {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function getFileIcon(ext?: string | null) {
  const e = (ext || "").toLowerCase();
  if (["pdf"].includes(e)) return FileText;
  if (["zip", "rar", "tar", "gz", "7z"].includes(e)) return FileArchive;
  if (["js", "ts", "jsx", "tsx", "html", "css", "py", "json"].includes(e)) return FileCode;
  return GenericFile;
}

function formatMessageTime(dateString: string) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

function formatMessageDateSeparator(dateString: string) {
  const date = new Date(dateString);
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

interface SwipeableMessageRowProps {
  children: React.ReactNode;
  onReply: () => void;
  isMine: boolean;
}

function SwipeableMessageRow({ children, onReply, isMine }: SwipeableMessageRowProps) {
  const [dragOffset, setDragOffset] = React.useState(0);
  const [isSwiping, setIsSwiping] = React.useState(false);
  const touchStartRef = React.useRef<{ x: number; y: number } | null>(null);
  const swipingTriggeredRef = React.useRef(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    swipingTriggeredRef.current = false;
    setIsSwiping(false);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const touch = e.touches[0];
    const diffX = touchStartRef.current.x - touch.clientX; // Swipe left -> positive diffX
    const diffY = Math.abs(touch.clientY - touchStartRef.current.y);

    // If vertical scrolling is dominant, don't trigger horizontal swipe
    if (diffY > Math.abs(diffX) && !isSwiping) {
      return;
    }

    if (diffX > 8) {
      setIsSwiping(true);
      // Swiping to the left with resistance physics
      const dampedOffset = Math.min(diffX * 0.65, 60);
      setDragOffset(dampedOffset);

      if (dampedOffset >= 35 && !swipingTriggeredRef.current) {
        swipingTriggeredRef.current = true;
        if (typeof window !== "undefined" && "vibrate" in navigator) {
          try {
            navigator.vibrate(15);
          } catch { }
        }
      }
    } else {
      setDragOffset(0);
    }
  };

  const handleTouchEnd = () => {
    if (dragOffset >= 35 || swipingTriggeredRef.current) {
      onReply();
    }
    touchStartRef.current = null;
    setIsSwiping(false);
    setDragOffset(0);
  };

  const progress = Math.min(dragOffset / 35, 1);

  return (
    <div
      className="relative w-full overflow-visible touch-pan-y select-none"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      {/* Reply Icon Indicator popping on swipe */}
      <div
        className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 flex items-center justify-center transition-opacity duration-150 z-10"
        style={{
          opacity: progress,
          transform: `translateY(-50%) scale(${0.6 + progress * 0.5}) rotate(${progress * 15}deg)`,
        }}
      >
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-white shadow-md">
          <Reply size={13} />
        </div>
      </div>

      {/* Message content container shifted left */}
      <div
        style={{
          transform: `translateX(-${dragOffset}px)`,
          transition: isSwiping ? "none" : "transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1)",
        }}
        className={`w-full flex ${isMine ? "justify-end" : "justify-start"}`}
      >
        {children}
      </div>
    </div>
  );
}

export function ChatWindow({
  conversation,
  currentUserId,
  isOtherUserSiteOnline,
  incomingLiveMessage,
  onBack,
  onConversationUpdated,
  onConversationDeleted,
}: ChatWindowProps) {
  const [messages, setMessages] = React.useState<DirectMessageItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [messageInput, setMessageInput] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [uploadingMedia, setUploadingMedia] = React.useState(false);
  const [socketId, setSocketId] = React.useState<string | null>(null);
  const [isAccepting, setIsAccepting] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [showMenu, setShowMenu] = React.useState(false);
  const [convStatus, setConvStatus] = React.useState(conversation.status);
  const [isRequest, setIsRequest] = React.useState(conversation.isRequest);
  const [isOtherUserOnline, setIsOtherUserOnline] = React.useState(false);
  const [isOtherUserTyping, setIsOtherUserTyping] = React.useState(false);

  const isEffectiveOnline = isOtherUserOnline || Boolean(isOtherUserSiteOnline);
  const typingTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  const lastTypingSentRef = React.useRef<number>(0);

  // Reply state
  const [replyingTo, setReplyingTo] = React.useState<DirectMessageItem | null>(null);
  const [highlightedMessageId, setHighlightedMessageId] = React.useState<string | null>(null);

  // Media & Picker states
  const [stagedAttachment, setStagedAttachment] = React.useState<StagedAttachment | null>(null);
  const [mediaPickerOpen, setMediaPickerOpen] = React.useState(false);
  const [lightboxMedia, setLightboxMedia] = React.useState<{
    url: string;
    mediaType?: string | null;
    fileName?: string | null;
    authorName?: string | null;
    createdAt?: string | null;
    messageId: string;
    authorId: string;
  } | null>(null);

  const [selectedMsgForMenu, setSelectedMsgForMenu] = React.useState<DirectMessageItem | null>(null);
  const [copyFeedback, setCopyFeedback] = React.useState<string | null>(null);
  const [undoItem, setUndoItem] = React.useState<{
    message: DirectMessageItem;
    index: number;
    timer: NodeJS.Timeout;
    intervalTimer: NodeJS.Timeout;
    timeLeft: number;
  } | null>(null);

  // Rate Limiting
  const [rateLimitWarning, setRateLimitWarning] = React.useState<string | null>(null);
  const [rateLimitCountdown, setRateLimitCountdown] = React.useState<number>(0);

  // Countdown timer for rate limiting (seconds ticking down)
  React.useEffect(() => {
    if (rateLimitCountdown <= 0) return;
    const interval = setInterval(() => {
      setRateLimitCountdown((prev) => {
        if (prev <= 1) {
          setRateLimitWarning(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [rateLimitCountdown]);

  const sendQueueRef = React.useRef<{
    content: string;
    attachment?: StagedAttachment | null;
    replyTo?: DirectMessageItem | null;
  }[]>([]);
  const isProcessingQueueRef = React.useRef(false);
  const lastSendTimeRef = React.useRef<number>(0);

  const messagesEndRef = React.useRef<HTMLDivElement | null>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const menuRef = React.useRef<HTMLDivElement | null>(null);

  const otherUser = conversation.otherUser;

  // Copy message text handler
  const handleCopyMessageContent = (msg: DirectMessageItem) => {
    if (msg.content) {
      navigator.clipboard.writeText(msg.content);
      setCopyFeedback("Kopyalandı!");
      setTimeout(() => {
        setCopyFeedback(null);
        setSelectedMsgForMenu(null);
      }, 800);
    }
  };

  // Delete message for everyone ("Herkesten Sil")
  const handleDeleteForEveryone = async (msg: DirectMessageItem) => {
    setSelectedMsgForMenu(null);
    try {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msg.id
            ? {
              ...m,
              isDeleted: true,
              content: "Bu mesaj silindi",
              mediaUrl: null,
              mediaType: null,
              fileName: null,
              fileSize: null,
            }
            : m
        )
      );

      const res = await fetch(
        `/api/dm/conversations/${encodeURIComponent(conversation.id)}/messages/${encodeURIComponent(msg.id)}?type=everyone`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Mesaj herkesten silinemedi.");
    } catch (err) {
      console.error("Delete for everyone error:", err);
    }
  };

  // Delete message for me ("Benden Sil" with 3s undo countdown)
  const handleDeleteForMe = (msg: DirectMessageItem) => {
    const index = messages.findIndex((m) => m.id === msg.id);
    if (index === -1) return;

    setMessages((prev) => prev.filter((m) => m.id !== msg.id));
    setSelectedMsgForMenu(null);

    // Commit previous undo item if pending
    if (undoItem) {
      clearTimeout(undoItem.timer);
      clearInterval(undoItem.intervalTimer);
      fetch(
        `/api/dm/conversations/${encodeURIComponent(conversation.id)}/messages/${encodeURIComponent(undoItem.message.id)}?type=me`,
        { method: "DELETE" }
      ).catch(() => { });
    }

    const startTime = Date.now();
    const DURATION = 3000;

    const intervalTimer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, DURATION - elapsed);
      setUndoItem((prev) => (prev ? { ...prev, timeLeft: Math.ceil(remaining / 100) } : null));
    }, 100);

    const timer = setTimeout(async () => {
      clearInterval(intervalTimer);
      setUndoItem(null);
      try {
        await fetch(
          `/api/dm/conversations/${encodeURIComponent(conversation.id)}/messages/${encodeURIComponent(msg.id)}?type=me`,
          { method: "DELETE" }
        );
      } catch (err) {
        console.error("Delete for me commit error:", err);
      }
    }, DURATION);

    setUndoItem({
      message: msg,
      index,
      timer,
      intervalTimer,
      timeLeft: 30,
    });
  };

  // Undo delete for me ("Geri Al")
  const handleUndoDeleteForMe = async () => {
    if (!undoItem) return;
    clearTimeout(undoItem.timer);
    clearInterval(undoItem.intervalTimer);
    const item = undoItem;
    setUndoItem(null);

    setMessages((prev) => {
      if (prev.some((m) => m.id === item.message.id)) return prev;
      const next = [...prev];
      next.splice(Math.min(item.index, next.length), 0, item.message);
      return next;
    });

    try {
      await fetch(
        `/api/dm/conversations/${encodeURIComponent(conversation.id)}/messages/${encodeURIComponent(item.message.id)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "undo" }),
        }
      );
    } catch (err) {
      console.error("Undo error:", err);
    }
  };

  // Mark unread messages as seen
  const markAsSeen = React.useCallback(async () => {
    try {
      await fetch(`/api/dm/conversations/${encodeURIComponent(conversation.id)}/seen`, {
        method: "POST",
      });
    } catch (err) {
      console.error("Mark as seen error:", err);
    }
  }, [conversation.id]);

  // Send typing indicator to other user (throttled)
  const sendTypingNotification = React.useCallback(
    (typing: boolean) => {
      const now = Date.now();
      if (typing && now - lastTypingSentRef.current < 2000) {
        return; // Throttled
      }
      lastTypingSentRef.current = now;
      fetch(`/api/dm/conversations/${encodeURIComponent(conversation.id)}/typing`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(socketId ? { "x-socket-id": socketId } : {}),
        },
        body: JSON.stringify({ isTyping: typing, socketId }),
      }).catch(() => { });
    },
    [conversation.id, socketId]
  );

  // Reusable refresh messages function
  const refreshMessages = React.useCallback(
    async (silent = true) => {
      if (!silent) setLoading(true);
      try {
        const res = await fetch(`/api/dm/conversations/${encodeURIComponent(conversation.id)}`);
        const data = await res.json();
        if (res.ok && data.conversation) {
          setMessages((prev) => {
            const newMsgs: DirectMessageItem[] = data.conversation.messages || [];
            if (
              prev.length === newMsgs.length &&
              prev[prev.length - 1]?.id === newMsgs[newMsgs.length - 1]?.id
            ) {
              return prev;
            }
            return newMsgs;
          });
          setConvStatus(data.conversation.status);
          setIsRequest(data.conversation.isRequest);
          markAsSeen();
        }
      } catch (err) {
        console.error("Failed to refresh messages:", err);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [conversation.id, markAsSeen]
  );

  // Initial load
  React.useEffect(() => {
    refreshMessages(false);
  }, [refreshMessages]);

  // Handle incoming live message passed down from parent widget
  React.useEffect(() => {
    if (!incomingLiveMessage?.id) return;
    if (incomingLiveMessage.conversationId && incomingLiveMessage.conversationId !== conversation.id) {
      return;
    }

    setMessages((prev) => {
      if (prev.some((m) => m.id === incomingLiveMessage.id)) return prev;
      return [...prev, incomingLiveMessage];
    });

    if (incomingLiveMessage.sender?.id !== currentUserId) {
      markAsSeen();
    }
  }, [incomingLiveMessage, conversation.id, currentUserId, markAsSeen]);

  // Periodic fallback refresh (every 3.5s when tab is visible) to ensure real-time guarantee
  React.useEffect(() => {
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        refreshMessages(true);
      }
    }, 3500);
    return () => clearInterval(interval);
  }, [refreshMessages]);

  // Real-time Pusher Channel Subscription
  // Real-time Pusher Channel Subscription with Background/Visibility Lifecycle
  React.useEffect(() => {
    const key = process.env.NEXT_PUBLIC_PUSHER_KEY;
    const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER;

    if (!key || !cluster) return;

    const pusher = new Pusher(key, {
      cluster,
      forceTLS: true,
      channelAuthorization: {
        endpoint: "/api/pusher/auth",
        transport: "ajax",
      },
    });

    const channelName = `${DM_CHAT_CHANNEL_PREFIX}${conversation.id}`;
    const userChannelName = currentUserId ? `${USER_DM_CHANNEL_PREFIX}${currentUserId}` : null;
    let channel: PresenceChannel | null = null;
    let userChannel: any = null;
    let isSubscribed = false;

    const handleNewMessage = (payload: any) => {
      const msg: DirectMessageItem | undefined = payload?.message || payload;
      if (!msg?.id) return;

      // Only process if it belongs to this conversation
      if (msg.conversationId && msg.conversationId !== conversation.id) return;

      setIsOtherUserTyping(false);

      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });

      if (msg.sender?.id !== currentUserId) {
        markAsSeen();
      }
    };

    const handleMessageSeen = (payload: { seenByUserId?: string; seenAt?: string }) => {
      if (payload.seenByUserId && payload.seenByUserId !== currentUserId) {
        setMessages((prev) =>
          prev.map((msg) => {
            if (msg.sender?.id === currentUserId && !msg.isSeen) {
              return { ...msg, isSeen: true, seenAt: payload.seenAt || new Date().toISOString() };
            }
            return msg;
          })
        );
      }
    };

    const handleTypingEvent = (payload: { userId?: string; isTyping?: boolean }) => {
      if (payload?.userId === otherUser?.id) {
        if (payload.isTyping) {
          setIsOtherUserTyping(true);
          if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
          typingTimeoutRef.current = setTimeout(() => {
            setIsOtherUserTyping(false);
          }, 3500);
        } else {
          setIsOtherUserTyping(false);
          if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        }
      }
    };

    const handleConversationUpdated = (payload: { status?: "ACCEPTED" | "PENDING" }) => {
      if (payload.status === "ACCEPTED") {
        setConvStatus("ACCEPTED");
        setIsRequest(false);
        onConversationUpdated?.({ status: "ACCEPTED", isRequest: false });
      }
    };

    const handleMessageDeleted = (payload: { messageId?: string; isDeleted?: boolean; deleteType?: string }) => {
      if (payload?.messageId) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === payload.messageId
              ? {
                ...m,
                isDeleted: true,
                content: "Bu mesaj silindi",
                mediaUrl: null,
                mediaType: null,
                fileName: null,
                fileSize: null,
              }
              : m
          )
        );
      }
    };

    const subscribeRoom = () => {
      if (isSubscribed) return;
      isSubscribed = true;
      channel = pusher.subscribe(channelName) as PresenceChannel;

      if (userChannelName) {
        userChannel = pusher.subscribe(userChannelName);
        userChannel.bind(DM_MESSAGE_CREATED_EVENT, handleNewMessage);
      }

      (pusher.connection as any).bind("connected", () => {
        setSocketId(pusher.connection.socket_id || null);
      });

      channel.bind("pusher:subscription_succeeded", (members: any) => {
        if (members && otherUser?.id) {
          setIsOtherUserOnline(Boolean(members.get(otherUser.id)));
        }
      });

      channel.bind("pusher:member_added", (member: any) => {
        if (member.id === otherUser?.id) {
          setIsOtherUserOnline(true);
        }
      });

      channel.bind("pusher:member_removed", (member: any) => {
        if (member.id === otherUser?.id) {
          setIsOtherUserOnline(false);
          setIsOtherUserTyping(false);
        }
      });

      channel.bind(DM_MESSAGE_CREATED_EVENT, handleNewMessage);
      channel.bind(DM_MESSAGE_SEEN_EVENT, handleMessageSeen);
      channel.bind(DM_MESSAGE_DELETED_EVENT, handleMessageDeleted);
      channel.bind(DM_TYPING_EVENT, handleTypingEvent);
      channel.bind(DM_CONVERSATION_UPDATED_EVENT, handleConversationUpdated);
    };

    const unsubscribeRoom = () => {
      if (!isSubscribed) return;
      isSubscribed = false;
      if (channel) {
        channel.unbind("pusher:subscription_succeeded");
        channel.unbind("pusher:member_added");
        channel.unbind("pusher:member_removed");
        channel.unbind(DM_MESSAGE_CREATED_EVENT, handleNewMessage);
        channel.unbind(DM_MESSAGE_SEEN_EVENT, handleMessageSeen);
        channel.unbind(DM_MESSAGE_DELETED_EVENT, handleMessageDeleted);
        channel.unbind(DM_TYPING_EVENT, handleTypingEvent);
        channel.unbind(DM_CONVERSATION_UPDATED_EVENT, handleConversationUpdated);
        pusher.unsubscribe(channelName);
        channel = null;
      }
      if (userChannel && userChannelName) {
        userChannel.unbind(DM_MESSAGE_CREATED_EVENT, handleNewMessage);
        pusher.unsubscribe(userChannelName);
        userChannel = null;
      }
    };

    if (typeof document !== "undefined" && document.visibilityState === "visible") {
      subscribeRoom();
    }

    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        unsubscribeRoom();
      } else {
        subscribeRoom();
        refreshMessages(true);
        markAsSeen();
      }
    };

    const handleHide = () => {
      unsubscribeRoom();
      pusher.disconnect();
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", handleHide);
    window.addEventListener("beforeunload", handleHide);

    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", handleHide);
      window.removeEventListener("beforeunload", handleHide);
      unsubscribeRoom();
      pusher.disconnect();
    };
  }, [conversation.id, currentUserId, otherUser?.id, markAsSeen, refreshMessages, onConversationUpdated]);

  // Auto-scroll on new message or when visualViewport resizes (keyboard opens)
  const scrollToBottom = React.useCallback((behavior: ScrollBehavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior, block: "end" });
  }, []);

  React.useEffect(() => {
    scrollToBottom("smooth");
  }, [messages.length, scrollToBottom]);

  // Auto-scroll when other user starts typing
  React.useEffect(() => {
    if (isOtherUserTyping) {
      scrollToBottom("smooth");
      const t1 = setTimeout(() => scrollToBottom("smooth"), 60);
      const t2 = setTimeout(() => scrollToBottom("smooth"), 180);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [isOtherUserTyping, scrollToBottom]);

  React.useEffect(() => {
    const handleViewportResize = () => {
      scrollToBottom("smooth");
    };

    window.visualViewport?.addEventListener("resize", handleViewportResize);
    window.addEventListener("resize", handleViewportResize);

    return () => {
      window.visualViewport?.removeEventListener("resize", handleViewportResize);
      window.removeEventListener("resize", handleViewportResize);
    };
  }, [scrollToBottom]);

  const handleTextareaFocus = () => {
    setTimeout(() => scrollToBottom("smooth"), 100);
    setTimeout(() => scrollToBottom("smooth"), 350);
  };

  // Close menu on click outside
  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // File select handler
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

  // Clipboard Paste listener for image pasting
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
            fileName: file.name || "Görsel.png",
            fileSize: file.size,
            fileExt: "png",
            mediaType: "IMAGE",
          });
          break;
        }
      }
    }
  };

  // Process Send Queue sequentially to prevent dropping messages and respect rate limits
  const processSendQueue = async () => {
    if (isProcessingQueueRef.current) return;
    isProcessingQueueRef.current = true;

    while (sendQueueRef.current.length > 0) {
      const item = sendQueueRef.current[0];
      setSending(true);

      // Enforce min 250ms gap between consecutive server requests
      const now = Date.now();
      const elapsed = now - lastSendTimeRef.current;
      if (elapsed < 250) {
        await new Promise((r) => setTimeout(r, 250 - elapsed));
      }

      try {
        let uploadedMediaUrl = item.attachment?.previewUrl || null;
        let uploadedMediaType = item.attachment?.mediaType || null;
        let uploadedFileName = item.attachment?.fileName || null;
        let uploadedFileSize = item.attachment?.fileSize || null;
        let uploadedFileExt = item.attachment?.fileExt || null;

        // If file needs upload
        if (item.attachment?.file) {
          setUploadingMedia(true);
          const formData = new FormData();
          formData.append("file", item.attachment.file);
          if (item.attachment.mediaType) {
            formData.append("mediaType", item.attachment.mediaType);
          }

          const uploadRes = await fetch("/api/dm/upload", {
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

        const res = await fetch(`/api/dm/conversations/${encodeURIComponent(conversation.id)}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content: item.content,
            mediaUrl: uploadedMediaUrl,
            mediaType: uploadedMediaType,
            fileName: uploadedFileName,
            fileSize: uploadedFileSize,
            fileExt: uploadedFileExt,
            replyToId: item.replyTo?.id || null,
            socketId,
          }),
        });

        const data = await res.json();

        if (res.status === 429) {
          const resetSecs = Number(data.resetSeconds) || 3;
          setRateLimitCountdown(resetSecs);
          setRateLimitWarning(
            data.error || `Çok hızlı mesaj gönderiyorsunuz. Lütfen ${resetSecs} saniye bekleyin.`
          );
          // Put message back into input so it's not lost
          if (!messageInput && item.content) {
            setMessageInput(item.content);
          }
          sendQueueRef.current.shift();
          break;
        }

        if (!res.ok) {
          throw new Error(data.error || "Mesaj gönderilemedi.");
        }

        lastSendTimeRef.current = Date.now();

        setMessages((prev) => {
          if (prev.some((m) => m.id === data.message.id)) return prev;
          return [...prev, data.message];
        });

        onConversationUpdated?.({
          lastMessage: data.message,
          lastMessageAt: data.message.createdAt,
        });

        // Dequeue sent item
        sendQueueRef.current.shift();
      } catch (err) {
        console.error("Send message error:", err);
        sendQueueRef.current.shift();
      } finally {
        setSending(false);
        setUploadingMedia(false);
      }
    }

    isProcessingQueueRef.current = false;
  };

  // Send GIF directly
  const handleSelectGif = async (gifUrl: string) => {
    setMediaPickerOpen(false);

    // Client-side burst protection
    if (sendQueueRef.current.length >= 4) {
      setRateLimitWarning("Lütfen biraz yavaşlayın (hızlı mesaj koruması)");
      setTimeout(() => setRateLimitWarning(null), 2500);
      return;
    }

    sendQueueRef.current.push({
      content: messageInput.trim(),
      attachment: {
        previewUrl: gifUrl,
        mediaType: "GIF",
        fileName: "Animasyonlu GIF",
      },
      replyTo: replyingTo,
    });

    setMessageInput("");
    setReplyingTo(null);
    processSendQueue();
  };

  // Send Sticker directly
  const handleSelectSticker = async (stickerUrl: string, name?: string) => {
    setMediaPickerOpen(false);

    // Client-side burst protection
    if (sendQueueRef.current.length >= 4) {
      setRateLimitWarning("Lütfen biraz yavaşlayın (hızlı mesaj koruması)");
      setTimeout(() => setRateLimitWarning(null), 2500);
      return;
    }

    sendQueueRef.current.push({
      content: messageInput.trim(),
      attachment: {
        previewUrl: stickerUrl,
        mediaType: "STICKER",
        fileName: name || "Çıkartma",
      },
      replyTo: replyingTo,
    });

    setMessageInput("");
    setReplyingTo(null);
    processSendQueue();
  };

  // Send message (Text or Staged file)
  const handleSendMessage = () => {
    if (rateLimitCountdown > 0) {
      return;
    }

    const content = messageInput.trim();
    if (!content && !stagedAttachment) return;

    // Client-side burst queue limit (prevent spamming > 4 items)
    if (sendQueueRef.current.length >= 4) {
      setRateLimitWarning("Lütfen biraz yavaşlayın (hızlı mesaj koruması)");
      setTimeout(() => setRateLimitWarning(null), 2500);
      return;
    }

    const currentAttachment = stagedAttachment;
    const currentReplyTo = replyingTo;

    // Clear input immediately so user experiences instant responsiveness
    setMessageInput("");
    setStagedAttachment(null);
    setReplyingTo(null);

    sendQueueRef.current.push({
      content,
      attachment: currentAttachment,
      replyTo: currentReplyTo,
    });

    processSendQueue();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleQuoteClick = (replyToId: string) => {
    const targetEl = document.getElementById(`dm-msg-${replyToId}`);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
      setHighlightedMessageId(replyToId);
      setTimeout(() => {
        setHighlightedMessageId((curr) => (curr === replyToId ? null : curr));
      }, 2000);
    }
  };

  const handleAcceptRequest = async () => {
    if (isAccepting) return;
    setIsAccepting(true);
    try {
      const res = await fetch(`/api/dm/conversations/${encodeURIComponent(conversation.id)}/accept`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "İstek kabul edilemedi.");

      setConvStatus("ACCEPTED");
      setIsRequest(false);
      onConversationUpdated?.({ status: "ACCEPTED", isRequest: false });
    } catch (err) {
      console.error("Accept request error:", err);
    } finally {
      setIsAccepting(false);
    }
  };

  const handleDeleteConversation = async () => {
    if (isDeleting) return;
    const ok = window.confirm("Bu sohbeti silmek istediğinize emin misiniz?");
    if (!ok) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/dm/conversations/${encodeURIComponent(conversation.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Sohbet silinemedi.");

      onConversationDeleted?.(conversation.id);
      onBack();
    } catch (err) {
      console.error("Delete conversation error:", err);
    } finally {
      setIsDeleting(false);
    }
  };

  const StagedFileIcon = stagedAttachment ? getFileIcon(stagedAttachment.fileExt) : GenericFile;

  return (
    <div className="flex h-full flex-col bg-white dark:bg-[#0c0d14]">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,application/pdf,.doc,.docx,.zip,.rar"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Compact Header */}
      <div className="flex items-center justify-between border-b border-black/5 px-2.5 py-2 dark:border-white/5 bg-black/[0.015] dark:bg-white/[0.015]">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Geri"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-600 hover:bg-black/5 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white transition-colors shrink-0"
          >
            <ChevronLeft size={18} />
          </button>

          <Link
            href={`/kullanicilar/${otherUser?.id}`}
            className="flex items-center gap-2 min-w-0 group"
          >
            <div className="relative flex h-7.5 w-7.5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-neutral-900 text-[10px] font-bold text-white shadow-sm dark:bg-neutral-800">
              {otherUser?.image ? (
                <img src={otherUser.image} alt={otherUser.name || "Kullanıcı"} className="h-full w-full object-cover" />
              ) : (
                <span>{(otherUser?.name || "EH").slice(0, 2).toUpperCase()}</span>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <p className="truncate text-xs font-bold text-neutral-900 group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400 transition-colors">
                  {otherUser?.name || "İsimsiz kullanıcı"}
                </p>
                {otherUser?.verified && (
                  <ShieldCheck size={12} className="shrink-0 text-blue-500" />
                )}
              </div>
              <div className="flex items-center gap-1 text-[10px] leading-none mt-0.5">
                {isEffectiveOnline ? (
                  <span className="flex items-center gap-1 font-bold text-emerald-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Çevrim içi
                  </span>
                ) : (
                  <span className="text-neutral-400 font-medium">
                    {otherUser?.isFollowing ? "Seni takip ediyor" : "Direkt Mesaj"}
                  </span>
                )}
              </div>
            </div>
          </Link>
        </div>

        {/* Options Menu */}
        <div className="relative flex items-center gap-0.5" ref={menuRef}>
          <Link
            href={`/kullanicilar/${otherUser?.id}`}
            title="Profili Gör"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:bg-black/5 hover:text-neutral-800 dark:hover:bg-white/5 dark:hover:text-white transition-colors"
          >
            <ExternalLink size={13} />
          </Link>

          <button
            type="button"
            onClick={() => setShowMenu((prev) => !prev)}
            aria-label="Seçenekler"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:bg-black/5 hover:text-neutral-800 dark:hover:bg-white/5 dark:hover:text-white transition-colors"
          >
            <MoreVertical size={14} />
          </button>

          {showMenu && (
            <div className="absolute right-0 top-8 z-50 w-36 rounded-xl border border-black/10 bg-white p-1 shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-neutral-900 animate-in fade-in zoom-in-95 duration-100">
              <button
                type="button"
                onClick={() => {
                  setShowMenu(false);
                  handleDeleteConversation();
                }}
                disabled={isDeleting}
                className="flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-500/10 dark:text-red-400"
              >
                <Trash2 size={13} />
                <span>Sohbeti Sil</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Message Request Action Bar */}
      {isRequest && (
        <div className="border-b border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <AlertCircle size={14} className="shrink-0 text-amber-600 dark:text-amber-400" />
              <p className="truncate text-[11px] font-semibold">Bu kullanıcıdan bir mesaj isteği var.</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleAcceptRequest}
                disabled={isAccepting}
                className="flex items-center gap-1 rounded-lg bg-blue-600 px-2 py-1 text-[11px] font-bold text-white shadow-sm hover:bg-blue-700 active:scale-95 disabled:opacity-50"
              >
                {isAccepting ? <Loader2 size={10} className="animate-spin" /> : <UserCheck size={11} />}
                <span>Kabul Et</span>
              </button>
              <button
                type="button"
                onClick={handleDeleteConversation}
                disabled={isDeleting}
                className="rounded-lg border border-red-500/25 bg-red-500/10 px-2 py-1 text-[11px] font-bold text-red-600 hover:bg-red-500/20 dark:text-red-400 active:scale-95"
              >
                Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Message Scroll Area */}
      <div className="flex-1 min-h-0 overflow-y-auto p-2.5 sm:p-3 space-y-2 overscroll-contain">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-neutral-400">
            <Loader2 size={20} className="animate-spin text-blue-500" />
            <p className="mt-2 text-xs font-semibold">Yükleniyor...</p>
          </div>
        ) : messages.length > 0 ? (
          messages.map((msg, index) => {
            const isMine = msg.sender?.id === currentUserId;
            const prevMsg = messages[index - 1];
            const showDateSeparator =
              !prevMsg ||
              new Date(msg.createdAt).toDateString() !== new Date(prevMsg.createdAt).toDateString();

            const isSticker = msg.mediaType === "STICKER";
            const isImageOrGif = msg.mediaType === "IMAGE" || msg.mediaType === "GIF";
            const isFile = msg.mediaType === "FILE";
            const FileIconComp = getFileIcon(msg.fileExt);

            return (
              <React.Fragment key={msg.id}>
                {showDateSeparator && (
                  <div className="my-2 flex items-center justify-center">
                    <span className="rounded-full bg-black/5 px-2 py-0.5 text-[9px] font-bold text-neutral-400 dark:bg-white/5 dark:text-neutral-500">
                      {formatMessageDateSeparator(msg.createdAt)}
                    </span>
                  </div>
                )}

                <SwipeableMessageRow
                  isMine={isMine}
                  onReply={() => {
                    if (!msg.isDeleted) {
                      setReplyingTo(msg);
                      textareaRef.current?.focus();
                    }
                  }}
                >
                  <div
                    id={`dm-msg-${msg.id}`}
                    onContextMenu={(e) => {
                      if (!msg.isDeleted) {
                        e.preventDefault();
                        setSelectedMsgForMenu(msg);
                      }
                    }}
                    className={`group relative flex w-full items-end gap-1.5 transition-all ${isMine ? "justify-end" : "justify-start"
                      }`}
                  >
                    {/* PC action buttons for my message */}
                    {isMine && !msg.isDeleted && (
                      <div className="hidden sm:flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingTo(msg);
                            textareaRef.current?.focus();
                          }}
                          title="Yanıtla"
                          className="p-1 text-neutral-400 hover:text-blue-500 transition-colors"
                        >
                          <Reply size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedMsgForMenu(msg)}
                          title="Seçenekler"
                          className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white transition-colors"
                        >
                          <MoreHorizontal size={13} />
                        </button>
                      </div>
                    )}

                    {/* Deleted Message Residue */}
                    {msg.isDeleted ? (
                      <div
                        className={`relative max-w-[82%] rounded-2xl px-3 py-1.5 text-xs italic flex items-center gap-1.5 select-none shadow-xs border transition-all ${isMine
                            ? "rounded-tr-xs bg-black/5 dark:bg-white/5 text-neutral-400 dark:text-neutral-500 border-black/5 dark:border-white/5"
                            : "rounded-tl-xs bg-black/5 dark:bg-white/5 text-neutral-400 dark:text-neutral-500 border-black/5 dark:border-white/5"
                          }`}
                      >
                        <Ban size={12} className="opacity-60 shrink-0 text-neutral-400" />
                        <span className="font-normal">Bu mesaj silindi</span>
                        <span className="text-[9px] not-italic ml-1 opacity-60 font-sans">
                          {formatMessageTime(msg.createdAt)}
                        </span>
                      </div>
                    ) : isSticker && msg.mediaUrl ? (
                      /* Sticker Rendering */
                      <div className="flex flex-col items-center my-0.5">
                        <img
                          src={msg.mediaUrl}
                          alt="Çıkartma"
                          className="max-h-36 max-w-36 object-contain drop-shadow-md cursor-pointer hover:scale-105 transition-transform"
                          onClick={() =>
                            setLightboxMedia({
                              url: msg.mediaUrl!,
                              mediaType: msg.mediaType,
                              fileName: msg.fileName,
                              authorName: msg.sender?.name,
                              createdAt: msg.createdAt,
                              messageId: msg.id,
                              authorId: msg.sender?.id || "",
                            })
                          }
                        />
                        {msg.content && (
                          <div
                            className={`mt-1 rounded-xl px-2 py-0.5 text-[11px] font-semibold ${isMine ? "bg-blue-600 text-white" : "bg-black/5 dark:bg-white/10 text-neutral-800 dark:text-neutral-200"
                              }`}
                          >
                            {msg.content}
                          </div>
                        )}
                      </div>
                    ) : (
                      /* Regular Bubble */
                      <div
                        onClick={() => {
                          // On mobile tap or click, open menu
                          if (typeof window !== "undefined" && window.innerWidth < 640) {
                            setSelectedMsgForMenu(msg);
                          }
                        }}
                        className={`relative max-w-[82%] rounded-2xl px-3 py-1.5 text-xs leading-4.5 shadow-sm [overflow-wrap:anywhere] [word-break:break-word] transition-all cursor-pointer sm:cursor-default ${isMine
                            ? "rounded-tr-xs bg-blue-600 text-white"
                            : "rounded-tl-xs bg-black/5 text-neutral-900 dark:bg-white/10 dark:text-neutral-100"
                          } ${highlightedMessageId === msg.id ? "ring-2 ring-blue-400 scale-[1.02]" : ""}`}
                      >
                        {/* Quoted Message */}
                        {msg.replyTo && (
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleQuoteClick(msg.replyTo!.id);
                            }}
                            className={`mb-1.5 flex flex-col rounded-lg border-l-2 border-white/50 p-1.5 text-[11px] transition-opacity hover:opacity-90 cursor-pointer ${isMine ? "bg-black/20 text-white" : "bg-black/5 dark:bg-white/10 text-neutral-800 dark:text-neutral-200"
                              }`}
                          >
                            <span className="font-bold truncate text-[10px]">
                              {msg.replyTo.sender?.id === currentUserId ? "Sen" : msg.replyTo.sender?.name || "Kullanıcı"}
                            </span>
                            <span className="truncate opacity-85 text-[10px]">
                              {msg.replyTo.isDeleted
                                ? "Bu mesaj silindi"
                                : msg.replyTo.content ||
                                (msg.replyTo.mediaType === "IMAGE" ? "Fotoğraf" : msg.replyTo.mediaType === "GIF" ? "GIF" : "Dosya")}
                            </span>
                          </div>
                        )}

                        {/* Image / GIF Media */}
                        {isImageOrGif && msg.mediaUrl && (
                          <div
                            className="relative mb-1 overflow-hidden rounded-lg cursor-pointer group/media"
                            onClick={(e) => {
                              e.stopPropagation();
                              setLightboxMedia({
                                url: msg.mediaUrl!,
                                mediaType: msg.mediaType,
                                fileName: msg.fileName,
                                authorName: msg.sender?.name,
                                createdAt: msg.createdAt,
                                messageId: msg.id,
                                authorId: msg.sender?.id || "",
                              });
                            }}
                          >
                            <img
                              src={msg.mediaUrl}
                              alt="Medya"
                              className="max-h-52 w-full object-cover rounded-lg group-hover/media:scale-102 transition-transform"
                            />
                            {msg.mediaType === "GIF" && (
                              <span className="absolute bottom-1.5 left-1.5 rounded bg-black/70 px-1 py-0.2 text-[9px] font-black text-white">
                                GIF
                              </span>
                            )}
                          </div>
                        )}

                        {/* File Document */}
                        {isFile && msg.mediaUrl && (
                          <div
                            className={`mb-1 flex items-center justify-between gap-2 rounded-xl p-2 text-[11px] ${isMine ? "bg-black/20 text-white" : "bg-white/80 dark:bg-black/30 border border-black/5 dark:border-white/10"
                              }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <div
                                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${isMine ? "bg-white/20 text-white" : "bg-blue-500/15 text-blue-600 dark:text-blue-400"
                                  }`}
                              >
                                <FileIconComp size={14} />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate font-bold text-[11px]">{msg.fileName || "Belge"}</p>
                                <p className="text-[9px] opacity-75">{formatBytes(msg.fileSize)}</p>
                              </div>
                            </div>

                            <a
                              href={msg.mediaUrl}
                              download={msg.fileName || "indir"}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                              title="İndir"
                            >
                              <Download size={12} />
                            </a>
                          </div>
                        )}

                        {/* Text */}
                        {msg.content && <p className="whitespace-pre-wrap">{msg.content}</p>}

                        {/* Inline Timestamp & Seen Status */}
                        <div
                          className={`mt-0.5 flex items-center justify-end gap-1 text-[9px] ${isMine ? "text-blue-100/90" : "text-neutral-400 dark:text-neutral-500"
                            }`}
                        >
                          <span>{formatMessageTime(msg.createdAt)}</span>
                          {isMine && (
                            <span
                              title={
                                msg.isSeen
                                  ? `Görüldü: ${formatMessageTime(msg.seenAt || msg.createdAt)}`
                                  : isEffectiveOnline
                                    ? "İletildi (Çevrim içi)"
                                    : "Gönderildi"
                              }
                              className="inline-flex items-center"
                            >
                              {msg.isSeen ? (
                                <CheckCheck size={12} className="text-sky-300 font-bold" />
                              ) : isEffectiveOnline ? (
                                <CheckCheck size={12} className="text-white/80 opacity-90" />
                              ) : (
                                <Check size={12} className="text-white/70 opacity-80" />
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* PC action buttons for other user's message */}
                    {!isMine && !msg.isDeleted && (
                      <div className="hidden sm:flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingTo(msg);
                            textareaRef.current?.focus();
                          }}
                          title="Yanıtla"
                          className="p-1 text-neutral-400 hover:text-blue-500 transition-colors"
                        >
                          <Reply size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedMsgForMenu(msg)}
                          title="Seçenekler"
                          className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white transition-colors"
                        >
                          <MoreHorizontal size={13} />
                        </button>
                      </div>
                    )}
                  </div>
                </SwipeableMessageRow>
              </React.Fragment>
            );
          })
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center text-neutral-400">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Smile size={20} />
            </div>
            <p className="mt-2 text-xs font-bold text-neutral-700 dark:text-neutral-300">
              {otherUser?.name || "Kullanıcı"} ile sohbet başladı
            </p>
            <p className="mt-0.5 text-[10px] text-neutral-400">
              Mesaj yazarak sohbet edebilirsiniz.
            </p>
          </div>
        )}
        {/* Typing indicator bubble */}
        {isOtherUserTyping && (
          <div className="flex items-center justify-start animate-in fade-in slide-in-from-bottom-2 duration-150 py-1.5">
            <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-xs bg-black/5 dark:bg-white/10 px-3.5 py-2 text-neutral-500 dark:text-neutral-400 shadow-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-neutral-500 dark:bg-neutral-400 animate-bounce [animation-delay:-0.3s]" />
              <span className="h-1.5 w-1.5 rounded-full bg-neutral-500 dark:bg-neutral-400 animate-bounce [animation-delay:-0.15s]" />
              <span className="h-1.5 w-1.5 rounded-full bg-neutral-500 dark:bg-neutral-400 animate-bounce" />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Rate Limit / Cooldown Countdown Banner */}
      {(rateLimitCountdown > 0 || rateLimitWarning) && (
        <div className="flex items-center justify-between border-t border-red-500/20 bg-red-500/10 px-3 py-2 text-[11px] text-red-800 dark:text-red-300 animate-in fade-in duration-150">
          <div className="flex items-center gap-2 min-w-0">
            <Clock size={14} className="shrink-0 text-red-600 dark:text-red-400 animate-pulse" />
            <span className="font-semibold truncate">
              {rateLimitCountdown > 0
                ? `Çok hızlı mesaj gönderiyorsunuz. Lütfen ${rateLimitCountdown} saniye bekleyin.`
                : rateLimitWarning}
            </span>
          </div>
          {rateLimitCountdown > 0 && (
            <span className="shrink-0 ml-2 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-black text-white">
              {rateLimitCountdown}s
            </span>
          )}
        </div>
      )}

      {/* Reply Banner Above Input */}
      {replyingTo && (
        <div className="flex items-center justify-between border-t border-black/5 bg-blue-500/5 px-3 py-1.5 text-[11px] text-neutral-700 dark:border-white/5 dark:bg-blue-500/10 dark:text-neutral-300">
          <div className="flex items-center gap-1.5 min-w-0">
            <Reply size={12} className="text-blue-500 shrink-0" />
            <span className="font-bold text-blue-600 dark:text-blue-400 truncate">
              {replyingTo.sender?.id === currentUserId ? "Kendine yanıt" : replyingTo.sender?.name || "Kullanıcı"}:
            </span>
            <span className="truncate opacity-75">{replyingTo.content || "Medya"}</span>
          </div>
          <button
            type="button"
            onClick={() => setReplyingTo(null)}
            className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Staged File Preview Above Input */}
      {stagedAttachment && (
        <div className="flex items-center justify-between border-t border-black/5 bg-black/5 px-3 py-1.5 text-[11px] dark:border-white/5 dark:bg-white/5">
          <div className="flex items-center gap-2 min-w-0">
            {stagedAttachment.previewUrl ? (
              <img
                src={stagedAttachment.previewUrl}
                alt="Önizleme"
                className="h-8 w-8 rounded-lg object-cover border border-black/10"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600">
                <StagedFileIcon size={16} />
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate font-bold text-[11px]">{stagedAttachment.fileName}</p>
              <p className="text-[9px] text-neutral-400">{formatBytes(stagedAttachment.fileSize)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setStagedAttachment(null)}
            className="text-neutral-400 hover:text-red-500"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Input Area */}
      <div className="border-t border-black/5 p-2 dark:border-white/5 bg-white dark:bg-[#0c0d14]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-1.5"
        >
          {/* File / Image Attachment Button */}
          <button
            type="button"
            disabled={rateLimitCountdown > 0}
            onClick={() => fileInputRef.current?.click()}
            title="Dosya / Görsel Ekle"
            className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl text-neutral-500 hover:bg-black/5 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Paperclip size={15} />
          </button>

          {/* Sticker / GIF Button */}
          <button
            type="button"
            disabled={rateLimitCountdown > 0}
            onClick={(e) => {
              e.stopPropagation();
              setMediaPickerOpen((prev) => !prev);
            }}
            title="Çıkartma / GIF"
            className={`flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${mediaPickerOpen
                ? "bg-blue-500/15 text-blue-600 dark:text-blue-400"
                : "text-neutral-500 hover:bg-black/5 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white"
              }`}
          >
            <Smile size={16} />
          </button>

          <textarea
            ref={textareaRef}
            value={messageInput}
            disabled={rateLimitCountdown > 0}
            onChange={(e) => {
              const val = e.target.value;
              setMessageInput(val);
              if (val.trim()) {
                sendTypingNotification(true);
              }
            }}
            onFocus={handleTextareaFocus}
            onClick={handleTextareaFocus}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={
              rateLimitCountdown > 0
                ? `Lütfen bekleyin (${rateLimitCountdown}s)...`
                : "Mesaj yazın..."
            }
            rows={1}
            className="max-h-20 min-h-[34px] flex-1 resize-none rounded-xl border border-black/10 bg-black/5 px-3 py-1.5 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-blue-500 focus:outline-none dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          />

          <button
            type="submit"
            disabled={
              (!messageInput.trim() && !stagedAttachment) ||
              sending ||
              uploadingMedia ||
              rateLimitCountdown > 0
            }
            aria-label="Gönder"
            className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm transition-all hover:bg-blue-700 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {sending || uploadingMedia ? <Loader2 size={14} className="animate-spin" /> : <Send size={13} />}
          </button>
        </form>
      </div>

      {/* Media Picker Popover (GIF & Sticker) */}
      <MediaPickerPopover
        isOpen={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        onSelectGif={handleSelectGif}
        onSelectSticker={handleSelectSticker}
        position="top"
      />

      {/* Media Fullscreen Lightbox Modal */}
      {lightboxMedia && (
        <MediaLightboxModal
          isOpen={Boolean(lightboxMedia)}
          onClose={() => setLightboxMedia(null)}
          mediaUrl={lightboxMedia.url}
          mediaType={lightboxMedia.mediaType}
          fileName={lightboxMedia.fileName}
          authorName={lightboxMedia.authorName}
          createdAt={lightboxMedia.createdAt}
        />
      )}

      {/* 3-Second Floating Undo Bar for "Benden Sil" */}
      {undoItem && (
        <div className="absolute bottom-16 left-3 right-3 z-[60] flex items-center justify-between rounded-2xl border border-black/10 bg-neutral-950/95 px-3.5 py-2 text-xs text-white shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-neutral-900/95 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <div className="flex items-center gap-2 min-w-0">
            <RotateCcw size={13} className="animate-spin text-amber-400 shrink-0" />
            <span className="truncate font-medium text-[11px]">
              Mesaj benden silindi ({Math.max(1, Math.ceil(undoItem.timeLeft / 10))}s)
            </span>
          </div>
          <button
            type="button"
            onClick={handleUndoDeleteForMe}
            className="ml-2 shrink-0 rounded-xl bg-blue-600 px-3 py-1 text-xs font-bold text-white shadow-sm hover:bg-blue-500 active:scale-95 transition-all"
          >
            Geri Al
          </button>
        </div>
      )}

      {/* Message Actions Modal / Action Sheet */}
      {selectedMsgForMenu && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
            onClick={() => setSelectedMsgForMenu(null)}
          />

          {/* Action Card */}
          <div className="relative w-full max-w-xs overflow-hidden rounded-3xl border border-black/10 bg-white p-3.5 shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-[#0e1017] animate-in zoom-in-95 duration-150 space-y-1">
            {/* Snippet Preview */}
            <div className="px-2.5 py-2 mb-2 rounded-xl bg-black/5 dark:bg-white/5 text-[11px] text-neutral-600 dark:text-neutral-300 font-medium line-clamp-2">
              {selectedMsgForMenu.content ||
                (selectedMsgForMenu.mediaType === "IMAGE"
                  ? "Fotoğraf"
                  : selectedMsgForMenu.mediaType === "GIF"
                    ? "Animasyonlu GIF"
                    : selectedMsgForMenu.mediaType === "STICKER"
                      ? "Çıkartma"
                      : "Dosya")}
            </div>

            {/* Reply */}
            <button
              type="button"
              onClick={() => {
                setReplyingTo(selectedMsgForMenu);
                setSelectedMsgForMenu(null);
                textareaRef.current?.focus();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-black/5 dark:text-neutral-200 dark:hover:bg-white/5 transition-colors"
            >
              <Reply size={14} className="text-blue-500 shrink-0" />
              <span>Yanıtla</span>
            </button>

            {/* Copy Text */}
            {selectedMsgForMenu.content && (
              <button
                type="button"
                onClick={() => handleCopyMessageContent(selectedMsgForMenu)}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-black/5 dark:text-neutral-200 dark:hover:bg-white/5 transition-colors"
              >
                <Copy size={14} className="text-neutral-500 shrink-0" />
                <span>{copyFeedback || "Metni Kopyala"}</span>
              </button>
            )}

            <div className="my-1 border-t border-black/5 dark:border-white/5" />

            {/* Delete for Me */}
            <button
              type="button"
              onClick={() => handleDeleteForMe(selectedMsgForMenu)}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-amber-600 hover:bg-amber-500/10 dark:text-amber-400 transition-colors"
            >
              <Trash2 size={14} className="shrink-0" />
              <div className="flex flex-col text-left">
                <span className="font-bold">Benden Sil</span>
                <span className="text-[10px] font-normal opacity-75">Sadece sizin sohbetinizden silinir (3sn geri alabilirsiniz)</span>
              </div>
            </button>

            {/* Delete for Everyone */}
            {selectedMsgForMenu.sender?.id === currentUserId && (
              <button
                type="button"
                onClick={() => handleDeleteForEveryone(selectedMsgForMenu)}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-500/10 dark:text-red-400 transition-colors"
              >
                <Ban size={14} className="shrink-0" />
                <div className="flex flex-col text-left">
                  <span className="font-bold">Herkesten Sil</span>
                  <span className="text-[10px] font-normal opacity-75">Mesaj herkeste silinir ve kalıntı bırakır</span>
                </div>
              </button>
            )}

            {/* Cancel Button */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setSelectedMsgForMenu(null)}
                className="flex w-full items-center justify-center rounded-xl bg-black/5 dark:bg-white/5 py-1.5 text-xs font-semibold text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
              >
                İptal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
