"use client"

import * as React from "react"
import { useSession, signIn } from "next-auth/react"
import { 
  PencilLine, Eye, Sparkles, ChevronUp, ChevronDown, ChartLine, 
  SendHorizontal, Hash, Image as ImageIcon, Compass, Megaphone, 
  FolderKanban, Settings, Heart, Repeat2, MessageCircle, Bookmark, 
  Share2, BarChart3, Plus, X, Check, BookOpen, Trash2, Library,
  Loader2, AlertCircle
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import dynamic from "next/dynamic"
import StickyBox from "react-sticky-box"
import { CommunityLeftSidebar } from "@/components/community/CommunityLeftSidebar"
import { useToast } from "@/components/ui/use-toast"
import ai from "@/public/ai.gif"
import { formatRelativeTime } from "@/lib/utils"

// Harita bileşenini dinamik olarak yükle (SSR hatalarını önlemek için)
const ClientMap = dynamic(
  () => import('@/app/(araştırmaya başla)/harita/ClientMap'),
  { 
    ssr: false,
    loading: () => <div className="flex items-center justify-center h-96 bg-white/5 rounded-3xl">Harita yükleniyor...</div>
  }
);

interface ManagedClub {
  id: string
  name: string
  logo: string | null
}

interface LibraryEntry {
  id: string
  title: string
  season?: number | null
  episode?: number | null
  pageNumber?: number | null
}

interface LibraryWork {
  id: string
  title: string
  category: string
  description: string | null
  entries: LibraryEntry[]
}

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

// Sağ Sidebar bileşeni (Dinamik etiketlerle)
const RightSidebarContent = ({ trendingTags }: { trendingTags: any[] }) => {
  return (
    <div className="flex flex-col gap-6">
      {/* Popüler Başlıklar */}
      <div className="flex flex-col gap-6 rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
        <div className="flex flex-col ">
          <h1 className="text-2xl font-bold">Şu an Popüler</h1>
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

      {/* Önerilen Yazarlar */}
      <div className="rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
        <div className="flex flex-col">
          <div className="flex flex-col mb-6">
            <h1 className="text-2xl font-bold">Senin için</h1>
            <p className="text-sm dark:text-neutral-400 text-neutral-500">Senin için özel kullanıcılar.</p>
          </div>
          <div className="flex flex-col">
            <ul className="flex flex-col gap-2">
              <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
                <div className="flex items-center gap-4 w-full">
                  <div className="w-12 h-12 rounded-full dark:bg-white bg-black flex items-center justify-center">
                    <span className="dark:text-black text-white font-bold text-lg">A</span>
                  </div>
                  <div className="flex flex-col flex-1">
                    <h3 className="text-base font-medium">Ahmet Yazar</h3>
                    <p className="text-sm dark:text-neutral-400 text-neutral-500">@ahmetyazar</p>
                  </div>
                </div>
              </li>
              <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
                <div className="flex items-center gap-4 w-full">
                  <div className="w-12 h-12 rounded-full dark:bg-white bg-black flex items-center justify-center">
                    <span className="dark:text-black text-white font-bold text-lg">E</span>
                  </div>
                  <div className="flex flex-col flex-1">
                    <h3 className="text-base font-medium">Elif Kritik</h3>
                    <p className="text-sm dark:text-neutral-400 text-neutral-500">@elifkritik</p>
                  </div>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

const renderPostContent = (text: string) => {
  if (!text) return null;
  const parts = text.split(/(#[a-zA-Z0-9ığüşöçİĞÜŞÖÇ_]+)/g);
  return parts.map((part, i) => {
    if (part.startsWith("#")) {
      return (
        <span key={i} className="text-blue-500 font-bold hover:underline cursor-pointer">
          {part}
        </span>
      );
    }
    return part;
  });
};

const AnimatedCounter = ({ count }: { count: number }) => {
  return (
    <span className="inline-flex items-center overflow-hidden h-5 relative select-none">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={count}
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -12, opacity: 0 }}
          transition={{ type: "spring", stiffness: 350, damping: 20 }}
          className="font-bold font-sans text-xs tracking-tight"
        >
          {count}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

export default function Home() {
  const { data: session, status } = useSession()
  const { toast } = useToast()
  const router = useRouter()
  
  const backdropRef = React.useRef<HTMLDivElement>(null)
  
  const handleScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    if (backdropRef.current) {
      backdropRef.current.scrollTop = e.currentTarget.scrollTop;
    }
  }

  const highlightText = (text: string) => {
    if (!text) return "";
    const parts = text.split(/(#[a-zA-Z0-9ığüşöçİĞÜŞÖÇ_]+)/g);
    return parts.map((part, i) => {
      if (part.startsWith("#")) {
        return (
          <span key={i} className="text-blue-500 font-bold">
            {part}
          </span>
        );
      }
      return part;
    });
  };

  const [mobileRightSidebarOpen, setMobileRightSidebarOpen] = React.useState(false)
  const [activeTab, setActiveTab] = React.useState<string>("all") // "all", "KESFET", "DUYURU", "PROJE"
  const [posts, setPosts] = React.useState<Post[]>([])
  const [loadingPosts, setLoadingPosts] = React.useState<boolean>(true)
  
  // Post paylaşım alanı stateleri
  const [content, setContent] = React.useState<string>("")
  const [category, setCategory] = React.useState<string>("KESFET")
  const [attachedWork, setAttachedWork] = React.useState<LibraryWork | null>(null)
  const [attachedEntry, setAttachedEntry] = React.useState<LibraryEntry | null>(null)
  const [clubId, setClubId] = React.useState<string>("")
  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false)
  
  // Anket stateleri
  const [showPollBuilder, setShowPollBuilder] = React.useState<boolean>(false)
  const [pollQuestion, setPollQuestion] = React.useState<string>("")
  const [pollOptions, setPollOptions] = React.useState<string[]>(["", ""])

  // Kütüphane seçici stateleri
  const [showLibraryPicker, setShowLibraryPicker] = React.useState<boolean>(false)
  const [libraryWorks, setLibraryWorks] = React.useState<LibraryWork[]>([])
  const [loadingLibrary, setLoadingLibrary] = React.useState<boolean>(false)

  // Rol ve Kulüp stateleri
  const [managedClubs, setManagedClubs] = React.useState<ManagedClub[]>([])
  const isAdmin = session?.user?.isAdmin || false

  // Etiket otomatik tamamlama stateleri
  const [tagQuery, setTagQuery] = React.useState<string>("")
  const [showTagSuggestions, setShowTagSuggestions] = React.useState<boolean>(false)
  const [tagSuggestions, setTagSuggestions] = React.useState<any[]>([])
  const [selectionStartPos, setSelectionStartPos] = React.useState<number>(0)
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)

  // Görsel yükleme stateleri
  const [attachedImage, setAttachedImage] = React.useState<string | null>(null)
  const [uploadingImage, setUploadingImage] = React.useState<boolean>(false)
  const imageInputRef = React.useRef<HTMLInputElement>(null)

  // Yan panel popüler etiketler
  const [trendingTags, setTrendingTags] = React.useState<any[]>([])

  const [showCommentInput, setShowCommentInput] = React.useState<{ [postId: string]: boolean }>({})
  const [newCommentText, setNewCommentText] = React.useState<{ [postId: string]: string }>({})

  // Comment draft attachment states mapped by postId
  const [commentAttachedImage, setCommentAttachedImage] = React.useState<Record<string, string | null>>({})
  const [commentUploadingImage, setCommentUploadingImage] = React.useState<Record<string, boolean>>({})
  const [commentShowPollBuilder, setCommentShowPollBuilder] = React.useState<Record<string, boolean>>({})
  const [commentPollQuestion, setCommentPollQuestion] = React.useState<Record<string, string>>({})
  const [commentPollOptions, setCommentPollOptions] = React.useState<Record<string, string[]>>({})
  const [commentAttachedWork, setCommentAttachedWork] = React.useState<Record<string, any | null>>({})
  const [commentAttachedEntry, setCommentAttachedEntry] = React.useState<Record<string, any | null>>({})
  const [libraryPickerActiveCommentPostId, setLibraryPickerActiveCommentPostId] = React.useState<string | null>(null)
  const activeCommentUploadPostId = React.useRef<string | null>(null)
  const commentImageInputRef = React.useRef<HTMLInputElement>(null)

  const [activeMediaPostId, setActiveMediaPostId] = React.useState<string | null>(null)
  const [mediaComments, setMediaComments] = React.useState<Comment[]>([])
  const [loadingMediaComments, setLoadingMediaComments] = React.useState(false)
  const [mediaCommentText, setMediaCommentText] = React.useState("")
  const [isMobile, setIsMobile] = React.useState(false)

  React.useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768)
    handleResize()
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  React.useEffect(() => {
    if (activeMediaPostId) {
      setLoadingMediaComments(true)
      const mainPost = posts.find(p => p.id === activeMediaPostId);
      const targetId = mainPost?.repostOf?.id || activeMediaPostId;
      fetch(`/api/community/posts/${targetId}/comments`)
        .then(res => res.json())
        .then(data => {
          if (data.comments) {
            setMediaComments(data.comments)
          }
        })
        .catch(err => console.error(err))
        .finally(() => setLoadingMediaComments(false))
    } else {
      setMediaComments([])
    }
  }, [activeMediaPostId])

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
        setMediaComments(prev => [...prev, data.comment])
        setMediaCommentText("")
        setPosts(prev => prev.map(p => {
          if (p.id === postId) {
            return {
              ...p,
              commentsCount: p.commentsCount + 1
            }
          }
          if (p.repostOf && p.repostOf.id === postId) {
            return {
              ...p,
              repostOf: {
                ...p.repostOf,
                commentsCount: p.repostOf.commentsCount + 1
              }
            }
          }
          return p
        }))
        toast({ title: "Yorum Gönderildi", description: "Yorumunuz başarıyla eklendi." })
      }
    } catch (err) {
      console.error(err)
    }
  }



  // Verileri yükle
  const fetchPosts = React.useCallback(async () => {
    setLoadingPosts(true)
    try {
      const res = await fetch(`/api/community/posts?category=${activeTab}&_t=${Date.now()}`, { cache: "no-store" })
      const data = await res.json()
      if (res.ok && data.posts) {
        setPosts(data.posts)
      } else {
        toast({ title: "Hata", description: data.error || "Gönderiler yüklenemedi.", variant: "destructive" })
      }
    } catch (err) {
      console.error(err)
      toast({ title: "Hata", description: "Bir bağlantı hatası oluştu.", variant: "destructive" })
    } finally {
      setLoadingPosts(false)
    }
  }, [activeTab, toast])

  const fetchManagedClubs = React.useCallback(async () => {
    try {
      const res = await fetch("/api/clubs/my-clubs")
      const data = await res.json()
      if (res.ok && data.managed) {
        setManagedClubs(data.managed)
        if (data.managed.length > 0) {
          setClubId(data.managed[0].id)
        }
      }
    } catch (err) {
      console.error("Error fetching managed clubs:", err)
    }
  }, [])

  const fetchTrendingTags = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/community/tags?_t=${Date.now()}`, { cache: "no-store" })
      const data = await res.json()
      if (res.ok && data.tags) {
        setTrendingTags(data.tags.slice(0, 4))
      }
    } catch (err) {
      console.error("Error fetching trending tags:", err)
    }
  }, [])

  React.useEffect(() => {
    if (status === "authenticated") {
      fetchPosts()
      fetchManagedClubs()
      fetchTrendingTags()

      // Poll posts and tags every 5 seconds for real-time updates
      const interval = setInterval(() => {
        fetch(`/api/community/posts?category=${activeTab}&_t=${Date.now()}`, { cache: "no-store" })
          .then(res => res.json())
          .then(data => {
            if (data.posts) {
              setPosts(prev => {
                return data.posts.map((newPost: Post) => {
                  const existing = prev.find(p => p.id === newPost.id)
                  if (existing) {
                    return {
                      ...newPost,
                      isLiked: existing.isLiked
                    }
                  }
                  return newPost
                })
              })
            }
          })
          .catch(err => console.error("Polling posts failed:", err))

        fetchTrendingTags()
      }, 5000)

      return () => clearInterval(interval)
    }
  }, [status, activeTab, fetchPosts, fetchManagedClubs, fetchTrendingTags])

  // Etiket otomatik arama tetikleyicisi
  React.useEffect(() => {
    if (showTagSuggestions && tagQuery.length > 0) {
      fetch(`/api/community/tags?q=${encodeURIComponent(tagQuery)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.tags) {
            setTagSuggestions(data.tags)
          }
        })
        .catch((err) => console.error("Error autocomplete tags:", err))
    } else {
      setTagSuggestions([])
    }
  }, [showTagSuggestions, tagQuery])

  // Textarea otomatik yükseklik ayarlayıcı ve scroll senkronu
  React.useEffect(() => {
    if (textareaRef.current) {
      const textarea = textareaRef.current
      textarea.style.height = "auto"
      const newHeight = Math.max(44, Math.min(textarea.scrollHeight, 240))
      textarea.style.height = `${newHeight}px`
      if (backdropRef.current) {
        backdropRef.current.style.height = "" // Let absolute inset-0 stretch it
      }
    }
  }, [content])

  // Textarea yazma takibi ve # kontrolü
  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value
    setContent(val)

    const selectionStart = e.target.selectionStart
    const textBeforeCursor = val.slice(0, selectionStart)
    const lastHashIndex = textBeforeCursor.lastIndexOf("#")

    if (lastHashIndex !== -1) {
      const textAfterHash = textBeforeCursor.slice(lastHashIndex + 1)
      // Boşluk veya satır sonu yoksa etiket yazılıyordur
      if (!/\s/.test(textAfterHash)) {
        setTagQuery(textAfterHash)
        setShowTagSuggestions(true)
        setSelectionStartPos(lastHashIndex)
        return
      }
    }
    setShowTagSuggestions(false)
  }

  // Etiket seçme işlemi
  const selectTagSuggestion = (tagName: string) => {
    if (!textareaRef.current) return
    const selectionStart = textareaRef.current.selectionStart
    const before = content.slice(0, selectionStartPos)
    const after = content.slice(selectionStart)
    const newContent = `${before}#${tagName} ${after}`
    setContent(newContent)
    setShowTagSuggestions(false)
    textareaRef.current.focus()
  }

  // Kütüphane Eserlerini Yükle (Modal açıldığında)
  const openLibraryPicker = async () => {
    setShowLibraryPicker(true)
    setLoadingLibrary(true)
    try {
      const res = await fetch("/api/community/library")
      const data = await res.json()
      if (res.ok && data.works) {
        // Yalnızca kullanıcının kendi yazdığı eserleri filtrele (isOwn)
        const myWorks = data.works.filter((w: any) => w.isOwn)
        setLibraryWorks(myWorks)
      } else {
        toast({ title: "Hata", description: "Kütüphane listesi alınamadı.", variant: "destructive" })
      }
    } catch (err) {
      console.error(err)
      toast({ title: "Hata", description: "Kütüphane yüklenirken bir hata oluştu.", variant: "destructive" })
    } finally {
      setLoadingLibrary(false)
    }
  }

  // Görsel yükleme işlemi
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadingImage(true)
    const formDataUpload = new FormData()
    formDataUpload.append("image", file)
    formDataUpload.append("entityId", "temp-post-" + Date.now())
    formDataUpload.append("entityType", "COMMUNITY_POST")
    formDataUpload.append("purpose", "POST_IMAGE")

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formDataUpload,
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Görsel yüklenirken hata oluştu.")
      }

      const data = await response.json()
      if (data.success) {
        setAttachedImage(data.url)
        toast({ title: "Başarılı", description: "Görsel gönderiye eklendi." })
      } else {
        toast({ title: "Hata", description: data.error || "Görsel yüklenemedi.", variant: "destructive" })
      }
    } catch (error: any) {
      toast({ title: "Hata", description: error.message || "Görsel yüklenirken bir hata oluştu.", variant: "destructive" })
    } finally {
      setUploadingImage(false)
    }
  }

  // Paylaşma işlemi
  const handlePublishPost = async () => {
    if (!content.trim() && !showPollBuilder && !attachedImage) {
      toast({ title: "Uyarı", description: "Gönderi içeriği, görsel veya anket eklemelisiniz.", variant: "default" })
      return
    }

    setIsSubmitting(true)

    const payload = {
      content,
      category,
      attachedWorkId: attachedWork?.id || null,
      attachedEntryId: attachedEntry?.id || null,
      clubId: category === "PROJE" ? clubId : null,
      poll: showPollBuilder && pollQuestion.trim() !== "" ? {
        question: pollQuestion,
        options: pollOptions.filter(o => o.trim() !== "")
      } : null,
      image: attachedImage || null
    }

    try {
      const res = await fetch("/api/community/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        toast({ title: "Başarılı", description: "Gönderiniz paylaşıldı." })
        // Formu temizle
        setContent("")
        setAttachedWork(null)
        setAttachedEntry(null)
        setShowPollBuilder(false)
        setPollQuestion("")
        setPollOptions(["", ""])
        setAttachedImage(null)
        fetchPosts()
        fetchTrendingTags()
      } else {
        toast({ title: "Hata", description: data.error || "Gönderi paylaşılamadı.", variant: "destructive" })
      }
    } catch (err) {
      console.error(err)
      toast({ title: "Hata", description: "Gönderi paylaşılırken bağlantı hatası oluştu.", variant: "destructive" })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Gönderi silme
  const handleDeletePost = async (postId: string) => {
    if (!confirm("Bu gönderiyi silmek istediğinizden emin misiniz?")) return
    try {
      const res = await fetch(`/api/community/posts/${postId}`, { method: "DELETE" })
      const data = await res.json()
      if (res.ok && data.success) {
        toast({ title: "Silindi", description: "Gönderi başarıyla kaldırıldı." })
        setPosts(prev => prev.filter(p => p.id !== postId))
        fetchTrendingTags()
      } else {
        toast({ title: "Hata", description: data.error || "Gönderi silinemedi.", variant: "destructive" })
      }
    } catch (err) {
      console.error(err)
      toast({ title: "Hata", description: "Silme işlemi sırasında hata oluştu.", variant: "destructive" })
    }
  }

  // Gönderi beğenme
  const handleLikePost = async (postId: string) => {
    try {
      const res = await fetch(`/api/community/posts/${postId}/like`, { method: "POST" })
      const data = await res.json()
      if (res.ok && data.success) {
        setPosts(prev => prev.map(p => {
          if (p.id === postId) {
            return {
              ...p,
              isLiked: data.liked,
              likesCount: data.liked ? p.likesCount + 1 : p.likesCount - 1
            }
          }
          // Eğer bir repost ise, onun içindeki orijinal gönderiyi de güncelle
          if (p.repostOf && p.repostOf.id === postId) {
            return {
              ...p,
              repostOf: {
                ...p.repostOf,
                isLiked: data.liked,
                likesCount: data.liked ? p.repostOf.likesCount + 1 : p.repostOf.likesCount - 1
              }
            }
          }
          return p
        }))
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleRepostPost = async (postId: string) => {
    try {
      const res = await fetch(`/api/community/posts/${postId}/repost`, { method: "POST" })
      const data = await res.json()
      if (res.ok && data.success) {
        toast({ title: "Başarılı", description: data.message })
        fetchPosts()
      } else {
        toast({ title: "Hata", description: data.error || "İşlem başarısız oldu.", variant: "destructive" })
      }
    } catch (err) {
      console.error(err)
      toast({ title: "Hata", description: "Bağlantı hatası.", variant: "destructive" })
    }
  }

  const handleBookmarkPost = async (postId: string) => {
    try {
      const res = await fetch(`/api/community/posts/${postId}/bookmark`, { method: "POST" })
      const data = await res.json()
      if (res.ok && data.success) {
        toast({ title: "Başarılı", description: data.message })
        setPosts(prev => prev.map(p => {
          if (p.id === postId) {
            return {
              ...p,
              isBookmarked: data.isBookmarked
            }
          }
          if (p.repostOf && p.repostOf.id === postId) {
            return {
              ...p,
              repostOf: {
                ...p.repostOf,
                isBookmarked: data.isBookmarked
              }
            }
          }
          return p
        }))
      } else {
        toast({ title: "Hata", description: data.error || "İşlem başarısız oldu.", variant: "destructive" })
      }
    } catch (err) {
      console.error(err)
      toast({ title: "Hata", description: "Bağlantı hatası.", variant: "destructive" })
    }
  }

  const handleSharePost = async (post: Post) => {
    const shareUrl = `${window.location.origin}/topluluk/${post.id}`
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${post.author.name} Gönderisi`,
          text: post.content,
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

  const toggleCommentInput = (postId: string) => {
    setShowCommentInput(prev => ({ ...prev, [postId]: !prev[postId] }))
  }

  const handleCommentImageUpload = async (postId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setCommentUploadingImage(prev => ({ ...prev, [postId]: true }))
    const formDataUpload = new FormData()
    formDataUpload.append("image", file)
    formDataUpload.append("entityId", "temp-comment-" + Date.now())
    formDataUpload.append("entityType", "COMMUNITY_POST_COMMENT")
    formDataUpload.append("purpose", "COMMENT_IMAGE")

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formDataUpload,
      })

      if (!response.ok) {
        throw new Error("Görsel yüklenemedi.")
      }

      const data = await response.json()
      if (data.success && data.url) {
        setCommentAttachedImage(prev => ({ ...prev, [postId]: data.url }))
        toast({
          title: "Görsel Eklendi",
          description: "Görsel yoruma başarıyla iliştirildi.",
        })
      }
    } catch (err: any) {
      toast({
        title: "Hata",
        description: err.message || "Görsel yüklenirken bir hata oluştu.",
        variant: "destructive",
      })
    } finally {
      setCommentUploadingImage(prev => ({ ...prev, [postId]: false }))
    }
  }

  const openCommentLibraryPicker = async (postId: string) => {
    setLibraryPickerActiveCommentPostId(postId)
    setShowLibraryPicker(true)
    setLoadingLibrary(true)
    try {
      const res = await fetch("/api/community/library")
      if (res.ok) {
        const data = await res.json()
        const myWorks = data.works || []
        setLibraryWorks(myWorks)
      }
    } catch (err) {
      console.error("Loading library failed:", err)
    } finally {
      setLoadingLibrary(false)
    }
  }

  const handleCommentAddPollOption = (postId: string) => {
    const current = commentPollOptions[postId] || ["", ""]
    if (current.length < 4) {
      setCommentPollOptions(prev => ({ ...prev, [postId]: [...current, ""] }))
    }
  }

  const handleCommentRemovePollOption = (postId: string, index: number) => {
    const current = commentPollOptions[postId] || ["", ""]
    if (current.length > 2) {
      setCommentPollOptions(prev => ({ ...prev, [postId]: current.filter((_, i) => i !== index) }))
    }
  }

  const handleCommentPollOptionChange = (postId: string, index: number, val: string) => {
    const current = commentPollOptions[postId] || ["", ""]
    const updated = [...current]
    updated[index] = val
    setCommentPollOptions(prev => ({ ...prev, [postId]: updated }))
  }

  const handlePublishComment = async (postId: string) => {
    const content = newCommentText[postId] || ""
    const img = commentAttachedImage[postId] || null
    const work = commentAttachedWork[postId] || null
    const entry = commentAttachedEntry[postId] || null
    const pollActive = commentShowPollBuilder[postId] || false
    const pollQ = commentPollQuestion[postId] || ""
    const pollOpts = commentPollOptions[postId] || ["", ""]

    const isTextEmpty = content.trim() === ""
    const isPollActive = pollActive && pollQ.trim() !== ""
    const hasImage = !!img

    if (isTextEmpty && !isPollActive && !hasImage) return

    try {
      const res = await fetch(`/api/community/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          image: img,
          attachedWorkId: work?.id || null,
          attachedEntryId: entry?.id || null,
          poll: isPollActive ? {
            question: pollQ,
            options: pollOpts.filter(o => o.trim() !== "")
          } : null,
        }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setPosts(prev => prev.map(p => {
          if (p.id === postId) {
            return { ...p, commentsCount: p.commentsCount + 1 }
          }
          return p
        }))
        setNewCommentText(prev => ({ ...prev, [postId]: "" }))
        setShowCommentInput(prev => ({ ...prev, [postId]: false }))
        setCommentAttachedImage(prev => ({ ...prev, [postId]: null }))
        setCommentAttachedWork(prev => ({ ...prev, [postId]: null }))
        setCommentAttachedEntry(prev => ({ ...prev, [postId]: null }))
        setCommentShowPollBuilder(prev => ({ ...prev, [postId]: false }))
        setCommentPollQuestion(prev => ({ ...prev, [postId]: "" }))
        setCommentPollOptions(prev => ({ ...prev, [postId]: ["", ""] }))
        toast({ title: "Başarılı", description: "Yorumunuz paylaşıldı." })
      } else {
        toast({ title: "Hata", description: data.error || "Yorum eklenemedi.", variant: "destructive" })
      }
    } catch (err) {
      console.error(err)
      toast({ title: "Hata", description: "Yorum gönderilirken bir hata oluştu.", variant: "destructive" })
    }
  }

  // Oy kullanma
  const handleVotePoll = async (postId: string, optionId: string) => {
    try {
      const res = await fetch(`/api/community/posts/${postId}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optionId }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setPosts(prev => prev.map(p => {
          if (p.id === postId) {
            return {
              ...p,
              poll: data.poll
            }
          }
          return p
        }))
        toast({ title: "Oy Kullanıldı", description: "Oyunuz başarıyla kaydedildi." })
      } else {
        toast({ title: "Hata", description: data.error || "Oy kullanılamadı.", variant: "destructive" })
      }
    } catch (err) {
      console.error(err)
      toast({ title: "Hata", description: "Bağlantı hatası oluştu.", variant: "destructive" })
    }
  }

  // Anket seçenek ekleme/silme
  const handleAddPollOption = () => {
    if (pollOptions.length < 4) {
      setPollOptions([...pollOptions, ""])
    }
  }

  const handleRemovePollOption = (index: number) => {
    if (pollOptions.length > 2) {
      setPollOptions(pollOptions.filter((_, i) => i !== index))
    }
  }

  const handlePollOptionChange = (index: number, val: string) => {
    const updated = [...pollOptions]
    updated[index] = val
    setPollOptions(updated)
  }

  if (status === "loading") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-blue-500" />
      </div>
    );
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
    );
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

            {/* Orta Taraf */}
            <div className="w-full lg:flex-1 lg:min-w-0 flex flex-col gap-6 mt-20 lg:mt-0">
              <div className="w-full flex items-start justify-between">
                <div>
                  <h1 className="text-4xl font-bold">Topluluk Akışı</h1>
                  <p className="text-sm dark:text-neutral-400 text-neutral-500">Edebi Haritam topluluğunun güncel paylaşımlarını takip edebilirsin.</p>
                </div>
              </div>

              {/* Gönderi Paylaşma Kutusu */}
              <div className="w-full">
                <div className="rounded-3xl border-2 border-black/5 dark:border-white/5 dark:bg-white/5 bg-black/5 p-5 backdrop-blur-lg shadow-lg shadow-black/5 relative">
                  <div className="flex gap-4">
                    {/* Sol Sütun: Avatar */}
                    <div className="shrink-0">
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold text-sm shadow-md shadow-blue-500/10 select-none">
                        {session?.user?.image ? (
                          <img src={session.user.image} alt={session.user.name || "Profil"} className="w-full h-full object-cover" />
                        ) : (
                          session?.user?.name ? session.user.name.substring(0, 2).toUpperCase() : "EH"
                        )}
                      </div>
                    </div>

                    {/* Sağ Sütun: İçerik */}
                    <div className="flex-1 flex flex-col gap-3">
                      {/* Üst Kısım: Kategori Seçici */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCategory("KESFET")}
                          className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all border ${category === "KESFET" ? "bg-blue-600/10 text-blue-500 border-blue-500/20" : "bg-transparent text-neutral-500 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:bg-black/5 dark:hover:bg-white/5"}`}
                        >
                          Keşfet
                        </button>
                        {(managedClubs.length > 0 || isAdmin) && (
                          <button
                            type="button"
                            onClick={() => setCategory("PROJE")}
                            className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all border ${category === "PROJE" ? "bg-indigo-600/10 text-indigo-500 border-indigo-500/20" : "bg-transparent text-neutral-500 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:bg-black/5 dark:hover:bg-white/5"}`}
                          >
                            Kulüp Projesi
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => setCategory("DUYURU")}
                            className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all border ${category === "DUYURU" ? "bg-rose-600/10 text-rose-500 border-rose-500/20" : "bg-transparent text-neutral-500 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:bg-black/5 dark:hover:bg-white/5"}`}
                          >
                            Resmi Duyuru
                          </button>
                        )}

                        {category === "PROJE" && managedClubs.length > 0 && (
                          <select
                            value={clubId}
                            onChange={(e) => setClubId(e.target.value)}
                            className="px-2.5 py-0.5 bg-black/5 dark:bg-white/5 border border-neutral-200 dark:border-neutral-800 rounded-full text-[11px] outline-none text-neutral-800 dark:text-white font-medium cursor-pointer"
                          >
                            {managedClubs.map((club) => (
                              <option key={club.id} value={club.id} className="dark:bg-neutral-900 text-neutral-800 dark:text-white">
                                {club.name}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      {/* Metin Yazma Alanı */}
                      <div className="relative rounded-2xl dark:bg-white/5 bg-black/5 px-4 py-3 border border-transparent focus-within:border-blue-500/30 transition-all">
                        {/* Arka Plan Highlight Katmanı */}
                        <div
                          ref={backdropRef}
                          className="absolute inset-0 px-4 py-3 text-base font-sans text-neutral-900 dark:text-white pointer-events-none select-none overflow-y-auto border border-transparent whitespace-pre-wrap break-words"
                          style={{ scrollbarWidth: "none" }}
                        >
                          {highlightText(content)}
                        </div>
                        {/* Şeffaf Textarea */}
                        <textarea
                          ref={textareaRef}
                          value={content}
                          onChange={handleTextareaChange}
                          onScroll={handleScroll}
                          className="w-full bg-transparent resize-none outline-none text-base font-sans text-neutral-900 dark:text-white caret-neutral-900 dark:caret-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 overflow-y-auto relative z-10 p-0"
                          style={{ WebkitTextFillColor: content ? "transparent" : "initial" }}
                          placeholder="Bugün edebiyat adına ne paylaşmak istersin? (Etiket için # kullan)"
                          aria-label="Topluluk paylaşımı yaz"
                        />

                        {/* Tag autocomplete öneri listesi */}
                        <AnimatePresence>
                          {showTagSuggestions && tagSuggestions.length > 0 && (
                            <motion.div
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: 10 }}
                              className="absolute z-50 left-4 bottom-full mb-2 min-w-[200px] rounded-2xl border-2 dark:border-white/10 border-black/10 bg-neutral-100 dark:bg-neutral-900 p-2 shadow-2xl backdrop-blur-xl flex flex-col gap-1 max-h-48 overflow-y-auto"
                            >
                              <div className="px-2 py-1 text-[10px] uppercase font-bold tracking-widest text-neutral-400">
                                Etiket Önerileri
                              </div>
                              {tagSuggestions.map((tag) => (
                                <button
                                  type="button"
                                  key={tag.id}
                                  onClick={() => selectTagSuggestion(tag.name)}
                                  className="w-full flex items-center justify-between text-left text-xs font-semibold hover:bg-blue-600 hover:text-white p-2 rounded-xl transition-all"
                                >
                                  <span>#{tag.name}</span>
                                  <span className="text-[10px] opacity-75">{tag.useCount} kullanım</span>
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* Görsel Yükleme Butonu ve Gizli Input */}
                      <input
                        type="file"
                        ref={imageInputRef}
                        onChange={handleImageUpload}
                        accept="image/*"
                        className="hidden"
                      />

                      {/* Yüklenen Görsel Önizlemesi */}
                      {attachedImage && (
                        <div className="relative rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 max-h-[300px] bg-black/5 dark:bg-white/5 flex items-center justify-center group/img self-start max-w-full">
                          <img src={attachedImage} alt="Yüklenen görsel" className="max-h-[300px] object-contain rounded-2xl" />
                          <button
                            type="button"
                            onClick={() => setAttachedImage(null)}
                            className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white rounded-full p-1.5 transition-all shadow-md"
                            title="Görseli kaldır"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      )}

                      {/* Ekli kütüphane eseri rozeti */}
                      {(attachedWork || attachedEntry) && (
                        <div className="flex items-center gap-2 self-start bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/20 rounded-xl px-3 py-1.5 text-xs font-semibold">
                          <BookOpen size={14} className="shrink-0" />
                          <span>
                            Ekli: {attachedEntry ? `"${attachedEntry.title}" (Bölüm)` : `"${attachedWork?.title}" (Eser)`}
                          </span>
                          <button
                            type="button"
                            onClick={() => { setAttachedWork(null); setAttachedEntry(null); }}
                            className="hover:bg-blue-500/20 rounded-full p-0.5 transition-colors ml-1"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      )}

                      {/* Anket Oluşturucu */}
                      {showPollBuilder && (
                        <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 p-4 flex flex-col gap-3">
                          <div className="flex items-center justify-between border-b border-black/5 dark:border-white/5 pb-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-blue-500">Anket Oluştur</span>
                            <button
                              type="button"
                              onClick={() => { setShowPollBuilder(false); setPollQuestion(""); setPollOptions(["", ""]) }}
                              className="hover:bg-black/10 dark:hover:bg-white/10 rounded-full p-1 transition-colors"
                            >
                              <X size={16} />
                            </button>
                          </div>

                          <input
                            type="text"
                            placeholder="Bir soru sor..."
                            value={pollQuestion}
                            onChange={(e) => setPollQuestion(e.target.value)}
                            className="bg-neutral-100 dark:bg-neutral-800 text-sm font-semibold rounded-xl px-4 py-2 border border-transparent focus:border-blue-500/30 outline-none text-neutral-800 dark:text-white"
                          />

                          <div className="flex flex-col gap-2">
                            {pollOptions.map((option, index) => (
                              <div key={index} className="flex items-center gap-2">
                                <input
                                  type="text"
                                  placeholder={`Seçenek ${index + 1}`}
                                  value={option}
                                  onChange={(e) => handlePollOptionChange(index, e.target.value)}
                                  className="flex-1 bg-neutral-100 dark:bg-neutral-800 text-xs rounded-xl px-4 py-2 border border-transparent focus:border-blue-500/30 outline-none text-neutral-800 dark:text-white"
                                />
                                {pollOptions.length > 2 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemovePollOption(index)}
                                    className="text-red-500 hover:bg-red-500/10 rounded-xl p-2 transition-colors"
                                  >
                                    <X size={14} />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>

                          {pollOptions.length < 4 && (
                            <button
                              type="button"
                              onClick={handleAddPollOption}
                              className="self-start flex items-center gap-1 text-xs font-semibold text-blue-500 hover:text-blue-400 bg-blue-500/5 hover:bg-blue-500/10 px-3 py-1.5 rounded-xl transition-all"
                            >
                              <Plus size={12} /> Seçenek Ekle
                            </button>
                          )}
                        </div>
                      )}

                      {/* Paylaşım Alt Bar Butonları */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-black/5 dark:border-white/5">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={openLibraryPicker}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full dark:bg-white/10 bg-black/5 hover:bg-black/10 dark:hover:bg-white/20 transition-all font-semibold text-xs text-neutral-700 dark:text-neutral-200"
                          >
                            <Library size={13} />
                            Eser Ekle
                          </button>

                          <button
                            type="button"
                            onClick={() => imageInputRef.current?.click()}
                            disabled={uploadingImage}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all font-semibold text-xs ${attachedImage ? "bg-blue-600 text-white" : "dark:bg-white/10 bg-black/5 hover:bg-black/10 dark:hover:bg-white/20 text-neutral-700 dark:text-neutral-200"}`}
                          >
                            {uploadingImage ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                Yükleniyor...
                              </>
                            ) : (
                              <>
                                <ImageIcon size={13} />
                                Görsel Ekle
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => setShowPollBuilder(!showPollBuilder)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all font-semibold text-xs ${showPollBuilder ? "bg-blue-600 text-white" : "dark:bg-white/10 bg-black/5 hover:bg-black/10 dark:hover:bg-white/20 text-neutral-700 dark:text-neutral-200"}`}
                          >
                            <BarChart3 size={13} />
                            Anket
                          </button>
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={handlePublishPost}
                            disabled={isSubmitting}
                            className="inline-flex items-center gap-2 bg-blue-600 text-white px-5 py-2 rounded-full text-xs font-bold hover:bg-blue-700 disabled:opacity-50 transition-all cursor-pointer"
                          >
                            {isSubmitting ? (
                              <>
                                Paylaşılıyor...
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              </>
                            ) : (
                              <>
                                Paylaş
                                <SendHorizontal className="w-3.5 h-3.5" />
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Navbar ve Filtreler */}
              <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
                <ul className="flex flex-row items-center group overflow-x-auto max-w-full">
                  <li className={`rounded-l-3xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 hover:rounded-3xl group-hover:rounded-3xl group-hover:mr-2 cursor-pointer ${activeTab === "all" ? "bg-blue-600 text-white" : "dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10"}`}>
                    <button onClick={() => setActiveTab("all")} className="flex items-center gap-2 w-full text-base font-medium">
                      <Compass size={20} />
                      <span>Tümü</span>
                    </button>
                  </li>
                  <li className={`p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 hover:rounded-3xl group-hover:rounded-3xl group-hover:mr-2 cursor-pointer ${activeTab === "KESFET" ? "bg-blue-600 text-white" : "dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10"}`}>
                    <button onClick={() => setActiveTab("KESFET")} className="flex items-center gap-2 w-full text-base font-medium">
                      <Compass size={20} />
                      <span>Keşfet</span>
                    </button>
                  </li>
                  <li className={`p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 hover:rounded-3xl group-hover:rounded-3xl group-hover:mr-2 cursor-pointer ${activeTab === "DUYURU" ? "bg-rose-600 text-white" : "dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10"}`}>
                    <button onClick={() => setActiveTab("DUYURU")} className="flex items-center gap-2 w-full text-base font-medium">
                      <Megaphone size={20} />
                      <span>Duyurular</span>
                    </button>
                  </li>
                  <li className={`rounded-r-3xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 hover:rounded-3xl group-hover:rounded-3xl group-hover:mr-2 cursor-pointer ${activeTab === "PROJE" ? "bg-indigo-600 text-white" : "dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10"}`}>
                    <button onClick={() => setActiveTab("PROJE")} className="flex items-center gap-2 w-full text-base font-medium">
                      <FolderKanban size={20} />
                      <span>Projeler</span>
                    </button>
                  </li>
                </ul>
              </div>

{/* Akış Listesi */}
              <div className="flex flex-col gap-6">
                {loadingPosts ? (
                  <div className="flex flex-col items-center justify-center py-20 gap-3">
                    <Loader2 className="h-10 w-10 animate-spin text-blue-500" />
                    <p className="text-sm text-neutral-500">Gönderiler yükleniyor...</p>
                  </div>
                ) : posts.length > 0 ? (
                  <div className="rounded-3xl border-2 border-black/5 dark:border-white/5 dark:bg-white/5 bg-black/5 backdrop-blur-lg shadow-lg shadow-black/5 overflow-hidden flex flex-col">
                    {posts.map((post, index) => {
                      const displayPost = post.repostOf || post;
                      const targetPost = displayPost;
                      
                      return (
                        <React.Fragment key={post.id}>
                          {index > 0 && <hr className="border-black/5 dark:border-white/5 mx-6" />}
                          <div 
                            onClick={() => router.push(`/topluluk/${targetPost.id}`)}
                            className="cursor-pointer p-6 flex gap-4 items-start hover:bg-black/5 dark:hover:bg-white/5 transition-colors relative"
                          >
                            {/* Sol Kolon: Profil Resmi */}
                            <div className="w-12 h-12 rounded-2xl overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-semibold text-base shrink-0 mt-0.5">
                              {targetPost.author.image ? (
                                <img src={targetPost.author.image} alt={targetPost.author.name} className="w-full h-full object-cover" />
                              ) : (
                                targetPost.author.name.substring(0, 2).toUpperCase()
                              )}
                            </div>

                            {/* Sağ Kolon: Geri Kalan Tüm İçerikler */}
                            <div className="flex-1 flex flex-col gap-4 min-w-0">
                              {post.repostOf && (
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-500 -mb-1">
                                  <Repeat2 size={13} className="text-emerald-500 animate-pulse" />
                                  <span>{post.author.name} Yeniden Paylaştı</span>
                                </div>
                              )}
                              {/* Üst Kısım: İsimler, Zaman ve Sil Butonu */}
                              <div className="flex items-start justify-between gap-4 flex-wrap">
                                <div className="flex flex-col">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-base font-semibold">{targetPost.author.name}</span>
                                    <span className="text-xs text-neutral-500 dark:text-neutral-400">@{targetPost.author.username}</span>
                                  </div>
                                  {/* Kategori Rozeti */}
                                  <div className="flex items-center gap-2 mt-1">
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

                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                                    {formatRelativeTime(post.createdAt)}
                                  </span>
                                  {(post.author.id === session?.user?.id || isAdmin) && (
                                    <button
                                      type="button"
                                      onClick={(e) => { e.stopPropagation(); handleDeletePost(post.id); }}
                                      className="text-neutral-400 hover:text-red-500 p-1.5 hover:bg-red-500/10 rounded-xl transition-all"
                                    >
                                      <Trash2 size={15} />
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* Metin İçeriği */}
                              {targetPost.content && (
                                <div className="text-base leading-relaxed text-neutral-900 dark:text-neutral-100 whitespace-pre-wrap font-sans">
                                  {renderPostContent(targetPost.content)}
                                </div>
                              )}

                              {/* Görsel */}
                              {targetPost.image && (
                                <div 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveMediaPostId(post.id);
                                  }}
                                  className="rounded-2xl overflow-hidden border border-black/5 dark:border-white/5 max-h-[280px] max-w-[320px] sm:max-w-[400px] flex items-center justify-center bg-black/5 dark:bg-white/5 relative group/img self-start cursor-zoom-in"
                                >
                                  <img
                                    src={targetPost.image}
                                    alt="Gönderi görseli"
                                    className="w-full h-full object-cover transition-transform duration-300 group-hover/img:scale-[1.01]"
                                  />
                                </div>
                              )}

                              {/* Ekli Kütüphane Eseri Kartı */}
                              {(targetPost.attachedWork || targetPost.attachedEntry) && (
                                <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 p-4 flex flex-col gap-2 hover:scale-[1.01] active:scale-[0.99] transition-transform">
                                  <div className="flex items-center gap-2 text-xs text-blue-500 font-bold uppercase tracking-wider">
                                    <BookOpen size={14} />
                                    <span>Kütüphane Önerisi</span>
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
                                      <p className="text-sm text-neutral-600 dark:text-neutral-300 mt-2 line-clamp-2">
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
                                    onClick={(e) => e.stopPropagation()}
                                    className="self-start text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mt-2 flex items-center gap-1"
                                  >
                                    Kütüphanede Oku →
                                  </Link>
                                </div>
                              )}

                              {/* YENİLENEN ANKET GÖRÜNTÜLENMESİ (Progress Bar İçinde Yüzde) */}
                              {targetPost.poll && (
                                <div onClick={(e) => e.stopPropagation()} className="rounded-2xl border border-black/10 dark:border-white/10 p-4 flex flex-col gap-3 bg-neutral-100/50 dark:bg-neutral-900/50">
                                  <div className="flex items-center justify-between">
                                    <p className="font-bold text-sm text-neutral-800 dark:text-white"> {targetPost.poll.question} </p>
                                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-blue-500 bg-blue-500/10 px-2 py-0.5 rounded-lg border border-blue-500/20">Anket</span>
                                  </div>

                                  <div className="flex flex-col gap-2.5">
                                    {targetPost.poll.options.map((option) => {
                                      const isVoted = targetPost.poll?.userVoteOptionId === option.id;
                                      const hasVotedAny = !!targetPost.poll?.userVoteOptionId;

                                      return (
                                        <button
                                          type="button"
                                          key={option.id}
                                          disabled={hasVotedAny}
                                          onClick={(e) => { e.stopPropagation(); handleVotePoll(targetPost.id, option.id); }}
                                          className="w-full relative overflow-hidden rounded-xl border border-black/5 dark:border-white/5 py-3.5 px-4 transition-all text-left group disabled:cursor-default"
                                        >
                                          {/* Progress Dolgu Arka Planı */}
                                          <div
                                            className={`absolute inset-y-0 left-0 transition-all duration-700 ease-out z-0 ${
                                              isVoted 
                                                ? "bg-blue-500/20 dark:bg-blue-500/35 border-r border-blue-500/20" 
                                                : "bg-neutral-500/10 dark:bg-white/10"
                                            }`}
                                            style={{ width: `${hasVotedAny ? option.percentage : 0}%` }}
                                          />

                                          {/* Metin katmanı */}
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
                                      );
                                    })}
                                  </div>
                                  <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                                    {targetPost.poll.totalVotes} oy kullanıldı
                                  </span>
                                </div>
                              )}

                              {/* Etkileşim Butonları */}
                              <div className="flex items-center justify-between w-full text-sm">
                                <div className="flex items-center gap-6">
                                  {/* Like */}
                                  <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); handleLikePost(targetPost.id); }}
                                    className={`flex items-center gap-1.5 transition-colors ${targetPost.isLiked ? "text-red-500 hover:text-red-600" : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"}`}
                                  >
                                    <motion.div
                                      whileTap={{ scale: 1.4 }}
                                      transition={{ type: "spring", stiffness: 450, damping: 12 }}
                                    >
                                      <Heart className={`w-4 h-4 ${targetPost.isLiked ? "fill-red-500 text-red-500" : ""}`} />
                                    </motion.div>
                                    <AnimatedCounter count={targetPost.likesCount} />
                                  </button>

                                  {/* Comment */}
                                  <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); toggleCommentInput(targetPost.id); }}
                                    className={`flex items-center gap-1.5 transition-colors ${showCommentInput[targetPost.id] ? "text-blue-500 hover:text-blue-600" : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"}`}
                                  >
                                    <motion.div
                                      whileHover={{ scale: 1.2 }}
                                      whileTap={{ scale: 0.9 }}
                                    >
                                      <MessageCircle className="w-4 h-4" />
                                    </motion.div>
                                    <AnimatedCounter count={targetPost.commentsCount} />
                                  </button>

                                  {/* Repost */}
                                  <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); handleRepostPost(targetPost.id); }}
                                    className={`flex items-center gap-1.5 transition-colors ${targetPost.isReposted ? "text-emerald-500 hover:text-emerald-600" : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"}`}
                                  >
                                    <motion.div
                                      whileTap={{ rotate: 180, scale: 1.2 }}
                                      transition={{ type: "spring", stiffness: 300, damping: 15 }}
                                    >
                                      <Repeat2 className={`w-4 h-4 ${targetPost.isReposted ? "text-emerald-500" : ""}`} />
                                    </motion.div>
                                    <AnimatedCounter count={targetPost.repostsCount || 0} />
                                  </button>
                                </div>

                                <div className="flex items-center gap-4">
                                  {/* Bookmark */}
                                  <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); handleBookmarkPost(targetPost.id); }}
                                    className={`flex items-center gap-1.5 transition-colors ${targetPost.isBookmarked ? "text-amber-500 hover:text-amber-600" : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"}`}
                                  >
                                    <motion.div
                                      whileTap={{ scale: 1.3 }}
                                      transition={{ type: "spring", stiffness: 450, damping: 12 }}
                                    >
                                      <Bookmark className={`w-4 h-4 ${targetPost.isBookmarked ? "fill-amber-500 text-amber-500" : ""}`} />
                                    </motion.div>
                                  </button>

                                  {/* Share */}
                                  <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); handleSharePost(targetPost); }}
                                    className="flex items-center gap-1.5 transition-colors text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                                  >
                                    <motion.div
                                      whileTap={{ scale: 0.9 }}
                                    >
                                      <Share2 className="w-4 h-4" />
                                    </motion.div>
                                  </button>
                                </div>
                              </div>

                              {/* Hızlı Yorum Yazma Formu */}
                              {showCommentInput[targetPost.id] && (
                                <div onClick={(e) => e.stopPropagation()} className="mt-4 border-t border-black/5 dark:border-white/5 pt-4 flex flex-col gap-3">
                                  <textarea
                                    placeholder="Yanıtını paylaş..."
                                    value={newCommentText[targetPost.id] || ""}
                                    onChange={(e) => setNewCommentText(prev => ({ ...prev, [targetPost.id]: e.target.value }))}
                                    className="w-full text-xs rounded-xl px-4 py-3 bg-neutral-100 dark:bg-neutral-800 outline-none border border-transparent focus:border-blue-500/20 text-neutral-800 dark:text-white resize-none font-sans min-h-[50px]"
                                    autoFocus
                                  />

                                  {/* Görsel Önizleme */}
                                  {commentAttachedImage[targetPost.id] && (
                                    <div className="relative rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 max-h-[150px] bg-black/5 dark:bg-white/5 flex items-center justify-center group/img self-start max-w-full my-1">
                                      <img src={commentAttachedImage[targetPost.id]!} alt="Yüklenen görsel" className="max-h-[150px] object-contain rounded-2xl" />
                                      <button
                                        type="button"
                                        onClick={() => setCommentAttachedImage(prev => ({ ...prev, [targetPost.id]: null }))}
                                        className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white rounded-full p-1 transition-all shadow-md"
                                        title="Görseli kaldır"
                                      >
                                        <X size={12} />
                                      </button>
                                    </div>
                                  )}

                                  {/* Eser/Bölüm Tavsiye Rozeti */}
                                  {(commentAttachedWork[targetPost.id] || commentAttachedEntry[targetPost.id]) && (
                                    <div className="flex items-center gap-2 self-start bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/20 rounded-xl px-2.5 py-1 text-[10px] font-semibold my-1">
                                      <BookOpen size={12} className="shrink-0" />
                                      <span>
                                        Ekli: {commentAttachedEntry[targetPost.id] ? `"${commentAttachedEntry[targetPost.id].title}" (Bölüm)` : `"${commentAttachedWork[targetPost.id]?.title}" (Eser)`}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setCommentAttachedWork(prev => ({ ...prev, [targetPost.id]: null }))
                                          setCommentAttachedEntry(prev => ({ ...prev, [targetPost.id]: null }))
                                        }}
                                        className="hover:bg-blue-500/20 rounded-full p-0.5 transition-colors ml-1"
                                      >
                                        <X size={10} />
                                      </button>
                                    </div>
                                  )}

                                  {/* Anket Oluşturucu */}
                                  {commentShowPollBuilder[targetPost.id] && (
                                    <div className="rounded-xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 p-3 flex flex-col gap-2 my-1">
                                      <div className="flex items-center justify-between border-b border-black/5 dark:border-white/5 pb-1">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-500">Anket Oluştur</span>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setCommentShowPollBuilder(prev => ({ ...prev, [targetPost.id]: false }))
                                            setCommentPollQuestion(prev => ({ ...prev, [targetPost.id]: "" }))
                                            setCommentPollOptions(prev => ({ ...prev, [targetPost.id]: ["", ""] }))
                                          }}
                                          className="hover:bg-black/10 dark:hover:bg-white/10 rounded-full p-0.5 transition-colors"
                                        >
                                          <X size={14} />
                                        </button>
                                      </div>

                                      <input
                                        type="text"
                                        placeholder="Bir soru sor..."
                                        value={commentPollQuestion[targetPost.id] || ""}
                                        onChange={(e) => setCommentPollQuestion(prev => ({ ...prev, [targetPost.id]: e.target.value }))}
                                        className="bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold rounded-lg px-3 py-1.5 border border-transparent focus:border-blue-500/30 outline-none text-neutral-800 dark:text-white"
                                      />

                                      <div className="flex flex-col gap-1.5">
                                        {(commentPollOptions[targetPost.id] || ["", ""]).map((option, index) => (
                                          <div key={index} className="flex items-center gap-1.5">
                                            <input
                                              type="text"
                                              placeholder={`Seçenek ${index + 1}`}
                                              value={option}
                                              onChange={(e) => handleCommentPollOptionChange(targetPost.id, index, e.target.value)}
                                              className="flex-1 bg-neutral-100 dark:bg-neutral-800 text-[10px] rounded-lg px-3 py-1.5 border border-transparent focus:border-blue-500/30 outline-none text-neutral-800 dark:text-white"
                                            />
                                            {(commentPollOptions[targetPost.id] || ["", ""]).length > 2 && (
                                              <button
                                                type="button"
                                                onClick={() => handleCommentRemovePollOption(targetPost.id, index)}
                                                className="text-red-500 hover:bg-red-500/10 rounded-lg p-1.5 transition-colors"
                                              >
                                                <X size={12} />
                                              </button>
                                            )}
                                          </div>
                                        ))}
                                      </div>

                                      {(commentPollOptions[targetPost.id] || ["", ""]).length < 4 && (
                                        <button
                                          type="button"
                                          onClick={() => handleCommentAddPollOption(targetPost.id)}
                                          className="self-start flex items-center gap-1 text-[10px] font-semibold text-blue-500 hover:text-blue-400 bg-blue-500/5 hover:bg-blue-500/10 px-2.5 py-1 rounded-lg transition-all"
                                        >
                                          <Plus size={10} /> Seçenek Ekle
                                        </button>
                                      )}
                                    </div>
                                  )}

                                  {/* Alt Araç Barı ve Gönder Butonu */}
                                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/5 dark:border-white/5">
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => openCommentLibraryPicker(targetPost.id)}
                                        className="flex items-center gap-1 px-2.5 py-1 rounded-full dark:bg-white/10 bg-black/5 hover:bg-black/10 dark:hover:bg-white/20 transition-all font-semibold text-[10px] text-neutral-700 dark:text-neutral-200"
                                      >
                                        <Library size={11} />
                                        <span>Eser</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => {
                                          activeCommentUploadPostId.current = targetPost.id;
                                          commentImageInputRef.current?.click();
                                        }}
                                        disabled={commentUploadingImage[targetPost.id]}
                                        className={`flex items-center gap-1 px-2.5 py-1 rounded-full transition-all font-semibold text-[10px] ${commentAttachedImage[targetPost.id] ? "bg-blue-600 text-white" : "dark:bg-white/10 bg-black/5 hover:bg-black/10 dark:hover:bg-white/20 text-neutral-700 dark:text-neutral-200"}`}
                                      >
                                        {commentUploadingImage[targetPost.id] ? (
                                          <Loader2 className="w-2.5 h-2.5 animate-spin" />
                                        ) : (
                                          <ImageIcon size={11} />
                                        )}
                                        <span>{commentUploadingImage[targetPost.id] ? "..." : "Görsel"}</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => setCommentShowPollBuilder(prev => ({ ...prev, [targetPost.id]: !prev[targetPost.id] }))}
                                        className={`flex items-center gap-1 px-2.5 py-1 rounded-full transition-all font-semibold text-[10px] ${commentShowPollBuilder[targetPost.id] ? "bg-blue-600 text-white" : "dark:bg-white/10 bg-black/5 hover:bg-black/10 dark:hover:bg-white/20 text-neutral-700 dark:text-neutral-200"}`}
                                      >
                                        <BarChart3 size={11} />
                                        <span>Anket</span>
                                      </button>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => handlePublishComment(targetPost.id)}
                                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1 transition-all hover:scale-105 active:scale-95 cursor-pointer"
                                    >
                                      <span>Yanıtla</span>
                                      <SendHorizontal size={11} />
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </React.Fragment>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-20 text-center dark:bg-white/5 bg-black/5 rounded-3xl p-6">
                    <AlertCircle className="w-12 h-12 text-neutral-400 mb-3" />
                    <h3 className="font-bold text-lg">Gönderi Bulunmuyor</h3>
                    <p className="text-sm text-neutral-500 dark:text-neutral-400 max-w-sm mt-1">Bu kategoride henüz bir gönderi bulunmuyor. İlk paylaşımı sen yapabilirsin!</p>
                  </div>
                )}
              </div>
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

      {/* Yorum Görsel Yükleme Butonu ve Gizli Input */}
      <input
        type="file"
        ref={commentImageInputRef}
        onChange={(e) => {
          if (activeCommentUploadPostId.current) {
            handleCommentImageUpload(activeCommentUploadPostId.current, e);
          }
        }}
        accept="image/*"
        className="hidden"
      />

      {/* KÜTÜPHANE SEÇİCİ MODAL (Pop-up overlay) */}
      <AnimatePresence>
        {showLibraryPicker && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLibraryPicker(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-lg bg-neutral-100 dark:bg-neutral-900 border-2 dark:border-white/10 border-black/10 rounded-3xl p-6 shadow-2xl z-10 max-h-[80vh] flex flex-col"
            >
              <div className="flex items-center justify-between border-b dark:border-white/5 border-black/5 pb-4 mb-4">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <Library className="text-blue-500" />
                  Kütüphanemden Eser Ekle
                </h3>
                <button
                  type="button"
                  onClick={() => setShowLibraryPicker(false)}
                  className="hover:bg-black/10 dark:hover:bg-white/10 rounded-full p-1 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-3">
                {loadingLibrary ? (
                  <div className="flex items-center justify-center py-10">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                  </div>
                ) : libraryWorks.length > 0 ? (
                  libraryWorks.map((work) => (
                    <div key={work.id} className="border dark:border-white/5 border-black/5 rounded-2xl p-4 bg-black/5 dark:bg-white/5 flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-bold text-sm text-neutral-800 dark:text-white">{work.title}</h4>
                          <span className="text-[10px] uppercase font-bold text-blue-500 capitalize">{work.category}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (libraryPickerActiveCommentPostId) {
                              setCommentAttachedWork(prev => ({ ...prev, [libraryPickerActiveCommentPostId]: work }))
                              setCommentAttachedEntry(prev => ({ ...prev, [libraryPickerActiveCommentPostId]: null }))
                              setLibraryPickerActiveCommentPostId(null)
                              toast({ title: "Seçildi", description: `"${work.title}" eseri yoruma eklendi.` })
                            } else {
                              setAttachedWork(work)
                              setAttachedEntry(null)
                              toast({ title: "Seçildi", description: `"${work.title}" eseri gönderiye eklendi.` })
                            }
                            setShowLibraryPicker(false)
                          }}
                          className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-1.5 rounded-xl transition-all"
                        >
                          Eseri Seç
                        </button>
                      </div>

                      {work.entries && work.entries.length > 0 && (
                        <div className="mt-2 border-t dark:border-white/5 border-black/5 pt-2 flex flex-col gap-2">
                          <span className="text-[10px] font-bold text-neutral-400">Bölümler:</span>
                          <div className="flex flex-col gap-1.5 pl-2">
                            {work.entries.map((entry: any) => (
                              <div key={entry.id} className="flex items-center justify-between text-xs py-1 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg px-2">
                                <span className="text-neutral-700 dark:text-neutral-300 font-medium">
                                  {entry.title}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (libraryPickerActiveCommentPostId) {
                                      setCommentAttachedWork(prev => ({ ...prev, [libraryPickerActiveCommentPostId]: work }))
                                      setCommentAttachedEntry(prev => ({ ...prev, [libraryPickerActiveCommentPostId]: entry }))
                                      setLibraryPickerActiveCommentPostId(null)
                                      toast({ title: "Seçildi", description: `"${entry.title}" bölümü yoruma eklendi.` })
                                    } else {
                                      setAttachedWork(work)
                                      setAttachedEntry(entry)
                                      toast({ title: "Seçildi", description: `"${entry.title}" bölümü gönderiye eklendi.` })
                                    }
                                    setShowLibraryPicker(false)
                                  }}
                                  className="text-blue-500 hover:underline font-bold text-xs"
                                >
                                  Bölümü Seç
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-10 text-neutral-500 text-sm">
                    Kütüphanenizde henüz kendi yazdığınız bir eser bulunmuyor.
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* TWITTER TARZI RESİM GÖSTERİCİ MODAL (Media View Theater) */}
      <AnimatePresence>
        {activeMediaPostId && (() => {
          const mainPost = posts.find(p => p.id === activeMediaPostId);
          if (!mainPost) return null;
          const targetPost = mainPost.repostOf || mainPost;
          
          return (
            <div className="fixed inset-0 z-50 bg-black/95 flex flex-col md:flex-row overflow-hidden select-none">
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
                    onClick={() => handleLikePost(targetPost.id)}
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
                    onClick={() => handleRepostPost(targetPost.id)}
                    className={`flex items-center gap-2 ${targetPost.isReposted ? "text-emerald-500" : "text-white/60 hover:text-white"}`}
                  >
                    <Repeat2 className="w-5 h-5" />
                    <span className="text-sm font-bold">{targetPost.repostsCount || 0}</span>
                  </button>

                  <button
                    onClick={() => handleBookmarkPost(targetPost.id)}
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
                    <span className="text-[10px] text-neutral-400 font-semibold">{formatRelativeTime(mainPost.createdAt)}</span>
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
                  {loadingMediaComments ? (
                    <div className="flex flex-col items-center justify-center py-10 gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                      <span className="text-xs text-neutral-500">Yanıtlar yükleniyor...</span>
                    </div>
                  ) : mediaComments.length > 0 ? (
                    mediaComments.map((comment) => (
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
