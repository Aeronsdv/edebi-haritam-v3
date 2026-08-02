"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import toast from "react-hot-toast";
import { motion, AnimatePresence } from "framer-motion";
import { 
  MessageCircle, 
  Plus, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Search, 
  MessageSquare, 
  Calendar, 
  ChevronRight, 
  Info, 
  FileText, 
  Sparkles, 
  Inbox,
  HelpCircle,
  X,
  ChevronDown,
  Filter,
  Check
} from "lucide-react";

interface Contact {
  id: string;
  title: string;
  category: string;
  status: string;
  createdAt: string;
  messages: Array<{
    id: string;
    content: string;
    isFromUser: boolean;
    authorName: string;
    createdAt: string;
  }>;
}

const STATUS_LABELS = {
  OPEN: { 
    label: "Açık", 
    color: "dark:bg-emerald-500/10 bg-emerald-50 dark:text-emerald-400 text-emerald-700 border-emerald-500/20 dark:border-emerald-500/30", 
    icon: CheckCircle,
    glow: "shadow-emerald-500/10 dark:shadow-emerald-500/5",
    dot: "bg-emerald-500 animate-pulse"
  },
  IN_PROGRESS: { 
    label: "İşlemde", 
    color: "dark:bg-amber-500/10 bg-amber-50 dark:text-amber-400 text-amber-700 border-amber-500/20 dark:border-amber-500/30", 
    icon: Clock,
    glow: "shadow-amber-500/10 dark:shadow-amber-500/5",
    dot: "bg-amber-500 animate-pulse"
  },
  CLOSED: { 
    label: "Kapalı", 
    color: "dark:bg-neutral-500/10 bg-neutral-50 dark:text-neutral-400 text-neutral-700 border-neutral-500/20 dark:border-neutral-500/30", 
    icon: AlertCircle,
    glow: "",
    dot: "bg-neutral-500"
  },
};

const CATEGORY_LABELS = {
  FEEDBACK: { label: "Geri Bildirim", style: "dark:bg-green-500/10 bg-green-50 dark:text-green-400 text-green-700" },
  COMPLAINT: { label: "Şikayet", style: "dark:bg-rose-500/10 bg-rose-50 dark:text-rose-400 text-rose-700" },
  REQUEST: { label: "İstek", style: "dark:bg-purple-500/10 bg-purple-50 dark:text-purple-400 text-purple-700" },
  GENERAL: { label: "Genel İletişim", style: "dark:bg-blue-500/10 bg-blue-50 dark:text-blue-400 text-blue-700" },
};

