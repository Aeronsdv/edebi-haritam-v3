"use client"

import * as React from "react"
import { useSession, signIn } from "next-auth/react"
import { 
  ArrowLeft, Heart, MessageCircle, SendHorizontal, Check, BookOpen, 
  Trash2, Loader2, AlertCircle, Eye, ChevronUp, Clock, ChevronDown, Sparkles,
  Repeat2, Bookmark, Share2, X
} from "lucide-react"
import Link from "next/link"
import { useSearchParams, useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import StickyBox from "react-sticky-box"
import { CommunityLeftSidebar } from "@/components/community/CommunityLeftSidebar"
import { useToast } from "@/components/ui/use-toast"
import { formatRelativeTime } from "@/lib/utils"

interface PostAuthor {
  id: string
  name: string
  username: string
  image: string | null
}

interface PostPollOption {
  id: string
  label: string
  percentage: number
  voteCount: number
}

interface PostPoll {
  id: string
  question: string
  options: PostPollOption[]
  totalVotes: number
  userVoteOptionId: string | null
}

interface Post {
  id: string
  content: string
  category: string
  createdAt: string
  author: PostAuthor
  attachedWork?: { id: string; title: string; category: string; description: string | null } | null
  attachedEntry?: { id: string; title: string; season?: number | null; episode?: number | null; pageNumber?: number | null } | null
  club?: { id: string; name: string; logo: string | null } | null
  likesCount: number
  isLiked: boolean
  commentsCount: number
  tags: string[]
  poll: PostPoll | null
  image?: string | null
  isBookmarked: boolean
  isReposted: boolean
  repostsCount: number
  repostOf?: Post | null
}

interface Comment {
  id: string
  content: string
  createdAt: string
  author: PostAuthor
}

// Sağ Sidebar bileşeni (Trend etiketler)
const RightSidebarContent = ({ trendingTags }: { trendingTags: any[] }) => {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-6 rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
        <div className="flex flex-col">
          <h1 className="text-2xl font-bold">Trendler</h1>
          <p className="text-sm dark:text-neutral-400 text-neutral-500">En çok konuşulan başlıklar.</p>
        </div>

        <div>
          <ul className="flex flex-col gap-2">
            {trendingTags.length > 0 ? (
              trendingTags.map((tag) => (
                <li key={tag.id} className="dark:bg-blue-500/15 bg-blue-100 dark:hover:bg-blue-500/25 hover:bg-blue-200 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                  <div className="flex items-center justify-between gap-4 w-full">
                    <div className="flex flex-col">
                      <h3 className="text-base font-medium">#{tag.name}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex items-center gap-1">
                          <Eye size={12} className="dark:text-neutral-400 text-neutral-500" />
                          <span className="text-xs dark:text-neutral-400 text-neutral-500">{tag.useCount} paylaşım</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <ChevronUp size={20} className="dark:text-green-400 text-green-700" />
                      <span className="text-xs dark:text-neutral-400 text-neutral-500">popüler</span>
                    </div>
                  </div>
                </li>
              ))
            ) : (
              <p className="text-sm text-neutral-500 dark:text-neutral-400 text-center py-2">Henüz popüler etiket bulunmuyor.</p>
            )}
          </ul>
        </div>
      </div>
    </div>
  )
}

