"use client"

import * as React from "react"
import { useSession, signIn } from "next-auth/react"
import { 
  PencilLine, Eye, Sparkles, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, ChartLine, 
  SendHorizontal, Hash, Image as ImageIcon, Compass, Megaphone, 
  FolderKanban, Settings, Heart, Repeat2, MessageCircle, Bookmark, 
  Share2, BarChart3, Plus, X, Check, BookOpen, Trash2, Library,
  Loader2, AlertCircle, User, Book as BookIcon, MapPin, FolderHeart, PlusCircle, AtSign, Film
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import dynamic from "next/dynamic"
import StickyBox from "react-sticky-box"
import { CommunityLeftSidebar } from "@/components/community/CommunityLeftSidebar"
import { PostComposeAIAssistant } from "@/components/community/PostComposeAIAssistant"
import { useToast } from "@/components/ui/use-toast"
import {
  LibraryWorkPickerModal,
  ArtistPickerModal,
  BookPickerModal,
  RoutePickerModal,
  CollectionPickerModal,
} from "@/components/community/ContentAttachmentPickers"
import { AttachedContentCards, AttachedComposerBadges, ComposerImagesPreview, PostImagesGrid } from "@/components/community/AttachedContentCards"
import { formatRelativeTime } from "@/lib/utils"
import { libraryCategoryLabels } from "@/lib/community-library-types"
import { PostMarkdownContent } from "@/components/community/PostMarkdownContent"
import { MediaPickerPopover } from "@/components/clubs/MediaPickerPopover"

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
  attachedArtist?: { id: string; name: string; image: string | null; content_tr?: string | null } | null
  attachedBook?: { id: string; name: string; image: string | null; artist?: { id: string; name: string } | null } | null
  attachedRoute?: { id: string; title: string; description: string | null; markerCount?: number; user?: { id: string; name: string | null } | null } | null
  attachedCollection?: { id: string; title: string; description: string | null; banner: string | null; itemCount?: number; user?: { id: string; name: string | null } | null } | null
  club?: { id: string; name: string; logo: string | null } | null
  likesCount: number
  isLiked: boolean
  commentsCount: number
  tags: string[]
  poll: PostPoll | null
  image?: string | null
  images?: string[]
  isBookmarked: boolean
  isReposted: boolean
  repostsCount: number
  repostOf?: Post | null
  isComment?: boolean
  isCommentRepost?: boolean
  views?: number
  postId?: string | null
  replyToUsername?: string | null
  replyToUserId?: string | null
}

interface Comment {
  id: string
  content: string
  createdAt: string
  author: PostAuthor
  image?: string | null
  images?: string[]
  attachedWork?: { id: string; title: string; category: string; description: string | null } | null
  attachedEntry?: { id: string; title: string; season?: number | null; episode?: number | null; pageNumber?: number | null } | null
  attachedArtist?: { id: string; name: string; image: string | null; content_tr?: string | null } | null
  attachedBook?: { id: string; name: string; image: string | null; artist?: { id?: string; name: string } | null } | null
  attachedRoute?: { id: string; title: string; description: string | null; markerCount?: number; user?: { id?: string; name: string | null } | null } | null
  attachedCollection?: { id: string; title: string; description: string | null; banner: string | null; itemCount?: number; user?: { id?: string; name: string | null } | null } | null
  poll?: PostPoll | null
  likesCount?: number
  isLiked?: boolean
  bookmarksCount?: number
  isBookmarked?: boolean
  repostsCount?: number
  isReposted?: boolean
  repliesCount?: number
  parentId?: string | null
}

// Sağ Sidebar bileşeni (Dinamik etiketlerle)
interface RecommendedUser {
  id: string
  name: string
  username: string
  image: string | null
  verified: boolean
  followerCount: number
}

