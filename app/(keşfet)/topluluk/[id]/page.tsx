"use client"

import * as React from "react"
import { useSession, signIn } from "next-auth/react"
import { 
  ArrowLeft, Heart, MessageCircle, SendHorizontal, Check, BookOpen, 
  Trash2, Loader2, AlertCircle, Eye, ChevronUp, Clock, ChevronDown, Sparkles,
  Repeat2, Bookmark, Share2, X, Image as ImageIcon, BarChart3, Plus, Library,
  User, Book as BookIcon, MapPin, FolderHeart, Compass
} from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { useSearchParams, useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import StickyBox from "react-sticky-box"
import { CommunityLeftSidebar } from "@/components/community/CommunityLeftSidebar"
import { useToast } from "@/components/ui/use-toast"
import { formatRelativeTime } from "@/lib/utils"
import { libraryCategoryLabels } from "@/lib/community-library-types"
import { PostMarkdownContent } from "@/components/community/PostMarkdownContent"
import { PostComposeAIAssistant } from "@/components/community/PostComposeAIAssistant"
import { 
  ArtistPickerModal, 
  BookPickerModal, 
  RoutePickerModal, 
  CollectionPickerModal 
} from "@/components/community/ContentAttachmentPickers"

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
  isBookmarked: boolean
  isReposted: boolean
  repostsCount: number
  repostOf?: Post | null
  replyToUsername?: string | null
  replyToUserId?: string | null
  views?: number
}

interface Comment {
  id: string
  content: string
  createdAt: string
  author: PostAuthor
  image?: string | null
  attachedWork?: { id: string; title: string; category: string; description: string | null } | null
  attachedEntry?: { id: string; title: string; season?: number | null; episode?: number | null; pageNumber?: number | null } | null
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

// Sağ Sidebar bileşeni (Trend etiketler)
interface RecommendedUser {
  id: string
  name: string
  username: string
  image: string | null
  verified: boolean
  followerCount: number
}

// Sağ Sidebar bileşeni (Trend etiketler ve senin için)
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
      <div className="flex flex-col gap-6 rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
        <div className="flex flex-col">
          <h1 className="text-2xl font-bold">Trendler</h1>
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
  )
}

const renderPostContent = (text: string) => {
  if (!text) return null
  return <PostMarkdownContent content={text} />
}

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

