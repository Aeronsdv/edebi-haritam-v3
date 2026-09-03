"use client";

import * as React from "react";
import { Search, X, Loader2, UserPlus, ShieldCheck } from "lucide-react";
import { DMUser, DMConversation } from "./types";

interface NewChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectConversation: (conversation: DMConversation) => void;
  onlineUserIds?: Set<string>;
}

export function NewChatModal({
  isOpen,
  onClose,
  onSelectConversation,
  onlineUserIds,
}: NewChatModalProps) {
  const [query, setQuery] = React.useState("");
  const [users, setUsers] = React.useState<DMUser[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [startingChatUserId, setStartingChatUserId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const fetchUsers = React.useCallback(async (searchQuery: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/dm/users/search?q=${encodeURIComponent(searchQuery)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Kullanıcılar alınamadı.");
      setUsers(data.users || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kullanıcılar aranamadı.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (isOpen) {
      fetchUsers("");
    } else {
      setQuery("");
      setUsers([]);
      setError(null);
    }
  }, [isOpen, fetchUsers]);

  const handleStartChat = async (user: DMUser) => {
    setStartingChatUserId(user.id);
    setError(null);
    try {
      const res = await fetch("/api/dm/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId: user.id }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sohbet başlatılamadı.");

      onClose();
      onSelectConversation(data.conversation);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sohbet başlatılamadı.");
    } finally {
      setStartingChatUserId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
        onClick={onClose}
      />

      {/* Modal Card */}
      <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-black/10 bg-white shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-[#0e1017] animate-in zoom-in-95 duration-150 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-black/5 px-4 py-3 dark:border-white/5">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <UserPlus size={15} />
            </div>
            <h3 className="text-xs font-bold text-neutral-900 dark:text-white">Yeni Mesaj Başlat</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="flex h-6 w-6 items-center justify-center rounded-lg text-neutral-400 hover:bg-black/5 hover:text-neutral-900 dark:hover:bg-white/5 dark:hover:text-white"
          >
            <X size={15} />
          </button>
        </div>

        {/* Search Input */}
        <div className="p-2.5">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                fetchUsers(e.target.value);
              }}
              placeholder="Kullanıcı ara... (@kullaniciadi veya isim)"
              className="w-full rounded-xl border border-black/10 bg-black/5 py-1.5 pl-8.5 pr-3 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-blue-500 focus:outline-none dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-blue-500"
              autoFocus
            />
          </div>
        </div>

        {/* User List */}
        <div className="max-h-64 flex-1 overflow-y-auto px-2.5 pb-2.5 space-y-1">
          {error && (
            <div className="rounded-lg bg-red-500/10 p-2 text-[11px] font-semibold text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center py-8 text-neutral-400">
              <Loader2 size={18} className="animate-spin text-blue-500" />
              <p className="mt-1.5 text-[11px]">Aranıyor...</p>
            </div>
          ) : users.length > 0 ? (
            users.map((user) => {
              const isUserOnline = Boolean(onlineUserIds?.has(user.id));
              return (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => handleStartChat(user)}
                  disabled={startingChatUserId === user.id}
                  className="flex w-full items-center justify-between gap-2.5 rounded-xl p-2 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/5 active:scale-[0.99]"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-800 text-[10px] font-bold text-white">
                      <div className="h-full w-full overflow-hidden rounded-full flex items-center justify-center">
                        {user.image ? (
                          <img src={user.image} alt={user.name || "Kullanıcı"} className="h-full w-full object-cover" />
                        ) : (
                          <span>{(user.name || "EH").slice(0, 2).toUpperCase()}</span>
                        )}
                      </div>
                      {isUserOnline && (
                        <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-neutral-900 animate-pulse" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <p className="truncate text-xs font-bold text-neutral-900 dark:text-white">
                          {user.name || "İsimsiz"}
                        </p>
                        {user.verified && (
                          <ShieldCheck size={11} className="shrink-0 text-blue-500" />
                        )}
                      </div>
                      <p className="text-[10px] text-neutral-400 truncate">
                        {isUserOnline
                          ? "🟢 Çevrim içi"
                          : user.isFollower
                          ? "Seni takip ediyor"
                          : "Mesaj İsteği"}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {startingChatUserId === user.id ? (
                      <Loader2 size={13} className="animate-spin text-blue-500" />
                    ) : (
                      <span className="rounded-lg bg-blue-500/10 px-2 py-1 text-[11px] font-bold text-blue-600 dark:text-blue-400">
                        Mesaj
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-neutral-400">
              <p className="text-xs font-bold">Kullanıcı bulunamadı</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