// Sağ Sidebar bileşeni (Dinamik etiketlerle)
const RightSidebarContent = ({ trendingTags }: { trendingTags: any[] }) => {
  const { data: session } = useSession()
  const { toast } = useToast()
  const [recommendedUsers, setRecommendedUsers] = React.useState<RecommendedUser[]>([])
  const [loading, setLoading] = React.useState(true)
  const [followingStates, setFollowingStates] = React.useState<Record<string, boolean>>({})
  const [togglingStates, setTogglingStates] = React.useState<Record<string, boolean>>({})

  React.useEffect(() => {
    const fetchRecommendations = async () => {
      try {
        const res = await fetch("/api/users/recommend")
        const data = await res.json()
        if (res.ok && data.users) {
          setRecommendedUsers(data.users)
        }
      } catch (err) {
        console.error("Error fetching recommendations:", err)
      } finally {
        setLoading(false)
      }
    }
    fetchRecommendations()
  }, [])

  const handleFollowToggle = async (userId: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!session) {
      toast({
        title: "Giriş Yapmalısınız",
        description: "Kullanıcıları takip etmek için lütfen giriş yapın.",
        variant: "destructive",
      })
      return
    }

    if (togglingStates[userId]) return

    setTogglingStates(prev => ({ ...prev, [userId]: true }))
    const isFollowing = followingStates[userId] || false

    try {
      const res = await fetch(`/api/users/${userId}/follow`, {
        method: isFollowing ? "DELETE" : "POST",
      })
      const data = await res.json()
      if (res.ok) {
        setFollowingStates(prev => ({ ...prev, [userId]: !isFollowing }))
        toast({
          title: !isFollowing ? "Takip Edildi" : "Takip Bırakıldı",
          description: !isFollowing ? "Kullanıcı başarıyla takip edildi." : "Kullanıcı takipten çıkarıldı.",
        })
      } else {
        toast({
          title: "Hata",
          description: data.error || "İşlem gerçekleştirilemedi.",
          variant: "destructive"
        })
      }
    } catch (err) {
      console.error(err)
      toast({
        title: "Hata",
        description: "Bir bağlantı hatası oluştu.",
        variant: "destructive"
      })
    } finally {
      setTogglingStates(prev => ({ ...prev, [userId]: false }))
    }
  }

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
                <li key={tag.id} className="dark:bg-blue-500/15 bg-blue-100 dark:hover:bg-blue-500/25 hover:bg-blue-200 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl min-w-0">
                  <div className="flex items-center justify-between gap-4 w-full min-w-0">
                    <div className="flex flex-col min-w-0 flex-1">
                      <h3 className="text-base font-medium truncate w-full">#{tag.name}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex items-center gap-1">
                          <Eye size={12} className="dark:text-neutral-400 text-neutral-500" />
                          <span className="text-xs dark:text-neutral-400 text-neutral-500">{formatCount(tag.useCount)} paylaşım</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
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
              {loading ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="w-6 h-6 animate-spin text-neutral-500" />
                </div>
              ) : recommendedUsers.length > 0 ? (
                recommendedUsers.map((user) => (
                  <Link key={user.id} href={`/kullanicilar/${user.id}`}>
                    <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between hover:scale-[1.02] active:scale-98 transition-all cursor-pointer min-w-0">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        {user.image ? (
                          <div className="relative w-10 h-10 rounded-full overflow-hidden flex-shrink-0">
                            <Image
                              src={user.image}
                              alt={user.name}
                              fill
                              className="object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-full dark:bg-white bg-black flex items-center justify-center flex-shrink-0">
                            <span className="dark:text-black text-white font-bold text-base">
                              {user.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                        )}
                        <div className="flex flex-col min-w-0 flex-1">
                          <div className="flex items-center gap-1 min-w-0">
                            <h3 className="text-sm font-medium truncate dark:text-white text-neutral-900">
                              {user.name}
                            </h3>
                            {user.verified && (
                              <Check size={14} className="text-blue-500 flex-shrink-0" />
                            )}
                          </div>
                          <p className="text-xs dark:text-neutral-400 text-neutral-500 truncate">
                            @{user.username}
                          </p>
                        </div>
                      </div>
                      
                      {/* Follow Button */}
                      {session?.user?.id !== user.id && (
                        <button
                          onClick={(e) => handleFollowToggle(user.id, e)}
                          disabled={togglingStates[user.id]}
                          className={`ml-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex-shrink-0 ${
                            followingStates[user.id]
                              ? "bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-red-100 dark:hover:bg-red-950/30 hover:text-red-600 dark:hover:text-red-400"
                              : "bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
                          }`}
                        >
                          {togglingStates[user.id] ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : followingStates[user.id] ? (
                            "Takipte"
                          ) : (
                            "Takip Et"
                          )}
                        </button>
                      )}
                    </li>
                  </Link>
                ))
              ) : (
                <p className="text-xs text-neutral-500 dark:text-neutral-400 text-center py-2">
                  Önerilecek kullanıcı bulunamadı.
                </p>
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

const renderPostContent = (text: string) => {
  if (!text) return null;
  return <PostMarkdownContent content={text} />;
};

const formatCount = (count: number): string => {
  const val = count || 0
  if (val >= 1000000) {
    return (val / 1000000).toFixed(1).replace(/\.0$/, "") + "M"
  }
  if (val >= 1000) {
    return (val / 1000).toFixed(1).replace(/\.0$/, "") + "K"
  }
  return val.toString()
}

const AnimatedCounter = ({ count, className, containerClass }: { count: number, className?: string, containerClass?: string }) => {
  return (
    <span className={`inline-flex items-center overflow-hidden h-5 relative select-none ${containerClass || ""}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={count}
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -12, opacity: 0 }}
          transition={{ type: "spring", stiffness: 350, damping: 20 }}
          className={className || "font-bold font-sans text-xs tracking-tight"}
        >
          {formatCount(count)}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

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



const shortenName = (name: string | null | undefined): string => {
  if (!name) return ""
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 3) {
    return `${parts[0]} ${parts[parts.length - 1]}`
  }
  return name
}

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
    const parts = text.split(/(#[a-zA-Z0-9ığüşöçİĞÜŞÖÇ_]+|@[a-zA-Z0-9ığüşöçİĞÜŞÖÇ_.-]+)/g);
    return (
      <>
        {parts.map((part, i) => {
          if (part.startsWith("#")) {
            return (
              <span key={i} className="text-blue-500 dark:text-blue-400 font-normal">
                {part}
              </span>
            );
          }
          if (part.startsWith("@")) {
            return (
              <span key={i} className="text-blue-500 dark:text-blue-400 font-normal">
                {part}
              </span>
            );
          }
          return part;
        })}
        {text.endsWith("\n") && " "}
      </>
    );
  };

  const [mobileRightSidebarOpen, setMobileRightSidebarOpen] = React.useState(false)
  const [activeTab, setActiveTab] = React.useState<string>("all") // "all", "KESFET", "DUYURU", "PROJE"
  const [posts, setPosts] = React.useState<Post[]>([])
  const [loadingPosts, setLoadingPosts] = React.useState<boolean>(true)
  const [page, setPage] = React.useState<number>(1)
  const [hasMore, setHasMore] = React.useState<boolean>(false)
  const [loadingMore, setLoadingMore] = React.useState<boolean>(false)
  const loadMoreRef = React.useRef<HTMLDivElement>(null)
  
  // Post paylaşım alanı stateleri
  const [content, setContent] = React.useState<string>("")
  const [category, setCategory] = React.useState<string>("KESFET")
  const [attachedWork, setAttachedWork] = React.useState<LibraryWork | null>(null)
  const [attachedEntry, setAttachedEntry] = React.useState<LibraryEntry | null>(null)
  const [attachedArtist, setAttachedArtist] = React.useState<any | null>(null)
  const [attachedBook, setAttachedBook] = React.useState<any | null>(null)
  const [attachedRoute, setAttachedRoute] = React.useState<any | null>(null)
  const [attachedCollection, setAttachedCollection] = React.useState<any | null>(null)
  const [clubId, setClubId] = React.useState<string>("")
  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false)
  
  // İçerik seçici modalları ve dropdown
  const [showContentDropdown, setShowContentDropdown] = React.useState<boolean>(false)
  const [showArtistPicker, setShowArtistPicker] = React.useState<boolean>(false)
  const [showBookPicker, setShowBookPicker] = React.useState<boolean>(false)
  const [showRoutePicker, setShowRoutePicker] = React.useState<boolean>(false)
  const [showCollectionPicker, setShowCollectionPicker] = React.useState<boolean>(false)
  const contentDropdownRef = React.useRef<HTMLDivElement>(null)

  const clearAllAttachments = () => {
    setAttachedWork(null)
    setAttachedEntry(null)
    setAttachedArtist(null)
    setAttachedBook(null)
    setAttachedRoute(null)
    setAttachedCollection(null)
    setPickerTarget("main")
  }

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (contentDropdownRef.current && !contentDropdownRef.current.contains(event.target as Node)) {
        setShowContentDropdown(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])
  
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

  // Kullanıcı (@mention) otomatik tamamlama stateleri
  const [mentionQuery, setMentionQuery] = React.useState<string>("")
  const [showMentionSuggestions, setShowMentionSuggestions] = React.useState<boolean>(false)
  const [mentionSuggestions, setMentionSuggestions] = React.useState<any[]>([])
  const [mentionStartPos, setMentionStartPos] = React.useState<number>(0)

  // Görsel yükleme stateleri (Çoklu görsel - maks 4)
  const [attachedImages, setAttachedImages] = React.useState<string[]>([])
  const [uploadingImage, setUploadingImage] = React.useState<boolean>(false)
  const imageInputRef = React.useRef<HTMLInputElement>(null)

  // GIF seçici stateleri ("main" | "media" | inline post comment)
  const [gifPickerTarget, setGifPickerTarget] = React.useState<"main" | "media" | { type: "inline"; postId: string } | null>(null)

  // Yan panel popüler etiketler
  const [trendingTags, setTrendingTags] = React.useState<any[]>([])

  const [showCommentInput, setShowCommentInput] = React.useState<{ [postId: string]: boolean }>({})
  const [newCommentText, setNewCommentText] = React.useState<{ [postId: string]: string }>({})

  // Comment draft attachment states mapped by postId (Çoklu görsel - maks 4)
  const [commentAttachedImages, setCommentAttachedImages] = React.useState<Record<string, string[]>>({})
  const [commentUploadingImage, setCommentUploadingImage] = React.useState<Record<string, boolean>>({})
  const [commentShowPollBuilder, setCommentShowPollBuilder] = React.useState<Record<string, boolean>>({})
  const [commentPollQuestion, setCommentPollQuestion] = React.useState<Record<string, string>>({})
  const [commentPollOptions, setCommentPollOptions] = React.useState<Record<string, string[]>>({})
  const [commentAttachedWork, setCommentAttachedWork] = React.useState<Record<string, any | null>>({})
  const [commentAttachedEntry, setCommentAttachedEntry] = React.useState<Record<string, any | null>>({})
  const [commentAttachedArtist, setCommentAttachedArtist] = React.useState<Record<string, any | null>>({})
  const [commentAttachedBook, setCommentAttachedBook] = React.useState<Record<string, any | null>>({})
  const [commentAttachedRoute, setCommentAttachedRoute] = React.useState<Record<string, any | null>>({})
  const [commentAttachedCollection, setCommentAttachedCollection] = React.useState<Record<string, any | null>>({})
  const [commentContentDropdown, setCommentContentDropdown] = React.useState<Record<string, boolean>>({})
  const [libraryPickerActiveCommentPostId, setLibraryPickerActiveCommentPostId] = React.useState<string | null>(null)
  const activeCommentUploadPostId = React.useRef<string | null>(null)
  const commentImageInputRef = React.useRef<HTMLInputElement>(null)

  const [activeMediaPostId, setActiveMediaPostId] = React.useState<string | null>(null)
  const [activeMediaImageIndex, setActiveMediaImageIndex] = React.useState<number>(0)
  const [mediaComments, setMediaComments] = React.useState<Comment[]>([])
  const [loadingMediaComments, setLoadingMediaComments] = React.useState(false)
  const [mediaCommentText, setMediaCommentText] = React.useState("")
  const [mediaReplyToComment, setMediaReplyToComment] = React.useState<Comment | null>(null)
  
  // Dedicated states for media modal comment editor
  const [libraryPickerSource, setLibraryPickerSource] = React.useState<"main" | "comment" | "media">("main")
  const [pickerTarget, setPickerTarget] = React.useState<"main" | "media" | { type: "inline", postId: string }>("main")
  const [mediaContentDropdown, setMediaContentDropdown] = React.useState<boolean>(false)
  const [mediaAttachedWork, setMediaAttachedWork] = React.useState<any | null>(null)
  const [mediaAttachedEntry, setMediaAttachedEntry] = React.useState<any | null>(null)
  const [mediaAttachedArtist, setMediaAttachedArtist] = React.useState<any | null>(null)
  const [mediaAttachedBook, setMediaAttachedBook] = React.useState<any | null>(null)
  const [mediaAttachedRoute, setMediaAttachedRoute] = React.useState<any | null>(null)
  const [mediaAttachedCollection, setMediaAttachedCollection] = React.useState<any | null>(null)
  const [mediaShowPollBuilder, setMediaShowPollBuilder] = React.useState<boolean>(false)
  const [mediaPollQuestion, setMediaPollQuestion] = React.useState<string>("")
  const [mediaPollOptions, setMediaPollOptions] = React.useState<string[]>(["", ""])
  const [mediaAttachedImages, setMediaAttachedImages] = React.useState<string[]>([])
  const [mediaUploadingImage, setMediaUploadingImage] = React.useState<boolean>(false)
  const mediaImageInputRef = React.useRef<HTMLInputElement | null>(null)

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
      const targetPost = mainPost?.repostOf || mainPost;
      
      if (targetPost) {
        const actualPostId = targetPost.isComment ? targetPost.postId : targetPost.id;
        const parentId = targetPost.isComment ? targetPost.id : null;
        
        let url = `/api/community/posts/${actualPostId}/comments`;
        if (parentId) {
          url += `?parentId=${parentId}`;
        }
        
        fetch(url)
          .then(res => res.json())
          .then(data => {
            if (data.comments) {
              setMediaComments(data.comments)
            }
          })
          .catch(err => console.error(err))
          .finally(() => setLoadingMediaComments(false))
      } else {
        setLoadingMediaComments(false)
      }
    } else {
      setMediaComments([])
    }
  }, [activeMediaPostId])

  const getMediaTargetPost = () => {
    if (!activeMediaPostId) return null
    const foundPost = posts.find(p => p.id === activeMediaPostId || p.repostOf?.id === activeMediaPostId)
    if (foundPost) {
      if (foundPost.repostOf && foundPost.repostOf.id === activeMediaPostId) {
        return foundPost.repostOf
      }
      return foundPost.repostOf || foundPost
    }
    const foundComment = mediaComments.find(c => c.id === activeMediaPostId)
    if (foundComment) {
      return {
        id: foundComment.id,
        content: foundComment.content,
        createdAt: foundComment.createdAt,
        image: foundComment.image,
        images: foundComment.images,
        author: foundComment.author,
        attachedWork: foundComment.attachedWork,
        attachedEntry: foundComment.attachedEntry,
        attachedArtist: foundComment.attachedArtist,
        attachedBook: foundComment.attachedBook,
        attachedRoute: foundComment.attachedRoute,
        attachedCollection: foundComment.attachedCollection,
        poll: foundComment.poll,
        likesCount: foundComment.likesCount || 0,
        isLiked: foundComment.isLiked || false,
        commentsCount: foundComment.repliesCount || 0,
        isBookmarked: foundComment.isBookmarked || false,
        isReposted: foundComment.isReposted || false,
        repostsCount: foundComment.repostsCount || 0,
        isComment: true,
      } as any as Post
    }
    return null
  }

  const handleMediaImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    if (mediaAttachedImages.length >= 4) {
      toast({ title: "Limit", description: "En fazla 4 görsel ekleyebilirsiniz." })
      return
    }

    const availableSlots = 4 - mediaAttachedImages.length
    const filesToUpload = files.slice(0, availableSlots)

    setMediaUploadingImage(true)
    try {
      const uploadPromises = filesToUpload.map(async (file) => {
        const formDataUpload = new FormData()
        formDataUpload.append("image", file)
        formDataUpload.append("entityId", "temp-media-comment-" + Date.now())
        formDataUpload.append("entityType", "COMMUNITY_POST_COMMENT")
        formDataUpload.append("purpose", "COMMENT_IMAGE")

        const response = await fetch("/api/upload", {
          method: "POST",
          body: formDataUpload,
        })
        if (!response.ok) throw new Error("Görsel yüklenemedi.")
        const data = await response.json()
        return data.url
      })

      const uploadedUrls = (await Promise.all(uploadPromises)).filter(Boolean)
      if (uploadedUrls.length > 0) {
        setMediaAttachedImages(prev => [...prev, ...uploadedUrls].slice(0, 4))
        toast({
          title: "Görseller Eklendi",
          description: `${uploadedUrls.length} görsel yoruma iliştirildi.`,
        })
      }
    } catch (err: any) {
      toast({
        title: "Hata",
        description: err.message || "Görsel yüklenirken bir hata oluştu.",
        variant: "destructive",
      })
    } finally {
      setMediaUploadingImage(false)
      if (mediaImageInputRef.current) mediaImageInputRef.current.value = ""
    }
  }

  const handleMediaAddPollOption = () => {
    if (mediaPollOptions.length < 4) {
      setMediaPollOptions([...mediaPollOptions, ""])
    }
  }

  const handleMediaRemovePollOption = (index: number) => {
    if (mediaPollOptions.length > 2) {
      setMediaPollOptions(mediaPollOptions.filter((_, i) => i !== index))
    }
  }

  const handleMediaPollOptionChange = (index: number, val: string) => {
    const updated = [...mediaPollOptions]
    updated[index] = val
    setMediaPollOptions(updated)
  }

  const handlePublishMediaComment = async (postId: string) => {
    const isTextEmpty = mediaCommentText.trim() === ""
    const isPollActive = mediaShowPollBuilder && mediaPollQuestion.trim() !== ""
    const hasImage = mediaAttachedImages.length > 0
    const hasAttached = !!mediaAttachedWork || !!mediaAttachedEntry || !!mediaAttachedArtist || !!mediaAttachedBook || !!mediaAttachedRoute || !!mediaAttachedCollection

    if (isTextEmpty && !isPollActive && !hasImage && !hasAttached) return

    const targetPost = getMediaTargetPost()
    const actualPostId = targetPost?.isComment ? targetPost.postId : targetPost?.id
    const parentId = mediaReplyToComment ? mediaReplyToComment.id : (targetPost?.isComment ? targetPost.id : null)

    if (!actualPostId) return

    try {
      const res = await fetch(`/api/community/posts/${actualPostId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          content: mediaCommentText,
          images: mediaAttachedImages,
          image: mediaAttachedImages.length === 1 ? mediaAttachedImages[0] : (mediaAttachedImages.length > 1 ? JSON.stringify(mediaAttachedImages) : null),
          attachedWorkId: mediaAttachedWork?.id || null,
          attachedEntryId: mediaAttachedEntry?.id || null,
          attachedArtistId: mediaAttachedArtist?.id || null,
          attachedBookId: mediaAttachedBook?.id || null,
          attachedRouteId: mediaAttachedRoute?.id || null,
          attachedCollectionId: mediaAttachedCollection?.id || null,
          parentId,
          poll: isPollActive ? {
            question: mediaPollQuestion,
            options: mediaPollOptions.filter(o => o.trim() !== "")
          } : null,
        }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setMediaComments(prev => [data.comment, ...prev])
        setMediaCommentText("")
        setMediaReplyToComment(null)
        setMediaAttachedImages([])
        setMediaAttachedWork(null)
        setMediaAttachedEntry(null)
        setMediaAttachedArtist(null)
        setMediaAttachedBook(null)
        setMediaAttachedRoute(null)
        setMediaAttachedCollection(null)
        setMediaShowPollBuilder(false)
        setMediaPollQuestion("")
        setMediaPollOptions(["", ""])
        
        setPosts(prev => prev.map(p => {
          if (p.id === activeMediaPostId || p.id === postId) {
            return {
              ...p,
              commentsCount: p.commentsCount + 1,
              repostOf: p.repostOf ? {
                ...p.repostOf,
                commentsCount: p.repostOf.commentsCount + 1
              } : null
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
      } else {
        toast({ title: "Hata", description: data.error || "Yorum eklenemedi.", variant: "destructive" })
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleLikeComment = async (commentId: string) => {
    try {
      const res = await fetch(`/api/community/comments/${commentId}/like`, { method: "POST" })
      const data = await res.json()
      if (res.ok && data.success) {
        setMediaComments(prev => prev.map(c => {
          if (c.id === commentId) {
            return {
              ...c,
              isLiked: data.liked,
              likesCount: data.liked ? (c.likesCount || 0) + 1 : (c.likesCount || 1) - 1
            }
          }
          return c
        }))
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleRepostComment = async (commentId: string) => {
    try {
      const res = await fetch(`/api/community/comments/${commentId}/repost`, { method: "POST" })
      const data = await res.json()
      if (res.ok && data.success) {
        toast({ title: "Başarılı", description: data.message })
        setMediaComments(prev => prev.map(c => {
          if (c.id === commentId) {
            return {
              ...c,
              isReposted: data.isReposted,
              repostsCount: data.isReposted ? (c.repostsCount || 0) + 1 : (c.repostsCount || 1) - 1
            }
          }
          return c
        }))
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleBookmarkComment = async (commentId: string) => {
    try {
      const res = await fetch(`/api/community/comments/${commentId}/bookmark`, { method: "POST" })
      const data = await res.json()
      if (res.ok && data.success) {
        toast({ title: "Başarılı", description: data.message })
        setMediaComments(prev => prev.map(c => {
          if (c.id === commentId) {
            return {
              ...c,
              isBookmarked: data.isBookmarked
            }
          }
          return c
        }))
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleShareComment = async (comment: any) => {
    const shareUrl = `${window.location.origin}/topluluk/${comment.postId || comment.id}`
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${comment.author.name} Yanıtı`,
          text: comment.content,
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

  const handleVoteCommentPoll = async (commentId: string, optionId: string) => {
    if (!session) {
      toast({
        title: "Giriş Yapmalısınız",
        description: "Oy kullanmak için lütfen giriş yapın.",
        variant: "destructive",
      })
      return
    }

    try {
      const res = await fetch(`/api/community/comments/${commentId}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optionId }),
      })

      if (!res.ok) {
        const errData = await res.json()
        throw new Error(errData.error || "Oy kaydedilemedi.")
      }

      const data = await res.json()
      if (data.success) {
        setMediaComments((prevComments) =>
          prevComments.map((c) =>
            c.id === commentId ? { ...c, poll: data.poll } : c
          )
        )
        toast({
          title: "Oyunuz Kaydedildi",
          description: "Anket oylaması başarıyla güncellendi.",
        })
      }
    } catch (err: any) {
      toast({
        title: "Hata",
        description: err.message || "Bir hata oluştu.",
        variant: "destructive",
      })
    }
  }



  // Verileri yükle
  const fetchPosts = React.useCallback(async (pageNum: number = 1, isLoadMore: boolean = false) => {
    if (isLoadMore) {
      setLoadingMore(true)
    } else {
      setLoadingPosts(true)
    }
    try {
      const res = await fetch(`/api/community/posts?category=${activeTab}&page=${pageNum}&limit=10&_t=${Date.now()}`, { cache: "no-store" })
      const data = await res.json()
      if (res.ok && data.posts) {
        if (isLoadMore) {
          setPosts(prev => {
            const existingIds = new Set(prev.map(p => p.id))
            const newPosts = data.posts.filter((p: Post) => !existingIds.has(p.id))
            return [...prev, ...newPosts]
          })
        } else {
          setPosts(data.posts)
        }
        setHasMore(!!data.hasMore)
      } else {
        toast({ title: "Hata", description: data.error || "Gönderiler yüklenemedi.", variant: "destructive" })
      }
    } catch (err) {
      console.error(err)
      toast({ title: "Hata", description: "Bir bağlantı hatası oluştu.", variant: "destructive" })
    } finally {
      setLoadingPosts(false)
      setLoadingMore(false)
    }
  }, [activeTab, toast])

  // Kategori değiştiğinde sayfa numarasını ve listeyi sıfırla
  React.useEffect(() => {
    if (status === "authenticated") {
      setPage(1)
      fetchPosts(1, false)
    }
  }, [activeTab, status])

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
      fetchManagedClubs()
      fetchTrendingTags()

      // Poll posts and tags every 5 seconds for real-time updates
      const interval = setInterval(() => {
        fetch(`/api/community/posts?category=${activeTab}&page=1&limit=10&_t=${Date.now()}`, { cache: "no-store" })
          .then(res => res.json())
          .then(data => {
            if (data.posts) {
              setPosts(prev => {
                const updated = [...prev]
                data.posts.forEach((newPost: Post) => {
                  const existingIndex = updated.findIndex(p => p.id === newPost.id)
                  if (existingIndex !== -1) {
                    updated[existingIndex] = {
                      ...newPost,
                      isLiked: updated[existingIndex].isLiked
                    }
                  } else {
                    updated.unshift(newPost)
                  }
                })
                return updated
              })
            }
          })
          .catch(err => console.error("Polling posts failed:", err))

        fetchTrendingTags()
      }, 5000)

      return () => clearInterval(interval)
    }
  }, [status, activeTab, fetchManagedClubs, fetchTrendingTags])

  // Sonsuz Kaydırma (Infinite Scroll) için Ref Takibi
  React.useEffect(() => {
    if (!hasMore || loadingPosts || loadingMore) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          const nextPage = page + 1
          setPage(nextPage)
          fetchPosts(nextPage, true)
        }
      },
      { threshold: 0.1 }
    )

    const currentRef = loadMoreRef.current
    if (currentRef) {
      observer.observe(currentRef)
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef)
      }
    }
  }, [hasMore, page, loadingPosts, loadingMore, fetchPosts])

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

  // Kullanıcı (@mention) otomatik arama tetikleyicisi
  React.useEffect(() => {
    if (showMentionSuggestions) {
      fetch(`/api/users/mention?q=${encodeURIComponent(mentionQuery)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.users) {
            setMentionSuggestions(data.users)
          }
        })
        .catch((err) => console.error("Error autocomplete mentions:", err))
    } else {
      setMentionSuggestions([])
    }
  }, [showMentionSuggestions, mentionQuery])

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

  // Textarea yazma takibi, # ve @ kontrolü
  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value
    setContent(val)

    const selectionStart = e.target.selectionStart
    const textBeforeCursor = val.slice(0, selectionStart)
    const lastHashIndex = textBeforeCursor.lastIndexOf("#")
    const lastAtIndex = textBeforeCursor.lastIndexOf("@")

    if (lastAtIndex > lastHashIndex && lastAtIndex !== -1) {
      const textAfterAt = textBeforeCursor.slice(lastAtIndex + 1)
      if (!/\s/.test(textAfterAt)) {
        setMentionQuery(textAfterAt)
        setShowMentionSuggestions(true)
        setShowTagSuggestions(false)
        setMentionStartPos(lastAtIndex)
        return
      }
    } else if (lastHashIndex !== -1) {
      const textAfterHash = textBeforeCursor.slice(lastHashIndex + 1)
      // Boşluk veya satır sonu yoksa etiket yazılıyordur
      if (!/\s/.test(textAfterHash)) {
        setTagQuery(textAfterHash)
        setShowTagSuggestions(true)
        setShowMentionSuggestions(false)
        setSelectionStartPos(lastHashIndex)
        return
      }
    }
    setShowTagSuggestions(false)
    setShowMentionSuggestions(false)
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

  // Kullanıcı (@mention) seçme işlemi
  const selectMentionSuggestion = (user: { name: string; username: string }) => {
    if (!textareaRef.current) return
    const selectionStart = textareaRef.current.selectionStart
    const before = content.slice(0, mentionStartPos)
    const after = content.slice(selectionStart)
    const mentionText = user.username || (user.name ? user.name.replace(/\s+/g, "_") : "uye")
    const newContent = `${before}@${mentionText} ${after}`
    setContent(newContent)
    setShowMentionSuggestions(false)
    textareaRef.current.focus()
  }

  // Kütüphane Eserlerini Yükle (Modal açıldığında)
  const openLibraryPicker = async (source: "main" | "comment" | "media" = "main") => {
    setLibraryPickerSource(source)
    if (source === "main" || source === "media") {
      setLibraryPickerActiveCommentPostId(null)
    }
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

  // Görsel yükleme işlemi (Çoklu görsel - maks 4)
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    if (attachedImages.length >= 4) {
      toast({ title: "Limit", description: "En fazla 4 görsel ekleyebilirsiniz.", variant: "default" })
      return
    }

    const availableSlots = 4 - attachedImages.length
    const filesToUpload = files.slice(0, availableSlots)

    setUploadingImage(true)
    try {
      const uploadPromises = filesToUpload.map(async (file) => {
        const formDataUpload = new FormData()
        formDataUpload.append("image", file)
        formDataUpload.append("entityId", "temp-post-" + Date.now())
        formDataUpload.append("entityType", "COMMUNITY_POST")
        formDataUpload.append("purpose", "POST_IMAGE")

        const response = await fetch("/api/upload", {
          method: "POST",
          body: formDataUpload,
        })

        if (!response.ok) {
          throw new Error("Görsel yüklenemedi.")
        }

        const data = await response.json()
        return data.url
      })

      const uploadedUrls = (await Promise.all(uploadPromises)).filter(Boolean)
      if (uploadedUrls.length > 0) {
        setAttachedImages((prev) => [...prev, ...uploadedUrls].slice(0, 4))
        toast({ title: "Başarılı", description: `${uploadedUrls.length} görsel gönderiye eklendi.` })
      }
    } catch (error: any) {
      toast({ title: "Hata", description: error.message || "Görsel yüklenirken bir hata oluştu.", variant: "destructive" })
    } finally {
      setUploadingImage(false)
      if (imageInputRef.current) imageInputRef.current.value = ""
    }
  }

  // Paylaşma işlemi
  const handlePublishPost = async () => {
    if (!content.trim() && !showPollBuilder && attachedImages.length === 0 && !attachedWork && !attachedArtist && !attachedBook && !attachedRoute && !attachedCollection) {
      toast({ title: "Uyarı", description: "Gönderi içeriği, görsel, anket veya edebi içerik eklemelisiniz.", variant: "default" })
      return
    }

    setIsSubmitting(true)

    const finalImageString = attachedImages.length === 1 ? attachedImages[0] : (attachedImages.length > 1 ? JSON.stringify(attachedImages) : null)

    const payload = {
      content,
      category,
      attachedWorkId: attachedWork?.id || null,
      attachedEntryId: attachedEntry?.id || null,
      attachedArtistId: attachedArtist?.id || null,
      attachedBookId: attachedBook?.id || null,
      attachedRouteId: attachedRoute?.id || null,
      attachedCollectionId: attachedCollection?.id || null,
      clubId: category === "PROJE" ? clubId : null,
      poll: showPollBuilder && pollQuestion.trim() !== "" ? {
        question: pollQuestion,
        options: pollOptions.filter(o => o.trim() !== "")
      } : null,
      images: attachedImages,
      image: finalImageString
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

        // Yeni gönderiyi anında akışın en üstüne ekle (sayfa yenilenene kadar üstte kalsın)
        if (data.post) {
          const postTags = content.match(/#([a-zA-Z0-9ığüşöçİĞÜŞÖÇ_]+)/g)?.map((t) => t.substring(1)) || []
          const createdPost: Post = {
            id: data.post.id,
            content: data.post.content || content,
            category: data.post.category || category,
            createdAt: data.post.createdAt || new Date().toISOString(),
            author: {
              id: session?.user?.id || "",
              name: session?.user?.name || "Ben",
              username: session?.user?.email ? session.user.email.split("@")[0] : "edebi_uye",
              image: session?.user?.image || null,
            },
            attachedWork: attachedWork ? {
              id: attachedWork.id,
              title: attachedWork.title,
              category: attachedWork.category,
              description: attachedWork.description
            } : null,
            attachedEntry: attachedEntry ? {
              id: attachedEntry.id,
              title: attachedEntry.title,
              season: attachedEntry.season,
              episode: attachedEntry.episode,
              pageNumber: attachedEntry.pageNumber
            } : null,
            attachedArtist: attachedArtist || null,
            attachedBook: attachedBook || null,
            attachedRoute: attachedRoute || null,
            attachedCollection: attachedCollection || null,
            club: category === "PROJE" && clubId ? managedClubs.find(c => c.id === clubId) || null : null,
            likesCount: 0,
            isLiked: false,
            commentsCount: 0,
            tags: postTags,
            poll: showPollBuilder && pollQuestion.trim() !== "" ? {
              id: "poll-" + data.post.id,
              question: pollQuestion,
              options: pollOptions.filter(o => o.trim() !== "").map((label, idx) => ({
                id: `opt-${data.post.id}-${idx}`,
                label,
                percentage: 0,
                voteCount: 0,
              })),
              totalVotes: 0,
              userVoteOptionId: null,
            } : null,
            image: finalImageString,
            images: attachedImages,
            isBookmarked: false,
            isReposted: false,
            repostsCount: 0,
            views: 0,
          }

          setPosts((prev) => [createdPost, ...prev])
        }

        // Formu temizle
        setContent("")
        clearAllAttachments()
        setShowPollBuilder(false)
        setPollQuestion("")
        setPollOptions(["", ""])
        setAttachedImages([])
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
  const handleLikePost = async (postId: string, isComment?: boolean) => {
    try {
      const url = isComment 
        ? `/api/community/comments/${postId}/like`
        : `/api/community/posts/${postId}/like`;
      const res = await fetch(url, { method: "POST" })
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

  const handleRepostPost = async (postId: string, isComment?: boolean) => {
    try {
      const url = isComment
        ? `/api/community/comments/${postId}/repost`
        : `/api/community/posts/${postId}/repost`;
      const res = await fetch(url, { method: "POST" })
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

  const handleBookmarkPost = async (postId: string, isComment?: boolean) => {
    try {
      const url = isComment
        ? `/api/community/comments/${postId}/bookmark`
        : `/api/community/posts/${postId}/bookmark`;
      const res = await fetch(url, { method: "POST" })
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
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    const currentImages = commentAttachedImages[postId] || []
    if (currentImages.length >= 4) {
      toast({ title: "Limit", description: "En fazla 4 görsel ekleyebilirsiniz." })
      return
    }

    const availableSlots = 4 - currentImages.length
    const filesToUpload = files.slice(0, availableSlots)

    setCommentUploadingImage(prev => ({ ...prev, [postId]: true }))
    try {
      const uploadPromises = filesToUpload.map(async (file) => {
        const formDataUpload = new FormData()
        formDataUpload.append("image", file)
        formDataUpload.append("entityId", "temp-comment-" + Date.now())
        formDataUpload.append("entityType", "COMMUNITY_POST_COMMENT")
        formDataUpload.append("purpose", "COMMENT_IMAGE")

        const response = await fetch("/api/upload", {
          method: "POST",
          body: formDataUpload,
        })

        if (!response.ok) {
          throw new Error("Görsel yüklenemedi.")
        }

        const data = await response.json()
        return data.url
      })

      const uploadedUrls = (await Promise.all(uploadPromises)).filter(Boolean)
      if (uploadedUrls.length > 0) {
        setCommentAttachedImages(prev => ({
          ...prev,
          [postId]: [...(prev[postId] || []), ...uploadedUrls].slice(0, 4)
        }))
        toast({
          title: "Görseller Eklendi",
          description: `${uploadedUrls.length} görsel yoruma iliştirildi.`,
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
      if (commentImageInputRef.current) commentImageInputRef.current.value = ""
    }
  }

  const openCommentLibraryPicker = async (postId: string) => {
    setLibraryPickerSource("comment")
    setLibraryPickerActiveCommentPostId(postId)
    setPickerTarget({ type: "inline", postId })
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

  const handlePublishComment = async (targetPost: Post, parentFeedPostId: string) => {
    const keyId = targetPost.id
    const content = newCommentText[keyId] || ""
    const imgs = commentAttachedImages[keyId] || []
    const work = commentAttachedWork[keyId] || null
    const entry = commentAttachedEntry[keyId] || null
    const artist = commentAttachedArtist[keyId] || null
    const book = commentAttachedBook[keyId] || null
    const route = commentAttachedRoute[keyId] || null
    const col = commentAttachedCollection[keyId] || null
    const pollActive = commentShowPollBuilder[keyId] || false
    const pollQ = commentPollQuestion[keyId] || ""
    const pollOpts = commentPollOptions[keyId] || ["", ""]

    const isTextEmpty = content.trim() === ""
    const isPollActive = pollActive && pollQ.trim() !== ""
    const hasImage = imgs.length > 0
    const hasAttached = !!work || !!entry || !!artist || !!book || !!route || !!col

    if (isTextEmpty && !isPollActive && !hasImage && !hasAttached) return

    const actualPostId = targetPost.isComment ? targetPost.postId : targetPost.id
    const parentId = targetPost.isComment ? targetPost.id : null

    if (!actualPostId) return

    try {
      const res = await fetch(`/api/community/posts/${actualPostId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          images: imgs,
          image: imgs.length === 1 ? imgs[0] : (imgs.length > 1 ? JSON.stringify(imgs) : null),
          attachedWorkId: work?.id || null,
          attachedEntryId: entry?.id || null,
          attachedArtistId: artist?.id || null,
          attachedBookId: book?.id || null,
          attachedRouteId: route?.id || null,
          attachedCollectionId: col?.id || null,
          parentId,
          poll: isPollActive ? {
            question: pollQ,
            options: pollOpts.filter(o => o.trim() !== "")
          } : null,
        }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setPosts(prev => prev.map(p => {
          if (p.id === parentFeedPostId) {
            return { 
              ...p, 
              commentsCount: p.commentsCount + 1,
              repostOf: p.repostOf ? {
                ...p.repostOf,
                commentsCount: p.repostOf.commentsCount + 1
              } : null
            }
          }
          if (p.id === keyId) {
            return { ...p, commentsCount: p.commentsCount + 1 }
          }
          if (p.repostOf && p.repostOf.id === keyId) {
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
        setNewCommentText(prev => ({ ...prev, [keyId]: "" }))
        setShowCommentInput(prev => ({ ...prev, [keyId]: false }))
        setCommentAttachedImages(prev => ({ ...prev, [keyId]: [] }))
        setCommentAttachedWork(prev => ({ ...prev, [keyId]: null }))
        setCommentAttachedEntry(prev => ({ ...prev, [keyId]: null }))
        setCommentAttachedArtist(prev => ({ ...prev, [keyId]: null }))
        setCommentAttachedBook(prev => ({ ...prev, [keyId]: null }))
        setCommentAttachedRoute(prev => ({ ...prev, [keyId]: null }))
        setCommentAttachedCollection(prev => ({ ...prev, [keyId]: null }))
        setCommentShowPollBuilder(prev => ({ ...prev, [keyId]: false }))
        setCommentPollQuestion(prev => ({ ...prev, [keyId]: "" }))
        setCommentPollOptions(prev => ({ ...prev, [keyId]: ["", ""] }))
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
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-2xl transition-all"
        >
          Giriş Yap
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="pb-24">
        <section id="hero" className="flex mx-auto items-start justify-between max-w-[98.6rem] min-h-[40vh] px-0 sm:px-10">
          <div className="flex flex-col lg:flex-row relative gap-6 w-full">
            {/* Sol Taraf */}
            <div className="hidden lg:block lg:w-80 lg:shrink-0">
              <StickyBox offsetTop={24} offsetBottom={24} className="flex flex-col gap-6">
                <CommunityLeftSidebar />
              </StickyBox>
            </div>

            {/* Mobil Sağ Sidebar Dropdown */}
            <div className="lg:hidden w-full px-5 sm:px-0">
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
            <div className="w-full lg:flex-1 lg:min-w-0 flex flex-col gap-6 mt-5 lg:mt-0">
              <div className="w-full flex items-start justify-between px-5 sm:px-0">
                <div>
                  <h1 className="text-4xl font-bold">Topluluk Akışı</h1>
                  <p className="text-sm dark:text-neutral-400 text-neutral-500">Edebi Haritam topluluğunun güncel paylaşımlarını takip edebilirsin.</p>
                </div>
              </div>

              {/* Gönderi Paylaşma Kutusu */}
              <div className="w-full relative z-30">
                <div className="rounded-none sm:rounded-3xl border-y-2 sm:border-2 border-black/5 dark:border-white/5 dark:bg-white/5 bg-black/5 p-5 backdrop-blur-lg relative z-30">
                  <div className="flex gap-4">
                    {/* Sol Sütun: Avatar */}
                    <div className="shrink-0">
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold text-sm select-none">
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
                          className="absolute inset-0 px-4 py-3 text-base font-sans font-normal leading-relaxed tracking-normal text-neutral-900 dark:text-white pointer-events-none select-none overflow-y-auto border border-transparent whitespace-pre-wrap break-words m-0"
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
                          className="w-full bg-transparent resize-none outline-none text-base font-sans font-normal leading-relaxed tracking-normal text-neutral-900 dark:text-white caret-neutral-900 dark:caret-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 overflow-y-auto relative z-10 p-0 m-0 border-0"
                          style={{ WebkitTextFillColor: content ? "transparent" : "initial" }}
                          placeholder="Bugün edebiyat adına ne paylaşmak istersin? (Etiket için #, kullanıcı için @)"
                          aria-label="Topluluk paylaşımı yaz"
                        />

                        {/* Tag autocomplete öneri listesi */}
                        <AnimatePresence>
                          {showTagSuggestions && tagSuggestions.length > 0 && (
                            <motion.div
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: 10 }}
                              className="absolute z-50 left-4 bottom-full mb-2 min-w-[200px] rounded-2xl border-2 dark:border-white/10 border-black/10 bg-neutral-100 dark:bg-neutral-900 p-2 backdrop-blur-xl flex flex-col gap-1 max-h-48 overflow-y-auto shadow-xl"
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
                                  <span className="text-[10px] opacity-75">{formatCount(tag.useCount)} kullanım</span>
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Mention autocomplete öneri listesi */}
                        <AnimatePresence>
                          {showMentionSuggestions && mentionSuggestions.length > 0 && (
                            <motion.div
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: 10 }}
                              className="absolute z-50 left-4 bottom-full mb-2 min-w-[200px] rounded-2xl border-2 dark:border-white/10 border-black/10 bg-neutral-100 dark:bg-neutral-900 p-2 backdrop-blur-xl flex flex-col gap-1 max-h-48 overflow-y-auto shadow-xl"
                            >
                              <div className="px-2 py-1 text-[10px] uppercase font-bold tracking-widest text-neutral-400">
                                Kullanıcı Önerileri
                              </div>
                              {mentionSuggestions.map((u) => (
                                <button
                                  type="button"
                                  key={u.id}
                                  onClick={() => selectMentionSuggestion(u)}
                                  className="w-full flex items-center justify-between text-left text-xs font-semibold hover:bg-blue-600 hover:text-white p-2 rounded-xl transition-all group"
                                >
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <span className="text-blue-500 group-hover:text-white font-bold">@</span>
                                    <span className="truncate">{u.name}</span>
                                  </div>
                                  <span className="text-[10px] opacity-75 shrink-0">@{u.username}</span>
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* Görsel Yükleme Butonu ve Gizli Input (Çoklu Seçim) */}
                      <input
                        type="file"
                        ref={imageInputRef}
                        onChange={handleImageUpload}
                        accept="image/*"
                        multiple
                        className="hidden"
                      />

                      {/* Yüklenen Görseller Önizlemesi (Çoklu Görsel) */}
                      <ComposerImagesPreview
                        images={attachedImages}
                        onRemoveImage={(idx) => setAttachedImages(prev => prev.filter((_, i) => i !== idx))}
                      />

                      {/* Ekli Edebi İçerik Önizlemesi */}
                      <AttachedComposerBadges
                        attachedWork={attachedWork}
                        attachedEntry={attachedEntry}
                        attachedArtist={attachedArtist}
                        attachedBook={attachedBook}
                        attachedRoute={attachedRoute}
                        attachedCollection={attachedCollection}
                        onRemoveWork={() => { setAttachedWork(null); setAttachedEntry(null); }}
                        onRemoveArtist={() => setAttachedArtist(null)}
                        onRemoveBook={() => setAttachedBook(null)}
                        onRemoveRoute={() => setAttachedRoute(null)}
                        onRemoveCollection={() => setAttachedCollection(null)}
                      />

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
                      <div className="flex flex-wrap items-center justify-between gap-3 relative z-30">
                        <div className="flex flex-wrap items-center gap-2">
                          {/* İçerik Ekle Dropdown Menüsü */}
                          <div className="relative z-50" ref={contentDropdownRef}>
                            <button
                              type="button"
                              onClick={() => setShowContentDropdown(!showContentDropdown)}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all font-semibold text-xs ${
                                showContentDropdown || attachedWork || attachedArtist || attachedBook || attachedRoute || attachedCollection
                                  ? "bg-blue-600 text-white shadow-sm"
                                  : "dark:bg-white/10 bg-black/5 hover:bg-black/10 dark:hover:bg-white/20 text-neutral-700 dark:text-neutral-200"
                              }`}
                            >
                              <PlusCircle size={13} />
                              <span>İçerik Ekle</span>
                              <ChevronDown size={12} className={`transition-transform duration-200 ${showContentDropdown ? "rotate-180" : ""}`} />
                            </button>

                            <AnimatePresence>
                              {showContentDropdown && (
                                <motion.div
                                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                                  transition={{ duration: 0.15 }}
                                  className="absolute top-full left-0 mt-2 z-[100] min-w-[220px] w-max rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-neutral-900 p-2 shadow-2xl backdrop-blur-2xl flex flex-col gap-1 ring-1 ring-black/5 dark:ring-white/10"
                                >
                                  {/* 1. Kütüphaneden Eser Ekle -> VIOLET */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowContentDropdown(false);
                                      setPickerTarget("main");
                                      setLibraryPickerActiveCommentPostId(null);
                                      openLibraryPicker("main");
                                    }}
                                    className="w-full flex items-center gap-2.5 text-left text-xs font-semibold px-3 py-2 hover:bg-violet-600 hover:text-white rounded-xl transition-all text-neutral-800 dark:text-neutral-200 group"
                                  >
                                    <div className="p-1 rounded-lg bg-violet-500/10 text-violet-500 group-hover:bg-white/20 group-hover:text-white transition-colors">
                                      <Library size={13} />
                                    </div>
                                    <span>Kütüphaneden Eser Ekle</span>
                                  </button>

                                  {/* 2. Yazar Ekle -> BLUE */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowContentDropdown(false);
                                      setPickerTarget("main");
                                      setShowArtistPicker(true);
                                    }}
                                    className="w-full flex items-center gap-2.5 text-left text-xs font-semibold px-3 py-2 hover:bg-blue-600 hover:text-white rounded-xl transition-all text-neutral-800 dark:text-neutral-200 group"
                                  >
                                    <div className="p-1 rounded-lg bg-blue-500/10 text-blue-500 group-hover:bg-white/20 group-hover:text-white transition-colors">
                                      <User size={13} />
                                    </div>
                                    <span>Yazar Ekle</span>
                                  </button>

                                  {/* 3. Kitap Ekle -> ORANGE */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowContentDropdown(false);
                                      setPickerTarget("main");
                                      setShowBookPicker(true);
                                    }}
                                    className="w-full flex items-center gap-2.5 text-left text-xs font-semibold px-3 py-2 hover:bg-orange-600 hover:text-white rounded-xl transition-all text-neutral-800 dark:text-neutral-200 group"
                                  >
                                    <div className="p-1 rounded-lg bg-orange-500/10 text-orange-500 group-hover:bg-white/20 group-hover:text-white transition-colors">
                                      <BookIcon size={13} />
                                    </div>
                                    <span>Kitap Ekle</span>
                                  </button>

                                  {/* 4. Rota Ekle -> GREEN */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowContentDropdown(false);
                                      setPickerTarget("main");
                                      setShowRoutePicker(true);
                                    }}
                                    className="w-full flex items-center gap-2.5 text-left text-xs font-semibold px-3 py-2 hover:bg-emerald-600 hover:text-white rounded-xl transition-all text-neutral-800 dark:text-neutral-200 group"
                                  >
                                    <div className="p-1 rounded-lg bg-emerald-500/10 text-emerald-500 group-hover:bg-white/20 group-hover:text-white transition-colors">
                                      <Compass size={13} />
                                    </div>
                                    <span>Rota Ekle</span>
                                  </button>

                                  {/* 5. Koleksiyon Ekle -> NEUTRAL */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowContentDropdown(false);
                                      setPickerTarget("main");
                                      setShowCollectionPicker(true);
                                    }}
                                    className="w-full flex items-center gap-2.5 text-left text-xs font-semibold px-3 py-2 hover:bg-neutral-700 dark:hover:bg-neutral-800 hover:text-white rounded-xl transition-all text-neutral-800 dark:text-neutral-200 group"
                                  >
                                    <div className="p-1 rounded-lg bg-neutral-500/10 text-neutral-500 group-hover:bg-white/20 group-hover:text-white transition-colors">
                                      <FolderHeart size={13} />
                                    </div>
                                    <span>Koleksiyon Ekle</span>
                                  </button>

                                  {/* 6. GIF Ekle -> PURPLE */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowContentDropdown(false);
                                      setGifPickerTarget("main");
                                    }}
                                    className="w-full flex items-center gap-2.5 text-left text-xs font-semibold px-3 py-2 hover:bg-purple-600 hover:text-white rounded-xl transition-all text-neutral-800 dark:text-neutral-200 group"
                                  >
                                    <div className="p-1 rounded-lg bg-purple-500/10 text-purple-500 group-hover:bg-white/20 group-hover:text-white transition-colors">
                                      <Film size={13} />
                                    </div>
                                    <span>GIF Ekle</span>
                                  </button>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>

                          {/* Görsel Ekle */}
                          <button
                            type="button"
                            onClick={() => imageInputRef.current?.click()}
                            disabled={uploadingImage}
                            title="Görsel Ekle (Maks 4)"
                            aria-label="Görsel Ekle"
                            className={`flex items-center justify-center p-2 rounded-full transition-all ${
                              attachedImages.length > 0
                                ? "bg-blue-600 text-white shadow-sm"
                                : "dark:bg-white/10 bg-black/5 hover:bg-black/10 dark:hover:bg-white/20 text-neutral-700 dark:text-neutral-200"
                            }`}
                          >
                            {uploadingImage ? (
                              <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                            ) : (
                              <ImageIcon size={15} />
                            )}
                          </button>

                          {/* GIF Ekle Butonu */}
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => setGifPickerTarget(gifPickerTarget === "main" ? null : "main")}
                              title="GIF Ekle"
                              aria-label="GIF Ekle"
                              className={`flex items-center justify-center p-2 rounded-full transition-all ${
                                attachedImages.some(img => img.includes(".gif") || img.includes("giphy") || img.includes("tenor")) || gifPickerTarget === "main"
                                  ? "bg-blue-600 text-white shadow-sm"
                                  : "dark:bg-white/10 bg-black/5 hover:bg-black/10 dark:hover:bg-white/20 text-neutral-700 dark:text-neutral-200"
                              }`}
                            >
                              <Film size={15} />
                            </button>

                            {gifPickerTarget === "main" && (
                              <MediaPickerPopover
                                isOpen={true}
                                onClose={() => setGifPickerTarget(null)}
                                position="bottom"
                                onSelectGif={(url) => {
                                  if (attachedImages.length >= 4) {
                                    toast({ title: "Limit", description: "En fazla 4 görsel ekleyebilirsiniz." });
                                    return;
                                  }
                                  setAttachedImages(prev => [...prev, url].slice(0, 4));
                                  setGifPickerTarget(null);
                                  toast({ title: "GIF Eklendi", description: "Animasyonlu GIF gönderinize eklendi." });
                                }}
                                hideStickersTab={true}
                              />
                            )}
                          </div>

                          {/* Anket Butonu */}
                          <button
                            type="button"
                            onClick={() => setShowPollBuilder(!showPollBuilder)}
                            title="Anket Ekle"
                            aria-label="Anket Ekle"
                            className={`flex items-center justify-center p-2 rounded-full transition-all ${
                              showPollBuilder
                                ? "bg-blue-600 text-white shadow-sm"
                                : "dark:bg-white/10 bg-black/5 hover:bg-black/10 dark:hover:bg-white/20 text-neutral-700 dark:text-neutral-200"
                            }`}
                          >
                            <BarChart3 size={15} />
                          </button>

                          {/* AI Asistanı */}
                          <PostComposeAIAssistant
                            content={content}
                            setContent={setContent}
                            disabled={isSubmitting}
                            compact={false}
                            position="bottom"
                          />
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
              <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between px-5 sm:px-0">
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
                  <li className={`p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 hover:rounded-3xl group-hover:rounded-3xl group-hover:mr-2 cursor-pointer ${activeTab === "DUYURU" ? "bg-blue-600 text-white" : "dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10"}`}>
                    <button onClick={() => setActiveTab("DUYURU")} className="flex items-center gap-2 w-full text-base font-medium">
                      <Megaphone size={20} />
                      <span>Duyurular</span>
                    </button>
                  </li>
                  <li className={`rounded-r-3xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 hover:rounded-3xl group-hover:rounded-3xl group-hover:mr-2 cursor-pointer ${activeTab === "PROJE" ? "bg-blue-600 text-white" : "dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10"}`}>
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
                  <>
                    <div className="rounded-none sm:rounded-3xl border-y-2 sm:border-2 border-black/5 dark:border-white/5 dark:bg-white/5 bg-black/5 backdrop-blur-lg overflow-hidden flex flex-col">
                      <AnimatePresence initial={false}>
                        {posts.map((post, index) => {
                          const displayPost = post.repostOf || post;
                          const targetPost = displayPost;
                          
                          return (
                            <motion.div
                              key={post.id}
                              initial={{ opacity: 0, y: -30, height: 0 }}
                              animate={{ opacity: 1, y: 0, height: "auto" }}
                              exit={{ opacity: 0, y: -20, height: 0 }}
                              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                              className="overflow-hidden"
                            >
                              {index > 0 && <hr className="border-black/5 dark:border-white/5 mx-6" />}
                          <div 
                            onClick={() => router.push(`/topluluk/${targetPost.id}`)}
                            className={`cursor-pointer flex gap-4 items-start hover:bg-black/5 dark:hover:bg-white/5 transition-colors relative ${post.repostOf ? "pt-6 pb-3 px-6 max-sm:px-5" : "p-6 max-sm:p-5"}`}
                          >
                            {/* Sol Kolon: Profil Resmi */}
                            <div 
                              onClick={(e) => {
                                e.stopPropagation();
                                router.push(`/kullanicilar/${targetPost.author.id}?tab=posts`);
                              }}
                              className="w-12 h-12 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-semibold text-base shrink-0 mt-0.5 hover:opacity-85 transition-opacity cursor-pointer z-10"
                            >
                              {targetPost.author.image ? (
                                <img src={targetPost.author.image} alt={targetPost.author.name} className="w-full h-full object-cover" />
                              ) : (
                                targetPost.author.name.substring(0, 2).toUpperCase()
                              )}
                            </div>

                            {/* Sağ Kolon: Geri Kalan Tüm İçerikler */}
                            <div className="flex-1 flex flex-col gap-4 min-w-0">
                              {post.repostOf && (
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-500 -mb-4">
                                  <Repeat2 size={13} className="text-emerald-500" />
                                  <span 
                                    className="hover:underline cursor-pointer"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      router.push(`/kullanicilar/${post.author.id}?tab=posts`);
                                    }}
                                  >
                                    {shortenName(post.author.name)} Yeniden Paylaştı
                                  </span>
                                </div>
                              )}
                              {/* Üst Kısım: İsimler, Zaman ve Sil Butonu */}
                              <div className="flex items-start justify-start flex-col w-full">
                                
                                <div className="flex items-start justify-between gap-2 w-full min-w-0">
                                  <div className="flex flex-col min-w-0 flex-1">
                                    <div 
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        router.push(`/kullanicilar/${targetPost.author.id}?tab=posts`);
                                      }}
                                      className="flex items-center gap-1.5 min-w-0 hover:opacity-80 cursor-pointer"
                                    >
                                      <span className="text-base font-semibold truncate shrink-0 max-w-[140px] sm:max-w-xs">{shortenName(targetPost.author.name)}</span>
                                      <span className="text-xs text-neutral-500 dark:text-neutral-400 truncate min-w-0">@{targetPost.author.username}</span>
                                    </div>
                                    {(targetPost.category === "DUYURU" || targetPost.category === "PROJE") && (
                                      <div className="mt-1 mb-2 flex">
                                        {targetPost.category === "DUYURU" && (
                                          <span className="text-[10px] font-extrabold uppercase tracking-widest text-rose-600 dark:text-rose-400 bg-rose-200 dark:bg-rose-500/20 px-2.5 py-0.5 rounded-md select-none shrink-0">
                                            Duyuru
                                          </span>
                                        )}
                                        {targetPost.category === "PROJE" && (
                                          <span className="text-[10px] font-extrabold uppercase tracking-widest text-blue-600 dark:text-blue-400 bg-blue-200 dark:bg-blue-500/20 px-2.5 py-0.5 rounded-md select-none shrink-0">
                                            Proje
                                          </span>
                                        )}
                                      </div>
                                    )}
                                    {/* Kime yanıt olarak bilgisi */}
                                    {targetPost.isComment && targetPost.replyToUsername && (
                                      <div className="text-xs text-neutral-500 mt-1 select-none mb-2">
                                        {targetPost.replyToUserId ? (
                                          <>
                                            <span 
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                router.push(`/kullanicilar/${targetPost.replyToUserId}?tab=posts`);
                                              }}
                                              className="text-blue-500 hover:underline cursor-pointer font-semibold"
                                            >
                                              @{targetPost.replyToUsername}
                                            </span>
                                            <span> kullanıcısına yanıt olarak</span>
                                          </>
                                        ) : (
                                          <span>@{targetPost.replyToUsername} kullanıcısına yanıt olarak</span>
                                        )}
                                      </div>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <span className="text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                                      {formatRelativeTime(post.createdAt)}
                                    </span>
                                    {(post.author.id === session?.user?.id || isAdmin) && (
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); handleDeletePost(post.id); }}
                                        className="text-neutral-400 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all"
                                      >
                                        <Trash2 size={15} />
                                      </button>
                                    )}
                                  </div>
                                </div>
                                {/* Metin İçeriği */}
                                {targetPost.content && (
                                  <div className="text-base leading-relaxed text-neutral-900 dark:text-neutral-100 font-sans break-words w-full">
                                    {renderPostContent(targetPost.content)}
                                  </div>
                                )}
                              </div>

                              

                              {/* Görseller */}
                              <PostImagesGrid
                                images={targetPost.images}
                                singleImage={targetPost.image}
                                onImageClick={(url, idx) => {
                                  setActiveMediaPostId(targetPost.id || post.id);
                                  setActiveMediaImageIndex(idx || 0);
                                }}
                              />

                              {/* Ekli Edebi İçerik Kartları */}
                              <AttachedContentCards
                                attachedWork={targetPost.attachedWork}
                                attachedEntry={targetPost.attachedEntry}
                                attachedArtist={targetPost.attachedArtist}
                                attachedBook={targetPost.attachedBook}
                                attachedRoute={targetPost.attachedRoute}
                                attachedCollection={targetPost.attachedCollection}
                              />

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
                                    onClick={(e) => { e.stopPropagation(); handleLikePost(targetPost.id, targetPost.isComment); }}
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
                                    onClick={(e) => { e.stopPropagation(); handleRepostPost(targetPost.id, targetPost.isComment); }}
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
                                    onClick={(e) => { e.stopPropagation(); handleBookmarkPost(targetPost.id, targetPost.isComment); }}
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

                                  {/* Görseller Önizleme (Çoklu Görsel) */}
                                  <ComposerImagesPreview
                                    images={commentAttachedImages[targetPost.id] || []}
                                    onRemoveImage={(idx) => setCommentAttachedImages(prev => ({
                                      ...prev,
                                      [targetPost.id]: (prev[targetPost.id] || []).filter((_, i) => i !== idx)
                                    }))}
                                  />

                                  {/* Ekli Edebi İçerik Rozetleri */}
                                  <AttachedComposerBadges
                                    attachedWork={commentAttachedWork[targetPost.id]}
                                    attachedEntry={commentAttachedEntry[targetPost.id]}
                                    attachedArtist={commentAttachedArtist[targetPost.id]}
                                    attachedBook={commentAttachedBook[targetPost.id]}
                                    attachedRoute={commentAttachedRoute[targetPost.id]}
                                    attachedCollection={commentAttachedCollection[targetPost.id]}
                                    onRemoveWork={() => {
                                      setCommentAttachedWork(prev => ({ ...prev, [targetPost.id]: null }));
                                      setCommentAttachedEntry(prev => ({ ...prev, [targetPost.id]: null }));
                                    }}
                                    onRemoveArtist={() => setCommentAttachedArtist(prev => ({ ...prev, [targetPost.id]: null }))}
                                    onRemoveBook={() => setCommentAttachedBook(prev => ({ ...prev, [targetPost.id]: null }))}
                                    onRemoveRoute={() => setCommentAttachedRoute(prev => ({ ...prev, [targetPost.id]: null }))}
                                    onRemoveCollection={() => setCommentAttachedCollection(prev => ({ ...prev, [targetPost.id]: null }))}
                                  />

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
                                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/5 dark:border-white/5 w-full">
                                    <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                                      {/* İçerik Ekle Dropdown */}
                                      <div className="relative">
                                        <button
                                          type="button"
                                          onClick={() => setCommentContentDropdown(prev => ({ ...prev, [targetPost.id]: !prev[targetPost.id] }))}
                                          className={`flex items-center gap-1 px-2.5 py-1 rounded-full transition-all font-semibold text-[11px] ${
                                            commentAttachedWork[targetPost.id] ||
                                            commentAttachedArtist[targetPost.id] ||
                                            commentAttachedBook[targetPost.id] ||
                                            commentAttachedRoute[targetPost.id] ||
                                            commentAttachedCollection[targetPost.id]
                                              ? "bg-blue-600 text-white"
                                              : "dark:bg-white/10 bg-black/5 hover:bg-black/10 dark:hover:bg-white/20 text-neutral-700 dark:text-neutral-200"
                                          }`}
                                        >
                                          <Library size={12} className="text-blue-500 shrink-0" />
                                          <span>İçerik</span>
                                          <ChevronDown size={10} className={`transition-transform duration-200 shrink-0 ${commentContentDropdown[targetPost.id] ? "rotate-180" : ""}`} />
                                        </button>

                                        <AnimatePresence>
                                          {commentContentDropdown[targetPost.id] && (
                                            <>
                                              <div className="fixed inset-0 z-[110]" onClick={() => setCommentContentDropdown(prev => ({ ...prev, [targetPost.id]: false }))} />
                                              <motion.div
                                                initial={{ opacity: 0, y: 6, scale: 0.95 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={{ opacity: 0, y: 6, scale: 0.95 }}
                                                transition={{ duration: 0.15 }}
                                                className="absolute bottom-full left-0 mb-2 z-[120] min-w-[190px] rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-2xl p-1.5 flex flex-col gap-0.5"
                                              >
                                                {/* 1. Kütüphane -> VIOLET */}
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setCommentContentDropdown(prev => ({ ...prev, [targetPost.id]: false }));
                                                    openCommentLibraryPicker(targetPost.id);
                                                  }}
                                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-violet-500/10 hover:text-violet-600 dark:hover:text-violet-400 transition-colors text-left"
                                                >
                                                  <Library size={13} className="text-violet-500 shrink-0" />
                                                  <span>Kütüphaneden Eser</span>
                                                </button>

                                                {/* 2. Yazar -> BLUE */}
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setCommentContentDropdown(prev => ({ ...prev, [targetPost.id]: false }));
                                                    setPickerTarget({ type: "inline", postId: targetPost.id });
                                                    setShowArtistPicker(true);
                                                  }}
                                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-blue-500/10 hover:text-blue-600 dark:hover:text-blue-400 transition-colors text-left"
                                                >
                                                  <User size={13} className="text-blue-500 shrink-0" />
                                                  <span>Yazar Ekle</span>
                                                </button>

                                                {/* 3. Kitap -> ORANGE */}
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setCommentContentDropdown(prev => ({ ...prev, [targetPost.id]: false }));
                                                    setPickerTarget({ type: "inline", postId: targetPost.id });
                                                    setShowBookPicker(true);
                                                  }}
                                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-orange-500/10 hover:text-orange-600 dark:hover:text-orange-400 transition-colors text-left"
                                                >
                                                  <BookIcon size={13} className="text-orange-500 shrink-0" />
                                                  <span>Kitap Ekle</span>
                                                </button>

                                                {/* 4. Rota -> GREEN */}
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setCommentContentDropdown(prev => ({ ...prev, [targetPost.id]: false }));
                                                    setPickerTarget({ type: "inline", postId: targetPost.id });
                                                    setShowRoutePicker(true);
                                                  }}
                                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-emerald-500/10 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors text-left"
                                                >
                                                  <Compass size={13} className="text-emerald-500 shrink-0" />
                                                  <span>Rota Ekle</span>
                                                </button>

                                                {/* 5. Koleksiyon -> NEUTRAL */}
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setCommentContentDropdown(prev => ({ ...prev, [targetPost.id]: false }));
                                                    setPickerTarget({ type: "inline", postId: targetPost.id });
                                                    setShowCollectionPicker(true);
                                                  }}
                                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-500/10 hover:text-neutral-700 dark:hover:text-neutral-300 transition-colors text-left"
                                                >
                                                  <FolderHeart size={13} className="text-neutral-500 shrink-0" />
                                                  <span>Koleksiyon Ekle</span>
                                                </button>

                                                {/* 6. GIF -> PURPLE */}
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setCommentContentDropdown(prev => ({ ...prev, [targetPost.id]: false }));
                                                    setGifPickerTarget({ type: "inline", postId: targetPost.id });
                                                  }}
                                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-purple-500/10 hover:text-purple-600 dark:hover:text-purple-400 transition-colors text-left"
                                                >
                                                  <Film size={13} className="text-purple-500 shrink-0" />
                                                  <span>GIF Ekle</span>
                                                </button>
                                              </motion.div>
                                            </>
                                          )}
                                        </AnimatePresence>

                                        {typeof gifPickerTarget === "object" && gifPickerTarget?.type === "inline" && gifPickerTarget?.postId === targetPost.id && (
                                          <MediaPickerPopover
                                            isOpen={true}
                                            onClose={() => setGifPickerTarget(null)}
                                            position="top"
                                            onSelectGif={(url) => {
                                              const pId = targetPost.id;
                                              if ((commentAttachedImages[pId] || []).length >= 4) {
                                                toast({ title: "Limit", description: "En fazla 4 görsel ekleyebilirsiniz." });
                                                return;
                                              }
                                              setCommentAttachedImages(prev => ({
                                                ...prev,
                                                [pId]: [...(prev[pId] || []), url].slice(0, 4)
                                              }));
                                              setGifPickerTarget(null);
                                              toast({ title: "GIF Eklendi", description: "Animasyonlu GIF yorumunuza eklendi." });
                                            }}
                                            hideStickersTab={true}
                                          />
                                        )}
                                      </div>

                                      <button
                                        type="button"
                                        onClick={() => {
                                          activeCommentUploadPostId.current = targetPost.id;
                                          commentImageInputRef.current?.click();
                                        }}
                                        disabled={commentUploadingImage[targetPost.id]}
                                        className={`flex items-center gap-1 px-2.5 py-1 rounded-full transition-all font-semibold text-[11px] ${(commentAttachedImages[targetPost.id] || []).length > 0 ? "bg-blue-600 text-white" : "dark:bg-white/10 bg-black/5 hover:bg-black/10 dark:hover:bg-white/20 text-neutral-700 dark:text-neutral-200"}`}
                                      >
                                        {commentUploadingImage[targetPost.id] ? (
                                          <Loader2 className="w-2.5 h-2.5 animate-spin" />
                                        ) : (
                                          <ImageIcon size={12} />
                                        )}
                                        <span>{commentUploadingImage[targetPost.id] ? "..." : "Görsel"}</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => setCommentShowPollBuilder(prev => ({ ...prev, [targetPost.id]: !prev[targetPost.id] }))}
                                        className={`flex items-center gap-1 px-2.5 py-1 rounded-full transition-all font-semibold text-[11px] ${commentShowPollBuilder[targetPost.id] ? "bg-blue-600 text-white" : "dark:bg-white/10 bg-black/5 hover:bg-black/10 dark:hover:bg-white/20 text-neutral-700 dark:text-neutral-200"}`}
                                      >
                                        <BarChart3 size={12} />
                                        <span>Anket</span>
                                      </button>

                                      <PostComposeAIAssistant
                                        content={newCommentText[targetPost.id] || ""}
                                        setContent={(val) => setNewCommentText(prev => ({
                                          ...prev,
                                          [targetPost.id]: typeof val === "function" ? val(prev[targetPost.id] || "") : val
                                        }))}
                                      />
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => handlePublishComment(targetPost, post.id)}
                                      className="px-3.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-full font-semibold text-xs transition-colors"
                                    >
                                      Yanıtla
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
                  {/* Sonsuz Kaydırma Tetikleyici */}
                  {hasMore && (
                    <div ref={loadMoreRef} className="flex justify-center py-6">
                      {loadingMore && <Loader2 className="h-6 w-6 animate-spin text-blue-500" />}
                    </div>
                  )}
                </>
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

      {/* 1. Kütüphane Eseri Seçici Modalı */}
      <LibraryWorkPickerModal
        isOpen={showLibraryPicker}
        onClose={() => setShowLibraryPicker(false)}
        onSelect={(work, entry) => {
          if (pickerTarget === "media" || libraryPickerSource === "media") {
            setMediaAttachedWork(work);
            setMediaAttachedEntry(entry || null);
            toast({
              title: "Seçildi",
              description: entry ? `"${entry.title}" bölümü yoruma eklendi.` : `"${work.title}" eseri yoruma eklendi.`
            });
          } else if (typeof pickerTarget === "object" && pickerTarget?.type === "inline" && pickerTarget.postId) {
            const targetId = pickerTarget.postId;
            setCommentAttachedWork(prev => ({ ...prev, [targetId]: work }));
            setCommentAttachedEntry(prev => ({ ...prev, [targetId]: entry || null }));
            setLibraryPickerActiveCommentPostId(null);
            toast({
              title: "Seçildi",
              description: entry ? `"${entry.title}" bölümü yoruma eklendi.` : `"${work.title}" eseri yoruma eklendi.`
            });
          } else {
            setAttachedWork(work);
            setAttachedEntry(entry || null);
            toast({
              title: "Seçildi",
              description: entry ? `"${entry.title}" bölümü gönderiye eklendi.` : `"${work.title}" eseri gönderiye eklendi.`
            });
          }
        }}
      />

      {/* TWITTER / INSTAGRAM TARZI RESİM GÖSTERİCİ MODAL (Media View Theater) */}
      <AnimatePresence>
        {activeMediaPostId && (() => {
          const targetPost = getMediaTargetPost();
          if (!targetPost) return null;
          
          return (
            <div className="fixed inset-0 z-[100] bg-black/85 dark:bg-black/90 backdrop-blur-md flex items-center justify-center overflow-hidden select-none animate-fade-in">
              
              {/* MOBİL GÖRÜNÜM (md:hidden) -> Dikey, Temiz Akış (Header -> Foto -> Yazı -> Aksiyonlar -> Yorumlar -> Yorum Yazma Kutusu) */}
              <div className="md:hidden flex flex-col w-full h-full bg-white dark:bg-neutral-950 text-neutral-900 dark:text-white select-text">
                {/* 1. Mobil Üst Çubuk (Sabit Header) */}
                <div className="sticky top-0 z-30 flex items-center justify-between px-4 pt-20 pb-3.5 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-xl border-b border-neutral-200 dark:border-neutral-800 shadow-sm shrink-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => setActiveMediaPostId(null)}
                      className="p-2 -ml-1.5 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 transition-colors"
                      title="Kapat"
                    >
                      <X size={20} />
                    </button>

                    {/* Profil Bilgisi */}
                    <div 
                      onClick={() => {
                        setActiveMediaPostId(null);
                        router.push(`/kullanicilar/${targetPost.author.id}?tab=posts`);
                      }}
                      className="flex items-center gap-2.5 min-w-0 cursor-pointer hover:opacity-85"
                    >
                      <div className="w-9 h-9 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-500 shrink-0 ring-1 ring-black/5 dark:ring-white/10">
                        {targetPost.author.image ? (
                          <img src={targetPost.author.image} alt={targetPost.author.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-white text-xs font-bold">
                            {targetPost.author.name.substring(0, 2).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-neutral-900 dark:text-white truncate leading-tight">
                          {shortenName(targetPost.author.name)}
                        </h4>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                          @{targetPost.author.username}
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSharePost(targetPost)}
                    className="p-2 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-400 transition-colors"
                    title="Paylaş"
                  >
                    <Share2 size={18} />
                  </button>
                </div>

                {/* 2. Mobil Kaydırılabilir Gövde (Fotoğraf -> Yazı -> Butonlar -> Yorumlar) */}
                <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-4">
                  {/* Fotoğraflar */}
                  {(() => {
                    const targetImages: string[] = targetPost.images && targetPost.images.length > 0 
                      ? targetPost.images 
                      : (targetPost.image?.startsWith("[") 
                          ? (() => { try { return JSON.parse(targetPost.image); } catch { return [targetPost.image]; } })() 
                          : (targetPost.image ? [targetPost.image] : []));
                    
                    if (targetImages.length === 0) return null;
                    return (
                      <div className="w-full flex flex-col gap-2">
                        {targetImages.map((imgUrl: string, imgIdx: number) => (
                          <div key={imgIdx} className="relative w-full rounded-2xl overflow-hidden bg-neutral-100 dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 flex items-center justify-center shadow-sm">
                            <img 
                              src={imgUrl} 
                              alt={`Gönderi görseli ${imgIdx + 1}`} 
                              className="w-full max-h-[60vh] object-contain"
                            />
                            {targetImages.length > 1 && (
                              <div className="absolute top-3 right-3 bg-black/75 backdrop-blur-md text-white text-[11px] font-bold px-2.5 py-1 rounded-full border border-white/20 shadow-md">
                                {imgIdx + 1} / {targetImages.length}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    );
                  })()}

                  {/* Gönderi Metni */}
                  {targetPost.content && (
                    <div className="text-sm leading-relaxed text-neutral-900 dark:text-neutral-100 font-sans break-words px-0.5">
                      {renderPostContent(targetPost.content)}
                    </div>
                  )}

                  {/* Ekli Edebi İçerik Kartları */}
                  <AttachedContentCards
                    attachedWork={targetPost.attachedWork}
                    attachedEntry={targetPost.attachedEntry}
                    attachedArtist={targetPost.attachedArtist}
                    attachedBook={targetPost.attachedBook}
                    attachedRoute={targetPost.attachedRoute}
                    attachedCollection={targetPost.attachedCollection}
                    compact={true}
                  />

                  {/* Anket */}
                  {targetPost.poll && (
                    <div className="p-3.5 bg-neutral-50 dark:bg-neutral-900/60 rounded-2xl border border-neutral-200 dark:border-neutral-800 flex flex-col gap-2">
                      <p className="font-bold text-xs text-neutral-900 dark:text-white">{targetPost.poll.question}</p>
                      <div className="flex flex-col gap-1.5">
                        {targetPost.poll.options.map((opt: any) => (
                          <div key={opt.id} className="text-xs flex justify-between font-semibold px-2.5 py-1.5 bg-white dark:bg-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-700">
                            <span>{opt.label}</span>
                            <span>%{opt.percentage}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Tarih ve Görüntülenme */}
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5 pt-2 border-t border-neutral-200 dark:border-neutral-800 font-sans">
                    <span>{formatFullDateTime(targetPost.createdAt)}</span>
                    <span>·</span>
                    <span className="font-bold text-neutral-800 dark:text-neutral-200">
                      {formatCount(targetPost.views || 0)}
                    </span>
                    <span>Görüntülenme</span>
                  </div>

                  {/* Aksiyon İstatistikleri */}
                  <div className="flex items-center justify-around py-2 border-y border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 text-xs">
                    <button
                      type="button"
                      onClick={() => handleLikePost(targetPost.id, targetPost.isComment)}
                      className={`flex items-center gap-1.5 font-medium transition-colors ${targetPost.isLiked ? "text-red-500 font-bold" : "hover:text-red-500"}`}
                    >
                      <Heart className={`w-4 h-4 ${targetPost.isLiked ? "fill-red-500 text-red-500" : ""}`} />
                      <span>{targetPost.likesCount || 0}</span>
                    </button>
                    <div className="flex items-center gap-1.5 font-medium">
                      <MessageCircle className="w-4 h-4" />
                      <span>{targetPost.commentsCount || 0}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRepostPost(targetPost.id, targetPost.isComment)}
                      className={`flex items-center gap-1.5 font-medium transition-colors ${targetPost.isReposted ? "text-green-500 font-bold" : "hover:text-green-500"}`}
                    >
                      <Repeat2 className="w-4 h-4" />
                      <span>{targetPost.repostsCount || 0}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBookmarkPost(targetPost.id, targetPost.isComment)}
                      className={`flex items-center gap-1.5 font-medium transition-colors ${targetPost.isBookmarked ? "text-yellow-500 font-bold" : "hover:text-yellow-500"}`}
                    >
                      <Bookmark className={`w-4 h-4 ${targetPost.isBookmarked ? "fill-yellow-500 text-yellow-500" : ""}`} />
                    </button>
                  </div>

                  {/* Yorumlar Listesi (Mobil) */}
                  <div className="space-y-3 pt-2">
                    <h5 className="text-xs font-bold text-neutral-500 uppercase tracking-wider">Yanıtlar ({mediaComments.length})</h5>
                    {loadingMediaComments ? (
                      <div className="flex justify-center py-6">
                        <Loader2 className="w-5 h-5 animate-spin text-neutral-400" />
                      </div>
                    ) : mediaComments.length > 0 ? (
                      mediaComments.map((comment) => (
                        <div key={comment.id} className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-900/50 border border-neutral-200/60 dark:border-neutral-800/60 flex flex-col gap-1.5">
                          <div className="flex items-center justify-between">
                            <div 
                              onClick={() => {
                                setActiveMediaPostId(null);
                                router.push(`/kullanicilar/${comment.author.id}?tab=posts`);
                              }}
                              className="flex items-center gap-2 cursor-pointer hover:opacity-85"
                            >
                              <div className="w-7 h-7 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-500 shrink-0">
                                {comment.author.image ? (
                                  <img src={comment.author.image} alt={comment.author.name} className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-white text-[10px] font-bold">
                                    {comment.author.name.substring(0, 2).toUpperCase()}
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <span className="text-xs font-bold text-neutral-900 dark:text-white truncate block">
                                  {shortenName(comment.author.name)}
                                </span>
                              </div>
                            </div>
                            <span className="text-[10px] text-neutral-400">
                              {formatRelativeTime(comment.createdAt)}
                            </span>
                          </div>

                          <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed font-sans pl-9">
                            {comment.content}
                          </p>

                          {/* Ekli Edebi İçerik Kartları */}
                          <div className="pl-9">
                            <AttachedContentCards
                              compact={true}
                              attachedWork={comment.attachedWork}
                              attachedEntry={comment.attachedEntry}
                              attachedArtist={comment.attachedArtist}
                              attachedBook={comment.attachedBook}
                              attachedRoute={comment.attachedRoute}
                              attachedCollection={comment.attachedCollection}
                            />
                          </div>

                          {(comment.image || (comment.images && comment.images.length > 0)) && (
                            <div className="pl-9 mt-1">
                              <PostImagesGrid 
                                images={comment.images} 
                                singleImage={comment.image} 
                                onImageClick={(url, idx) => {
                                  setActiveMediaPostId(comment.id);
                                  setActiveMediaImageIndex(idx || 0);
                                }}
                              />
                            </div>
                          )}

                          <div className="flex items-center justify-end gap-3 pl-9 pt-1 text-[11px] text-neutral-500 dark:text-neutral-400" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => handleLikeComment(comment.id)}
                              className={`flex items-center gap-1 ${comment.isLiked ? "text-red-500" : "hover:text-red-500"}`}
                            >
                              <Heart className={`w-3.5 h-3.5 ${comment.isLiked ? "fill-red-500 text-red-500" : ""}`} />
                              <span>{comment.likesCount || 0}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setMediaReplyToComment(comment);
                                const el = document.getElementById("mobile-media-comment-input");
                                if (el) {
                                  el.focus();
                                  setMediaCommentText(prev => prev.startsWith(`@${comment.author.username} `) ? prev : `@${comment.author.username} ` + prev);
                                }
                              }}
                              className="hover:text-blue-500 flex items-center gap-1"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>{comment.repliesCount || 0}</span>
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-6 text-xs text-neutral-400">
                        Henüz yanıt yok. İlk yanıtı sen yaz!
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. Mobil Alt Sabit Yorum Yazma Kutusu */}
                <div className="sticky bottom-0 z-30 p-3 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-xl border-t border-neutral-200 dark:border-neutral-800 shadow-lg shrink-0">
                  {mediaReplyToComment && (
                    <div className="flex items-center justify-between bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 rounded-xl px-2.5 py-1 text-[10px] font-semibold mb-2 self-start">
                      <span>@{mediaReplyToComment.author.name || "Kullanıcı"} kullanıcısına yanıt veriyorsunuz</span>
                      <button
                        type="button"
                        onClick={() => setMediaReplyToComment(null)}
                        className="hover:bg-blue-500/20 rounded-full p-0.5 transition-colors ml-1.5"
                      >
                        <X size={10} />
                      </button>
                    </div>
                  )}

                  {/* Ekli Kütüphane Eseri Rozeti */}
                  {(mediaAttachedWork || mediaAttachedEntry) && (
                    <div className="flex items-center gap-2 self-start bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/20 rounded-xl px-2.5 py-1 text-[10px] font-semibold mb-2">
                      <BookOpen size={12} className="shrink-0" />
                      <span>
                        Ekli: {mediaAttachedEntry ? `"${mediaAttachedEntry.title}" (Bölüm)` : `"${mediaAttachedWork?.title}" (Eser)`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setMediaAttachedWork(null);
                          setMediaAttachedEntry(null);
                        }}
                        className="hover:bg-blue-500/20 rounded-full p-0.5 transition-colors ml-1"
                      >
                        <X size={10} />
                      </button>
                    </div>
                  )}

                  {/* Çoklu Görsel Önizleme */}
                  <div className="mb-2">
                    <ComposerImagesPreview
                      images={mediaAttachedImages}
                      onRemoveImage={(idx) => setMediaAttachedImages(prev => prev.filter((_, i) => i !== idx))}
                    />
                  </div>

                  {/* Mobil Anket Oluşturucu */}
                  {mediaShowPollBuilder && (
                    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 p-2.5 flex flex-col gap-1.5 mb-2">
                      <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-500">Anket Oluştur</span>
                        <button
                          type="button"
                          onClick={() => {
                            setMediaShowPollBuilder(false);
                            setMediaPollQuestion("");
                            setMediaPollOptions(["", ""]);
                          }}
                          className="hover:bg-black/10 dark:hover:bg-white/10 rounded-full p-0.5 transition-colors"
                        >
                          <X size={12} />
                        </button>
                      </div>

                      <input
                        type="text"
                        placeholder="Bir soru sor..."
                        value={mediaPollQuestion}
                        onChange={(e) => setMediaPollQuestion(e.target.value)}
                        className="bg-white dark:bg-neutral-800 text-xs font-semibold rounded-lg px-2.5 py-1 border border-neutral-200 dark:border-neutral-700 outline-none text-neutral-800 dark:text-white"
                      />

                      <div className="flex flex-col gap-1">
                        {mediaPollOptions.map((option, index) => (
                          <div key={index} className="flex items-center gap-1">
                            <input
                              type="text"
                              placeholder={`Seçenek ${index + 1}`}
                              value={option}
                              onChange={(e) => handleMediaPollOptionChange(index, e.target.value)}
                              className="flex-1 bg-white dark:bg-neutral-800 text-[10px] rounded-lg px-2 py-1 border border-neutral-200 dark:border-neutral-700 outline-none text-neutral-800 dark:text-white"
                            />
                            {mediaPollOptions.length > 2 && (
                              <button
                                type="button"
                                onClick={() => handleMediaRemovePollOption(index)}
                                className="text-red-500 hover:bg-red-500/10 rounded-md p-1 transition-colors"
                              >
                                <X size={10} />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>

                      {mediaPollOptions.length < 4 && (
                        <button
                          type="button"
                          onClick={handleMediaAddPollOption}
                          className="self-start flex items-center gap-1 text-[10px] font-semibold text-blue-500 hover:text-blue-400 bg-blue-500/5 hover:bg-blue-500/10 px-2 py-0.5 rounded-md transition-all"
                        >
                          <Plus size={10} /> Seçenek Ekle
                        </button>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-500 shrink-0 select-none">
                      {session?.user?.image ? (
                        <img src={session.user.image} alt={session.user.name || "Profil"} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white text-[10px] font-bold">
                          {session?.user?.name ? session.user.name.substring(0, 2).toUpperCase() : "ME"}
                        </div>
                      )}
                    </div>

                    <input
                      id="mobile-media-comment-input"
                      type="text"
                      placeholder="Yanıtını paylaş..."
                      value={mediaCommentText}
                      onChange={(e) => setMediaCommentText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handlePublishMediaComment(targetPost.id);
                        }
                      }}
                      className="flex-1 text-xs rounded-full px-3.5 py-2 bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 focus:border-blue-500 outline-none text-neutral-900 dark:text-white placeholder:text-neutral-400"
                    />

                    <button
                      type="button"
                      onClick={() => handlePublishMediaComment(targetPost.id)}
                      disabled={mediaCommentText.trim() === "" && mediaAttachedImages.length === 0 && !mediaShowPollBuilder}
                      className="p-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-full transition-all shrink-0"
                    >
                      <SendHorizontal size={16} />
                    </button>
                  </div>

                  {/* Mobil Alt Araç Çubuğu: İçerik Ekle, Görsel, Anket, AI */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mt-2 pt-2 border-t border-neutral-200 dark:border-neutral-800 w-full">
                    <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                      {/* İçerik Ekle Dropdown */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setMediaContentDropdown(!mediaContentDropdown)}
                          className={`flex items-center gap-1 px-2.5 py-1 rounded-full transition-all font-semibold text-[11px] ${
                            mediaAttachedWork ||
                            mediaAttachedArtist ||
                            mediaAttachedBook ||
                            mediaAttachedRoute ||
                            mediaAttachedCollection
                              ? "bg-blue-600 text-white"
                              : "bg-neutral-100 dark:bg-neutral-900 hover:bg-neutral-200 dark:hover:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200"
                          }`}
                        >
                          <Library size={12} className="text-blue-500 shrink-0" />
                          <span>İçerik</span>
                          <ChevronDown size={10} className={`transition-transform duration-200 shrink-0 ${mediaContentDropdown ? "rotate-180" : ""}`} />
                        </button>

                        <AnimatePresence>
                          {mediaContentDropdown && (
                            <>
                              <div className="fixed inset-0 z-[110]" onClick={() => setMediaContentDropdown(false)} />
                              <motion.div
                                initial={{ opacity: 0, y: 6, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 6, scale: 0.95 }}
                                transition={{ duration: 0.15 }}
                                className="absolute bottom-full left-0 mb-2 z-[120] min-w-[190px] rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-2xl p-1.5 flex flex-col gap-0.5"
                              >
                                {/* 1. Kütüphane -> VIOLET */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMediaContentDropdown(false);
                                    openLibraryPicker("media");
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-violet-500/10 hover:text-violet-600 dark:hover:text-violet-400 transition-colors text-left"
                                >
                                  <Library size={13} className="text-violet-500 shrink-0" />
                                  <span>Kütüphaneden Eser</span>
                                </button>

                                {/* 2. Yazar -> BLUE */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMediaContentDropdown(false);
                                    setPickerTarget("media");
                                    setShowArtistPicker(true);
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-blue-500/10 hover:text-blue-600 dark:hover:text-blue-400 transition-colors text-left"
                                >
                                  <User size={13} className="text-blue-500 shrink-0" />
                                  <span>Yazar Ekle</span>
                                </button>

                                {/* 3. Kitap -> ORANGE */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMediaContentDropdown(false);
                                    setPickerTarget("media");
                                    setShowBookPicker(true);
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-orange-500/10 hover:text-orange-600 dark:hover:text-orange-400 transition-colors text-left"
                                >
                                  <BookIcon size={13} className="text-orange-500 shrink-0" />
                                  <span>Kitap Ekle</span>
                                </button>

                                {/* 4. Rota -> GREEN */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMediaContentDropdown(false);
                                    setPickerTarget("media");
                                    setShowRoutePicker(true);
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-emerald-500/10 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors text-left"
                                >
                                  <Compass size={13} className="text-emerald-500 shrink-0" />
                                  <span>Rota Ekle</span>
                                </button>

                                {/* 5. Koleksiyon -> NEUTRAL */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMediaContentDropdown(false);
                                    setPickerTarget("media");
                                    setShowCollectionPicker(true);
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-500/10 hover:text-neutral-700 dark:hover:text-neutral-300 transition-colors text-left"
                                >
                                  <FolderHeart size={13} className="text-neutral-500 shrink-0" />
                                  <span>Koleksiyon Ekle</span>
                                </button>

                                {/* 6. GIF -> PURPLE */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMediaContentDropdown(false);
                                    setGifPickerTarget("media");
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-purple-500/10 hover:text-purple-600 dark:hover:text-purple-400 transition-colors text-left"
                                >
                                  <Film size={13} className="text-purple-500 shrink-0" />
                                  <span>GIF Ekle</span>
                                </button>
                              </motion.div>
                            </>
                          )}
                        </AnimatePresence>

                        {gifPickerTarget === "media" && (
                          <MediaPickerPopover
                            isOpen={true}
                            onClose={() => setGifPickerTarget(null)}
                            position="top"
                            onSelectGif={(url) => {
                              if (mediaAttachedImages.length >= 4) {
                                toast({ title: "Limit", description: "En fazla 4 görsel ekleyebilirsiniz." });
                                return;
                              }
                              setMediaAttachedImages(prev => [...prev, url].slice(0, 4));
                              setGifPickerTarget(null);
                              toast({ title: "GIF Eklendi", description: "Animasyonlu GIF yorumunuza eklendi." });
                            }}
                            hideStickersTab={true}
                          />
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => mediaImageInputRef.current?.click()}
                        disabled={mediaUploadingImage}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-full transition-all font-semibold text-[11px] ${mediaAttachedImages.length > 0 ? "bg-blue-600 text-white" : "bg-neutral-100 dark:bg-neutral-900 hover:bg-neutral-200 dark:hover:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200"}`}
                      >
                        {mediaUploadingImage ? <Loader2 className="w-3 h-3 animate-spin" /> : <ImageIcon size={12} />}
                        <span>Görsel</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setMediaShowPollBuilder(!mediaShowPollBuilder)}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-full transition-all font-semibold text-[11px] ${mediaShowPollBuilder ? "bg-blue-600 text-white" : "bg-neutral-100 dark:bg-neutral-900 hover:bg-neutral-200 dark:hover:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200"}`}
                      >
                        <BarChart3 size={12} />
                        <span>Anket</span>
                      </button>
                    </div>

                    <PostComposeAIAssistant
                      content={mediaCommentText}
                      setContent={setMediaCommentText}
                    />
                  </div>
                </div>
              </div>

              {/* MASAÜSTÜ GÖRÜNÜM (hidden md:flex) -> Yan Yana Twitter / Sinema Tiyatro Modu */}
              <div className="hidden md:flex w-full h-full max-w-7xl max-h-[92vh] m-4 rounded-3xl overflow-hidden border border-neutral-300/80 dark:border-neutral-800 bg-white dark:bg-neutral-950 shadow-2xl">
                {/* Sol Taraf: Görsel Tiyatrosu */}
                <div className="relative flex-1 bg-neutral-100/90 dark:bg-neutral-950 flex items-center justify-center p-6 select-none group min-w-0">
                  <button 
                    onClick={() => setActiveMediaPostId(null)}
                    className="absolute top-4 left-4 z-50 text-neutral-700 dark:text-white/80 hover:text-neutral-950 dark:hover:text-white bg-white/90 dark:bg-black/50 hover:bg-white dark:hover:bg-black/80 p-3 rounded-full transition-all border border-neutral-200 dark:border-white/10 cursor-pointer shadow-lg backdrop-blur-md"
                    title="Kapat"
                  >
                    <X size={20} />
                  </button>
                  
                  {(() => {
                    const targetImages: string[] = targetPost.images && targetPost.images.length > 0 
                      ? targetPost.images 
                      : (targetPost.image?.startsWith("[") 
                          ? (() => { try { return JSON.parse(targetPost.image); } catch { return [targetPost.image]; } })() 
                          : (targetPost.image ? [targetPost.image] : []));
                    
                    if (targetImages.length === 0) return null;
                    const curImg = targetImages[activeMediaImageIndex] || targetImages[0];
                    return (
                      <div className="relative w-full h-full flex items-center justify-center">
                        <img 
                          src={curImg} 
                          alt="Gönderi görseli" 
                          className="max-h-full max-w-full object-contain rounded-2xl shadow-2xl transition-transform duration-300"
                        />

                        {/* Çoklu Görsel İleri/Geri Okları */}
                        {targetImages.length > 1 && (
                          <>
                            {activeMediaImageIndex > 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMediaImageIndex(prev => Math.max(0, prev - 1));
                                }}
                                className="absolute left-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-black/60 hover:bg-black/80 text-white shadow-xl backdrop-blur-md transition-all hover:scale-110 cursor-pointer z-40"
                                title="Önceki Görsel"
                              >
                                <ChevronLeft size={22} />
                              </button>
                            )}
                            {activeMediaImageIndex < targetImages.length - 1 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMediaImageIndex(prev => Math.min(targetImages.length - 1, prev + 1));
                                }}
                                className="absolute right-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-black/60 hover:bg-black/80 text-white shadow-xl backdrop-blur-md transition-all hover:scale-110 cursor-pointer z-40"
                                title="Sonraki Görsel"
                              >
                                <ChevronRight size={22} />
                              </button>
                            )}

                            {/* Belirgin Görsel Sayacı & İndikatör (Örn: 2 / 4) */}
                            <div className="absolute top-4 right-4 flex items-center gap-2.5 bg-black/80 backdrop-blur-md border border-white/20 px-3.5 py-1.5 rounded-full z-40 shadow-2xl select-none">
                              <span className="text-white text-xs font-bold tracking-wide">
                                {activeMediaImageIndex + 1} / {targetImages.length}
                              </span>
                              <div className="w-[1px] h-3.5 bg-white/30" />
                              <div className="flex items-center gap-1.5">
                                {targetImages.map((_, dotIdx) => (
                                  <button
                                    key={dotIdx}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveMediaImageIndex(dotIdx);
                                    }}
                                    className={`h-2.5 rounded-full transition-all cursor-pointer ${
                                      dotIdx === activeMediaImageIndex ? "bg-white w-5 shadow-xs" : "bg-white/40 hover:bg-white/70 w-2.5"
                                    }`}
                                    title={`${dotIdx + 1}. Görsel`}
                                  />
                                ))}
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })()}

                  {/* Alt bar: Hızlı etkileşimler */}
                  <div className="absolute bottom-5 left-1/2 transform -translate-x-1/2 bg-white/90 dark:bg-black/75 backdrop-blur-md px-7 py-2.5 rounded-full flex items-center gap-8 border border-neutral-200/80 dark:border-white/15 opacity-95 group-hover:opacity-100 transition-all shadow-2xl">
                    {/* Beğeni */}
                    <button
                      type="button"
                      onClick={() => handleLikePost(targetPost.id, targetPost.isComment)}
                      className={`flex items-center gap-1 transition-colors cursor-pointer ${targetPost.isLiked ? "text-red-500" : "text-neutral-600 dark:text-white/80 hover:text-neutral-900 dark:hover:text-white"}`}
                    >
                      <motion.div
                        whileTap={{ scale: 1.4 }}
                        transition={{ type: "spring", stiffness: 450, damping: 12 }}
                      >
                        <Heart className={`w-4 h-4 ${targetPost.isLiked ? "fill-red-500 text-red-500" : ""}`} />
                      </motion.div>
                      <AnimatedCounter 
                        count={targetPost.likesCount || 0} 
                        className={`text-xs font-bold font-sans ${targetPost.isLiked ? "text-red-500 font-bold" : "text-neutral-600 dark:text-white/80 font-bold"}`}
                        containerClass="h-4"
                      />
                    </button>

                    {/* Yorumlar */}
                    <div className="flex items-center gap-1 text-neutral-600 dark:text-white/80 select-none">
                      <MessageCircle className="w-4 h-4" />
                      <span className="text-xs font-bold font-sans">{targetPost.commentsCount || 0}</span>
                    </div>

                    {/* Yeniden Paylaş */}
                    <button
                      type="button"
                      onClick={() => handleRepostPost(targetPost.id, targetPost.isComment)}
                      className={`flex items-center gap-1 transition-colors cursor-pointer ${targetPost.isReposted ? "text-green-500" : "text-neutral-600 dark:text-white/80 hover:text-neutral-900 dark:hover:text-white"}`}
                    >
                      <Repeat2 className="w-4 h-4" />
                      <span className="text-xs font-bold font-sans">{targetPost.repostsCount || 0}</span>
                    </button>

                    {/* Kaydet */}
                    <button
                      type="button"
                      onClick={() => handleBookmarkPost(targetPost.id, targetPost.isComment)}
                      className={`flex items-center gap-1 transition-colors cursor-pointer ${targetPost.isBookmarked ? "text-yellow-500" : "text-neutral-600 dark:text-white/80 hover:text-neutral-900 dark:hover:text-white"}`}
                    >
                      <Bookmark className={`w-4 h-4 ${targetPost.isBookmarked ? "fill-yellow-500 text-yellow-500" : ""}`} />
                    </button>
                  </div>
                </div>

                {/* Sağ Taraf: Detaylar ve Yorumlar Bölümü */}
                <div className="w-[420px] bg-white dark:bg-neutral-950 flex flex-col border-l border-neutral-200 dark:border-neutral-800 z-10 shrink-0">
                  {/* Başlık / Yazar Bilgisi */}
                  <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between shrink-0">
                    <div 
                      onClick={() => {
                        setActiveMediaPostId(null);
                        router.push(`/kullanicilar/${targetPost.author.id}?tab=posts`);
                      }}
                      className="flex items-center gap-3 cursor-pointer hover:opacity-85"
                    >
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-500 shrink-0">
                        {targetPost.author.image ? (
                          <img src={targetPost.author.image} alt={targetPost.author.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-white text-xs font-bold">
                            {targetPost.author.name.substring(0, 2).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-neutral-900 dark:text-white truncate">
                          {shortenName(targetPost.author.name)}
                        </h4>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">
                          @{targetPost.author.username}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSharePost(targetPost)}
                      className="p-2 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 transition-colors"
                      title="Paylaş"
                    >
                      <Share2 size={16} />
                    </button>
                  </div>

                  {/* Yorumlar Listesi (Masaüstü) */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {/* Postun metni ve ekli içerikleri */}
                    {targetPost.content && (
                      <div className="text-sm leading-relaxed text-neutral-900 dark:text-neutral-100 font-sans border-b border-neutral-200 dark:border-neutral-800 pb-3">
                        {renderPostContent(targetPost.content)}
                      </div>
                    )}

                    {/* Ekli Edebi İçerik Kartları */}
                    <AttachedContentCards
                      attachedWork={targetPost.attachedWork}
                      attachedEntry={targetPost.attachedEntry}
                      attachedArtist={targetPost.attachedArtist}
                      attachedBook={targetPost.attachedBook}
                      attachedRoute={targetPost.attachedRoute}
                      attachedCollection={targetPost.attachedCollection}
                      compact={true}
                    />

                    {/* Anket */}
                    {targetPost.poll && (
                      <div className="p-3.5 bg-neutral-50 dark:bg-neutral-900/60 rounded-2xl border border-neutral-200 dark:border-neutral-800 flex flex-col gap-2">
                        <p className="font-bold text-xs text-neutral-900 dark:text-white">{targetPost.poll.question}</p>
                        <div className="flex flex-col gap-1.5">
                          {targetPost.poll.options.map((opt: any) => (
                            <div key={opt.id} className="text-xs flex justify-between font-semibold px-2.5 py-1.5 bg-white dark:bg-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-700">
                              <span>{opt.label}</span>
                              <span>%{opt.percentage}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="text-[11px] text-neutral-400 font-sans">
                      {formatFullDateTime(targetPost.createdAt)}
                    </div>

                    <div className="border-t border-neutral-200 dark:border-neutral-800 pt-3">
                      <h5 className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-3">Yanıtlar ({mediaComments.length})</h5>
                    </div>

                    {loadingMediaComments ? (
                      <div className="flex justify-center py-6">
                        <Loader2 className="w-5 h-5 animate-spin text-neutral-400" />
                      </div>
                    ) : mediaComments.length > 0 ? (
                      mediaComments.map((comment) => (
                        <div 
                          key={comment.id} 
                          className="group/comment p-3 rounded-2xl hover:bg-neutral-100/70 dark:hover:bg-white/5 transition-colors cursor-pointer border border-transparent hover:border-neutral-200 dark:hover:border-neutral-800"
                          onClick={() => {
                            setActiveMediaPostId(null);
                            router.push(`/topluluk/${comment.id}`);
                          }}
                        >
                          <div className="flex gap-3 items-start">
                            <div 
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveMediaPostId(null);
                                router.push(`/kullanicilar/${comment.author.id}`);
                              }}
                              className="w-8 h-8 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-500 shrink-0 hover:opacity-85 cursor-pointer"
                            >
                              {comment.author.image ? (
                                <img src={comment.author.image} alt={comment.author.name} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-white text-[10px] font-bold">
                                  {comment.author.name.substring(0, 2).toUpperCase()}
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMediaPostId(null);
                                  router.push(`/kullanicilar/${comment.author.id}`);
                                }}
                                className="flex items-center gap-2 hover:opacity-80 cursor-pointer"
                              >
                                <span className="text-xs font-bold text-neutral-900 dark:text-white truncate">{shortenName(comment.author.name)}</span>
                                <span className="text-[10px] text-neutral-400">·</span>
                                <span className="text-[10px] text-neutral-400">{formatRelativeTime(comment.createdAt)}</span>
                              </div>
                              <p className="text-xs text-neutral-700 dark:text-neutral-300 mt-1 leading-relaxed font-sans">{comment.content}</p>

                              {/* Ekli Edebi İçerik Kartları */}
                              <AttachedContentCards
                                compact={true}
                                attachedWork={comment.attachedWork}
                                attachedEntry={comment.attachedEntry}
                                attachedArtist={comment.attachedArtist}
                                attachedBook={comment.attachedBook}
                                attachedRoute={comment.attachedRoute}
                                attachedCollection={comment.attachedCollection}
                              />

                              {(comment.image || (comment.images && comment.images.length > 0)) && (
                                <div className="mt-2">
                                  <PostImagesGrid 
                                    images={comment.images} 
                                    singleImage={comment.image}
                                    onImageClick={(url, idx) => {
                                      setActiveMediaPostId(comment.id);
                                      setActiveMediaImageIndex(idx || 0);
                                    }}
                                  />
                                </div>
                              )}

                              <div className="flex items-center justify-between w-full mt-2.5 text-[11px] text-neutral-500 dark:text-neutral-400" onClick={(e) => e.stopPropagation()}>
                                <div className="flex items-center gap-4">
                                  <button
                                    type="button"
                                    onClick={() => handleLikeComment(comment.id)}
                                    className={`flex items-center gap-1 ${comment.isLiked ? "text-red-500" : "hover:text-red-500 text-neutral-400"}`}
                                  >
                                    <Heart className={`w-3.5 h-3.5 ${comment.isLiked ? "fill-red-500 text-red-500" : ""}`} />
                                    <span>{comment.likesCount || 0}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMediaReplyToComment(comment);
                                      const el = document.getElementById("media-comment-input");
                                      if (el) {
                                        el.focus();
                                        setMediaCommentText(prev => prev.startsWith(`@${comment.author.username} `) ? prev : `@${comment.author.username} ` + prev);
                                      }
                                    }}
                                    className="hover:text-blue-500 flex items-center gap-1 text-neutral-400"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                    <span>{comment.repliesCount || 0}</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="flex flex-col items-center justify-center py-10 gap-2 text-neutral-400">
                        <MessageCircle className="w-8 h-8 opacity-30" />
                        <span className="text-xs font-medium">Henüz yanıt yok. İlk yanıtı sen yaz!</span>
                      </div>
                    )}
                  </div>

                  {/* Yorum Yazma Formu */}
                  <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/80 dark:bg-neutral-900/50 flex flex-col shrink-0">
                    {mediaReplyToComment && (
                      <div className="flex items-center justify-between bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 rounded-xl px-2.5 py-1 text-[10px] font-semibold mb-2 self-start">
                        <span>@{mediaReplyToComment.author.name || "Kullanıcı"} kullanıcısına yanıt veriyorsunuz</span>
                        <button
                          type="button"
                          onClick={() => setMediaReplyToComment(null)}
                          className="hover:bg-blue-500/20 rounded-full p-0.5 transition-colors ml-1.5"
                        >
                          <X size={10} />
                        </button>
                      </div>
                    )}

                    {/* Ekli Edebi İçerik Rozetleri */}
                    <AttachedComposerBadges
                      attachedWork={mediaAttachedWork}
                      attachedEntry={mediaAttachedEntry}
                      attachedArtist={mediaAttachedArtist}
                      attachedBook={mediaAttachedBook}
                      attachedRoute={mediaAttachedRoute}
                      attachedCollection={mediaAttachedCollection}
                      onRemoveWork={() => {
                        setMediaAttachedWork(null);
                        setMediaAttachedEntry(null);
                      }}
                      onRemoveArtist={() => setMediaAttachedArtist(null)}
                      onRemoveBook={() => setMediaAttachedBook(null)}
                      onRemoveRoute={() => setMediaAttachedRoute(null)}
                      onRemoveCollection={() => setMediaAttachedCollection(null)}
                    />

                    {/* Çoklu Görsel Önizleme */}
                    <div className="mb-2">
                      <ComposerImagesPreview
                        images={mediaAttachedImages}
                        onRemoveImage={(idx) => setMediaAttachedImages(prev => prev.filter((_, i) => i !== idx))}
                      />
                    </div>

                    {/* Masaüstü Anket Oluşturucu */}
                    {mediaShowPollBuilder && (
                      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 p-2.5 flex flex-col gap-1.5 mb-2">
                        <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-500">Anket Oluştur</span>
                          <button
                            type="button"
                            onClick={() => {
                              setMediaShowPollBuilder(false);
                              setMediaPollQuestion("");
                              setMediaPollOptions(["", ""]);
                            }}
                            className="hover:bg-black/10 dark:hover:bg-white/10 rounded-full p-0.5 transition-colors"
                          >
                            <X size={12} />
                          </button>
                        </div>

                        <input
                          type="text"
                          placeholder="Bir soru sor..."
                          value={mediaPollQuestion}
                          onChange={(e) => setMediaPollQuestion(e.target.value)}
                          className="bg-white dark:bg-neutral-800 text-xs font-semibold rounded-lg px-2.5 py-1 border border-neutral-200 dark:border-neutral-700 outline-none text-neutral-800 dark:text-white"
                        />

                        <div className="flex flex-col gap-1">
                          {mediaPollOptions.map((option, index) => (
                            <div key={index} className="flex items-center gap-1">
                              <input
                                type="text"
                                placeholder={`Seçenek ${index + 1}`}
                                value={option}
                                onChange={(e) => handleMediaPollOptionChange(index, e.target.value)}
                                className="flex-1 bg-white dark:bg-neutral-800 text-[10px] rounded-lg px-2 py-1 border border-neutral-200 dark:border-neutral-700 outline-none text-neutral-800 dark:text-white"
                              />
                              {mediaPollOptions.length > 2 && (
                                <button
                                  type="button"
                                  onClick={() => handleMediaRemovePollOption(index)}
                                  className="text-red-500 hover:bg-red-500/10 rounded-md p-1 transition-colors"
                                >
                                  <X size={10} />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>

                        {mediaPollOptions.length < 4 && (
                          <button
                            type="button"
                            onClick={handleMediaAddPollOption}
                            className="self-start flex items-center gap-1 text-[10px] font-semibold text-blue-500 hover:text-blue-400 bg-blue-500/5 hover:bg-blue-500/10 px-2 py-0.5 rounded-md transition-all"
                          >
                            <Plus size={10} /> Seçenek Ekle
                          </button>
                        )}
                      </div>
                    )}

                    <textarea
                      id="media-comment-input"
                      placeholder="Yanıtını paylaş..."
                      value={mediaCommentText}
                      onChange={(e) => setMediaCommentText(e.target.value)}
                      className="w-full text-xs rounded-2xl px-3.5 py-2.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 focus:border-blue-500 outline-none text-neutral-900 dark:text-white placeholder:text-neutral-400 resize-none min-h-[50px] font-sans"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2 w-full mt-2.5 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                      <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                        {/* İçerik Ekle Dropdown */}
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setMediaContentDropdown(!mediaContentDropdown)}
                            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full transition-all font-semibold text-[11px] ${
                              mediaAttachedWork ||
                              mediaAttachedArtist ||
                              mediaAttachedBook ||
                              mediaAttachedRoute ||
                              mediaAttachedCollection
                                ? "bg-neutral-800 dark:bg-white text-white dark:text-neutral-900"
                                : "bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200"
                            }`}
                          >
                            <Library size={12} className="shrink-0" />
                            <span>İçerik</span>
                            <ChevronDown size={10} className={`transition-transform duration-200 shrink-0 ${mediaContentDropdown ? "rotate-180" : ""}`} />
                          </button>

                          <AnimatePresence>
                            {mediaContentDropdown && (
                              <>
                                <div className="fixed inset-0 z-[110]" onClick={() => setMediaContentDropdown(false)} />
                                <motion.div
                                  initial={{ opacity: 0, y: 6, scale: 0.95 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: 6, scale: 0.95 }}
                                  transition={{ duration: 0.15 }}
                                  className="absolute bottom-full left-0 mb-2 z-[120] min-w-[190px] rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-2xl p-1.5 flex flex-col gap-0.5"
                                >
                                  {/* 1. Kütüphane -> VIOLET */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMediaContentDropdown(false);
                                      openLibraryPicker("media");
                                    }}
                                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-violet-500/10 hover:text-violet-600 dark:hover:text-violet-400 transition-colors text-left"
                                  >
                                    <Library size={13} className="text-violet-500 shrink-0" />
                                    <span>Kütüphaneden Eser</span>
                                  </button>

                                  {/* 2. Yazar -> BLUE */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMediaContentDropdown(false);
                                      setPickerTarget("media");
                                      setShowArtistPicker(true);
                                    }}
                                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-blue-500/10 hover:text-blue-600 dark:hover:text-blue-400 transition-colors text-left"
                                  >
                                    <User size={13} className="text-blue-500 shrink-0" />
                                    <span>Yazar Ekle</span>
                                  </button>

                                  {/* 3. Kitap -> ORANGE */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMediaContentDropdown(false);
                                      setPickerTarget("media");
                                      setShowBookPicker(true);
                                    }}
                                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-orange-500/10 hover:text-orange-600 dark:hover:text-orange-400 transition-colors text-left"
                                  >
                                    <BookIcon size={13} className="text-orange-500 shrink-0" />
                                    <span>Kitap Ekle</span>
                                  </button>

                                  {/* 4. Rota -> GREEN */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMediaContentDropdown(false);
                                      setPickerTarget("media");
                                      setShowRoutePicker(true);
                                    }}
                                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-emerald-500/10 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors text-left"
                                  >
                                    <Compass size={13} className="text-emerald-500 shrink-0" />
                                    <span>Rota Ekle</span>
                                  </button>

                                  {/* 5. Koleksiyon -> NEUTRAL */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMediaContentDropdown(false);
                                      setPickerTarget("media");
                                      setShowCollectionPicker(true);
                                    }}
                                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-500/10 hover:text-neutral-700 dark:hover:text-neutral-300 transition-colors text-left"
                                  >
                                    <FolderHeart size={13} className="text-neutral-500 shrink-0" />
                                    <span>Koleksiyon Ekle</span>
                                  </button>

                                  {/* 6. GIF -> PURPLE */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMediaContentDropdown(false);
                                      setGifPickerTarget("media");
                                    }}
                                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-purple-500/10 hover:text-purple-600 dark:hover:text-purple-400 transition-colors text-left"
                                  >
                                    <Film size={13} className="text-purple-500 shrink-0" />
                                    <span>GIF Ekle</span>
                                  </button>
                                </motion.div>
                              </>
                            )}
                          </AnimatePresence>

                          {gifPickerTarget === "media" && (
                            <MediaPickerPopover
                              isOpen={true}
                              onClose={() => setGifPickerTarget(null)}
                              position="top"
                              onSelectGif={(url) => {
                                if (mediaAttachedImages.length >= 4) {
                                  toast({ title: "Limit", description: "En fazla 4 görsel ekleyebilirsiniz." });
                                  return;
                                }
                                setMediaAttachedImages(prev => [...prev, url].slice(0, 4));
                                setGifPickerTarget(null);
                                toast({ title: "GIF Eklendi", description: "Animasyonlu GIF yorumunuza eklendi." });
                              }}
                              hideStickersTab={true}
                            />
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => mediaImageInputRef.current?.click()}
                          disabled={mediaUploadingImage}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 font-semibold text-[11px] transition-all"
                        >
                          {mediaUploadingImage ? <Loader2 className="w-3 h-3 animate-spin" /> : <ImageIcon size={12} />}
                          <span>Görsel</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setMediaShowPollBuilder(!mediaShowPollBuilder)}
                          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full transition-all font-semibold text-[11px] ${mediaShowPollBuilder ? "bg-blue-600 text-white" : "bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200"}`}
                        >
                          <BarChart3 size={12} />
                          <span>Anket</span>
                        </button>

                        <PostComposeAIAssistant
                          content={mediaCommentText}
                          setContent={setMediaCommentText}
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handlePublishMediaComment(targetPost.id)}
                        disabled={
                          mediaCommentText.trim() === "" &&
                          mediaAttachedImages.length === 0 &&
                          !mediaShowPollBuilder &&
                          !mediaAttachedWork &&
                          !mediaAttachedArtist &&
                          !mediaAttachedBook &&
                          !mediaAttachedRoute &&
                          !mediaAttachedCollection
                        }
                        className="bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-full py-1.5 px-4 text-xs font-semibold transition-all shrink-0 ml-auto"
                      >
                        Yanıtla
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Gizli Görsel Input (Çoklu Seçim) */}
              <input
                type="file"
                ref={mediaImageInputRef}
                onChange={handleMediaImageUpload}
                accept="image/*"
                multiple
                className="hidden"
              />
            </div>
          );
        })()}
      </AnimatePresence>

      {/* İçerik Ekleme Modalları */}
      <ArtistPickerModal
        isOpen={showArtistPicker}
        onClose={() => setShowArtistPicker(false)}
        onSelect={(artist) => {
          if (pickerTarget === "main") {
            setAttachedArtist(artist);
            toast({ title: "Seçildi", description: `"${artist.name}" yazarı gönderiye eklendi.` });
          } else if (pickerTarget === "media") {
            setMediaAttachedArtist(artist);
            toast({ title: "Eklendi", description: `"${artist.name}" yoruma eklendi.` });
          } else if (typeof pickerTarget === "object" && pickerTarget.type === "inline") {
            const pId = pickerTarget.postId;
            setCommentAttachedArtist(prev => ({ ...prev, [pId]: artist }));
            toast({ title: "Eklendi", description: `"${artist.name}" yoruma eklendi.` });
          }
        }}
      />

      <BookPickerModal
        isOpen={showBookPicker}
        onClose={() => setShowBookPicker(false)}
        onSelect={(book) => {
          if (pickerTarget === "main") {
            setAttachedBook(book);
            toast({ title: "Seçildi", description: `"${book.name}" kitabı gönderiye eklendi.` });
          } else if (pickerTarget === "media") {
            setMediaAttachedBook(book);
            toast({ title: "Eklendi", description: `"${book.name}" yoruma eklendi.` });
          } else if (typeof pickerTarget === "object" && pickerTarget.type === "inline") {
            const pId = pickerTarget.postId;
            setCommentAttachedBook(prev => ({ ...prev, [pId]: book }));
            toast({ title: "Eklendi", description: `"${book.name}" yoruma eklendi.` });
          }
        }}
      />

      <RoutePickerModal
        isOpen={showRoutePicker}
        onClose={() => setShowRoutePicker(false)}
        onSelect={(route) => {
          if (pickerTarget === "main") {
            setAttachedRoute(route);
            toast({ title: "Seçildi", description: `"${route.title}" rotası gönderiye eklendi.` });
          } else if (pickerTarget === "media") {
            setMediaAttachedRoute(route);
            toast({ title: "Eklendi", description: `"${route.title}" yoruma eklendi.` });
          } else if (typeof pickerTarget === "object" && pickerTarget.type === "inline") {
            const pId = pickerTarget.postId;
            setCommentAttachedRoute(prev => ({ ...prev, [pId]: route }));
            toast({ title: "Eklendi", description: `"${route.title}" yoruma eklendi.` });
          }
        }}
      />

      <CollectionPickerModal
        isOpen={showCollectionPicker}
        onClose={() => setShowCollectionPicker(false)}
        onSelect={(col) => {
          if (pickerTarget === "main") {
            setAttachedCollection(col);
            toast({ title: "Seçildi", description: `"${col.title}" koleksiyonu gönderiye eklendi.` });
          } else if (pickerTarget === "media") {
            setMediaAttachedCollection(col);
            toast({ title: "Eklendi", description: `"${col.title}" yoruma eklendi.` });
          } else if (typeof pickerTarget === "object" && pickerTarget.type === "inline") {
            const pId = pickerTarget.postId;
            setCommentAttachedCollection(prev => ({ ...prev, [pId]: col }));
            toast({ title: "Eklendi", description: `"${col.title}" yoruma eklendi.` });
          }
        }}
      />
    </>
  )
}