const AnimatedCounter = ({ 
  count, 
  label, 
  className, 
  containerClass 
}: { 
  count: number; 
  label?: string; 
  className?: string; 
  containerClass?: string; 
}) => {
  return (
    <span className="inline-flex items-center gap-1 select-none">
      <span className={`inline-flex items-center overflow-hidden h-5 relative ${containerClass || ""}`}>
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
      {label && <span className={className || "font-bold font-sans text-xs"}>{label}</span>}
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



const shortenName = (name: string | null | undefined): string => {
  if (!name) return ""
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 3) {
    return `${parts[0]} ${parts[parts.length - 1]}`
  }
  return name
}

export default function PostDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = React.use(params)
  const searchParams = useSearchParams()
  const focusComment = searchParams.get("focusComment") === "true"
  const router = useRouter()
  const { data: session, status } = useSession()
  const { toast } = useToast()
  
  const commentInputRef = React.useRef<HTMLInputElement>(null)
  const imageInputRef = React.useRef<HTMLInputElement>(null)

  const [post, setPost] = React.useState<Post | null>(null)
  const [loadingPost, setLoadingPost] = React.useState<boolean>(true)
  const [comments, setComments] = React.useState<Comment[]>([])
  const [loadingComments, setLoadingComments] = React.useState<boolean>(true)
  const [commentText, setCommentText] = React.useState<string>("")
  const [threadStack, setThreadStack] = React.useState<Comment[]>([])
  const threadStackRef = React.useRef<Comment[]>([])
  React.useEffect(() => {
    threadStackRef.current = threadStack
  }, [threadStack])
  
  const postIdRef = React.useRef<string | null>(null)
  React.useEffect(() => {
    postIdRef.current = post?.id || null
  }, [post?.id])

  const focusedCommentRef = React.useRef<HTMLDivElement | null>(null)
  
  // Poll States for Comment
  const [showPollBuilder, setShowPollBuilder] = React.useState<boolean>(false)
  const [pollQuestion, setPollQuestion] = React.useState<string>("")
  const [pollOptions, setPollOptions] = React.useState<string[]>(["", ""])

  // Image Upload States for Comment
  const [commentOptionsOpen, setCommentOptionsOpen] = React.useState<boolean>(false)
  const [attachedImage, setAttachedImage] = React.useState<string | null>(null)
  const [uploadingImage, setUploadingImage] = React.useState<boolean>(false)

  // Library Attachment States for Comment
  const [showLibraryPicker, setShowLibraryPicker] = React.useState<boolean>(false)
  const [attachedWork, setAttachedWork] = React.useState<any | null>(null)
  const [attachedEntry, setAttachedEntry] = React.useState<any | null>(null)
  
  // Library picker list states for Comment
  const [libraryWorks, setLibraryWorks] = React.useState<any[]>([])
  const [loadingLibrary, setLoadingLibrary] = React.useState<boolean>(false)
  
  const [isSubmittingComment, setIsSubmittingComment] = React.useState<boolean>(false)

  const [trendingTags, setTrendingTags] = React.useState<any[]>([])
  const [mobileRightSidebarOpen, setMobileRightSidebarOpen] = React.useState(false)

  const [activeMediaPostId, setActiveMediaPostId] = React.useState<string | null>(null)
  const activeMediaPostIdRef = React.useRef<string | null>(null)
  React.useEffect(() => {
    activeMediaPostIdRef.current = activeMediaPostId
  }, [activeMediaPostId])
  const [mediaComments, setMediaComments] = React.useState<Comment[]>([])
  const [loadingMediaComments, setLoadingMediaComments] = React.useState<boolean>(false)
  const [mediaCommentText, setMediaCommentText] = React.useState("")
  const [mediaReplyToComment, setMediaReplyToComment] = React.useState<Comment | null>(null)
  
  // Dedicated states for media modal comment editor
  const [libraryPickerSource, setLibraryPickerSource] = React.useState<"main" | "media">("main")
  const [pickerTarget, setPickerTarget] = React.useState<"main" | "media">("main")
  const [mediaContentDropdown, setMediaContentDropdown] = React.useState<boolean>(false)
  const [showArtistPicker, setShowArtistPicker] = React.useState<boolean>(false)
  const [showBookPicker, setShowBookPicker] = React.useState<boolean>(false)
  const [showRoutePicker, setShowRoutePicker] = React.useState<boolean>(false)
  const [showCollectionPicker, setShowCollectionPicker] = React.useState<boolean>(false)
  const [mediaAttachedWork, setMediaAttachedWork] = React.useState<any | null>(null)
  const [mediaAttachedEntry, setMediaAttachedEntry] = React.useState<any | null>(null)
  const [mediaShowPollBuilder, setMediaShowPollBuilder] = React.useState<boolean>(false)
  const [mediaPollQuestion, setMediaPollQuestion] = React.useState<string>("")
  const [mediaPollOptions, setMediaPollOptions] = React.useState<string[]>(["", ""])
  const [mediaAttachedImage, setMediaAttachedImage] = React.useState<string | null>(null)
  const [mediaUploadingImage, setMediaUploadingImage] = React.useState<boolean>(false)
  const mediaImageInputRef = React.useRef<HTMLInputElement | null>(null)

  const [isMobile, setIsMobile] = React.useState(false)

  React.useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768)
    handleResize()
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  // Fetch comments specific to the media item zoomed
  React.useEffect(() => {
    if (!activeMediaPostId) {
      setMediaComments([])
      return
    }
    const fetchMediaComments = async () => {
      setLoadingMediaComments(true)
      try {
        const postId = post?.id || id
        const url = `/api/community/posts/${postId}/comments?parentId=${activeMediaPostId === post?.id ? "null" : activeMediaPostId}&_t=${Date.now()}`
        const res = await fetch(url, { cache: "no-store" })
        const data = await res.json()
        if (res.ok && data.comments) {
          setMediaComments(data.comments)
        }
      } catch (err) {
        console.error(err)
      } finally {
        setLoadingMediaComments(false)
      }
    }
    fetchMediaComments()
  }, [activeMediaPostId, id, post?.id])

  const handleMediaImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setMediaUploadingImage(true)
    const formDataUpload = new FormData()
    formDataUpload.append("image", file)
    formDataUpload.append("entityId", "temp-media-comment-" + Date.now())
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
        setMediaAttachedImage(data.url)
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
      setMediaUploadingImage(false)
    }
  }

  const handlePublishMediaComment = async (postId: string) => {
    const isTextEmpty = mediaCommentText.trim() === ""
    const isPollActive = mediaShowPollBuilder && mediaPollQuestion.trim() !== ""
    const hasImage = !!mediaAttachedImage

    if (isTextEmpty && !isPollActive && !hasImage) return

    try {
      const isCommentFocus = (activeMediaPostId && activeMediaPostId !== post?.id) || !!mediaReplyToComment
      const targetParentId = mediaReplyToComment ? mediaReplyToComment.id : (activeMediaPostId && activeMediaPostId !== post?.id ? activeMediaPostId : null)
      const actualPostId = post?.id || postId
      const res = await fetch(`/api/community/posts/${actualPostId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          content: mediaCommentText,
          image: mediaAttachedImage,
          attachedWorkId: mediaAttachedWork?.id || null,
          attachedEntryId: mediaAttachedEntry?.id || null,
          parentId: targetParentId,
          poll: isPollActive ? {
            question: mediaPollQuestion,
            options: mediaPollOptions.filter(o => o.trim() !== "")
          } : null,
        }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        if (!isCommentFocus) {
          setComments(prev => [data.comment, ...prev])
          setPost(prev => prev ? { ...prev, commentsCount: prev.commentsCount + 1 } : null)
        }
        
        setMediaComments(prev => [data.comment, ...prev])

        if (isCommentFocus) {
          const parentIdToUpdate = targetParentId
          setComments(prev => prev.map(c => {
            if (c.id === parentIdToUpdate) {
              return { ...c, repliesCount: (c.repliesCount || 0) + 1 }
            }
            return c
          }))
          setThreadStack(prev => prev.map(c => {
            if (c.id === parentIdToUpdate) {
              return { ...c, repliesCount: (c.repliesCount || 0) + 1 }
            }
            return c
          }))
        }

        setMediaCommentText("")
        setMediaReplyToComment(null)
        setMediaAttachedImage(null)
        setMediaAttachedWork(null)
        setMediaAttachedEntry(null)
        setMediaShowPollBuilder(false)
        setMediaPollQuestion("")
        setMediaPollOptions(["", ""])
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
      // 1. Direct GET for single post
      const postRes = await fetch(`/api/community/posts/${id}?_t=${Date.now()}`, { cache: "no-store" })
      const postData = await postRes.json()
      if (postRes.ok && postData.post) {
        setPost(postData.post)
        // Increment views for the post
        fetch("/api/increment-view", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "communityPost", id: postData.post.id })
        }).catch(err => console.error("Increment view failed:", err))
        return
      }

      // 2. Fallback: ID might be a comment ID — try fetching it as a comment
      const commentRes = await fetch(`/api/community/comments/${id}?_t=${Date.now()}`, { cache: "no-store" })
      const commentData = await commentRes.json()
      if (commentRes.ok && commentData.success && commentData.comment) {
        const parentPostId = commentData.comment.postId
        const parentPostRes = await fetch(`/api/community/posts/${parentPostId}?_t=${Date.now()}`, { cache: "no-store" })
        const parentPostData = await parentPostRes.json()
        if (parentPostRes.ok && parentPostData.post) {
          setPost(parentPostData.post)
          // Push the comment and its ancestors into threadStack so it shows the full chain
          const chain = [...(commentData.ancestors || []), commentData.comment]
          setThreadStack(chain)
          // Increment views for the parent post
          fetch("/api/increment-view", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ type: "communityPost", id: parentPostData.post.id })
          }).catch(err => console.error("Increment view failed:", err))
          return
        } else {
          toast({ title: "Hata", description: "Ana gönderi bulunamadı.", variant: "destructive" })
        }
      } else {
        toast({ title: "Hata", description: "Gönderi bulunamadı.", variant: "destructive" })
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingPost(false)
    }
  }, [id, toast])

  const activeComment = threadStack[threadStack.length - 1] || null

  const activeCommentRef = React.useRef<Comment | null>(null)
  React.useEffect(() => {
    activeCommentRef.current = activeComment
  }, [activeComment])

  const fetchComments = React.useCallback(async (parentId: string | null = null) => {
    const postId = post?.id || id
    setLoadingComments(true)
    try {
      const res = await fetch(`/api/community/posts/${postId}/comments?parentId=${parentId || "null"}&_t=${Date.now()}`, { cache: "no-store" })
      const data = await res.json()
      if (res.ok && data.comments) {
        setComments(data.comments)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingComments(false)
    }
  }, [id, post?.id])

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

  // Whenever activeComment changes, refetch comments
  React.useEffect(() => {
    if (status === "authenticated") {
      fetchComments(activeComment ? activeComment.id : null)
    }
  }, [status, activeComment, fetchComments])

  React.useEffect(() => {
    if (status === "authenticated") {
      fetchPostDetail()
      fetchTrendingTags()

      // Poll post details and comments every 5 seconds for real-time counts
      const interval = setInterval(() => {
        // Use the loaded post's ID for polling (id might be a comment ID)
        const postId = postIdRef.current
        if (!postId) return

        // 1. Poll post details directly
        fetch(`/api/community/posts/${postId}?_t=${Date.now()}`, { cache: "no-store" })
          .then(res => res.json())
          .then(data => {
            if (data.post) {
              setPost(prev => prev ? {
                ...prev,
                likesCount: data.post.likesCount,
                commentsCount: data.post.commentsCount,
                poll: data.post.poll,
                isLiked: data.post.isLiked,
                isBookmarked: data.post.isBookmarked,
                isReposted: data.post.isReposted,
                repostsCount: data.post.repostsCount,
                views: data.post.views
              } : data.post)
            }
          })
          .catch(err => console.error("Polling detail failed:", err))

        // 2. Poll comments (replies)
        const currentActiveComment = activeCommentRef.current
        fetch(`/api/community/posts/${postId}/comments?parentId=${currentActiveComment ? currentActiveComment.id : "null"}&_t=${Date.now()}`, { cache: "no-store" })
          .then(res => res.json())
          .then(data => {
            if (data.comments) {
              setComments(data.comments)
            }
          })
          .catch(err => console.error("Polling comments failed:", err))

        // 3. Poll ancestors/threadStack comments (replies that we clicked before)
        const currentStack = threadStackRef.current
        if (currentStack.length > 0) {
          Promise.all(
            currentStack.map(c =>
              fetch(`/api/community/comments/${c.id}?_t=${Date.now()}`, { cache: "no-store" })
                .then(res => res.json())
                .then(data => {
                  if (data.success && data.comment) {
                    return data.comment
                  }
                  return c
                })
                .catch(() => c)
            )
          ).then(updatedComments => {
            setThreadStack(updatedComments)
          })
        }

        // 4. Poll media comments if modal is open
        const currentMediaPostId = activeMediaPostIdRef.current
        if (currentMediaPostId) {
          fetch(`/api/community/posts/${postId}/comments?parentId=${currentMediaPostId === postId ? "null" : currentMediaPostId}&_t=${Date.now()}`, { cache: "no-store" })
            .then(res => res.json())
            .then(data => {
              if (data.comments) {
                setMediaComments(data.comments)
              }
            })
            .catch(err => console.error("Polling media comments failed:", err))
        }
      }, 5000)

      return () => clearInterval(interval)
    }
  }, [status, id, fetchPostDetail, fetchTrendingTags])

  // Focus comment input parameter trigger
  React.useEffect(() => {
    if (!loadingPost && focusComment && commentInputRef.current) {
      commentInputRef.current.focus()
    }
  }, [loadingPost, focusComment])

  const lastScrolledIdRef = React.useRef<string | null>(null)

  // Scroll to focused comment on load or thread focus change
  React.useEffect(() => {
    if (!loadingPost) {
      const activeCommentId = activeComment ? activeComment.id : "root-post";
      if (lastScrolledIdRef.current === activeCommentId) {
        return;
      }
      lastScrolledIdRef.current = activeCommentId;

      if (activeComment) {
        const timer = setTimeout(() => {
          if (focusedCommentRef.current) {
            const yOffset = -80; // offset for sticky header
            const element = focusedCommentRef.current;
            const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
            window.scrollTo({ top: y, behavior: 'smooth' });
          }
        }, 400)
        return () => clearTimeout(timer)
      } else {
        // Ana gönderiye tıklandığında sayfanın en başına kaydır
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    }
  }, [loadingPost, activeComment])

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

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadingImage(true)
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
        setAttachedImage(data.url)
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
      setUploadingImage(false)
    }
  }

  const openLibraryPicker = async (source: "main" | "media" = "main") => {
    setLibraryPickerSource(source)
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
        setComments((prevComments) =>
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

  const handleLikeComment = async (commentId: string) => {
    try {
      const res = await fetch(`/api/community/comments/${commentId}/like`, { method: "POST" })
      const data = await res.json()
      if (res.ok && data.success) {
        setComments(prev => prev.map(c => {
          if (c.id === commentId) {
            return {
              ...c,
              isLiked: data.liked,
              likesCount: data.liked ? (c.likesCount || 0) + 1 : (c.likesCount || 1) - 1
            }
          }
          return c
        }))
        setThreadStack(prev => prev.map(c => {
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
        setComments(prev => prev.map(c => {
          if (c.id === commentId) {
            return {
              ...c,
              isReposted: data.isReposted,
              repostsCount: data.isReposted ? (c.repostsCount || 0) + 1 : (c.repostsCount || 1) - 1
            }
          }
          return c
        }))
        setThreadStack(prev => prev.map(c => {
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
        setComments(prev => prev.map(c => {
          if (c.id === commentId) {
            return {
              ...c,
              isBookmarked: data.isBookmarked,
              bookmarksCount: data.isBookmarked ? (c.bookmarksCount || 0) + 1 : (c.bookmarksCount || 1) - 1
            }
          }
          return c
        }))
        setThreadStack(prev => prev.map(c => {
          if (c.id === commentId) {
            return {
              ...c,
              isBookmarked: data.isBookmarked,
              bookmarksCount: data.isBookmarked ? (c.bookmarksCount || 0) + 1 : (c.bookmarksCount || 1) - 1
            }
          }
          return c
        }))
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleShareComment = async (comment: Comment) => {
    const shareUrl = `${window.location.origin}/topluluk/${id}?focusComment=true`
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

  const handlePublishComment = async () => {
    if (!post) return
    const isTextEmpty = commentText.trim() === ""
    const isPollActive = showPollBuilder && pollQuestion.trim() !== ""
    const hasImage = !!attachedImage

    if (isTextEmpty && !isPollActive && !hasImage) return

    setIsSubmittingComment(true)
    try {
      const res = await fetch(`/api/community/posts/${post.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: commentText,
          image: attachedImage,
          attachedWorkId: attachedWork?.id || null,
          attachedEntryId: attachedEntry?.id || null,
          parentId: activeComment ? activeComment.id : null,
          poll: isPollActive ? {
            question: pollQuestion,
            options: pollOptions.filter(o => o.trim() !== "")
          } : null,
        }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setComments(prev => [data.comment, ...prev])
        setPost(prev => prev ? { ...prev, commentsCount: prev.commentsCount + 1 } : null)
        
        if (activeComment) {
          setThreadStack(prev => prev.map((item, idx) => {
            if (idx === prev.length - 1) {
              return { ...item, repliesCount: (item.repliesCount || 0) + 1 }
            }
            return item
          }))
        }

        setCommentText("")
        setAttachedImage(null)
        setAttachedWork(null)
        setAttachedEntry(null)
        setShowPollBuilder(false)
        setPollQuestion("")
        setPollOptions(["", ""])
        toast({ title: "Yorum Gönderildi", description: "Yorumunuz başarıyla eklendi." })
      } else {
        toast({ title: "Hata", description: data.error || "Yorum eklenemedi.", variant: "destructive" })
      }
    } catch (err) {
      console.error(err)
    } finally {
      setIsSubmittingComment(false)
    }
  }

  const getMediaTargetPost = () => {
    if (!activeMediaPostId) return null
    if (post && post.id === activeMediaPostId) {
      return post.repostOf || post
    }
    const foundComment = comments.find(c => c.id === activeMediaPostId)
      || threadStack.find(c => c.id === activeMediaPostId)
      || mediaComments.find(c => c.id === activeMediaPostId)
    if (foundComment) {
      return {
        id: foundComment.id,
        content: foundComment.content,
        createdAt: foundComment.createdAt,
        image: foundComment.image,
        author: foundComment.author,
        attachedWork: foundComment.attachedWork,
        attachedEntry: foundComment.attachedEntry,
        poll: foundComment.poll,
        likesCount: foundComment.likesCount || 0,
        isLiked: foundComment.isLiked || false,
        commentsCount: foundComment.repliesCount || 0,
        isBookmarked: foundComment.isBookmarked || false,
        isReposted: foundComment.isReposted || false,
        repostsCount: foundComment.repostsCount || 0
      } as any as Post
    }
    return null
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
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-2xl transition-all  "
        >
          Giriş Yap
        </button>
      </div>
    )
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

            <div className="w-full lg:flex-1 lg:min-w-0 flex flex-col gap-6 mt-5 lg:mt-0">
              <div className="px-5 sm:px-0">
                {activeComment ? (
                  <button
                    onClick={() => {
                      if (activeComment.parentId) {
                        router.push(`/topluluk/${activeComment.parentId}`);
                      } else if (post) {
                        router.push(`/topluluk/${post.id}`);
                      } else {
                        router.push('/topluluk');
                      }
                    }}
                    className="inline-flex items-center gap-2 dark:text-white hover:scale-105 transition-all text-sm font-semibold self-start cursor-pointer"
                  >
                    <ArrowLeft size={16} />
                    <span>Geri</span>
                  </button>
                ) : (
                  <Link
                    href="/topluluk"
                    className="inline-flex items-center gap-2 dark:text-white hover:scale-105 transition-all text-sm font-semibold self-start"
                  >
                    <ArrowLeft size={16} />
                    <span>Gönderi</span>
                  </Link>
                )}
              </div>

              {post ? (() => {
                const targetPost = post.repostOf || post;
                const focusedItem = (activeComment || targetPost) as any;
                const isCommentFocus = !!activeComment;
                
                // Get all ancestors to display above the reply
                const fullChain: any[] = [];
                if (isCommentFocus && targetPost && threadStack.length > 0 && !threadStack[0].parentId) {
                  fullChain.push(targetPost);
                }
                if (isCommentFocus) {
                  fullChain.push(...threadStack.slice(0, -1));
                }
                const ancestorsToShow = fullChain;

                const likesCount = focusedItem.likesCount || 0;
                const isLiked = focusedItem.isLiked || false;
                const commentsCount = isCommentFocus ? (focusedItem.repliesCount || 0) : (focusedItem.commentsCount || 0);
                const repostsCount = focusedItem.repostsCount || 0;
                const isReposted = focusedItem.isReposted || false;
                const bookmarksCount = focusedItem.bookmarksCount || 0;
                const isBookmarked = focusedItem.isBookmarked || false;

                return (
                  <div className="flex flex-col gap-6">
                    {/* Gönderi / Yanıt Kartı (Büyük Detay Modu) */}
                    <article className="rounded-none sm:rounded-3xl border-y-2 sm:border-2 border-black/5 dark:border-white/5 dark:bg-white/5 bg-black/5 flex flex-col gap-6 backdrop-blur-lg">
                      {isCommentFocus && ancestorsToShow.length > 0 && (
                        <div className="flex flex-col gap-6">
                          {ancestorsToShow.map((ancestor, idx) => (
                            <div 
                              key={ancestor.id} 
                              className="flex gap-4 relative hover:bg-black/5 dark:hover:bg-white/5 p-6 rounded-3xl transition-colors cursor-pointer"
                              onClick={() => router.push(`/topluluk/${ancestor.id}`)}
                            >
                              {/* Thread line */}
                              <div 
                                className="absolute border-l-2 border-neutral-300 dark:border-neutral-700 z-0" 
                                style={{ 
                                  left: '52px', 
                                  top: '68px', 
                                  bottom: idx === ancestorsToShow.length - 1 ? '-48px' : '-48px' 
                                }} 
                              />

                              {/* Avatar */}
                              <div 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  router.push(`/kullanicilar/${ancestor.author.id}?tab=posts`);
                                }}
                                className="w-14 h-14 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold text-xl shrink-0 z-10 hover:opacity-85 cursor-pointer transition-opacity" 
                              >
                                {ancestor.author.image ? (
                                  <img src={ancestor.author.image} alt={ancestor.author.name} className="w-full h-full object-cover" />
                                ) : (
                                  ancestor.author.name.substring(0, 2).toUpperCase()
                                )}
                              </div>

                              {/* Content */}
                              <div className="flex flex-col flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                  <div 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      router.push(`/kullanicilar/${ancestor.author.id}?tab=posts`);
                                    }}
                                    className="flex flex-col hover:opacity-80 cursor-pointer"
                                  >
                                    <span className="text-sm font-semibold text-neutral-900 dark:text-white leading-tight">
                                      {shortenName(ancestor.author.name)}
                                    </span>
                                    <span className="text-xs text-neutral-500">
                                      @{ancestor.author.username}
                                    </span>
                                  </div>
                                  <span className="text-xs text-neutral-400">
                                    {formatRelativeTime(ancestor.createdAt)}
                                  </span>
                                </div>

                                <div className="text-sm text-neutral-700 dark:text-neutral-300 font-sans mt-2 break-words w-full">
                                  {renderPostContent(ancestor.content)}
                                </div>

                                {ancestor.image && (
                                  <div className="rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 max-h-[200px] max-w-[300px] flex items-center justify-center bg-black/5 dark:bg-white/5 relative group/img self-start mt-2">
                                    <img src={ancestor.image} alt="Görsel" className="w-full h-full object-cover" />
                                  </div>
                                )}

                                {/* Aksiyon Butonları */}
                                <div className="flex items-center justify-between w-full mt-3 text-xs text-neutral-500 dark:text-neutral-400" onClick={(e) => e.stopPropagation()}>
                                  <div className="flex items-center gap-6">
                                    {/* Beğenme Butonu */}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (ancestor.id === post?.id) {
                                          handleLikePost();
                                        } else {
                                          handleLikeComment(ancestor.id);
                                        }
                                      }}
                                      className={`flex items-center gap-1.5 transition-colors cursor-pointer ${ancestor.isLiked ? "text-red-500 hover:text-red-600" : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"}`}
                                    >
                                      <motion.div
                                        whileTap={{ scale: 1.4 }}
                                        transition={{ type: "spring", stiffness: 450, damping: 12 }}
                                      >
                                        <Heart className={`w-4 h-4 ${ancestor.isLiked ? "fill-red-500 text-red-500" : ""}`} />
                                      </motion.div>
                                      <AnimatedCounter 
                                        count={ancestor.id === post?.id ? (post.repostOf?.likesCount || post.likesCount || 0) : (ancestor.likesCount || 0)} 
                                        className={`font-bold font-sans text-[10px] ${ancestor.isLiked ? "text-red-500 font-bold" : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white font-bold"}`}
                                        containerClass="h-4 w-6"
                                      />
                                    </button>

                                    {/* Yanıtla Butonu */}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        router.push(`/topluluk/${ancestor.id}`);
                                      }}
                                      className="flex items-center gap-1.5 transition-colors text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                                    >
                                      <motion.div
                                        whileHover={{ scale: 1.15 }}
                                        whileTap={{ scale: 0.9 }}
                                      >
                                        <MessageCircle className="w-4 h-4" />
                                      </motion.div>
                                      <AnimatedCounter 
                                        count={ancestor.id === post?.id ? (post.repostOf?.commentsCount || post.commentsCount || 0) : (ancestor.repliesCount || ancestor.commentsCount || 0)} 
                                        className="font-bold font-sans text-[10px] text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white font-bold"
                                        containerClass="h-4 w-6"
                                      />
                                    </button>

                                    {/* Repost Butonu */}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (ancestor.id === post?.id) {
                                          handleRepostPost();
                                        } else {
                                          handleRepostComment(ancestor.id);
                                        }
                                      }}
                                      className={`flex items-center gap-1.5 transition-colors cursor-pointer ${ancestor.isReposted ? "text-emerald-500 hover:text-emerald-600" : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"}`}
                                    >
                                      <motion.div
                                        whileTap={{ rotate: 180, scale: 1.2 }}
                                        transition={{ type: "spring", stiffness: 300, damping: 15 }}
                                      >
                                        <Repeat2 className="w-4 h-4" />
                                      </motion.div>
                                      <AnimatedCounter 
                                        count={ancestor.id === post?.id ? (post.repostOf?.repostsCount || post.repostsCount || 0) : (ancestor.repostsCount || 0)} 
                                        className={`font-bold font-sans text-[10px] ${ancestor.isReposted ? "text-emerald-500 font-bold" : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white font-bold"}`}
                                        containerClass="h-4 w-6"
                                      />
                                    </button>
                                  </div>

                                  <div className="flex items-center gap-4">
                                    {/* Bookmark */}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (ancestor.id === post?.id) {
                                          handleBookmarkPost();
                                        } else {
                                          handleBookmarkComment(ancestor.id);
                                        }
                                      }}
                                      className={`flex items-center gap-1.5 transition-colors cursor-pointer ${ancestor.isBookmarked ? "text-amber-500 hover:text-amber-600" : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"}`}
                                    >
                                      <motion.div
                                        whileTap={{ scale: 1.3 }}
                                        transition={{ type: "spring", stiffness: 450, damping: 12 }}
                                      >
                                        <Bookmark className={`w-4 h-4 ${ancestor.isBookmarked ? "fill-amber-500 text-amber-500" : ""}`} />
                                      </motion.div>
                                    </button>

                                    {/* Paylaş */}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (ancestor.id === post?.id) {
                                          handleSharePost();
                                        } else {
                                          handleShareComment(ancestor);
                                        }
                                      }}
                                      className="flex items-center gap-1.5 transition-colors text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                                    >
                                      <motion.div
                                        whileTap={{ scale: 0.9 }}
                                      >
                                        <Share2 className="w-4 h-4" />
                                      </motion.div>
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      <div 
                        ref={focusedCommentRef} 
                        className={`flex flex-col gap-6 ${(!isCommentFocus && post.repostOf) ? "pt-4 pb-4 px-6 md:pt-5 md:pb-5 md:px-8" : "p-6 "}`}
                      >
                      {!isCommentFocus && post.repostOf && (
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-500 -mb-3.5">
                          <Repeat2 size={13} className="text-emerald-500 animate-pulse" />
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
                      <header className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div 
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/kullanicilar/${focusedItem.author.id}?tab=posts`);
                            }}
                            className="w-14 h-14 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold text-xl shrink-0 hover:opacity-85 cursor-pointer transition-opacity"
                          >
                            {focusedItem.author.image ? (
                              <img src={focusedItem.author.image} alt={focusedItem.author.name} className="w-full h-full object-cover" />
                            ) : (
                              focusedItem.author.name.substring(0, 2).toUpperCase()
                            )}
                          </div>
                          <div 
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/kullanicilar/${focusedItem.author.id}?tab=posts`);
                            }}
                            className="flex flex-col hover:opacity-80 cursor-pointer"
                          >
                            <span className="text-base font-semibold text-neutral-900 dark:text-white leading-tight flex items-center gap-1.5">
                              {shortenName(focusedItem.author.name)}
                              {isCommentFocus && (
                                <span className="text-[10px] font-extrabold uppercase tracking-widest text-blue-500 bg-blue-500/10 px-2 py-0.5 rounded-lg border border-blue-500/20">Yanıt</span>
                              )}
                            </span>
                            <span className="text-xs text-neutral-500">
                              @{focusedItem.author.username}
                            </span>
                            {!isCommentFocus && (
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
                            )}
                          </div>
                        </div>

                        {!isCommentFocus && (post.author.id === session?.user?.id || session?.user?.isAdmin) && (
                          <button
                            type="button"
                            onClick={handleDeletePost}
                            className="text-neutral-400 hover:text-red-500 p-2 hover:bg-red-500/10 rounded-2xl transition-all"
                          >
                            <Trash2 size={18} />
                          </button>
                        )}
                      </header>

                      <div className="text-base leading-relaxed text-neutral-900 dark:text-neutral-100 font-sans break-words w-full">
                        {renderPostContent(focusedItem.content)}
                      </div>

                      {/* Ekli Kütüphane Eseri */}
                      {(focusedItem.attachedWork || focusedItem.attachedEntry) && (
                        <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 p-5 flex flex-col gap-2">
                          <div className="flex items-center gap-2 text-xs text-blue-500 font-bold uppercase tracking-wider">
                            <BookOpen size={14} />
                            <span>Kütüphane Tavsiyesi</span>
                          </div>
                          <div>
                            <h4 className="text-base font-bold text-neutral-800 dark:text-white">
                              {focusedItem.attachedEntry ? focusedItem.attachedEntry.title : focusedItem.attachedWork?.title}
                            </h4>
                            {focusedItem.attachedEntry ? (
                              <p className="text-xs text-neutral-500 mt-0.5">
                                Bölüm {focusedItem.attachedEntry.episode || 1} (Sezon {focusedItem.attachedEntry.season || 1})
                              </p>
                            ) : (
                              <p className="text-xs text-neutral-500 mt-0.5 capitalize">
                                Kategori: {focusedItem.attachedWork?.category}
                              </p>
                            )}
                            {focusedItem.attachedWork?.description && (
                              <p className="text-sm text-neutral-600 dark:text-neutral-300 mt-3">
                                  {focusedItem.attachedWork.description}
                              </p>
                            )}
                          </div>
                          <Link
                            href={
                              focusedItem.attachedEntry
                                ? `/topluluk/kutuphane?workId=${focusedItem.attachedWork?.id || ""}&entryId=${focusedItem.attachedEntry.id}`
                                : focusedItem.attachedWork
                                ? `/topluluk/kutuphane?workId=${focusedItem.attachedWork.id}`
                                : "/topluluk/kutuphane"
                            }
                            className="self-start text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mt-2 flex items-center gap-1"
                          >
                            Kütüphanede Oku →
                          </Link>
                        </div>
                      )}

                      {/* Ekli Yazar */}
                      {focusedItem.attachedArtist && (
                        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 overflow-hidden">
                            <div className="w-14 h-14 rounded-full overflow-hidden bg-amber-500/10 border border-amber-500/20 shrink-0 flex items-center justify-center">
                              {focusedItem.attachedArtist.image ? (
                                <img src={focusedItem.attachedArtist.image} alt={focusedItem.attachedArtist.name} className="w-full h-full object-cover" />
                              ) : (
                                <User size={24} className="text-amber-500" />
                              )}
                            </div>
                            <div className="overflow-hidden">
                              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                                <User size={12} />
                                <span>Yazar Tavsiyesi</span>
                              </div>
                              <h4 className="text-lg font-bold text-neutral-800 dark:text-white truncate">
                                {focusedItem.attachedArtist.name}
                              </h4>
                              {focusedItem.attachedArtist.content_tr && (
                                <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2 mt-1">
                                  {focusedItem.attachedArtist.content_tr}
                                </p>
                              )}
                            </div>
                          </div>
                          <Link
                            href={`/sanatci/${focusedItem.attachedArtist.id}`}
                            className="shrink-0 text-xs font-bold px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white transition-all shadow-sm"
                          >
                            İncele →
                          </Link>
                        </div>
                      )}

                      {/* Ekli Kitap */}
                      {focusedItem.attachedBook && (
                        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 overflow-hidden">
                            <div className="w-12 h-16 rounded-lg overflow-hidden bg-emerald-500/10 border border-emerald-500/20 shrink-0 flex items-center justify-center shadow-sm">
                              {focusedItem.attachedBook.image ? (
                                <img src={focusedItem.attachedBook.image} alt={focusedItem.attachedBook.name} className="w-full h-full object-cover" />
                              ) : (
                                <BookIcon size={22} className="text-emerald-500" />
                              )}
                            </div>
                            <div className="overflow-hidden">
                              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                                <BookIcon size={12} />
                                <span>Kitap Tavsiyesi</span>
                              </div>
                              <h4 className="text-lg font-bold text-neutral-800 dark:text-white truncate">
                                {focusedItem.attachedBook.name}
                              </h4>
                              <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-1">
                                {focusedItem.attachedBook.artist?.name ? `Yazar: ${focusedItem.attachedBook.artist.name}` : "Edebi Eser"}
                              </p>
                            </div>
                          </div>
                          <Link
                            href={`/eser/${focusedItem.attachedBook.id}`}
                            className="shrink-0 text-xs font-bold px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-sm"
                          >
                            İncele →
                          </Link>
                        </div>
                      )}

                      {/* Ekli Rota */}
                      {focusedItem.attachedRoute && (
                        <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/5 p-5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 overflow-hidden">
                            <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shrink-0 flex items-center justify-center">
                              <Compass size={28} />
                            </div>
                            <div className="overflow-hidden">
                              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                                <MapPin size={12} />
                                <span>Edebi Rota</span>
                              </div>
                              <h4 className="text-lg font-bold text-neutral-800 dark:text-white truncate">
                                {focusedItem.attachedRoute.title}
                              </h4>
                              <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-1">
                                {focusedItem.attachedRoute.markerCount ? `${focusedItem.attachedRoute.markerCount} Durak` : "Rota"}
                                {focusedItem.attachedRoute.user?.name && ` • ${focusedItem.attachedRoute.user.name}`}
                              </p>
                            </div>
                          </div>
                          <Link
                            href={`/harita/rotalar/${focusedItem.attachedRoute.id}`}
                            className="shrink-0 text-xs font-bold px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition-all shadow-sm"
                          >
                            Rotayı Gör →
                          </Link>
                        </div>
                      )}

                      {/* Ekli Koleksiyon */}
                      {focusedItem.attachedCollection && (
                        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 overflow-hidden">
                            <div className="w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 shrink-0 overflow-hidden flex items-center justify-center">
                              {focusedItem.attachedCollection.banner ? (
                                <img src={focusedItem.attachedCollection.banner} alt={focusedItem.attachedCollection.title} className="w-full h-full object-cover" />
                              ) : (
                                <FolderHeart size={28} />
                              )}
                            </div>
                            <div className="overflow-hidden">
                              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                                <FolderHeart size={12} />
                                <span>Koleksiyon</span>
                              </div>
                              <h4 className="text-lg font-bold text-neutral-800 dark:text-white truncate">
                                {focusedItem.attachedCollection.title}
                              </h4>
                              <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-1">
                                {focusedItem.attachedCollection.itemCount ? `${focusedItem.attachedCollection.itemCount} İçerik` : "Koleksiyon"}
                                {focusedItem.attachedCollection.user?.name && ` • ${focusedItem.attachedCollection.user.name}`}
                              </p>
                            </div>
                          </div>
                          <Link
                            href={`/koleksiyonlar/${focusedItem.attachedCollection.id}`}
                            className="shrink-0 text-xs font-bold px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white transition-all shadow-sm"
                          >
                            Koleksiyonu Gör →
                          </Link>
                        </div>
                      )}

                      {/* Anket */}
                      {focusedItem.poll && (
                        <div className="rounded-2xl border border-black/10 dark:border-white/10 p-5 flex flex-col gap-4 bg-neutral-100/50 dark:bg-neutral-900/50">
                          <div className="flex items-center justify-between">
                            <p className="font-bold text-sm text-neutral-800 dark:text-white"> {focusedItem.poll.question} </p>
                            <span className="text-[10px] font-extrabold uppercase tracking-widest text-blue-500 bg-blue-500/10 px-2 py-0.5 rounded-lg border border-blue-500/20">Anket</span>
                          </div>

                          <div className="flex flex-col gap-3">
                            {focusedItem.poll.options.map((option: any) => {
                              const isVoted = focusedItem.poll?.userVoteOptionId === option.id
                              const hasVotedAny = !!focusedItem.poll?.userVoteOptionId

                              return (
                                <button
                                  type="button"
                                  key={option.id}
                                  disabled={hasVotedAny}
                                  onClick={() => isCommentFocus ? handleVoteCommentPoll(focusedItem.id, option.id) : handleVotePoll(option.id)}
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
                            {formatCount(focusedItem.poll.totalVotes)} oy kullanıldı
                          </span>
                        </div>
                      )}
                      
                      {focusedItem.image && (
                        <div 
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveMediaPostId(focusedItem.id);
                          }}
                          className="rounded-3xl overflow-hidden border border-black/10 dark:border-white/10 max-h-[380px] max-w-[500px] flex items-center justify-center bg-black/5 dark:bg-white/5 relative group/img self-start cursor-zoom-in"
                        >
                          <img
                            src={focusedItem.image}
                            alt="Görsel"
                            className="w-full h-full object-cover transition-transform duration-300 group-hover/img:scale-[1.01]"
                          />
                        </div>
                      )}

                      <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5 flex-wrap font-sans">
                        <span>{formatFullDateTime(focusedItem.createdAt)}</span>
                        <span className="text-neutral-300 dark:text-neutral-700 font-bold">·</span>
                        <span className="font-bold text-neutral-800 dark:text-neutral-200">
                          {formatCount(focusedItem.views || 0)}
                        </span>
                        <span>Görüntülenme</span>
                      </div>

                      {/* Etkileşim Butonları */}
                      <div className="flex items-center justify-between w-full text-sm border-t border-black/5 dark:border-white/5 pt-4">
                        <div className="flex items-center gap-8">
                          {/* Like */}
                          <button
                            type="button"
                            onClick={() => isCommentFocus ? handleLikeComment(focusedItem.id) : handleLikePost()}
                            className={`flex items-center gap-1.5 transition-colors cursor-pointer ${isLiked ? "text-red-500 hover:text-red-600" : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"}`}
                          >
                            <motion.div
                              whileTap={{ scale: 1.4 }}
                              transition={{ type: "spring", stiffness: 450, damping: 12 }}
                            >
                              <Heart className={`w-5 h-5 ${isLiked ? "fill-red-500 text-red-500" : ""}`} />
                            </motion.div>
                            <AnimatedCounter count={likesCount} />  
                          </button>

                          {/* Comment */}
                          <div 
                            onClick={() => {
                              if (commentInputRef.current) {
                                commentInputRef.current.focus();
                              }
                            }}
                            className="flex items-center gap-1.5 text-neutral-500 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer"
                          >
                            <motion.div
                              whileHover={{ scale: 1.15 }}
                              whileTap={{ scale: 0.9 }}
                            >
                              <MessageCircle className="w-5 h-5" />
                            </motion.div>
                            <AnimatedCounter count={commentsCount} />
                          </div>

                          {/* Repost */}
                          <button
                            type="button"
                            onClick={() => isCommentFocus ? handleRepostComment(focusedItem.id) : handleRepostPost()}
                            className={`flex items-center gap-1.5 transition-colors cursor-pointer ${isReposted ? "text-emerald-500 hover:text-emerald-600" : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"}`}
                          >
                            <motion.div
                              whileTap={{ rotate: 180, scale: 1.2 }}
                              transition={{ type: "spring", stiffness: 300, damping: 15 }}
                            >
                              <Repeat2 className={`w-5 h-5 ${isReposted ? "text-emerald-500" : ""}`} />
                            </motion.div>
                            <AnimatedCounter count={repostsCount} />
                          </button>
                        </div>

                        <div className="flex items-center gap-5">
                          {/* Bookmark */}
                          <button
                            type="button"
                            onClick={() => isCommentFocus ? handleBookmarkComment(focusedItem.id) : handleBookmarkPost()}
                            className={`flex items-center gap-1.5 transition-colors cursor-pointer ${isBookmarked ? "text-amber-500 hover:text-amber-600" : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"}`}
                          >
                            <motion.div
                              whileTap={{ scale: 1.3 }}
                              transition={{ type: "spring", stiffness: 450, damping: 12 }}
                            >
                              <Bookmark className={`w-5 h-5 ${isBookmarked ? "fill-amber-500 text-amber-500" : ""}`} />
                            </motion.div>
                          </button>

                          {/* Share */}
                          <button
                            type="button"
                            onClick={() => isCommentFocus ? handleShareComment(focusedItem as any as Comment) : handleSharePost()}
                            className="flex items-center gap-1.5 transition-colors text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                          >
                            <motion.div
                              whileTap={{ scale: 0.9 }}
                            >
                              <Share2 className="w-5 h-5" />
                            </motion.div>
                          </button>
                        </div>
                      </div>
                      </div>
                    </article>

                    {/* Twitter Tarzı Yorum Yazma Formu (Kart Dışı, Şeffaf) */}
                    <div className="flex gap-4 items-start pt-4 px-2 max-sm:px-5">
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-blue-600 flex items-center justify-center text-white text-sm font-bold shrink-0 select-none">
                        {session?.user?.image ? (
                          <img src={session.user.image} alt={session.user.name || "Profil"} className="w-full h-full object-cover" />
                        ) : (
                          session?.user?.name ? session.user.name.substring(0, 2).toUpperCase() : "ME"
                        )}
                      </div>
                      <div className="flex-1 flex flex-col gap-3">
                        <textarea
                          ref={commentInputRef as any}
                          placeholder="Yanıtını paylaş..."
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          className="w-full text-sm rounded-2xl px-4 py-3 bg-black/5 dark:bg-white/5 outline-none border border-transparent focus:border-blue-500/20 text-neutral-800 dark:text-white resize-none font-sans min-h-[60px]"
                        />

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
                          <div className="relative rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 max-h-[200px] bg-black/5 dark:bg-white/5 flex items-center justify-center group/img self-start max-w-full my-2">
                            <img src={attachedImage} alt="Yüklenen görsel" className="max-h-[200px] object-contain rounded-2xl" />
                            <button
                              type="button"
                              onClick={() => setAttachedImage(null)}
                              className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white rounded-full p-1.5 transition-all "
                              title="Görseli kaldır"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        )}

                        {/* Ekli kütüphane eseri rozeti */}
                        {(attachedWork || attachedEntry) && (
                          <div className="flex items-center gap-2 self-start bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/20 rounded-xl px-3 py-1.5 text-xs font-semibold my-2">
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
                          <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 p-4 flex flex-col gap-3 my-2">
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

                        {/* Alt Araç Çubuğu */}
                        <div className="flex flex-wrap items-center justify-between gap-2 relative z-30 w-full">
                          <div className="relative z-50">
                            <button
                              type="button"
                              onClick={() => setCommentOptionsOpen(!commentOptionsOpen)}
                              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black hover:bg-neutral-900 dark:bg-white dark:hover:bg-neutral-100 transition-all font-bold text-xs text-white dark:text-neutral-900 hover:scale-105 active:scale-95 cursor-pointer"
                            >
                              <Plus size={13} className={`transition-transform duration-200 ${commentOptionsOpen ? "rotate-45" : ""}`} />
                              <span>İçerik Ekle</span>
                            </button>

                            <AnimatePresence>
                              {commentOptionsOpen && (
                                <>
                                  <div className="fixed inset-0 z-40 cursor-default" onClick={() => setCommentOptionsOpen(false)} />
                                  <motion.div
                                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                    transition={{ duration: 0.15 }}
                                    className="absolute bottom-full left-0 mb-2 z-[100] min-w-[200px] w-max rounded-2xl border border-black/10 dark:border-white/10 dark:bg-neutral-900 bg-neutral-100 p-2 shadow-2xl backdrop-blur-2xl flex flex-col gap-1"
                                  >
                                    {/* Eser Ekle */}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        openLibraryPicker("main");
                                        setCommentOptionsOpen(false);
                                      }}
                                      className="w-full flex items-center gap-2 text-left text-xs font-semibold p-2 hover:bg-blue-600 hover:text-white rounded-xl transition-all cursor-pointer text-neutral-800 dark:text-neutral-200 whitespace-nowrap"
                                    >
                                      <Library size={14} className="text-blue-500 shrink-0" />
                                      <span>Kütüphaneden Eser</span>
                                    </button>

                                    {/* Yazar Ekle */}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setPickerTarget("main");
                                        setShowArtistPicker(true);
                                        setCommentOptionsOpen(false);
                                      }}
                                      className="w-full flex items-center gap-2 text-left text-xs font-semibold p-2 hover:bg-amber-500 hover:text-white rounded-xl transition-all cursor-pointer text-neutral-800 dark:text-neutral-200 whitespace-nowrap"
                                    >
                                      <User size={14} className="text-amber-500 shrink-0" />
                                      <span>Yazar Ekle</span>
                                    </button>

                                    {/* Kitap Ekle */}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setPickerTarget("main");
                                        setShowBookPicker(true);
                                        setCommentOptionsOpen(false);
                                      }}
                                      className="w-full flex items-center gap-2 text-left text-xs font-semibold p-2 hover:bg-emerald-600 hover:text-white rounded-xl transition-all cursor-pointer text-neutral-800 dark:text-neutral-200 whitespace-nowrap"
                                    >
                                      <BookIcon size={14} className="text-emerald-500 shrink-0" />
                                      <span>Kitap Ekle</span>
                                    </button>

                                    {/* Rota Ekle */}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setPickerTarget("main");
                                        setShowRoutePicker(true);
                                        setCommentOptionsOpen(false);
                                      }}
                                      className="w-full flex items-center gap-2 text-left text-xs font-semibold p-2 hover:bg-indigo-600 hover:text-white rounded-xl transition-all cursor-pointer text-neutral-800 dark:text-neutral-200 whitespace-nowrap"
                                    >
                                      <Compass size={14} className="text-indigo-500 shrink-0" />
                                      <span>Rota Ekle</span>
                                    </button>

                                    {/* Koleksiyon Ekle */}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setPickerTarget("main");
                                        setShowCollectionPicker(true);
                                        setCommentOptionsOpen(false);
                                      }}
                                      className="w-full flex items-center gap-2 text-left text-xs font-semibold p-2 hover:bg-rose-600 hover:text-white rounded-xl transition-all cursor-pointer text-neutral-800 dark:text-neutral-200 whitespace-nowrap"
                                    >
                                      <FolderHeart size={14} className="text-rose-500 shrink-0" />
                                      <span>Koleksiyon Ekle</span>
                                    </button>

                                    {/* Görsel Ekle */}
                                    <button
                                      type="button"
                                      disabled={uploadingImage}
                                      onClick={() => {
                                        imageInputRef.current?.click();
                                        setCommentOptionsOpen(false);
                                      }}
                                      className="w-full flex items-center gap-2 text-left text-xs font-semibold p-2 hover:bg-blue-600 hover:text-white rounded-xl transition-all cursor-pointer text-neutral-800 dark:text-neutral-200 disabled:opacity-50 whitespace-nowrap"
                                    >
                                      {uploadingImage ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      ) : (
                                        <ImageIcon size={14} />
                                      )}
                                      <span>{uploadingImage ? "Yükleniyor..." : "Görsel Ekle"}</span>
                                    </button>

                                    {/* Anket Ekle */}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setShowPollBuilder(!showPollBuilder);
                                        setCommentOptionsOpen(false);
                                      }}
                                      className={`w-full flex items-center gap-2 text-left text-xs font-semibold p-2 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                                        showPollBuilder 
                                          ? "bg-blue-600/10 text-blue-500 border border-blue-500/20" 
                                          : "hover:bg-blue-600 hover:text-white text-neutral-800 dark:text-neutral-200"
                                      }`}
                                    >
                                      <BarChart3 size={14} />
                                      <span>{showPollBuilder ? "Anket Kaldır" : "Anket Ekle"}</span>
                                    </button>
                                  </motion.div>
                                </>
                              )}
                            </AnimatePresence>
                          </div>

                          <div className="flex items-center gap-2 ml-auto">
                            <PostComposeAIAssistant
                              content={commentText}
                              setContent={setCommentText}
                              disabled={isSubmittingComment}
                            />

                            <button
                              type="button"
                              onClick={handlePublishComment}
                              disabled={isSubmittingComment}
                              className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-all hover:scale-105 active:scale-95 cursor-pointer disabled:opacity-50 shrink-0"
                            >
                              {isSubmittingComment ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <>
                                  <span>Yanıtla</span>
                                  <SendHorizontal size={12} />
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-4">
                      <h3 className="text-lg font-bold text-neutral-800 dark:text-white px-2 max-sm:px-5">Yanıtlar</h3>

                    {loadingComments ? (
                      <div className="flex justify-center py-8">
                        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                      </div>
                    ) : comments.length > 0 ? (
                      <div className="rounded-none sm:rounded-3xl border-y-2 sm:border-2 border-black/5 dark:border-white/5 dark:bg-white/5 bg-black/5 backdrop-blur-lg overflow-hidden flex flex-col">
                        {comments.map((comment, index) => (
                          <React.Fragment key={comment.id}>
                            {index > 0 && <hr className="border-black/5 dark:border-white/5 mx-6" />}
                            <div 
                              onClick={() => router.push(`/topluluk/${comment.id}`)}
                              className="p-6 max-sm:p-5 flex gap-4 items-start transition-colors relative hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                            >
                              <div 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  router.push(`/kullanicilar/${comment.author.id}?tab=posts`);
                                }}
                                className="w-10 h-10 rounded-full overflow-hidden bg-blue-500 flex items-center justify-center text-white text-xs font-bold shrink-0 animate-fade-in hover:opacity-85 cursor-pointer transition-opacity"
                              >
                                {comment.author.image ? (
                                  <img src={comment.author.image} alt={comment.author.name} className="w-full h-full object-cover" />
                                ) : (
                                  comment.author.name.substring(0, 2).toUpperCase()
                                )}
                              </div>
                              <div className="flex flex-col gap-1.5 w-full min-w-0">
                                <div className="flex items-center justify-between">
                                  <div 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      router.push(`/kullanicilar/${comment.author.id}?tab=posts`);
                                    }}
                                    className="flex items-center gap-2 hover:opacity-80 cursor-pointer"
                                  >
                                    <span className="text-sm font-bold text-neutral-800 dark:text-white">{shortenName(comment.author.name)}</span>
                                    <span className="text-xs text-neutral-500">@{comment.author.username}</span>
                                  </div>
                                  <span className="text-xs text-neutral-400">
                                    {formatRelativeTime(comment.createdAt)}
                                  </span>
                                </div>
                                <div className="text-sm text-neutral-700 dark:text-neutral-300 font-sans mt-0.5 break-words w-full">
                                  {renderPostContent(comment.content)}
                                </div>

                                {/* Ekli Görsel */}
                                {comment.image && (
                                  <div 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveMediaPostId(comment.id);
                                    }}
                                    className="rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 max-h-[250px] max-w-[400px] flex items-center justify-center bg-black/5 dark:bg-white/5 relative group/img self-start cursor-zoom-in mt-2"
                                  >
                                    <img
                                      src={comment.image}
                                      alt="Yorum görseli"
                                      className="w-full h-full object-cover transition-transform duration-300 group-hover/img:scale-[1.01]"
                                    />
                                  </div>
                                )}

                                {/* Ekli Kütüphane Eseri */}
                                {(comment.attachedWork || comment.attachedEntry) && (
                                  <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 p-4 flex flex-col gap-1 mt-2 max-w-lg" onClick={(e) => e.stopPropagation()}>
                                    <div className="flex items-center gap-1.5 text-[10px] text-blue-500 font-bold uppercase tracking-wider">
                                      <BookOpen size={12} />
                                      <span>Kütüphane Tavsiyesi</span>
                                    </div>
                                    <div>
                                      <h4 className="text-xs font-bold text-neutral-800 dark:text-white">
                                        {comment.attachedEntry ? comment.attachedEntry.title : comment.attachedWork?.title}
                                      </h4>
                                      {comment.attachedEntry ? (
                                        <p className="text-[10px] text-neutral-500">
                                          Bölüm {comment.attachedEntry.episode || 1} (Sezon {comment.attachedEntry.season || 1})
                                        </p>
                                      ) : (
                                        <p className="text-[10px] text-neutral-500 capitalize">
                                          Kategori: {comment.attachedWork?.category}
                                        </p>
                                      )}
                                    </div>
                                    <Link
                                      href={
                                        comment.attachedEntry
                                          ? `/topluluk/kutuphane?workId=${comment.attachedWork?.id || ""}&entryId=${comment.attachedEntry.id}`
                                          : comment.attachedWork
                                          ? `/topluluk/kutuphane?workId=${comment.attachedWork.id}`
                                          : "/topluluk/kutuphane"
                                      }
                                      className="self-start text-[10px] font-semibold text-blue-600 dark:text-blue-400 hover:underline mt-1"
                                    >
                                      Kütüphanede Oku →
                                    </Link>
                                  </div>
                                )}

                                {/* Anket */}
                                {comment.poll && (
                                  <div className="rounded-2xl border border-black/10 dark:border-white/10 p-4 flex flex-col gap-3 bg-neutral-100/50 dark:bg-neutral-900/50 mt-2 max-w-lg" onClick={(e) => e.stopPropagation()}>
                                    <div className="flex items-center justify-between">
                                      <p className="font-bold text-xs text-neutral-800 dark:text-white"> {comment.poll.question} </p>
                                    </div>

                                    <div className="flex flex-col gap-2">
                                      {comment.poll.options.map((option) => {
                                        const isVoted = comment.poll?.userVoteOptionId === option.id
                                        const hasVotedAny = !!comment.poll?.userVoteOptionId

                                        return (
                                          <button
                                            type="button"
                                            key={option.id}
                                            disabled={hasVotedAny}
                                            onClick={() => handleVoteCommentPoll(comment.id, option.id)}
                                            className="w-full relative overflow-hidden rounded-xl border border-black/5 dark:border-white/5 py-2 px-3 transition-all text-left group disabled:cursor-default"
                                          >
                                            <div
                                              className={`absolute inset-y-0 left-0 transition-all duration-700 ease-out z-0 ${
                                                isVoted 
                                                  ? "bg-blue-500/20 dark:bg-blue-500/35 border-r border-blue-500/20" 
                                                  : "bg-neutral-500/10 dark:bg-white/10"
                                              }`}
                                              style={{ width: `${hasVotedAny ? option.percentage : 0}%` }}
                                            />

                                            <div className="relative z-10 flex items-center justify-between text-xs font-semibold text-neutral-800 dark:text-white">
                                              <span className="flex items-center gap-1.5">
                                                {option.label}
                                                {isVoted && <Check size={12} className="text-blue-500 font-bold shrink-0" />}
                                              </span>
                                              {hasVotedAny && (
                                                <span className="text-[10px] font-bold text-neutral-500 dark:text-neutral-400">
                                                  %{option.percentage}
                                                </span>
                                              )}
                                            </div>
                                          </button>
                                        )
                                      })}
                                    </div>
                                    <span className="text-[10px] text-neutral-500 dark:text-neutral-400 font-medium">
                                      {formatCount(comment.poll.totalVotes)} oy kullanıldı
                                    </span>
                                  </div>
                                )}

                                {/* Aksiyon Butonları */}
                                <div className="flex items-center justify-between w-full mt-3 text-xs text-neutral-500 dark:text-neutral-400" onClick={(e) => e.stopPropagation()}>
                                  <div className="flex items-center gap-6">
                                    {/* Beğenme Butonu */}
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleLikeComment(comment.id);
                                      }}
                                      className={`flex items-center gap-1.5 transition-colors cursor-pointer ${comment.isLiked ? "text-red-500 hover:text-red-600" : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"}`}
                                    >
                                      <motion.div
                                        whileTap={{ scale: 1.4 }}
                                        transition={{ type: "spring", stiffness: 450, damping: 12 }}
                                      >
                                        <Heart className={`w-4 h-4 ${comment.isLiked ? "fill-red-500 text-red-500" : ""}`} />
                                      </motion.div>
                                      <AnimatedCounter 
                                        count={comment.likesCount || 0} 
                                        className={`font-bold font-sans text-[10px] ${comment.isLiked ? "text-red-500 font-bold" : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white font-bold"}`}
                                        containerClass="h-4 w-6"
                                      />
                                    </button>

                                    {/* Yanıtla Butonu */}
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        router.push(`/topluluk/${comment.id}`);
                                      }}
                                      className="flex items-center gap-1.5 transition-colors text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                                    >
                                      <motion.div
                                        whileHover={{ scale: 1.15 }}
                                        whileTap={{ scale: 0.9 }}
                                      >
                                        <MessageCircle className="w-4 h-4" />
                                      </motion.div>
                                      <AnimatedCounter 
                                        count={comment.repliesCount || 0} 
                                        className="font-bold font-sans text-[10px] text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white font-bold"
                                        containerClass="h-4 w-6"
                                      />
                                    </button>

                                    {/* Repost Butonu */}
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleRepostComment(comment.id);
                                      }}
                                      className={`flex items-center gap-1.5 transition-colors cursor-pointer ${comment.isReposted ? "text-emerald-500 hover:text-emerald-600" : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"}`}
                                    >
                                      <motion.div
                                        whileTap={{ rotate: 180, scale: 1.2 }}
                                        transition={{ type: "spring", stiffness: 300, damping: 15 }}
                                      >
                                        <Repeat2 className="w-4 h-4" />
                                      </motion.div>
                                      <AnimatedCounter 
                                        count={comment.repostsCount || 0} 
                                        className={`font-bold font-sans text-[10px] ${comment.isReposted ? "text-emerald-500 font-bold" : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white font-bold"}`}
                                        containerClass="h-4 w-6"
                                      />
                                    </button>
                                  </div>

                                  <div className="flex items-center gap-4">
                                    {/* Bookmark */}
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleBookmarkComment(comment.id);
                                      }}
                                      className={`flex items-center gap-1.5 transition-colors cursor-pointer ${comment.isBookmarked ? "text-amber-500 hover:text-amber-600" : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"}`}
                                    >
                                      <motion.div
                                        whileTap={{ scale: 1.3 }}
                                        transition={{ type: "spring", stiffness: 450, damping: 12 }}
                                      >
                                        <Bookmark className={`w-4 h-4 ${comment.isBookmarked ? "fill-amber-500 text-amber-500" : ""}`} />
                                      </motion.div>
                                    </button>

                                    {/* Paylaş */}
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleShareComment(comment);
                                      }}
                                      className="flex items-center gap-1.5 transition-colors text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                                    >
                                      <motion.div
                                        whileTap={{ scale: 0.9 }}
                                      >
                                        <Share2 className="w-4 h-4" />
                                      </motion.div>
                                    </button>
                                  </div>
                                </div>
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

      {/* TWITTER / INSTAGRAM TARZI RESİM GÖSTERİCİ MODAL (Media View Theater) */}
      <AnimatePresence>
        {activeMediaPostId && (() => {
          const targetPost = getMediaTargetPost();
          if (!targetPost) return null;
          
          return (
            <div className="fixed inset-0 z-50 bg-black/85 dark:bg-black/90 backdrop-blur-md flex items-center justify-center overflow-hidden select-none animate-fade-in">
              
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
                    onClick={() => {
                      if (targetPost.id === post?.id) {
                        handleSharePost();
                      } else {
                        handleShareComment(targetPost as any as Comment);
                      }
                    }}
                    className="p-2 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-400 transition-colors"
                    title="Paylaş"
                  >
                    <Share2 size={18} />
                  </button>
                </div>

                {/* 2. Mobil Kaydırılabilir Gövde (Fotoğraf -> Yazı -> Butonlar -> Yorumlar) */}
                <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-4">
                  {/* Fotoğraf */}
                  {targetPost.image && (
                    <div className="w-full rounded-2xl overflow-hidden bg-neutral-100 dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 flex items-center justify-center shadow-sm">
                      <img 
                        src={targetPost.image} 
                        alt="Gönderi görseli" 
                        className="w-full max-h-[60vh] object-contain"
                      />
                    </div>
                  )}

                  {/* Gönderi Metni */}
                  {targetPost.content && (
                    <div className="text-sm leading-relaxed text-neutral-900 dark:text-neutral-100 font-sans break-words px-0.5">
                      {renderPostContent(targetPost.content)}
                    </div>
                  )}

                  {/* Ekli Kütüphane Eseri */}
                  {(targetPost.attachedWork || targetPost.attachedEntry) && (
                    <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 p-3.5 flex flex-col gap-1.5 shadow-sm">
                      <div className="flex items-center gap-1.5 text-xs text-blue-500 font-bold uppercase tracking-wider">
                        <BookOpen size={13} />
                        <span>Kütüphane Önerisi</span>
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-neutral-900 dark:text-white">
                          {targetPost.attachedEntry ? targetPost.attachedEntry.title : targetPost.attachedWork?.title}
                        </h4>
                        {targetPost.attachedEntry ? (
                          <p className="text-[11px] text-neutral-500 mt-0.5">
                            Bölüm {targetPost.attachedEntry.episode || 1} (Sezon {targetPost.attachedEntry.season || 1})
                          </p>
                        ) : (
                          <p className="text-[11px] text-neutral-500 mt-0.5 capitalize">
                            Kategori: {targetPost.attachedWork?.category}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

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
                    <span className="text-neutral-400 dark:text-neutral-600 font-bold">·</span>
                    <span className="font-bold text-neutral-800 dark:text-neutral-200">
                      {formatCount(targetPost.views || 0)}
                    </span>
                    <span>Görüntülenme</span>
                  </div>

                  {/* Aksiyon Butonları Çubuğu */}
                  <div className="flex items-center justify-between px-2 py-3 border-y border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                    {/* Beğeni */}
                    <button
                      type="button"
                      onClick={() => {
                        if (targetPost.id === post?.id) {
                          handleLikePost();
                        } else {
                          handleLikeComment(targetPost.id);
                        }
                      }}
                      className={`flex items-center gap-1 text-xs font-semibold ${targetPost.isLiked ? "text-red-500" : "hover:text-red-500"}`}
                    >
                      <Heart className={`w-4 h-4 ${targetPost.isLiked ? "fill-red-500 text-red-500" : ""}`} />
                      <span>{formatCount(targetPost.likesCount || 0)}</span>
                    </button>

                    {/* Yorum */}
                    <button
                      type="button"
                      onClick={() => {
                        const el = document.getElementById("mobile-media-comment-input");
                        if (el) el.focus();
                      }}
                      className="flex items-center gap-1 text-xs font-semibold hover:text-blue-500"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>{formatCount(targetPost.commentsCount || 0)}</span>
                    </button>

                    {/* Repost */}
                    <button
                      type="button"
                      onClick={() => {
                        if (targetPost.id === post?.id) {
                          handleRepostPost();
                        } else {
                          handleRepostComment(targetPost.id);
                        }
                      }}
                      className={`flex items-center gap-1 text-xs font-semibold ${targetPost.isReposted ? "text-emerald-500" : "hover:text-emerald-500"}`}
                    >
                      <Repeat2 className={`w-4 h-4 ${targetPost.isReposted ? "text-emerald-500" : ""}`} />
                      <span>{formatCount(targetPost.repostsCount || 0)}</span>
                    </button>

                    {/* Bookmark */}
                    <button
                      type="button"
                      onClick={() => {
                        if (targetPost.id === post?.id) {
                          handleBookmarkPost();
                        } else {
                          handleBookmarkComment(targetPost.id);
                        }
                      }}
                      className={`flex items-center text-xs font-semibold ${targetPost.isBookmarked ? "text-amber-500" : "hover:text-amber-500"}`}
                    >
                      <Bookmark className={`w-4 h-4 ${targetPost.isBookmarked ? "fill-amber-500 text-amber-500" : ""}`} />
                    </button>

                    {/* Paylaş */}
                    <button
                      type="button"
                      onClick={() => {
                        if (targetPost.id === post?.id) {
                          handleSharePost();
                        } else {
                          handleShareComment(targetPost as any as Comment);
                        }
                      }}
                      className="flex items-center text-xs font-semibold hover:text-blue-500"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Yanıtlar Bölümü */}
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between">
                      <h5 className="text-xs font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                        Yanıtlar ({mediaComments.length})
                      </h5>
                    </div>

                    {loadingMediaComments ? (
                      <div className="flex items-center justify-center py-6 gap-2 text-xs text-neutral-500">
                        <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                        <span>Yanıtlar yükleniyor...</span>
                      </div>
                    ) : mediaComments.length > 0 ? (
                      mediaComments.map((comment) => (
                        <div 
                          key={comment.id}
                          className="p-3 rounded-2xl bg-neutral-50/70 dark:bg-neutral-900/40 border border-neutral-200/60 dark:border-neutral-800 space-y-2 cursor-pointer hover:bg-neutral-100/80 dark:hover:bg-neutral-900/70 transition-colors"
                          onClick={() => {
                            setActiveMediaPostId(null);
                            router.push(`/topluluk/${comment.id}`);
                          }}
                        >
                          <div className="flex items-center gap-2.5">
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
                            <span className="text-[10px] text-neutral-400">
                              {formatRelativeTime(comment.createdAt)}
                            </span>
                          </div>

                          <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed font-sans pl-9">
                            {comment.content}
                          </p>

                          {comment.image && (
                            <div className="pl-9 mt-1 max-h-40 rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800">
                              <img src={comment.image} alt="Yanıt görseli" className="w-full h-full object-cover" />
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

                  {mediaAttachedImage && (
                    <div className="relative rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800 max-h-[100px] bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center mb-2 self-start">
                      <img src={mediaAttachedImage} alt="Görsel" className="max-h-[100px] object-contain rounded-xl" />
                      <button
                        type="button"
                        onClick={() => setMediaAttachedImage(null)}
                        className="absolute top-1 right-1 bg-black/70 hover:bg-black/90 text-white rounded-full p-1 transition-all"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  )}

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
                      disabled={mediaCommentText.trim() === "" && !mediaAttachedImage && !mediaShowPollBuilder}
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
                            mediaAttachedWork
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
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMediaContentDropdown(false);
                                    openLibraryPicker("media");
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-blue-500/10 hover:text-blue-600 dark:hover:text-blue-400 transition-colors text-left"
                                >
                                  <Library size={13} className="text-blue-500 shrink-0" />
                                  <span>Kütüphaneden Eser</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMediaContentDropdown(false);
                                    setPickerTarget("media");
                                    setShowArtistPicker(true);
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400 transition-colors text-left"
                                >
                                  <User size={13} className="text-amber-500 shrink-0" />
                                  <span>Yazar Ekle</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMediaContentDropdown(false);
                                    setPickerTarget("media");
                                    setShowBookPicker(true);
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-emerald-500/10 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors text-left"
                                >
                                  <BookIcon size={13} className="text-emerald-500 shrink-0" />
                                  <span>Kitap Ekle</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMediaContentDropdown(false);
                                    setPickerTarget("media");
                                    setShowRoutePicker(true);
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-indigo-500/10 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors text-left"
                                >
                                  <Compass size={13} className="text-indigo-500 shrink-0" />
                                  <span>Rota Ekle</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMediaContentDropdown(false);
                                    setPickerTarget("media");
                                    setShowCollectionPicker(true);
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 transition-colors text-left"
                                >
                                  <FolderHeart size={13} className="text-rose-500 shrink-0" />
                                  <span>Koleksiyon Ekle</span>
                                </button>
                              </motion.div>
                            </>
                          )}
                        </AnimatePresence>
                      </div>

                      <button
                        type="button"
                        onClick={() => mediaImageInputRef.current?.click()}
                        disabled={mediaUploadingImage}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-full transition-all font-semibold text-[11px] ${mediaAttachedImage ? "bg-blue-600 text-white" : "bg-neutral-100 dark:bg-neutral-900 hover:bg-neutral-200 dark:hover:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200"}`}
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
                  
                  {targetPost.image && (
                    <img 
                      src={targetPost.image} 
                      alt="Gönderi görseli" 
                      className="max-h-full max-w-full object-contain rounded-2xl shadow-2xl transition-transform duration-300"
                    />
                  )}

                  {/* Alt bar: Hızlı etkileşimler */}
                  <div className="absolute bottom-5 left-1/2 transform -translate-x-1/2 bg-white/90 dark:bg-black/75 backdrop-blur-md px-7 py-2.5 rounded-full flex items-center gap-8 border border-neutral-200/80 dark:border-white/15 opacity-95 group-hover:opacity-100 transition-all shadow-2xl">
                    {/* Beğeni */}
                    <button
                      type="button"
                      onClick={() => {
                        if (targetPost.id === post?.id) {
                          handleLikePost();
                        } else {
                          handleLikeComment(targetPost.id);
                        }
                      }}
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

                    {/* Yorum */}
                    <button
                      type="button"
                      onClick={() => {
                        const el = document.getElementById("media-comment-input");
                        if (el) el.focus();
                      }}
                      className="flex items-center gap-1 text-neutral-600 dark:text-white/80 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <AnimatedCounter 
                        count={targetPost.commentsCount || 0} 
                        className="text-xs font-bold font-sans text-neutral-600 dark:text-white/80 font-bold"
                        containerClass="h-4"
                      />
                    </button>

                    {/* Repost */}
                    <button
                      type="button"
                      onClick={() => {
                        if (targetPost.id === post?.id) {
                          handleRepostPost();
                        } else {
                          handleRepostComment(targetPost.id);
                        }
                      }}
                      className={`flex items-center gap-1 transition-colors cursor-pointer ${targetPost.isReposted ? "text-emerald-500" : "text-neutral-600 dark:text-white/80 hover:text-neutral-900 dark:hover:text-white"}`}
                    >
                      <Repeat2 className="w-4 h-4" />
                      <AnimatedCounter 
                        count={targetPost.repostsCount || 0} 
                        className={`text-xs font-bold font-sans ${targetPost.isReposted ? "text-emerald-500 font-bold" : "text-neutral-600 dark:text-white/80 font-bold"}`}
                        containerClass="h-4"
                      />
                    </button>

                    {/* Yer İşareti */}
                    <button
                      type="button"
                      onClick={() => {
                        if (targetPost.id === post?.id) {
                          handleBookmarkPost();
                        } else {
                          handleBookmarkComment(targetPost.id);
                        }
                      }}
                      className={`flex items-center transition-colors cursor-pointer ${targetPost.isBookmarked ? "text-amber-500" : "text-neutral-600 dark:text-white/80 hover:text-neutral-900 dark:hover:text-white"}`}
                    >
                      <Bookmark className={`w-4 h-4 ${targetPost.isBookmarked ? "fill-amber-500 text-amber-500" : ""}`} />
                    </button>

                    {/* Paylaş */}
                    <button
                      type="button"
                      onClick={() => {
                        if (targetPost.id === post?.id) {
                          handleSharePost();
                        } else {
                          handleShareComment(targetPost as any as Comment);
                        }
                      }}
                      className="flex items-center transition-colors cursor-pointer text-neutral-600 dark:text-white/80 hover:text-neutral-900 dark:hover:text-white"
                      title="Paylaş"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Sağ Taraf: Detaylar, Yazı ve Yorumlar */}
                <div className="w-[430px] lg:w-[470px] bg-white dark:bg-neutral-950 border-l border-neutral-200 dark:border-neutral-800 flex flex-col select-text overflow-hidden shrink-0">
                  {/* Header & Post İçeriği */}
                  <div className="p-5 border-b border-neutral-200 dark:border-neutral-800 shrink-0 max-h-[45%] overflow-y-auto space-y-3">
                    <div className="flex items-center justify-between">
                      <div 
                        onClick={() => {
                          setActiveMediaPostId(null);
                          router.push(`/kullanicilar/${targetPost.author.id}`);
                        }}
                        className="flex items-center gap-3 cursor-pointer hover:opacity-85"
                      >
                        <div className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-500 shrink-0 ring-2 ring-blue-500/20">
                          {targetPost.author.image ? (
                            <img src={targetPost.author.image} alt={targetPost.author.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-white text-xs font-bold">
                              {targetPost.author.name.substring(0, 2).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-bold text-neutral-900 dark:text-white truncate">{shortenName(targetPost.author.name)}</h4>
                          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">@{targetPost.author.username}</p>
                        </div>
                      </div>

                      <button 
                        onClick={() => setActiveMediaPostId(null)}
                        className="p-1.5 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
                        title="Kapat"
                      >
                        <X size={18} />
                      </button>
                    </div>

                    {/* Metin İçeriği */}
                    {targetPost.content && (
                      <div className="text-[13.5px] text-neutral-900 dark:text-neutral-100 font-sans leading-relaxed break-words">
                        {renderPostContent(targetPost.content)}
                      </div>
                    )}

                    {/* Ekli Kütüphane Eseri */}
                    {(targetPost.attachedWork || targetPost.attachedEntry) && (
                      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 p-3.5 flex flex-col gap-1">
                        <div className="flex items-center gap-1.5 text-[11px] text-blue-500 font-bold uppercase tracking-wider">
                          <BookOpen size={13} />
                          <span>Kütüphane Tavsiyesi</span>
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-neutral-900 dark:text-white">
                            {targetPost.attachedEntry ? targetPost.attachedEntry.title : targetPost.attachedWork?.title}
                          </h4>
                          {targetPost.attachedEntry ? (
                            <p className="text-[11px] text-neutral-500">
                              Bölüm {targetPost.attachedEntry.episode || 1} (Sezon {targetPost.attachedEntry.season || 1})
                            </p>
                          ) : (
                            <p className="text-[11px] text-neutral-500 capitalize">
                              Kategori: {targetPost.attachedWork?.category}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Anket */}
                    {targetPost.poll && (
                      <div className="p-3 bg-neutral-50 dark:bg-neutral-900/60 rounded-xl border border-neutral-200 dark:border-neutral-800 flex flex-col gap-2">
                        <p className="font-bold text-xs text-neutral-900 dark:text-white">{targetPost.poll.question}</p>
                        <div className="flex flex-col gap-1.5">
                          {targetPost.poll.options.map((opt: any) => (
                            <div key={opt.id} className="text-xs flex justify-between font-semibold px-2.5 py-1.5 bg-white dark:bg-neutral-800 rounded-lg border border-neutral-200 dark:border-neutral-700">
                              <span>{opt.label}</span>
                              <span>%{opt.percentage}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Tarih ve Görüntülenme */}
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5 pt-2.5 border-t border-neutral-200 dark:border-neutral-800 font-sans">
                      <span>{formatFullDateTime(targetPost.createdAt)}</span>
                      <span className="text-neutral-400 dark:text-neutral-600 font-bold">·</span>
                      <span className="font-bold text-neutral-900 dark:text-white">
                        {formatCount(targetPost.views || 0)}
                      </span>
                      <span>Görüntülenme</span>
                    </div>
                  </div>

                  {/* Yanıtlar Listesi */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-2">
                    <div className="flex items-center justify-between mb-2">
                      <h5 className="text-[11px] font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">Yanıtlar</h5>
                      <span className="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded-full">{mediaComments.length}</span>
                    </div>

                    {loadingMediaComments ? (
                      <div className="flex flex-col items-center justify-center py-12 gap-3">
                        <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                        <span className="text-xs text-neutral-500">Yanıtlar yükleniyor...</span>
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

                              {comment.image && (
                                <div 
                                  className="mt-2 rounded-xl overflow-hidden max-h-40 border border-neutral-200 dark:border-neutral-800"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveMediaPostId(null);
                                    router.push(`/topluluk/${comment.id}`);
                                  }}
                                >
                                  <img src={comment.image} alt="Yanıt görseli" className="w-full h-full object-cover" />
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

                    {mediaAttachedImage && (
                      <div className="relative rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800 max-h-[120px] bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center mb-2 self-start">
                        <img src={mediaAttachedImage} alt="Yüklenen görsel" className="max-h-[120px] object-contain rounded-xl" />
                        <button
                          type="button"
                          onClick={() => setMediaAttachedImage(null)}
                          className="absolute top-1.5 right-1.5 bg-black/70 hover:bg-black/90 text-white rounded-full p-1 transition-all"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    )}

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
                              mediaAttachedWork
                                ? "bg-blue-600 text-white"
                                : "bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200"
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
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMediaContentDropdown(false);
                                      openLibraryPicker("media");
                                    }}
                                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-blue-500/10 hover:text-blue-600 dark:hover:text-blue-400 transition-colors text-left"
                                  >
                                    <Library size={13} className="text-blue-500 shrink-0" />
                                    <span>Kütüphaneden Eser</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMediaContentDropdown(false);
                                      setPickerTarget("media");
                                      setShowArtistPicker(true);
                                    }}
                                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400 transition-colors text-left"
                                  >
                                    <User size={13} className="text-amber-500 shrink-0" />
                                    <span>Yazar Ekle</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMediaContentDropdown(false);
                                      setPickerTarget("media");
                                      setShowBookPicker(true);
                                    }}
                                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-emerald-500/10 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors text-left"
                                  >
                                    <BookIcon size={13} className="text-emerald-500 shrink-0" />
                                    <span>Kitap Ekle</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMediaContentDropdown(false);
                                      setPickerTarget("media");
                                      setShowRoutePicker(true);
                                    }}
                                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-indigo-500/10 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors text-left"
                                  >
                                    <Compass size={13} className="text-indigo-500 shrink-0" />
                                    <span>Rota Ekle</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMediaContentDropdown(false);
                                      setPickerTarget("media");
                                      setShowCollectionPicker(true);
                                    }}
                                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 transition-colors text-left"
                                  >
                                    <FolderHeart size={13} className="text-rose-500 shrink-0" />
                                    <span>Koleksiyon Ekle</span>
                                  </button>
                                </motion.div>
                              </>
                            )}
                          </AnimatePresence>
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
                        disabled={mediaCommentText.trim() === "" && !mediaAttachedImage && !mediaShowPollBuilder}
                        className="bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-full py-1.5 px-4 text-xs font-semibold transition-all shrink-0 ml-auto"
                      >
                        Yanıtla
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Gizli Görsel Input */}
              <input
                type="file"
                ref={mediaImageInputRef}
                onChange={handleMediaImageUpload}
                accept="image/*"
                className="hidden"
              />
            </div>
          );
        })()}
      </AnimatePresence>

      {/* Kütüphane Eser Seçici Modal */}
      <AnimatePresence>
        {showLibraryPicker && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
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
              className="relative w-full max-w-lg bg-neutral-100 dark:bg-neutral-900 border-2 dark:border-white/10 border-black/10 rounded-3xl p-6 z-10 max-h-[80vh] flex flex-col"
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
                          <span className="text-[10px] uppercase font-bold text-blue-500">
                            {libraryCategoryLabels[work.category] || work.category}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (libraryPickerSource === "media") {
                              setMediaAttachedWork(work)
                              setMediaAttachedEntry(null)
                            } else {
                              setAttachedWork(work)
                              setAttachedEntry(null)
                            }
                            setShowLibraryPicker(false)
                            toast({ title: "Seçildi", description: `"${work.title}" eseri yoruma eklendi.` })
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
                                    if (libraryPickerSource === "media") {
                                      setMediaAttachedWork(work)
                                      setMediaAttachedEntry(entry)
                                    } else {
                                      setAttachedWork(work)
                                      setAttachedEntry(entry)
                                    }
                                    setShowLibraryPicker(false)
                                    toast({ title: "Seçildi", description: `"${entry.title}" bölümü yoruma eklendi.` })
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

      {/* İçerik Ekleme Modalları */}
      <ArtistPickerModal
        isOpen={showArtistPicker}
        onClose={() => setShowArtistPicker(false)}
        onSelect={(artist) => {
          if (pickerTarget === "media") {
            setMediaCommentText(prev => prev ? `${prev.trim()}\n\n📌 **Yazar:** [${artist.name}](/sanatci/${artist.id})` : `📌 **Yazar:** [${artist.name}](/sanatci/${artist.id})`);
          } else {
            setCommentText(prev => prev ? `${prev.trim()}\n\n📌 **Yazar:** [${artist.name}](/sanatci/${artist.id})` : `📌 **Yazar:** [${artist.name}](/sanatci/${artist.id})`);
          }
          toast({ title: "Eklendi", description: `"${artist.name}" yoruma eklendi.` });
        }}
      />

      <BookPickerModal
        isOpen={showBookPicker}
        onClose={() => setShowBookPicker(false)}
        onSelect={(book) => {
          if (pickerTarget === "media") {
            setMediaCommentText(prev => prev ? `${prev.trim()}\n\n📖 **Kitap:** [${book.name}](/eser/${book.id})` : `📖 **Kitap:** [${book.name}](/eser/${book.id})`);
          } else {
            setCommentText(prev => prev ? `${prev.trim()}\n\n📖 **Kitap:** [${book.name}](/eser/${book.id})` : `📖 **Kitap:** [${book.name}](/eser/${book.id})`);
          }
          toast({ title: "Eklendi", description: `"${book.name}" yoruma eklendi.` });
        }}
      />

      <RoutePickerModal
        isOpen={showRoutePicker}
        onClose={() => setShowRoutePicker(false)}
        onSelect={(route) => {
          if (pickerTarget === "media") {
            setMediaCommentText(prev => prev ? `${prev.trim()}\n\n🗺️ **Rota:** [${route.title}](/rotalar/${route.id})` : `🗺️ **Rota:** [${route.title}](/rotalar/${route.id})`);
          } else {
            setCommentText(prev => prev ? `${prev.trim()}\n\n🗺️ **Rota:** [${route.title}](/rotalar/${route.id})` : `🗺️ **Rota:** [${route.title}](/rotalar/${route.id})`);
          }
          toast({ title: "Eklendi", description: `"${route.title}" yoruma eklendi.` });
        }}
      />

      <CollectionPickerModal
        isOpen={showCollectionPicker}
        onClose={() => setShowCollectionPicker(false)}
        onSelect={(col) => {
          if (pickerTarget === "media") {
            setMediaCommentText(prev => prev ? `${prev.trim()}\n\n📁 **Koleksiyon:** [${col.title}](/koleksiyonlar/${col.id})` : `📁 **Koleksiyon:** [${col.title}](/koleksiyonlar/${col.id})`);
          } else {
            setCommentText(prev => prev ? `${prev.trim()}\n\n📁 **Koleksiyon:** [${col.title}](/koleksiyonlar/${col.id})` : `📁 **Koleksiyon:** [${col.title}](/koleksiyonlar/${col.id})`);
          }
          toast({ title: "Eklendi", description: `"${col.title}" yoruma eklendi.` });
        }}
      />
    </>
  )
}