const renderPostContent = (text: string) => {
  if (!text) return null
  const parts = text.split(/(#[a-zA-Z0-9ığüşöçİĞÜŞÖÇ_]+)/g)
  return parts.map((part, i) => {
    if (part.startsWith("#")) {
      return (
        <span key={i} className="text-blue-500 font-bold hover:underline cursor-pointer">
          {part}
        </span>
      )
    }
    return part
  })
}

const AnimatedCounter = ({ count, label }: { count: number; label?: string }) => {
  return (
    <span className="inline-flex items-center gap-1 select-none">
      <span className="inline-flex items-center overflow-hidden h-6 relative w-8 justify-center">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={count}
            initial={{ y: 15, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -15, opacity: 0 }}
            transition={{ type: "spring", stiffness: 350, damping: 20 }}
            className="font-bold font-sans text-base text-neutral-900 dark:text-white"
          >
            {count}
          </motion.span>
        </AnimatePresence>
      </span>
      {label && <span className="font-bold text-base text-neutral-500">{label}</span>}
    </span>
  )
}

const formatFullDateTime = (dateInput: Date | string | number | null | undefined): string => {
  if (!dateInput) return ""
  const date = new Date(dateInput)
  
  let hours = date.getHours()
  const minutes = date.getMinutes().toString().padStart(2, "0")
  const ampm = hours >= 12 ? "PM" : "AM"
  hours = hours % 12
  hours = hours ? hours : 12
  
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
  const monthName = months[date.getMonth()]
  const day = date.getDate()
  const year = date.getFullYear()
  
  return `${hours}:${minutes} ${ampm} · ${monthName} ${day}, ${year}`
}

const getViewsCount = (postId: string, likes: number, comments: number): string => {
  let hash = 0
  for (let i = 0; i < postId.length; i++) {
    hash = postId.charCodeAt(i) + ((hash << 5) - hash)
  }
  const baseViews = Math.abs(hash % 900) + 120
  const finalViews = baseViews + (likes * 25) + (comments * 12)
  
  if (finalViews >= 1000000) {
    return (finalViews / 1000000).toFixed(1) + "M"
  }
  if (finalViews >= 1000) {
    return (finalViews / 1000).toFixed(1) + "K"
  }
  return finalViews.toString()
}

export default function PostDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = React.use(params)
  const searchParams = useSearchParams()
  const focusComment = searchParams.get("focusComment") === "true"
  const router = useRouter()
  const { data: session, status } = useSession()
  const { toast } = useToast()
  
  const commentInputRef = React.useRef<HTMLInputElement>(null)

  const [post, setPost] = React.useState<Post | null>(null)
  const [loadingPost, setLoadingPost] = React.useState<boolean>(true)
  const [comments, setComments] = React.useState<Comment[]>([])
  const [loadingComments, setLoadingComments] = React.useState<boolean>(true)
  const [commentText, setCommentText] = React.useState<string>("")
  const [trendingTags, setTrendingTags] = React.useState<any[]>([])
  const [mobileRightSidebarOpen, setMobileRightSidebarOpen] = React.useState(false)

  const [activeMediaPostId, setActiveMediaPostId] = React.useState<string | null>(null)
  const [mediaCommentText, setMediaCommentText] = React.useState("")
  const [isMobile, setIsMobile] = React.useState(false)

  React.useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768)
    handleResize()
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  const handlePublishMediaComment = async (postId: string) => {
    if (mediaCommentText.trim() === "") return
    try {
      const res = await fetch(`/api/community/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: mediaCommentText }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setComments(prev => [...prev, data.comment])
        setPost(prev => prev ? { ...prev, commentsCount: prev.commentsCount + 1 } : null)
        setMediaCommentText("")
        toast({ title: "Yorum Gönderildi", description: "Yorumunuz başarıyla eklendi." })
      } else {
        toast({ title: "Hata", description: data.error || "Yorum eklenemedi.", variant: "destructive" })
      }
    } catch (err) {
      console.error(err)
    }
  }

  const fetchPostDetail = React.useCallback(async () => {
    setLoadingPost(true)
    try {
      const res = await fetch(`/api/community/posts?_t=${Date.now()}`, { cache: "no-store" })
      const data = await res.json()
      if (res.ok && data.posts) {
        const found = data.posts.find((p: Post) => p.id === id)
        if (found) {
          setPost(found)
        } else {
          toast({ title: "Hata", description: "Gönderi bulunamadı.", variant: "destructive" })
        }
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingPost(false)
    }
  }, [id, toast])

  const fetchComments = React.useCallback(async () => {
    setLoadingComments(true)
    try {
      const res = await fetch(`/api/community/posts/${id}/comments?_t=${Date.now()}`, { cache: "no-store" })
      const data = await res.json()
      if (res.ok && data.comments) {
        setComments(data.comments)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingComments(false)
    }
  }, [id])

  const fetchTrendingTags = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/community/tags?_t=${Date.now()}`, { cache: "no-store" })
      const data = await res.json()
      if (res.ok && data.tags) {
        setTrendingTags(data.tags.slice(0, 4))
      }
    } catch (err) {
      console.error(err)
    }
  }, [])

  React.useEffect(() => {
    if (status === "authenticated") {
      fetchPostDetail()
      fetchComments()
      fetchTrendingTags()

      // Poll post details and comments every 5 seconds for real-time counts
      const interval = setInterval(() => {
        fetch(`/api/community/posts?_t=${Date.now()}`, { cache: "no-store" })
          .then(res => res.json())
          .then(data => {
            if (data.posts) {
              const found = data.posts.find((p: Post) => p.id === id)
              if (found) {
                setPost(prev => prev ? {
                  ...prev,
                  likesCount: found.likesCount,
                  commentsCount: found.commentsCount,
                  poll: found.poll
                } : found)
              }
            }
          })
          .catch(err => console.error("Polling detail failed:", err))

        fetch(`/api/community/posts/${id}/comments?_t=${Date.now()}`, { cache: "no-store" })
          .then(res => res.json())
          .then(data => {
            if (data.comments) {
              setComments(data.comments)
            }
          })
          .catch(err => console.error("Polling comments failed:", err))
      }, 5000)

      return () => clearInterval(interval)
    }
  }, [status, id, fetchPostDetail, fetchComments, fetchTrendingTags])

  // Focus comment input parameter trigger
  React.useEffect(() => {
    if (!loadingPost && focusComment && commentInputRef.current) {
      commentInputRef.current.focus()
    }
  }, [loadingPost, focusComment])

  const handleLikePost = async () => {
    if (!post) return
    const targetId = post.repostOf ? post.repostOf.id : post.id
    try {
      const res = await fetch(`/api/community/posts/${targetId}/like`, { method: "POST" })
      const data = await res.json()
      if (res.ok && data.success) {
        setPost(prev => {
          if (!prev) return null
          if (prev.repostOf && prev.repostOf.id === targetId) {
            return {
              ...prev,
              repostOf: {
                ...prev.repostOf,
                isLiked: data.liked,
                likesCount: data.liked ? prev.repostOf.likesCount + 1 : prev.repostOf.likesCount - 1
              }
            }
          }
          return {
            ...prev,
            isLiked: data.liked,
            likesCount: data.liked ? prev.likesCount + 1 : prev.likesCount - 1
          }
        })
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleRepostPost = async () => {
    if (!post) return
    const targetId = post.repostOf ? post.repostOf.id : post.id
    try {
      const res = await fetch(`/api/community/posts/${targetId}/repost`, { method: "POST" })
      const data = await res.json()
      if (res.ok && data.success) {
        toast({ title: "Başarılı", description: data.message })
        fetchPostDetail()
      } else {
        toast({ title: "Hata", description: data.error || "İşlem başarısız oldu.", variant: "destructive" })
      }
    } catch (err) {
      console.error(err)
      toast({ title: "Hata", description: "Bağlantı hatası.", variant: "destructive" })
    }
  }

  const handleBookmarkPost = async () => {
    if (!post) return
    const targetId = post.repostOf ? post.repostOf.id : post.id
    try {
      const res = await fetch(`/api/community/posts/${targetId}/bookmark`, { method: "POST" })
      const data = await res.json()
      if (res.ok && data.success) {
        toast({ title: "Başarılı", description: data.message })
        setPost(prev => {
          if (!prev) return null;
          if (prev.repostOf && prev.repostOf.id === targetId) {
            return {
              ...prev,
              repostOf: {
                ...prev.repostOf,
                isBookmarked: data.isBookmarked
              }
            }
          }
          return {
            ...prev,
            isBookmarked: data.isBookmarked
          }
        })
      } else {
        toast({ title: "Hata", description: data.error || "İşlem başarısız oldu.", variant: "destructive" })
      }
    } catch (err) {
      console.error(err)
      toast({ title: "Hata", description: "Bağlantı hatası.", variant: "destructive" })
    }
  }

  const handleSharePost = async () => {
    if (!post) return
    const targetPost = post.repostOf || post
    const shareUrl = `${window.location.origin}/topluluk/${targetPost.id}`
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${targetPost.author.name} Gönderisi`,
          text: targetPost.content,
          url: shareUrl,
        })
      } catch (err) {
        console.error(err)
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl)
        toast({ title: "Başarılı", description: "Bağlantı panoya kopyalandı." })
      } catch (err) {
        toast({ title: "Hata", description: "Bağlantı kopyalanamadı.", variant: "destructive" })
      }
    }
  }

  const handleVotePoll = async (optionId: string) => {
    if (!post) return
    try {
      const res = await fetch(`/api/community/posts/${post.id}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optionId }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setPost(prev => prev ? { ...prev, poll: data.poll } : null)
        toast({ title: "Oy Kullanıldı", description: "Oyunuz başarıyla kaydedildi." })
      } else {
        toast({ title: "Hata", description: data.error || "Oy kullanılamadı.", variant: "destructive" })
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handlePublishComment = async () => {
    if (!post || commentText.trim() === "") return
    try {
      const res = await fetch(`/api/community/posts/${post.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: commentText }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setComments(prev => [...prev, data.comment])
        setPost(prev => prev ? { ...prev, commentsCount: prev.commentsCount + 1 } : null)
        setCommentText("")
        toast({ title: "Yorum Gönderildi", description: "Yorumunuz başarıyla eklendi." })
      } else {
        toast({ title: "Hata", description: data.error || "Yorum eklenemedi.", variant: "destructive" })
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleDeletePost = async () => {
    if (!post) return
    if (!confirm("Bu gönderiyi silmek istediğinizden emin misiniz?")) return
    try {
      const res = await fetch(`/api/community/posts/${post.id}`, { method: "DELETE" })
      const data = await res.json()
      if (res.ok && data.success) {
        toast({ title: "Silindi", description: "Gönderi kaldırıldı." })
        router.push("/topluluk")
      } else {
        toast({ title: "Hata", description: data.error || "Gönderi silinemedi.", variant: "destructive" })
      }
    } catch (err) {
      console.error(err)
    }
  }

  if (status === "loading" || (loadingPost && status === "authenticated")) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-blue-500" />
      </div>
    )
  }

  if (status === "unauthenticated") {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
        <AlertCircle className="h-16 w-16 text-yellow-500 mb-4" />
        <h1 className="text-3xl font-bold mb-2">Topluluğa Katılmak İçin Giriş Yap</h1>
        <p className="text-neutral-500 max-w-md mb-6">
          Edebi Haritam topluluğunun paylaşımlarını görmek, fikirlerini yazmak ve tartışmalara katılmak için giriş yapmalısın.
        </p>
        <button 
          onClick={() => signIn("google")} 
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-2xl transition-all shadow-lg shadow-blue-500/25"
        >
          Giriş Yap
        </button>
      </div>
    )
  }

  return (
    <>
      <div className="pb-24">
        <section id="hero" className="flex mx-auto items-start justify-between max-w-[98.6rem] min-h-[40vh] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5">
          <div className="flex flex-col lg:flex-row relative gap-6 w-full">
            {/* Sol Taraf */}
            <div className="hidden lg:block lg:w-80 lg:shrink-0">
              <StickyBox offsetTop={24} offsetBottom={24} className="flex flex-col gap-6">
                <CommunityLeftSidebar />
              </StickyBox>
            </div>

            {/* Mobil Sağ Sidebar Dropdown */}
            <div className="lg:hidden w-full">
              <button
                type="button"
                onClick={() => setMobileRightSidebarOpen(!mobileRightSidebarOpen)}
                className="flex w-full items-center justify-between rounded-2xl border-2 border-black/5 bg-black/5 px-4 py-3 text-sm font-bold dark:border-white/5 dark:bg-white/5"
              >
                <span className="flex items-center gap-2">
                  <Sparkles size={18} className="text-blue-500" />
                  Topluluk Menüsü
                </span>
                <ChevronDown size={16} className={`transition-transform duration-200 ${mobileRightSidebarOpen ? "rotate-180" : ""}`} />
              </button>
              {mobileRightSidebarOpen && (
                <div className="mt-3 flex flex-col gap-4">
                  <CommunityLeftSidebar />
                </div>
              )}
            </div>

            {/* Orta Kısım - Gönderi Detayı */}
            <div className="w-full lg:flex-1 lg:min-w-0 flex flex-col gap-6 mt-20 lg:mt-0">
              <Link
                href="/topluluk"
                className="inline-flex items-center gap-2 dark:text-white hover:scale-105 transition-all text-sm font-semibold self-start"
              >
                <ArrowLeft size={16} />
                <span>Gönderi</span>
              </Link>

              {post ? (() => {
                const targetPost = post.repostOf || post;
                return (
                  <div className="flex flex-col gap-6">
                    {/* Gönderi Kartı (Büyük Detay Modu) */}
                    <article className="rounded-3xl border-2 border-black/5 dark:border-white/5 dark:bg-white/5 bg-black/5 p-6 md:p-8 flex flex-col gap-6 backdrop-blur-lg shadow-lg shadow-black/5">
                      {post.repostOf && (
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-500 -mb-2">
                          <Repeat2 size={13} className="text-emerald-500 animate-pulse" />
                          <span>{post.author.name} Yeniden Paylaştı</span>
                        </div>
                      )}
                      <header className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-2xl overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold text-xl shrink-0">
                            {targetPost.author.image ? (
                              <img src={targetPost.author.image} alt={targetPost.author.name} className="w-full h-full object-cover" />
                            ) : (
                              targetPost.author.name.substring(0, 2).toUpperCase()
                            )}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-base font-semibold text-neutral-900 dark:text-white leading-tight">
                              {targetPost.author.name}
                            </span>
                            <span className="text-xs text-neutral-500">
                              @{targetPost.author.username}
                            </span>
                            <div className="flex items-center gap-2 mt-1.5">
                              {targetPost.category === "DUYURU" && (
                                <span className="bg-rose-500/10 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded-lg text-[10px] font-bold">
                                  Resmi Duyuru
                                </span>
                              )}
                              {targetPost.category === "PROJE" && (
                                <span className="bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-lg text-[10px] font-bold">
                                  Proje {targetPost.club ? `· ${targetPost.club.name}` : ""}
                                </span>
                              )}
                              {targetPost.category === "KESFET" && (
                                <span className="bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-lg text-[10px] font-bold">
                                  Keşfet
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {(post.author.id === session?.user?.id || session?.user?.isAdmin) && (
                          <button
                            type="button"
                            onClick={handleDeletePost}
                            className="text-neutral-400 hover:text-red-500 p-2 hover:bg-red-500/10 rounded-2xl transition-all"
                          >
                            <Trash2 size={18} />
                          </button>
                        )}
                      </header>

                      <div className="text-base leading-relaxed text-neutral-900 dark:text-neutral-100 whitespace-pre-wrap font-sans">
                        {renderPostContent(targetPost.content)}
                      </div>

                      {/* Ekli Kütüphane Eseri */}
                      {(targetPost.attachedWork || targetPost.attachedEntry) && (
                        <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 p-5 flex flex-col gap-2">
                          <div className="flex items-center gap-2 text-xs text-blue-500 font-bold uppercase tracking-wider">
                            <BookOpen size={14} />
                            <span>Kütüphane Tavsiyesi</span>
                          </div>
                          <div>
                            <h4 className="text-base font-bold text-neutral-800 dark:text-white">
                              {targetPost.attachedEntry ? targetPost.attachedEntry.title : targetPost.attachedWork?.title}
                            </h4>
                            {targetPost.attachedEntry ? (
                              <p className="text-xs text-neutral-500 mt-0.5">
                                Bölüm {targetPost.attachedEntry.episode || 1} (Sezon {targetPost.attachedEntry.season || 1})
                              </p>
                            ) : (
                              <p className="text-xs text-neutral-500 mt-0.5 capitalize">
                                Kategori: {targetPost.attachedWork?.category}
                              </p>
                            )}
                            {targetPost.attachedWork?.description && (
                              <p className="text-sm text-neutral-600 dark:text-neutral-300 mt-3">
                                {targetPost.attachedWork.description}
                              </p>
                            )}
                          </div>
                          <Link
                            href={
                              targetPost.attachedEntry
                                ? `/topluluk/kutuphane?workId=${targetPost.attachedWork?.id || ""}&entryId=${targetPost.attachedEntry.id}`
                                : targetPost.attachedWork
                                ? `/topluluk/kutuphane?workId=${targetPost.attachedWork.id}`
                                : "/topluluk/kutuphane"
                            }
                            className="self-start text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mt-2 flex items-center gap-1"
                          >
                            Kütüphanede Oku →
                          </Link>
                        </div>
                      )}

                      {/* Anket */}
                      {targetPost.poll && (
                        <div className="rounded-2xl border border-black/10 dark:border-white/10 p-5 flex flex-col gap-4 bg-neutral-100/50 dark:bg-neutral-900/50">
                          <div className="flex items-center justify-between">
                            <p className="font-bold text-sm text-neutral-800 dark:text-white"> {targetPost.poll.question} </p>
                            <span className="text-[10px] font-extrabold uppercase tracking-widest text-blue-500 bg-blue-500/10 px-2 py-0.5 rounded-lg border border-blue-500/20">Anket</span>
                          </div>

                          <div className="flex flex-col gap-3">
                            {targetPost.poll.options.map((option) => {
                              const isVoted = targetPost.poll?.userVoteOptionId === option.id
                              const hasVotedAny = !!targetPost.poll?.userVoteOptionId

                              return (
                                <button
                                  type="button"
                                  key={option.id}
                                  disabled={hasVotedAny}
                                  onClick={() => handleVotePoll(option.id)}
                                  className="w-full relative overflow-hidden rounded-xl border border-black/5 dark:border-white/5 py-4 px-4 transition-all text-left group disabled:cursor-default"
                                >
                                  <div
                                    className={`absolute inset-y-0 left-0 transition-all duration-700 ease-out z-0 ${
                                      isVoted 
                                        ? "bg-blue-500/20 dark:bg-blue-500/35 border-r border-blue-500/20" 
                                        : "bg-neutral-500/10 dark:bg-white/10"
                                    }`}
                                    style={{ width: `${hasVotedAny ? option.percentage : 0}%` }}
                                  />

                                  <div className="relative z-10 flex items-center justify-between text-sm font-semibold text-neutral-800 dark:text-white">
                                    <span className="flex items-center gap-2">
                                      {option.label}
                                      {isVoted && <Check size={14} className="text-blue-500 font-bold shrink-0" />}
                                    </span>
                                    {hasVotedAny && (
                                      <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400">
                                        %{option.percentage}
                                      </span>
                                    )}
                                  </div>
                                </button>
                              )
                            })}
                          </div>
                          <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                            {targetPost.poll.totalVotes} oy kullanıldı
                          </span>
                        </div>
                      )}
                      
                      {targetPost.image && (
                        <div 
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveMediaPostId(post.id);
                          }}
                          className="rounded-3xl overflow-hidden border border-black/10 dark:border-white/10 max-h-[380px] max-w-[500px] flex items-center justify-center bg-black/5 dark:bg-white/5 relative group/img self-start cursor-zoom-in"
                        >
                          <img
                            src={targetPost.image}
                            alt="Gönderi görseli"
                            className="w-full h-full object-cover transition-transform duration-300 group-hover/img:scale-[1.01]"
                          />
                        </div>
                      )}

                      <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5 flex-wrap font-sans">
                        <span>{formatFullDateTime(post.createdAt)}</span>
                        <span className="text-neutral-300 dark:text-neutral-700 font-bold">·</span>
                        <span className="font-bold text-neutral-800 dark:text-neutral-200">
                          {getViewsCount(post.id, post.likesCount, comments.length)}
                        </span>
                        <span>Görüntülenme</span>
                      </div>

                      {/* Etkileşim Butonları */}
                      <div className="flex items-center justify-between w-full text-sm border-t border-black/5 dark:border-white/5 pt-4">
                        <div className="flex items-center gap-8">
                          {/* Like */}
                          <button
                            type="button"
                            onClick={handleLikePost}
                            className={`flex items-center gap-1.5 transition-colors ${targetPost.isLiked ? "text-red-500 hover:text-red-600" : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"}`}
                          >
                            <motion.div
                              whileTap={{ scale: 1.4 }}
                              transition={{ type: "spring", stiffness: 450, damping: 12 }}
                            >
                              <Heart className={`w-5 h-5 ${targetPost.isLiked ? "fill-red-500 text-red-500" : ""}`} />
                            </motion.div>
                            <AnimatedCounter count={targetPost.likesCount} />  
                          </button>

                          {/* Comment */}
                          <div className="flex items-center gap-1.5 text-neutral-500">
                            <motion.div
                              whileHover={{ scale: 1.15 }}
                              whileTap={{ scale: 0.9 }}
                            >
                              <MessageCircle className="w-5 h-5" />
                            </motion.div>
                            <AnimatedCounter count={targetPost.commentsCount} />
                          </div>

                          {/* Repost */}
                          <button
                            type="button"
                            onClick={handleRepostPost}
                            className={`flex items-center gap-1.5 transition-colors ${targetPost.isReposted ? "text-emerald-500 hover:text-emerald-600" : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"}`}
                          >
                            <motion.div
                              whileTap={{ rotate: 180, scale: 1.2 }}
                              transition={{ type: "spring", stiffness: 300, damping: 15 }}
                            >
                              <Repeat2 className={`w-5 h-5 ${targetPost.isReposted ? "text-emerald-500" : ""}`} />
                            </motion.div>
                            <AnimatedCounter count={targetPost.repostsCount || 0} />
                          </button>
                        </div>

                        <div className="flex items-center gap-5">
                          {/* Bookmark */}
                          <button
                            type="button"
                            onClick={handleBookmarkPost}
                            className={`flex items-center gap-1.5 transition-colors ${targetPost.isBookmarked ? "text-amber-500 hover:text-amber-600" : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"}`}
                          >
                            <motion.div
                              whileTap={{ scale: 1.3 }}
                              transition={{ type: "spring", stiffness: 450, damping: 12 }}
                            >
                              <Bookmark className={`w-5 h-5 ${targetPost.isBookmarked ? "fill-amber-500 text-amber-500" : ""}`} />
                            </motion.div>
                          </button>

                          {/* Share */}
                          <button
                            type="button"
                            onClick={handleSharePost}
                            className="flex items-center gap-1.5 transition-colors text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                          >
                            <motion.div
                              whileTap={{ scale: 0.9 }}
                            >
                              <Share2 className="w-5 h-5" />
                            </motion.div>
                          </button>
                        </div>
                      </div>
                    </article>

                    {/* Twitter Tarzı Yorum Yazma Formu (Kart Dışı, Şeffaf) */}
                    <div className="flex gap-4 items-start pt-2 px-2">
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-blue-600 flex items-center justify-center text-white text-sm font-bold shrink-0 select-none">
                        {session?.user?.image ? (
                          <img src={session.user.image} alt={session.user.name || "Profil"} className="w-full h-full object-cover" />
                        ) : (
                          session?.user?.name ? session.user.name.substring(0, 2).toUpperCase() : "ME"
                        )}
                      </div>
                      <div className="flex-1 flex flex-col gap-3">
                        <input
                          ref={commentInputRef}
                          type="text"
                          placeholder="Yanıtını paylaş..."
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") handlePublishComment() }}
                          className="w-full text-sm rounded-2xl px-4 py-3 bg-neutral-100 dark:bg-neutral-800/50 outline-none border border-transparent focus:border-blue-500/20 text-neutral-800 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={handlePublishComment}
                          className="self-end bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-all hover:scale-105 active:scale-95 cursor-pointer"
                        >
                          <span>Yanıtla</span>
                          <SendHorizontal size={12} />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-4">
                      <h3 className="text-lg font-bold text-neutral-800 dark:text-white px-2">Yanıtlar</h3>

                    {loadingComments ? (
                      <div className="flex justify-center py-8">
                        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                      </div>
                    ) : comments.length > 0 ? (
                      <div className="rounded-3xl border-2 border-black/5 dark:border-white/5 dark:bg-white/5 bg-black/5 backdrop-blur-lg shadow-lg shadow-black/5 overflow-hidden flex flex-col">
                        {comments.map((comment, index) => (
                          <React.Fragment key={comment.id}>
                            {index > 0 && <hr className="border-black/5 dark:border-white/5 mx-6" />}
                            <div className="p-6 flex gap-4 items-start transition-colors relative">
                              <div className="w-10 h-10 rounded-full overflow-hidden bg-blue-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                                {comment.author.image ? (
                                  <img src={comment.author.image} alt={comment.author.name} className="w-full h-full object-cover" />
                                ) : (
                                  comment.author.name.substring(0, 2).toUpperCase()
                                )}
                              </div>
                              <div className="flex flex-col gap-1 w-full">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-bold text-neutral-800 dark:text-white">{comment.author.name}</span>
                                    <span className="text-xs text-neutral-500">@{comment.author.username}</span>
                                  </div>
                                  <span className="text-xs text-neutral-400">
                                    {formatRelativeTime(comment.createdAt)}
                                  </span>
                                </div>
                                <p className="text-sm text-neutral-700 dark:text-neutral-300 mt-1 font-sans">{comment.content}</p>
                              </div>
                            </div>
                          </React.Fragment>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-10 dark:bg-white/5 bg-black/5 rounded-3xl p-6 border border-dashed border-black/10 dark:border-white/10 text-neutral-500 text-sm">
                        Henüz yanıt verilmemiş. İlk yanıtı sen gönder!
                      </div>
                    )}
                  </div>
                </div>
              )
            })() : (
                <div className="text-center py-20 dark:bg-white/5 bg-black/5 rounded-3xl p-6">
                  <AlertCircle className="w-12 h-12 text-neutral-400 mx-auto mb-3" />
                  <h3 className="font-bold text-lg">Gönderi Bulunamadı</h3>
                  <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
                    Aradığınız gönderi silinmiş veya mevcut değil.
                  </p>
                </div>
              )}
            </div>

            {/* Sağ Taraf */}
            <div className="hidden lg:block lg:w-80 lg:shrink-0">
              <StickyBox offsetTop={24} offsetBottom={24} className="flex flex-col gap-6">
                <RightSidebarContent trendingTags={trendingTags} />
              </StickyBox>
            </div>
          </div>
        </section>
      </div>

      {/* TWITTER TARZI RESİM GÖSTERİCİ MODAL (Media View Theater) */}
      <AnimatePresence>
        {activeMediaPostId && (() => {
          if (!post) return null;
          const targetPost = post.repostOf || post;
          
          return (
            <div className="fixed inset-0 z-50 bg-black/95 flex flex-col md:flex-row overflow-hidden select-none animate-fade-in">
              {/* Sol taraf: Görsel */}
              <div 
                className="relative flex items-center justify-center p-4 bg-black select-none group"
                style={{
                  width: isMobile ? '100%' : 'auto',
                  height: isMobile ? '60vh' : '100%',
                  flex: isMobile ? 'none' : '1 1 0%',
                  minWidth: 0
                }}
              >
                <button 
                  onClick={() => setActiveMediaPostId(null)}
                  className="absolute top-4 left-4 z-50 text-white/80 hover:text-white bg-black/40 hover:bg-black/75 p-3 rounded-full transition-all border border-white/10"
                >
                  <X size={20} />
                </button>
                
                {targetPost.image && (
                  <img 
                    src={targetPost.image} 
                    alt="Gönderi görseli" 
                    className="max-h-full max-w-full object-contain rounded-lg shadow-2xl transition-transform duration-300"
                  />
                )}

                {/* Alt bar: Hızlı etkileşimler */}
                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black/60 backdrop-blur-md px-6 py-3 rounded-full flex items-center gap-8 border border-white/10 opacity-80 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={handleLikePost}
                    className={`flex items-center gap-2 ${targetPost.isLiked ? "text-red-500" : "text-white/60 hover:text-white"}`}
                  >
                    <Heart className={`w-5 h-5 ${targetPost.isLiked ? "fill-red-500 text-red-500" : ""}`} />
                    <span className="text-sm font-bold">{targetPost.likesCount}</span>
                  </button>

                  <button
                    onClick={() => {
                      const el = document.getElementById("media-comment-input");
                      if (el) el.focus();
                    }}
                    className="flex items-center gap-2 text-white/60 hover:text-white"
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span className="text-sm font-bold">{targetPost.commentsCount}</span>
                  </button>

                  <button
                    onClick={handleRepostPost}
                    className={`flex items-center gap-2 ${targetPost.isReposted ? "text-emerald-500" : "text-white/60 hover:text-white"}`}
                  >
                    <Repeat2 className="w-5 h-5" />
                    <span className="text-sm font-bold">{targetPost.repostsCount || 0}</span>
                  </button>

                  <button
                    onClick={handleBookmarkPost}
                    className={`flex items-center gap-2 ${targetPost.isBookmarked ? "text-amber-500" : "text-white/60 hover:text-white"}`}
                  >
                    <Bookmark className={`w-5 h-5 ${targetPost.isBookmarked ? "fill-amber-500 text-amber-500" : ""}`} />
                  </button>
                </div>
              </div>

              {/* Sağ taraf: Detaylar ve Yorumlar */}
              <div 
                className="bg-white dark:bg-zinc-950 border-t md:border-t-0 md:border-l border-neutral-200 dark:border-neutral-800 flex flex-col select-text overflow-hidden"
                style={{
                  width: isMobile ? '100%' : '450px',
                  minWidth: isMobile ? '100%' : '450px',
                  maxWidth: isMobile ? '100%' : '450px',
                  height: isMobile ? '40vh' : '100%',
                  flexShrink: 0
                }}
              >
                {/* Orijinal Gönderi Kartı (Header) */}
                <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 overflow-y-auto max-h-[40%] shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-500 shrink-0">
                      {targetPost.author.image ? (
                        <img src={targetPost.author.image} alt={targetPost.author.name} className="w-full h-full object-cover" />
                      ) : (
                        targetPost.author.name.substring(0, 2).toUpperCase()
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-bold text-neutral-900 dark:text-white truncate">{targetPost.author.name}</h4>
                      <p className="text-xs text-neutral-500 truncate">@{targetPost.author.username}</p>
                    </div>
                    <span className="text-[10px] text-neutral-400 font-semibold">{formatRelativeTime(post.createdAt)}</span>
                  </div>

                  <div className="mt-3 text-sm text-neutral-800 dark:text-neutral-200 whitespace-pre-wrap font-sans leading-relaxed">
                    {renderPostContent(targetPost.content)}
                  </div>

                  {targetPost.poll && (
                    <div className="mt-3 p-3 bg-neutral-100/50 dark:bg-neutral-900/50 rounded-xl border border-black/5 dark:border-white/5 flex flex-col gap-2">
                      <p className="font-bold text-xs text-neutral-800 dark:text-white">{targetPost.poll.question}</p>
                      <div className="flex flex-col gap-1.5">
                        {targetPost.poll.options.map(opt => (
                          <div key={opt.id} className="text-xs flex justify-between font-semibold">
                            <span>{opt.label}</span>
                            <span>%{opt.percentage}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Yorumlar Listesi */}
                <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
                  <h5 className="text-xs font-bold text-neutral-400 uppercase tracking-wider mb-1">Yanıtlar</h5>
                  {loadingComments ? (
                    <div className="flex flex-col items-center justify-center py-10 gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                      <span className="text-xs text-neutral-500">Yanıtlar yükleniyor...</span>
                    </div>
                  ) : comments.length > 0 ? (
                    comments.map((comment) => (
                      <div key={comment.id} className="flex gap-3 items-start text-xs border-b border-black/5 dark:border-white/5 pb-3 animate-fade-in">
                        <div className="w-8 h-8 rounded-full overflow-hidden bg-blue-500 shrink-0">
                          {comment.author.image ? (
                            <img src={comment.author.image} alt={comment.author.name} className="w-full h-full object-cover" />
                          ) : (
                            comment.author.name.substring(0, 2).toUpperCase()
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-neutral-800 dark:text-white">{comment.author.name}</span>
                            <span className="text-[10px] text-neutral-400">{formatRelativeTime(comment.createdAt)}</span>
                          </div>
                          <p className="text-neutral-600 dark:text-neutral-300 mt-1 leading-normal font-sans">{comment.content}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-10 text-neutral-400 text-xs font-medium">
                      Henüz yanıt yok. İlk yanıtı sen yaz!
                    </div>
                  )}
                </div>

                {/* Yorum Yazma Alanı */}
                <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-zinc-900/50 flex gap-2 items-center shrink-0">
                  <input
                    id="media-comment-input"
                    type="text"
                    placeholder="Yanıtını paylaş..."
                    value={mediaCommentText}
                    onChange={(e) => setMediaCommentText(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") handlePublishMediaComment(targetPost.id); }}
                    className="flex-1 text-xs rounded-xl px-4 py-3 bg-neutral-100 dark:bg-neutral-800 outline-none border border-transparent focus:border-blue-500/20 text-neutral-800 dark:text-white"
                  />
                  <button
                    onClick={() => handlePublishMediaComment(targetPost.id)}
                    className="bg-blue-600 text-white rounded-xl p-3 hover:scale-105 active:scale-95 transition-all shrink-0"
                  >
                    <SendHorizontal size={14} />
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
      </AnimatePresence>
    </>
  )
}
