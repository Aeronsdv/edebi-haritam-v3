"use client";

import * as React from "react";
import { Search, Loader2, UserPlus, ShieldCheck, ChevronRight } from "lucide-react";
import { DMAvatar } from "./ConversationsList";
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
    if (!isOpen) {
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

  // Yazmayı bırakınca ara (her tuşta istek atma)
  React.useEffect(() => {
    if (!isOpen) return;
    const t = setTimeout(() => fetchUsers(query), 250);
    return () => clearTimeout(t);
  }, [query, isOpen, fetchUsers]);

  React.useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[10000] flex items-end justify-center sm:items-center sm:p-4">
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm animate-in fade-in duration-150" onClick={onClose} />

      <div className="relative flex max-h-[80vh] w-full flex-col overflow-hidden rounded-t-[24px] bg-white shadow-2xl animate-in slide-in-from-bottom-4 duration-200 dark:bg-neutral-900 sm:max-w-sm sm:rounded-[24px] sm:zoom-in-95">
        <div className="flex items-center justify-between px-4 pb-2 pt-4">
          <button type="button" onClick={onClose} className="text-[15px] text-blue-600 dark:text-blue-400">
            Vazgeç
          </button>
          <h3 className="text-[16px] font-semibold">Yeni mesaj</h3>
          <span className="w-12" />
        </div>

        <div className="px-4 pb-3">
          <label className="flex h-10 items-center rounded-[11px] bg-black/[0.05] px-3 dark:bg-white/[0.08]">
            <span className="text-[15px] text-neutral-400">Kime:</span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="İsim veya kullanıcı adı"
              className="h-full min-w-0 flex-1 bg-transparent px-2 text-[16px] outline-none placeholder:text-neutral-400 sm:text-[15px]"
              autoFocus
            />
            {loading ? <Loader2 className="size-4 animate-spin text-neutral-400" /> : <Search className="size-4 text-neutral-400" />}
          </label>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto border-t border-black/[0.06] dark:border-white/[0.07]">
          {error && <p className="mx-4 mt-3 rounded-xl bg-red-500/10 px-3 py-2 text-[13px] text-red-600 dark:text-red-400">{error}</p>}

          {!loading && users.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-black/[0.04] text-neutral-400 dark:bg-white/[0.06]">
                <UserPlus className="size-5" />
              </span>
              <p className="mt-3 text-[15px] font-semibold">Kullanıcı bulunamadı</p>
              <p className="mt-1 text-[13px] text-neutral-500">Farklı bir isim dene.</p>
            </div>
          ) : (
            <ul className="py-1">
              {users.map((user) => {
                const online = Boolean(onlineUserIds?.has(user.id));
                const starting = startingChatUserId === user.id;
                return (
                  <li key={user.id} className="group">
                    <button
                      type="button"
                      onClick={() => handleStartChat(user)}
                      disabled={starting}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-black/[0.03] disabled:opacity-60 dark:hover:bg-white/[0.04]"
                    >
                      <span className="relative">
                        <DMAvatar src={user.image} name={user.name} className="size-10 text-[14px]" />
                        {online && <span className="absolute bottom-0 right-0 size-3 rounded-full bg-[#30d158] ring-2 ring-white dark:ring-neutral-900" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1 text-[15px] font-medium">
                          <span className="truncate">{user.name || "İsimsiz"}</span>
                          {user.verified && <ShieldCheck className="size-3.5 shrink-0 text-blue-600 dark:text-blue-400" />}
                        </span>
                        <span className="block truncate text-[13px] text-neutral-500">
                          {online ? "Çevrim içi" : user.isFollower ? "Seni takip ediyor" : "Mesaj isteği olarak gider"}
                        </span>
                      </span>
                      {starting ? <Loader2 className="size-4 animate-spin text-neutral-400" /> : <ChevronRight className="size-4 text-neutral-300 dark:text-neutral-600" />}
                    </button>
                    <div className="ml-[4.25rem] h-px bg-black/[0.06] group-last:hidden dark:bg-white/[0.07]" />
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