export default function MyContactsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status === "loading") return;
    
    if (!session?.user) {
      router.push("/");
      return;
    }
    
    fetchContacts();
  }, [session, status, router]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const fetchContacts = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/contact");
      if (response.ok) {
        const data = await response.json();
        setContacts(data);
      } else {
        throw new Error("Veriler yüklenemedi");
      }
    } catch (error) {
      console.error("Error fetching contacts:", error);
      toast.error("Mesajlar yüklenirken hata oluştu");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("tr-TR", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getTabLabel = (tab: string) => {
    switch (tab) {
      case "ALL": return "Durum: Tümü";
      case "OPEN": return "Durum: Açık";
      case "IN_PROGRESS": return "Durum: İşlemde";
      case "CLOSED": return "Durum: Kapalı";
      default: return tab;
    }
  };

  // Stats calculation
  const totalTickets = contacts.length;
  const activeTickets = contacts.filter(c => c.status === "OPEN" || c.status === "IN_PROGRESS").length;
  const closedTickets = contacts.filter(c => c.status === "CLOSED").length;

  // Filter contacts
  const filteredContacts = contacts.filter((contact) => {
    const matchesStatus = statusFilter === "ALL" || contact.status === statusFilter;
    const matchesSearch = 
      contact.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      contact.id.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  if (status === "loading" || loading) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[70vh] gap-4">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 rounded-full border-4 border-blue-500/20 animate-pulse"></div>
          <div className="absolute inset-0 rounded-full border-4 border-t-blue-500 animate-spin"></div>
        </div>
        <div className="text-lg font-medium text-muted-foreground animate-pulse">Mesajlar yükleniyor...</div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[98.6rem] px-10 max-sm:px-5 pb-24 max-2xl:mt-20">
      {/* Hero Section */}
      <motion.section 
        className="mb-10"
        initial={{ opacity: 0, y: -25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.0, ease: "easeOut" }}
      >
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-4xl font-extrabold text-foreground tracking-tight">Mesajlarım</h1>
            </div>
            <p className="text-lg dark:text-neutral-400 text-neutral-500">
              Gönderdiğiniz tüm iletişim mesajlarınızı ve destek taleplerinizi buradan takip edebilirsiniz.
            </p>
          </div>
          <Link href="/iletisim">
            <Button className="!bg-blue-600 text-white font-semibold px-6 py-6 rounded-2xl transition-all duration-300 hover:scale-105 active:scale-95 active:rounded-3xl flex items-center gap-2">
              <Plus size={20} />
              <span>Yeni Mesaj Gönder</span>
            </Button>
          </Link>
        </div>
      </motion.section>

      {/* Stats Section (Admin-inspired color palette) */}
      {contacts.length > 0 && (
        <motion.div 
          className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8"
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
        >
          {/* Toplam Mesaj (Violet Card) */}
          <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6 group hover:border-violet-500/20 transition-all duration-300">
            <div className="absolute inset-0 bg-gradient-to-br dark:from-violet-500/20 dark:via-purple-500/10 from-violet-200 to-purple-100 dark:to-transparent opacity-60 pointer-events-none" aria-hidden />
            <div className="relative flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium dark:text-neutral-400 text-neutral-500">Toplam Mesaj</p>
                <h4 className="text-3xl font-extrabold text-foreground">{totalTickets}</h4>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-violet-500/20 backdrop-blur flex items-center justify-center shadow-inner transition-transform duration-300">
                <FileText className="w-6 h-6 dark:text-violet-200 text-violet-700" />
              </div>
            </div>
          </div>

          {/* Aktif Destek Talebi (Blue Card) */}
          <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6 group hover:border-blue-500/20 transition-all duration-300">
            <div className="absolute inset-0 bg-gradient-to-br dark:from-blue-500/20 dark:via-indigo-500/10 from-blue-200 to-indigo-100 dark:to-transparent opacity-60 pointer-events-none" aria-hidden />
            <div className="relative flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium dark:text-neutral-400 text-neutral-500">Aktif Destek Talebi</p>
                <h4 className="text-3xl font-extrabold text-foreground">{activeTickets}</h4>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-blue-500/20 backdrop-blur flex items-center justify-center shadow-inner transition-transform duration-300">
                <Sparkles className="w-6 h-6 dark:text-blue-200 text-blue-700" />
              </div>
            </div>
          </div>

          {/* Sonuçlanan Talepler (Orange Card) */}
          <div className="relative overflow-hidden rounded-3xl border-2 dark:bg-white/5 bg-black/5 dark:border-white/5 border-black/5 backdrop-blur-2xl p-6 group hover:border-orange-500/20 transition-all duration-300">
            <div className="absolute inset-0 bg-gradient-to-br dark:from-orange-500/20 dark:via-amber-500/10 from-orange-200 to-amber-100 dark:to-transparent opacity-60 pointer-events-none" aria-hidden />
            <div className="relative flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium dark:text-neutral-400 text-neutral-500">Sonuçlanan Talepler</p>
                <h4 className="text-3xl font-extrabold text-foreground">{closedTickets}</h4>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-orange-500/20 backdrop-blur flex items-center justify-center shadow-inner transition-transform duration-300">
                <CheckCircle className="w-6 h-6 dark:text-orange-200 text-orange-700" />
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Filters and Search Bar Container (Unified panel with custom dropdown) */}
      {contacts.length > 0 && (
        <motion.div 
          className="relative z-30 dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-4 flex flex-col md:flex-row gap-4 items-center justify-between mb-8"
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          {/* Search Input (Fixed padding-left and icon alignment) */}
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" size={16} />
            <input
              type="text"
              placeholder="Konu veya takip no ile ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 dark:placeholder:text-neutral-500 placeholder:text-neutral-400 rounded-xl text-sm focus:outline-none focus:border-blue-500/50 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-foreground transition-colors p-0.5"
                onClick={() => setSearchQuery("")}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Custom Styled Dropdown (Used globally on all devices: PC & Mobile) */}
          <div className="relative w-full md:w-56 shrink-0 z-40" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="w-full flex items-center justify-between pl-4 pr-3.5 py-2.5 bg-black/5 dark:bg-white/5 border-2 border-black/5 dark:border-white/5 rounded-xl text-sm font-semibold text-foreground hover:bg-black/10 dark:hover:bg-white/10 active:scale-95 transition-all text-left cursor-pointer focus:outline-none"
            >
              <span className="flex items-center gap-2">
                {statusFilter === "ALL" && <Filter size={16} className="text-neutral-400" />}
                {statusFilter === "OPEN" && <CheckCircle size={16} className="text-emerald-500" />}
                {statusFilter === "IN_PROGRESS" && <Clock size={16} className="text-amber-500 animate-pulse" />}
                {statusFilter === "CLOSED" && <AlertCircle size={16} className="text-neutral-500" />}
                <span>{getTabLabel(statusFilter)}</span>
              </span>
              <ChevronDown size={16} className={`text-neutral-400 transition-transform duration-300 ${dropdownOpen ? "rotate-180" : ""}`} />
            </button>

            <AnimatePresence>
              {dropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 5, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl border-2 dark:border-white/10 border-black/10 dark:bg-neutral-950 bg-white backdrop-blur-xl shadow-2xl p-1.5 space-y-1"
                >
                  {[
                    { value: "ALL", label: "Tümü", icon: Filter, color: "text-neutral-400", dot: "bg-neutral-400" },
                    { value: "OPEN", label: "Açık", icon: CheckCircle, color: "text-emerald-500", dot: "bg-emerald-500 animate-pulse" },
                    { value: "IN_PROGRESS", label: "İşlemde", icon: Clock, color: "text-amber-500", dot: "bg-amber-500 animate-pulse" },
                    { value: "CLOSED", label: "Kapalı", icon: AlertCircle, color: "text-neutral-500", dot: "bg-neutral-500" }
                  ].map((item) => {
                    const ItemIcon = item.icon;
                    const isSelected = statusFilter === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => {
                          setStatusFilter(item.value);
                          setDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm font-semibold transition-all ${
                          isSelected 
                            ? "bg-blue-600 text-white" 
                            : "hover:bg-black/5 dark:hover:bg-white/5 text-foreground"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <ItemIcon size={16} className={isSelected ? "text-white" : item.color} />
                          <span>{item.label}</span>
                        </span>
                        {isSelected ? (
                          <Check size={14} className="text-white" />
                        ) : (
                          <span className={`w-2 h-2 rounded-full ${item.dot}`} />
                        )}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}

      {/* Mesaj Listesi (Modern 2-Column Grid Layout) */}
      <div className="space-y-6">
        <AnimatePresence mode="popLayout">
          {filteredContacts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredContacts.map((contact, index) => {
                const statusConfig = STATUS_LABELS[contact.status as keyof typeof STATUS_LABELS] || STATUS_LABELS.OPEN;
                const categoryConfig = CATEGORY_LABELS[contact.category as keyof typeof CATEGORY_LABELS] || { label: contact.category, style: "dark:bg-white/5 bg-black/5 text-foreground" };
                const StatusIcon = statusConfig.icon;

                return (
                  <motion.div
                    key={contact.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.4, delay: index * 0.05 }}
                    layout
                    className="h-full"
                  >
                    <Link href={`/iletisim/mesajlarim/${contact.id}`} className="block group h-full">
                      <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl p-6 md:p-7 transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl h-full flex flex-col justify-between min-h-[220px]">
                        
                        {/* Upper Section (Badges) */}
                        <div className="space-y-4">
                          <div className="flex items-center justify-between gap-4">
                            <Badge className={`py-1 px-3 border-none text-xs rounded-full font-medium ${categoryConfig.style}`}>
                              {categoryConfig.label}
                            </Badge>
                            <div className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${statusConfig.color} ${statusConfig.glow}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dot.split(" ")[0]}`} />
                              <span>{statusConfig.label}</span>
                            </div>
                          </div>

                          {/* Middle Section (Title & Meta) */}
                          <div className="space-y-2.5">
                            <h3 className="text-xl md:text-2xl font-bold text-foreground leading-tight line-clamp-2">
                              {contact.title}
                            </h3>
                            <div className="flex items-center gap-3 text-xs dark:text-neutral-400 text-neutral-500">
                              <span className="flex items-center gap-1.5">
                                <Clock size={13} className="opacity-70" />
                                <span>{formatDate(contact.createdAt)}</span>
                              </span>
                              <span>•</span>
                              <span className="font-mono">#{contact.id.slice(-8).toUpperCase()}</span>
                            </div>
                          </div>
                        </div>

                        {/* Lower Section (Divider & Last Reply Info) */}
                        <div className="mt-5 pt-4 border-t border-black/5 dark:border-white/5">
                          {contact.messages.length > 0 ? (
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs shrink-0 border border-blue-500/10">
                                {contact.messages[contact.messages.length - 1].authorName.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex justify-between items-center text-[11px] mb-0.5">
                                  <span className="font-bold text-foreground truncate">
                                    {contact.messages[contact.messages.length - 1].authorName}
                                  </span>
                                  <span className="text-neutral-400 shrink-0 text-[10px]">
                                    {formatDate(contact.messages[contact.messages.length - 1].createdAt).split(",")[0]}
                                  </span>
                                </div>
                                <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-1">
                                  {contact.messages[contact.messages.length - 1].content}
                                </p>
                              </div>
                            </div>
                          ) : (
                            contact.status === "OPEN" ? (
                              <div className="flex items-center gap-2 text-xs text-amber-500 font-medium">
                                <Clock size={14} className="animate-pulse shrink-0" />
                                <span>Yanıt bekleniyor</span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 text-xs text-neutral-400 font-medium">
                                <CheckCircle size={14} className="shrink-0" />
                                <span>Talep çözümlendi</span>
                              </div>
                            )
                          )}
                        </div>

                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          ) : null}
        </AnimatePresence>

        {/* Empty State */}
        {filteredContacts.length === 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
          >
            <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-xl p-16 text-center shadow-xl">
              <div className="w-20 h-20 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center mx-auto mb-6 border border-blue-500/20 animate-bounce">
                <MessageSquare size={36} />
              </div>
              <h3 className="text-2xl font-bold text-foreground mb-3">Mesaj Bulunamadı</h3>
              <p className="dark:text-neutral-400 text-neutral-500 mb-8 max-w-md mx-auto text-base">
                {contacts.length === 0 
                  ? "Henüz hiç iletişim mesajı göndermediniz. Bizimle iletişime geçmek için hemen ilk mesajınızı oluşturabilirsiniz." 
                  : "Arama kriterlerinize veya seçilen filtreye uygun mesaj bulunamadı."}
              </p>
              <Link href={contacts.length === 0 ? "/iletisim" : "#"}>
                <Button 
                  onClick={() => contacts.length > 0 && (setStatusFilter("ALL"), setSearchQuery(""))}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-5 rounded-xl transition duration-300 hover:scale-105 flex items-center gap-2 mx-auto"
                >
                  {contacts.length === 0 ? (
                    <>
                      <Plus size={20} />
                      <span>İlk Mesajınızı Gönderin</span>
                    </>
                  ) : (
                    <span>Filtreleri Temizle</span>
                  )}
                </Button>
              </Link>
            </div>
          </motion.div>
        )}
      </div>

      {/* Redesigned bottom important information block (Modern Info Feature Grid) */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.4 }}
        className="mt-12"
      >
        <div className="relative overflow-hidden">
          
          <div className="flex items-center gap-3 mb-8 relative z-10">
            <h3 className="text-xl font-bold text-foreground">Önemli Bilgilendirme</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
            {/* Info Card 1 (Violet) */}
            <div className="rounded-2xl p-5 space-y-4 bg-violet-100/50 dark:bg-violet-950/20 border-none transition-transform hover:scale-[1.02] duration-300">
              <div className="w-10 h-10 rounded-xl bg-violet-500/20 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                <Clock size={20} />
              </div>
              <div>
                <h4 className="font-bold text-foreground text-sm mb-1">Yanıt Süreleri</h4>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  Talepleriniz sırayla incelenir ve genellikle 24-48 saat içerisinde geri dönüş sağlanır.
                </p>
              </div>
            </div>

            {/* Info Card 2 (Blue) */}
            <div className="rounded-2xl p-5 space-y-4 bg-blue-100/50 dark:bg-blue-950/20 border-none transition-transform hover:scale-[1.02] duration-300">
              <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <Inbox size={20} />
              </div>
              <div>
                <h4 className="font-bold text-foreground text-sm mb-1">Takip Numaraları</h4>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  Her mesaja özel bir kod atanır. Bu numarayı kullanarak biletlerinizin durumunu anlık takip edebilirsiniz.
                </p>
              </div>
            </div>

            {/* Info Card 3 (Orange) */}
            <div className="rounded-2xl p-5 space-y-4 bg-orange-100/50 dark:bg-orange-950/20 border-none transition-transform hover:scale-[1.02] duration-300">
              <div className="w-10 h-10 rounded-xl bg-orange-500/20 text-orange-600 dark:text-orange-400 flex items-center justify-center">
                <AlertCircle size={20} />
              </div>
              <div>
                <h4 className="font-bold text-foreground text-sm mb-1">Kapalı Talepler</h4>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  Sorunu çözümlenmiş ve kapatılmış (CLOSED) durumdaki mesajlara yeni bir yanıt eklenemez.
                </p>
              </div>
            </div>

            {/* Info Card 4 (Neutral) */}
            <div className="rounded-2xl p-5 space-y-4 bg-neutral-100/50 dark:bg-neutral-900/60 border-none transition-transform hover:scale-[1.02] duration-300">
              <div className="w-10 h-10 rounded-xl bg-neutral-500/20 text-neutral-600 dark:text-neutral-400 flex items-center justify-center">
                <MessageSquare size={20} />
              </div>
              <div>
                <h4 className="font-bold text-foreground text-sm mb-1">Acil Durumlar</h4>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  Çok acil teknik sorunlar için doğrudan iletişim e-posta adreslerimizden bizimle bağlantı kurabilirsiniz.
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
