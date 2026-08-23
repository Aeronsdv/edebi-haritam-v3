"use client"

import React, { useState, useRef, useEffect } from "react"
import {
  Sparkles,
  Bot,
  Heading,
  Hash,
  Quote,
  CheckCheck,
  Loader2,
  ChevronDown,
  X,
  Check,
  Plus,
  Wand2
} from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { useToast } from "@/components/ui/use-toast"

interface PostComposeAIAssistantProps {
  content: string
  setContent: (val: string | ((prev: string) => string)) => void
  disabled?: boolean
  compact?: boolean
  position?: "top" | "bottom"
}

type AIAction = "refine" | "suggest_titles" | "suggest_tags" | "add_quote" | "grammar_check"

interface AIModalState {
  action: AIAction
  actionTitle: string
  loading: boolean
  data: any
}

export function PostComposeAIAssistant({
  content,
  setContent,
  disabled = false,
  compact = false,
  position = "bottom",
}: PostComposeAIAssistantProps) {
  const { toast } = useToast()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [modalState, setModalState] = useState<AIModalState | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleSelectOption = async (action: AIAction, actionTitle: string) => {
    setDropdownOpen(false)

    if (!content || !content.trim()) {
      toast({
        title: "Metin Boş",
        description: "Lütfen önce geliştirmek istediğiniz bir şeyler yazın.",
        variant: "destructive",
      })
      return
    }

    setModalState({
      action,
      actionTitle,
      loading: true,
      data: null,
    })

    try {
      const response = await fetch("/api/ai/community-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, text: content }),
      })

      const resData = await response.json()

      if (!response.ok || !resData.success) {
        throw new Error(resData.error || "AI isteği işlenirken bir hata oluştu.")
      }

      setModalState({
        action,
        actionTitle,
        loading: false,
        data: resData.result,
      })
    } catch (err: any) {
      toast({
        title: "AI Hatası",
        description: err.message || "İşlem gerçekleştirilemedi.",
        variant: "destructive",
      })
      setModalState(null)
    }
  }

  // Action handlers to update post content
  const applyRefinedText = (mode: "replace" | "append") => {
    if (!modalState?.data) return
    if (mode === "replace") {
      setContent(modalState.data)
      toast({ title: "Metin Güncellendi", description: "Gönderi metniniz edebi olarak iyileştirildi." })
    } else {
      setContent((prev) => `${(typeof prev === "string" ? prev : "").trim()}\n\n${modalState.data}`)
      toast({ title: "Metin Eklendi", description: "İyileştirilmiş metin gönderinize eklendi." })
    }
    setModalState(null)
  }

  const applyTitle = (title: string) => {
    const formattedTitle = title.startsWith("#") ? title : `# ${title}`
    setContent((prev) => `${formattedTitle}\n\n${(typeof prev === "string" ? prev : "").trim()}`)
    toast({ title: "Başlık Eklendi", description: `"${title}" başlık olarak eklendi.` })
    setModalState(null)
  }

  const applyTag = (tag: string) => {
    const cleanTag = tag.replace(/^#/, "")
    const hashtag = `#${cleanTag}`
    if (content.includes(hashtag)) {
      toast({ title: "Zaten Ekli", description: `${hashtag} etiketi zaten gönderinizde mevcut.` })
      return
    }
    setContent((prev) => `${(typeof prev === "string" ? prev : "").trim()} ${hashtag}`)
    toast({ title: "Etiket Eklendi", description: `${hashtag} gönderinize eklendi.` })
  }

  const applyAllTags = (tags: string[]) => {
    const newHashtags = tags
      .map((t) => `#${t.replace(/^#/, "")}`)
      .filter((ht) => !content.includes(ht))
      .join(" ")

    if (!newHashtags) {
      toast({ title: "Bilgi", description: "Önerilen etiketler zaten gönderinizde var." })
    } else {
      setContent((prev) => `${(typeof prev === "string" ? prev : "").trim()} ${newHashtags}`)
      toast({ title: "Etiketler Eklendi", description: "Tüm etiketler gönderinize eklendi." })
    }
    setModalState(null)
  }

  const applyQuote = (quoteStr: string) => {
    setContent((prev) => `${(typeof prev === "string" ? prev : "").trim()}\n\n${quoteStr}`)
    toast({ title: "Alıntı Eklendi", description: "Edebi alıntı gönderinize iliştirildi." })
    setModalState(null)
  }

  const applyGrammarFix = () => {
    if (!modalState?.data?.correctedText) return
    setContent(modalState.data.correctedText)
    toast({ title: "İmla Düzeltildi", description: "Gramer ve imla düzeltmeleri metninize uygulandı." })
    setModalState(null)
  }

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      {/* Trigger Button */}
      {compact ? (
        <button
          type="button"
          onClick={() => setDropdownOpen((prev) => !prev)}
          disabled={disabled}
          title="AI ile Geliştir"
          aria-label="AI ile Geliştir"
          className={`flex items-center justify-center p-2 rounded-full transition-all border shrink-0 ${
            dropdownOpen
              ? "bg-blue-600 text-white border-blue-500 shadow-md shadow-blue-500/20"
              : "bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-blue-500/10 hover:from-blue-500/20 hover:via-indigo-500/20 hover:to-blue-500/20 text-blue-600 dark:text-blue-300 border-blue-500/20 hover:border-blue-500/40"
          }`}
        >
          <Sparkles size={16} className="text-blue-500 animate-pulse" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setDropdownOpen((prev) => !prev)}
          disabled={disabled}
          className={`flex items-center gap-1 sm:gap-1.5 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full font-semibold text-[11px] sm:text-xs transition-all border shrink-0 ${
            dropdownOpen
              ? "bg-blue-600 text-white border-blue-500 shadow-md shadow-blue-500/20"
              : "bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-blue-500/10 hover:from-blue-500/20 hover:via-indigo-500/20 hover:to-blue-500/20 text-blue-600 dark:text-blue-300 border-blue-500/20 hover:border-blue-500/40"
          }`}
        >
          <Sparkles size={12} className="text-blue-500 animate-pulse shrink-0" />
          <span className="whitespace-nowrap">🤖 AI<span className="hidden sm:inline"> ile Geliştir</span></span>
          <ChevronDown
            size={11}
            className={`transition-transform duration-200 shrink-0 ${dropdownOpen ? "rotate-180" : ""}`}
          />
        </button>
      )}

      {/* Dropdown Menu */}
      <AnimatePresence>
        {dropdownOpen && (
          <motion.div
            initial={{ opacity: 0, y: position === "top" ? -8 : 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: position === "top" ? -8 : 8, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className={`absolute left-0 z-50 w-56 rounded-2xl border border-black/10 dark:border-white/10 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl shadow-xl p-1.5 flex flex-col gap-0.5 ${
              position === "top" ? "bottom-full mb-2" : "top-full mt-2"
            }`}
          >
            <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-400 border-b border-black/5 dark:border-white/5 mb-1 flex items-center justify-between">
              <span>AI Yazı Asistanı</span>
              <Bot size={12} className="text-blue-500" />
            </div>

            <button
              type="button"
              onClick={() => handleSelectOption("refine", "✨ Metni İyileştir")}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium hover:bg-blue-500/10 hover:text-blue-600 dark:hover:text-blue-400 transition-colors text-left text-neutral-700 dark:text-neutral-200"
            >
              <Wand2 size={14} className="text-purple-500" />
              <span>Metni İyileştir</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectOption("suggest_titles", "📝 Başlık Öner")}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium hover:bg-blue-500/10 hover:text-blue-600 dark:hover:text-blue-400 transition-colors text-left text-neutral-700 dark:text-neutral-200"
            >
              <Heading size={14} className="text-blue-500" />
              <span>Başlık Öner</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectOption("suggest_tags", "🏷️ Etiket Öner")}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium hover:bg-indigo-500/10 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors text-left text-neutral-700 dark:text-neutral-200"
            >
              <Hash size={14} className="text-indigo-500" />
              <span>Etiket Öner</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectOption("add_quote", "📖 Alıntı Ekle")}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400 transition-colors text-left text-neutral-700 dark:text-neutral-200"
            >
              <Quote size={14} className="text-amber-500" />
              <span>Alıntı Ekle (İlgili Eserden)</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectOption("grammar_check", "🔍 Yazım Kontrolü")}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium hover:bg-emerald-500/10 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors text-left text-neutral-700 dark:text-neutral-200"
            >
              <CheckCheck size={14} className="text-emerald-500" />
              <span>Yazım Kontrolü</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI Preview Modal */}
      <AnimatePresence>
        {modalState && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-lg rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-neutral-900 shadow-2xl p-6 flex flex-col gap-4 max-h-[85vh] overflow-y-auto"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-black/5 dark:border-white/5 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                    <Sparkles size={18} />
                  </div>
                  <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                    {modalState.actionTitle}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setModalState(null)}
                  className="p-1 rounded-full text-neutral-400 hover:text-neutral-700 dark:hover:text-white transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Loading State */}
              {modalState.loading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-3">
                  <Loader2 size={32} className="animate-spin text-blue-600 dark:text-blue-400" />
                  <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                    Yapay zeka önerinizi hazırlıyor...
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {/* Action: Refine */}
                  {modalState.action === "refine" && (
                    <div className="flex flex-col gap-3">
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                        İşte metninizin daha edebi ve akıcı hali:
                      </p>
                      <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-white/5 border border-black/5 dark:border-white/5 text-sm leading-relaxed text-neutral-800 dark:text-neutral-200 whitespace-pre-wrap">
                        {modalState.data}
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setModalState(null)}
                          className="px-4 py-2 rounded-xl text-xs font-semibold text-neutral-500 hover:bg-black/5 dark:hover:bg-white/5"
                        >
                          Vazgeç
                        </button>
                        <button
                          type="button"
                          onClick={() => applyRefinedText("append")}
                          className="px-4 py-2 rounded-xl text-xs font-semibold text-purple-600 dark:text-purple-300 bg-purple-500/10 hover:bg-purple-500/20 transition-all"
                        >
                          Altına Ekle
                        </button>
                        <button
                          type="button"
                          onClick={() => applyRefinedText("replace")}
                          className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 transition-all shadow-md shadow-purple-600/20"
                        >
                          Metni Değiştir
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Action: Suggest Titles */}
                  {modalState.action === "suggest_titles" && (
                    <div className="flex flex-col gap-3">
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                        İçeriğinize uygun önerilen başlıklar (eklemek için birine tıklayın):
                      </p>
                      <div className="flex flex-col gap-2">
                        {Array.isArray(modalState.data) &&
                          modalState.data.map((title: string, idx: number) => (
                            <button
                              type="button"
                              key={idx}
                              onClick={() => applyTitle(title)}
                              className="w-full text-left p-3 rounded-2xl bg-neutral-50 dark:bg-white/5 hover:bg-blue-50 dark:hover:bg-blue-950/30 border border-black/5 dark:border-white/5 hover:border-blue-500/30 text-xs font-semibold text-neutral-800 dark:text-neutral-200 transition-all flex items-center justify-between group"
                            >
                              <span>{title}</span>
                              <Plus size={14} className="text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </button>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Action: Suggest Tags */}
                  {modalState.action === "suggest_tags" && (
                    <div className="flex flex-col gap-4">
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                        İçerikten çıkarılan etiketler (tek tek veya toplu ekleyebilirsiniz):
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {Array.isArray(modalState.data) &&
                          modalState.data.map((tag: string, idx: number) => (
                            <button
                              type="button"
                              key={idx}
                              onClick={() => applyTag(tag)}
                              className="px-3 py-1.5 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20 border border-indigo-500/20 transition-all flex items-center gap-1 group"
                            >
                              <span>#{tag.replace(/^#/, "")}</span>
                              <Plus size={12} />
                            </button>
                          ))}
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-black/5 dark:border-white/5">
                        <button
                          type="button"
                          onClick={() => setModalState(null)}
                          className="px-4 py-2 rounded-xl text-xs font-semibold text-neutral-500 hover:bg-black/5 dark:hover:bg-white/5"
                        >
                          Kapat
                        </button>
                        <button
                          type="button"
                          onClick={() => applyAllTags(modalState.data)}
                          className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-md shadow-indigo-600/20"
                        >
                          Tümünü Ekle
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Action: Add Quote */}
                  {modalState.action === "add_quote" && (
                    <div className="flex flex-col gap-3">
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                        Gönderinizin temasına uygun edebi alıntı:
                      </p>
                      <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 text-xs font-medium italic text-neutral-800 dark:text-neutral-200 leading-relaxed whitespace-pre-wrap">
                        {modalState.data}
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setModalState(null)}
                          className="px-4 py-2 rounded-xl text-xs font-semibold text-neutral-500 hover:bg-black/5 dark:hover:bg-white/5"
                        >
                          Vazgeç
                        </button>
                        <button
                          type="button"
                          onClick={() => applyQuote(modalState.data)}
                          className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 transition-all shadow-md shadow-amber-600/20"
                        >
                          Alıntıyı Ekle
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Action: Grammar Check */}
                  {modalState.action === "grammar_check" && (
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-col gap-2">
                        <p className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                          Düzeltilmiş Metin:
                        </p>
                        <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 text-xs text-neutral-800 dark:text-neutral-200 leading-relaxed whitespace-pre-wrap">
                          {modalState.data?.correctedText}
                        </div>
                      </div>

                      {Array.isArray(modalState.data?.changes) &&
                        modalState.data.changes.length > 0 && (
                          <div className="flex flex-col gap-1 mt-1">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                              Yapılan Düzeltmeler:
                            </p>
                            <ul className="list-disc list-inside text-xs text-neutral-600 dark:text-neutral-400 flex flex-col gap-1">
                              {modalState.data.changes.map((change: string, idx: number) => (
                                <li key={idx}>{change}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-black/5 dark:border-white/5">
                        <button
                          type="button"
                          onClick={() => setModalState(null)}
                          className="px-4 py-2 rounded-xl text-xs font-semibold text-neutral-500 hover:bg-black/5 dark:hover:bg-white/5"
                        >
                          Vazgeç
                        </button>
                        <button
                          type="button"
                          onClick={applyGrammarFix}
                          className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all shadow-md shadow-emerald-600/20 flex items-center gap-1"
                        >
                          <Check size={14} />
                          Düzeltmeyi Uygula
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
