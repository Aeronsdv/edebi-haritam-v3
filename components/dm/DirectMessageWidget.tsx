"use client";

import * as React from "react";
import { styleRef, type DynamicStyle } from "@/lib/styleRef";
import { useSession } from "next-auth/react";
import Pusher, { PresenceChannel } from "pusher-js";
import {
  MessageSquare,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  GLOBAL_SITE_PRESENCE_CHANNEL,
  USER_DM_CHANNEL_PREFIX,
  DM_MESSAGE_CREATED_EVENT,
  DM_UNREAD_COUNT_UPDATED_EVENT,
  DM_CONVERSATION_UPDATED_EVENT,
  DM_TYPING_EVENT,
} from "@/lib/pusher-constants";
import { DMConversation, DirectMessageItem } from "./types";
import { ConversationsList } from "./ConversationsList";
import { ChatWindow } from "./ChatWindow";
import { NewChatModal } from "./NewChatModal";

export function DirectMessageWidget() {
  const { data: session, status } = useSession();
  const userId = session?.user?.id;

  // Visibility states
  const [isOpenDesktop, setIsOpenDesktop] = React.useState(false);
  const [isOpenMobile, setIsOpenMobile] = React.useState(false);
  const [isNewChatOpen, setIsNewChatOpen] = React.useState(false);

  // Data states
  const [conversations, setConversations] = React.useState<DMConversation[]>([]);
  const [loadingConversations, setLoadingConversations] = React.useState(false);
  const [activeConversation, setActiveConversation] = React.useState<DMConversation | null>(null);
  const [activeTab, setActiveTab] = React.useState<"chats" | "requests">("chats");
  const [onlineUserIds, setOnlineUserIds] = React.useState<Set<string>>(new Set());
  const [typingConversationIds, setTypingConversationIds] = React.useState<Set<string>>(new Set());
  const typingTimersRef = React.useRef<Map<string, NodeJS.Timeout>>(new Map());

  // Unread badge counts
  const [unreadCount, setUnreadCount] = React.useState(0);
  const [requestsCount, setRequestsCount] = React.useState(0);
  const [incomingLiveMessage, setIncomingLiveMessage] = React.useState<DirectMessageItem | null>(null);

  // Fetch unread counters
  const fetchUnreadCount = React.useCallback(async () => {
    if (!userId) return;
    try {
      const res = await fetch("/api/dm/unread-count");
      const data = await res.json();
      if (res.ok) {
        setUnreadCount(data.totalUnread || 0);
        setRequestsCount(data.requestsCount || 0);
      }
    } catch (err) {
      console.error("Failed to fetch DM unread count:", err);
    }
  }, [userId]);

  // Fetch conversations
  const fetchConversations = React.useCallback(async (tab: "chats" | "requests") => {
    if (!userId) return;
    setLoadingConversations(true);
    try {
      const res = await fetch(`/api/dm/conversations?type=${tab}`);
      const data = await res.json();
      if (res.ok) {
        setConversations(data.conversations || []);
      }
    } catch (err) {
      console.error("Failed to fetch DM conversations:", err);
    } finally {
      setLoadingConversations(false);
    }
  }, [userId]);

  // Initial fetch and interval poll
  React.useEffect(() => {
    if (userId) {
      fetchUnreadCount();
      const interval = setInterval(fetchUnreadCount, 20000);
      return () => clearInterval(interval);
    }
  }, [userId, fetchUnreadCount]);

  // Fetch conversations when tab or open state changes
  React.useEffect(() => {
    if ((isOpenDesktop || isOpenMobile) && userId) {
      fetchConversations(activeTab);
    }
  }, [isOpenDesktop, isOpenMobile, activeTab, userId, fetchConversations]);

  // Real-time Pusher subscription for global online presence and user-specific DM events
  React.useEffect(() => {
    if (!userId) return;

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

    const userChannel = pusher.subscribe(`${USER_DM_CHANNEL_PREFIX}${userId}`);
    let sitePresenceChannel: PresenceChannel | null = null;
    let isPresenceSubscribed = false;

    const subscribePresence = () => {
      if (isPresenceSubscribed) return;
      isPresenceSubscribed = true;
      sitePresenceChannel = pusher.subscribe(GLOBAL_SITE_PRESENCE_CHANNEL) as PresenceChannel;

      sitePresenceChannel.bind("pusher:subscription_succeeded", (members: any) => {
        const ids = new Set<string>();
        if (members) {
          members.each((m: any) => {
            if (m?.id) ids.add(m.id);
          });
        }
        setOnlineUserIds(ids);
      });

      sitePresenceChannel.bind("pusher:member_added", (member: any) => {
        if (member?.id) {
          setOnlineUserIds((prev) => new Set(prev).add(member.id));
        }
      });

      sitePresenceChannel.bind("pusher:member_removed", (member: any) => {
        if (member?.id) {
          setOnlineUserIds((prev) => {
            const next = new Set(prev);
            next.delete(member.id);
            return next;
          });
        }
      });
    };

    const unsubscribePresence = () => {
      if (!isPresenceSubscribed || !sitePresenceChannel) return;
      isPresenceSubscribed = false;
      sitePresenceChannel.unbind("pusher:subscription_succeeded");
      sitePresenceChannel.unbind("pusher:member_added");
      sitePresenceChannel.unbind("pusher:member_removed");
      pusher.unsubscribe(GLOBAL_SITE_PRESENCE_CHANNEL);
      sitePresenceChannel = null;
    };

    // Initially subscribe if visible
    if (typeof document !== "undefined" && document.visibilityState === "visible") {
      subscribePresence();
    }

    // Inactivity / Idle detection (3 minutes without user action -> go idle/offline)
    let idleTimer: NodeJS.Timeout | null = null;
    const IDLE_TIMEOUT_MS = 3 * 60 * 1000;

    const resetIdleTimer = () => {
      if (idleTimer) clearTimeout(idleTimer);
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        if (!isPresenceSubscribed) {
          subscribePresence();
        }
        idleTimer = setTimeout(() => {
          unsubscribePresence();
        }, IDLE_TIMEOUT_MS);
      }
    };

    resetIdleTimer();

    const activityEvents = ["touchstart", "touchend", "mousemove", "keydown", "scroll", "click"];
    activityEvents.forEach((ev) => window.addEventListener(ev, resetIdleTimer, { passive: true }));

    // Visibility / Background / Tab hide handling
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        // App went to background -> immediately go offline on presence
        if (idleTimer) clearTimeout(idleTimer);
        unsubscribePresence();
      } else {
        // App back in foreground -> immediately go online
        subscribePresence();
        resetIdleTimer();
        fetchUnreadCount();
        fetchConversations(activeTab);
      }
    };

    const handlePageHide = () => {
      if (idleTimer) clearTimeout(idleTimer);
      unsubscribePresence();
      pusher.disconnect();
    };

    const handleWindowBlur = () => {
      // If window lost focus on mobile or tab switch, after 15 seconds go idle if still blurred/hidden
      setTimeout(() => {
        if (typeof document !== "undefined" && (!document.hasFocus() || document.visibilityState === "hidden")) {
          unsubscribePresence();
        }
      }, 15000);
    };

    const handleWindowFocus = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        subscribePresence();
        resetIdleTimer();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("beforeunload", handlePageHide);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("focus", handleWindowFocus);

    const handleUnreadUpdate = () => {
      fetchUnreadCount();
      if (isOpenDesktop || isOpenMobile) {
        fetchConversations(activeTab);
      }
    };

    const handleConversationUpdate = () => {
      fetchUnreadCount();
      if (isOpenDesktop || isOpenMobile) {
        fetchConversations(activeTab);
      }
    };

    const handleUserTyping = (payload: { conversationId?: string; isTyping?: boolean }) => {
      const convId = payload?.conversationId;
      if (!convId) return;

      if (payload.isTyping) {
        setTypingConversationIds((prev) => new Set(prev).add(convId));
        const existing = typingTimersRef.current.get(convId);
        if (existing) clearTimeout(existing);
        const timer = setTimeout(() => {
          setTypingConversationIds((prev) => {
            const next = new Set(prev);
            next.delete(convId);
            return next;
          });
          typingTimersRef.current.delete(convId);
        }, 3500);
        typingTimersRef.current.set(convId, timer);
      } else {
        const existing = typingTimersRef.current.get(convId);
        if (existing) clearTimeout(existing);
        typingTimersRef.current.delete(convId);
        setTypingConversationIds((prev) => {
          const next = new Set(prev);
          next.delete(convId);
          return next;
        });
      }
    };

    const handleNewMessageCreated = (payload: any) => {
      const msg: DirectMessageItem | undefined = payload?.message || payload;
      if (!msg?.id) return;

      // Forward to ChatWindow
      setIncomingLiveMessage(msg);

      // Instantly update conversations list and move conversation to top
      const convId = msg.conversationId;
      if (convId) {
        setConversations((prev) => {
          const existing = prev.find((c) => c.id === convId);
          if (!existing) {
            return prev;
          }
          const updated: DMConversation = {
            ...existing,
            lastMessage: {
              id: msg.id,
              content: msg.content || "",
              createdAt: msg.createdAt,
              senderId: msg.sender?.id || "",
              isSeen: msg.isSeen,
              mediaType: msg.mediaType,
              fileName: msg.fileName,
            },
            lastMessageAt: msg.createdAt,
          };
          return [updated, ...prev.filter((c) => c.id !== convId)];
        });
        fetchConversations(activeTab);
      }

      fetchUnreadCount();
    };

    userChannel.bind(DM_MESSAGE_CREATED_EVENT, handleNewMessageCreated);
    userChannel.bind(DM_UNREAD_COUNT_UPDATED_EVENT, handleUnreadUpdate);
    userChannel.bind(DM_CONVERSATION_UPDATED_EVENT, handleConversationUpdate);
    userChannel.bind(DM_TYPING_EVENT, handleUserTyping);

    return () => {
      if (idleTimer) clearTimeout(idleTimer);
      activityEvents.forEach((ev) => window.removeEventListener(ev, resetIdleTimer));
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("beforeunload", handlePageHide);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("focus", handleWindowFocus);
      userChannel.unbind(DM_MESSAGE_CREATED_EVENT, handleNewMessageCreated);
      userChannel.unbind(DM_UNREAD_COUNT_UPDATED_EVENT, handleUnreadUpdate);
      userChannel.unbind(DM_CONVERSATION_UPDATED_EVENT, handleConversationUpdate);
      userChannel.unbind(DM_TYPING_EVENT, handleUserTyping);
      unsubscribePresence();
      pusher.unsubscribe(`${USER_DM_CHANNEL_PREFIX}${userId}`);
      pusher.disconnect();
    };
  }, [userId, activeTab, isOpenDesktop, isOpenMobile, fetchUnreadCount, fetchConversations]);

  // Prevent background scroll and dynamic visualViewport tracking on mobile
  const [mobileViewportStyle, setMobileViewportStyle] = React.useState<React.CSSProperties>({});

  React.useEffect(() => {
    if (!isOpenMobile) return;

    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleViewportChange = () => {
      if (typeof window !== "undefined" && window.visualViewport) {
        const vv = window.visualViewport;
        const windowH = window.innerHeight;
        // Detect if software keyboard is open on mobile
        const isKeyboardOpen = vv.height < windowH - 70;

        if (isKeyboardOpen) {
          // Pull modal up to the very top to fill the space and maximize message visibility
          const topOffset = Math.max(6, vv.offsetTop + 6);
          const availableHeight = Math.max(180, vv.height - 12);
          setMobileViewportStyle({
            top: `${topOffset}px`,
            height: `${availableHeight}px`,
            maxHeight: `${availableHeight}px`,
            bottom: "auto",
          });
        } else {
          // Normal state: placed below header bar
          const topOffset = Math.max(12, vv.offsetTop + 76);
          const availableHeight = Math.max(240, vv.height - 90);
          setMobileViewportStyle({
            top: `${topOffset}px`,
            height: `${availableHeight}px`,
            maxHeight: `${availableHeight}px`,
            bottom: "auto",
          });
        }
      }
    };

    handleViewportChange();
    window.visualViewport?.addEventListener("resize", handleViewportChange);
    window.visualViewport?.addEventListener("scroll", handleViewportChange);
    window.addEventListener("resize", handleViewportChange);

    return () => {
      document.body.style.overflow = original;
      window.visualViewport?.removeEventListener("resize", handleViewportChange);
      window.visualViewport?.removeEventListener("scroll", handleViewportChange);
      window.removeEventListener("resize", handleViewportChange);
    };
  }, [isOpenMobile]);

  const handleSelectConversation = (conv: DMConversation) => {
    setActiveConversation(conv);
    fetchUnreadCount();
  };

  const handleBackToList = () => {
    setActiveConversation(null);
    fetchConversations(activeTab);
    fetchUnreadCount();
  };

  const handleConversationUpdated = React.useCallback(
    (updated: Partial<DMConversation>) => {
      setActiveConversation((prev) => (prev ? { ...prev, ...updated } : null));
      fetchConversations(activeTab);
      fetchUnreadCount();
    },
    [activeTab, fetchConversations, fetchUnreadCount]
  );

  const handleConversationDeleted = React.useCallback(
    (_conversationId: string) => {
      setActiveConversation(null);
      fetchConversations(activeTab);
      fetchUnreadCount();
    },
    [activeTab, fetchConversations, fetchUnreadCount]
  );

  // Üst çubuktaki mesaj düğmesi bu olayla paneli açar; okunmamış sayısı da yayınlanır.
  const fetchConversationsRef = React.useRef(fetchConversations);
  fetchConversationsRef.current = fetchConversations;
  React.useEffect(() => {
    const open = () => {
      if (window.matchMedia("(min-width: 1024px)").matches) setIsOpenDesktop(true);
      else setIsOpenMobile(true);
      fetchConversationsRef.current(activeTab);
    };
    window.addEventListener("open-direct-messages", open);
    return () => window.removeEventListener("open-direct-messages", open);
  }, [activeTab]);
  React.useEffect(() => {
    window.dispatchEvent(new CustomEvent("dm-unread-count", { detail: unreadCount }));
  }, [unreadCount]);

  if (status !== "authenticated" || !userId) {
    return null;
  }

  return (
    <>
      {/* ======================================================== */}
      {/* 1. PC / DESKTOP (Bottom-Right Widget & Popup Window)     */}
      {/* ======================================================== */}
      <div className="hidden lg:block">
        {/* Floating Trigger Button (Bottom-Right) */}
        <div className="fixed bottom-6 right-6 z-[9990]">
          <button
            type="button"
            onClick={() => {
              setIsOpenDesktop((prev) => !prev);
              if (!isOpenDesktop) {
                fetchConversations(activeTab);
              }
            }}
            title="Direkt Mesajlar"
            className="press group relative flex size-12 items-center justify-center rounded-full bg-blue-600 text-white shadow-[0_10px_30px_-8px_rgba(37,99,235,0.6)] transition-colors hover:bg-blue-500"
          >
            <MessageSquare className="size-5" />

            {/* Live Unread Badge */}
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-semibold tabular-nums text-white ring-2 ring-white animate-in zoom-in dark:ring-neutral-950">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>
        </div>

        {/* Floating Chat Box (Positioned Directly Above the Trigger Button) */}
        {isOpenDesktop && (
          <div className="fixed bottom-20 right-6 z-[9995] flex h-[540px] max-h-[78vh] w-[380px] flex-col overflow-hidden rounded-[24px] border border-black/[0.08] bg-white shadow-[0_24px_60px_-12px_rgba(0,0,0,0.35)] animate-in fade-in slide-in-from-bottom-3 duration-200 dark:border-white/[0.1] dark:bg-neutral-950">
            {/* Top Toolbar */}
            <div className={`items-center justify-between px-4 pt-3.5 ${activeConversation ? "hidden" : "flex"}`}>
              <h2 className="text-[22px] font-semibold tracking-[-0.03em]">Mesajlar</h2>
              <button
                type="button"
                onClick={() => setIsOpenDesktop(false)}
                title="Kapat"
                aria-label="Kapat" className="flex size-7 items-center justify-center rounded-full bg-black/[0.05] text-neutral-500 transition-colors hover:bg-black/[0.08] dark:bg-white/[0.08] dark:text-neutral-400"
              >
                <X size={14} />
              </button>
            </div>

            {/* Body: Conversation List or Active Chat Window */}
            <div className="flex-1 overflow-hidden">
              {activeConversation ? (
                <ChatWindow
                  conversation={activeConversation}
                  currentUserId={userId}
                  isOtherUserSiteOnline={Boolean(
                    activeConversation.otherUser?.id && onlineUserIds.has(activeConversation.otherUser.id)
                  )}
                  incomingLiveMessage={incomingLiveMessage}
                  onBack={handleBackToList}
                  onConversationUpdated={handleConversationUpdated}
                  onConversationDeleted={handleConversationDeleted}
                />
              ) : (
                <ConversationsList
                  conversations={conversations}
                  loading={loadingConversations}
                  requestsCount={requestsCount}
                  activeTab={activeTab}
                  onlineUserIds={onlineUserIds}
                  typingConversationIds={typingConversationIds}
                  onTabChange={(tab) => {
                    setActiveTab(tab);
                    fetchConversations(tab);
                  }}
                  onSelectConversation={handleSelectConversation}
                  onOpenNewChat={() => setIsNewChatOpen(true)}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* 2. MOBİL (Bildirim Butonu ile Birebir Aynı Tasarım)       */}
      {/* ======================================================== */}
      <div className="lg:hidden">
        {/* Mobile Trigger Button (To the left of notification bell at top-right) */}
        <div className="hidden">
          <div className="backdrop-blur-xl rounded-full border dark:border-white/10 border-black/10">
            <Button
              size="icon"
              onClick={() => {
                setIsOpenMobile(true);
                fetchConversations(activeTab);
              }}
              title="Direkt Mesajlar"
              className="relative bg-black/5 dark:bg-white/5 dark:hover:bg-white dark:hover:text-neutral-900 hover:bg-neutral-900 hover:text-white rounded-full"
            >
              <MessageSquare className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 text-[10px] font-medium text-white flex items-center justify-center">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Floating Card Modal with Backdrop */}
        {isOpenMobile && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-[9998] bg-black/40 backdrop-blur-xs animate-in fade-in duration-150"
              onClick={() => {
                setIsOpenMobile(false);
                setActiveConversation(null);
              }}
            />

            {/* Mobile Card Modal with Dynamic Keyboard Viewport Height */}
            <div
              ref={styleRef(mobileViewportStyle as DynamicStyle)}
              className="fixed inset-x-2.5 z-[9999] flex flex-col overflow-hidden rounded-[24px] border border-black/[0.08] bg-white shadow-2xl transition-[height,top] ease-out animate-in zoom-in-[0.98] duration-150 dark:border-white/[0.1] dark:bg-neutral-950"
            >
              {/* Top Bar for Mobile */}
              <div className={`items-center justify-between px-4 pt-3.5 ${activeConversation ? "hidden" : "flex"}`}>
                <h2 className="text-[22px] font-semibold tracking-[-0.03em]">Mesajlar</h2>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpenMobile(false);
                    setActiveConversation(null);
                  }}
                  aria-label="Kapat"
                  className="flex size-7 items-center justify-center rounded-full bg-black/[0.05] text-neutral-500 dark:bg-white/[0.08] dark:text-neutral-400"
                >
                  <X size={15} />
                </button>
              </div>

              {/* Mobile Modal Content */}
              <div className="flex-1 overflow-hidden">
                {activeConversation ? (
                  <ChatWindow
                    conversation={activeConversation}
                    currentUserId={userId}
                    isOtherUserSiteOnline={Boolean(
                      activeConversation.otherUser?.id && onlineUserIds.has(activeConversation.otherUser.id)
                    )}
                    incomingLiveMessage={incomingLiveMessage}
                    onBack={handleBackToList}
                    onConversationUpdated={handleConversationUpdated}
                    onConversationDeleted={handleConversationDeleted}
                  />
                ) : (
                  <ConversationsList
                    conversations={conversations}
                    loading={loadingConversations}
                    requestsCount={requestsCount}
                    activeTab={activeTab}
                    onlineUserIds={onlineUserIds}
                    typingConversationIds={typingConversationIds}
                    onTabChange={(tab) => {
                      setActiveTab(tab);
                      fetchConversations(tab);
                    }}
                    onSelectConversation={handleSelectConversation}
                    onOpenNewChat={() => setIsNewChatOpen(true)}
                  />
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* ======================================================== */}
      {/* 3. New Chat User Selection Modal                         */}
      {/* ======================================================== */}
      <NewChatModal
        isOpen={isNewChatOpen}
        onClose={() => setIsNewChatOpen(false)}
        onlineUserIds={onlineUserIds}
        onSelectConversation={(conv) => {
          setActiveConversation(conv);
          setIsOpenDesktop(true);
          setIsOpenMobile(true);
        }}
      />
    </>
  );
}
