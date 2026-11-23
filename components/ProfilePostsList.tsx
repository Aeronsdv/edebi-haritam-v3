'use client';

import { islandConfirm } from "@/lib/island";
import * as React from 'react';
import { widthPct } from "@/lib/tw";
import { useSession } from 'next-auth/react';
import { 
  Heart, MessageCircle, Repeat2, Bookmark, Share2, Trash2, Check, Plus, X, 
  Image as ImageIcon, BarChart3, SendHorizontal, Library, Loader2, AlertCircle, BookOpen,
  User, Book as BookIcon, MapPin, FolderHeart, Compass
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/components/ui/use-toast';
import { formatRelativeTime } from '@/lib/utils';
import { libraryCategoryLabels } from '@/lib/community-library-types';
import { PostMarkdownContent } from '@/components/community/PostMarkdownContent';

interface ProfilePostsListProps {
  initialPosts: any[];
  themeColor?: string | null;
  buttonColor?: string | null;
}

const shortenName = (name: string | null | undefined): string => {
  if (!name) return "";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 3) {
    return `${parts[0]} ${parts[parts.length - 1]}`;
  }
  return name;
};

const formatCount = (count: number): string => {
  const val = count || 0;
  if (val >= 1000000) {
    return (val / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
  }
  if (val >= 1000) {
    return (val / 1000).toFixed(1).replace(/\.0$/, "") + "K";
  }
  return val.toString();
};

function getContrastTextColor(hex: string | null | undefined) {
  if (!hex || hex === 'transparent') return '#ffffff';
  let r = 0, g = 0, b = 0;
  if (hex.length === 4) {
    r = parseInt(hex[1] + hex[1], 16);
    g = parseInt(hex[2] + hex[2], 16);
    b = parseInt(hex[3] + hex[3], 16);
  } else if (hex.length === 7) {
    r = parseInt(hex.slice(1, 3), 16);
    g = parseInt(hex.slice(3, 5), 16);
    b = parseInt(hex.slice(5, 7), 16);
  }
  const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
  return yiq >= 128 ? '#000000' : '#ffffff';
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
          className={className || "font-semibold font-sans text-xs tracking-tight"}
        >
          {formatCount(count)}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

const serializePost = (post: any, currentUserId: string | undefined) => {
  if (!post) return null;
  const displayPost = post.repostOf || post;
  
  const totalVotes = displayPost.poll && displayPost.poll.options
    ? displayPost.poll.options.reduce((sum: number, opt: any) => sum + (opt.votes?.length || 0), 0)
    : 0;
  
  const userVoteOptionId = displayPost.poll && displayPost.poll.options
    ? displayPost.poll.options.find((opt: any) => opt.votes?.some((v: any) => v.userId === currentUserId))?.id
    : null;

  const formattedPost = {
    ...post,
    likesCount: post.likesCount !== undefined ? post.likesCount : (post.likes ? post.likes.length : 0),
    isLiked: post.isLiked !== undefined ? post.isLiked : (post.likes ? post.likes.some((l: any) => l.userId === currentUserId) : false),
    commentsCount: post.commentsCount !== undefined ? post.commentsCount : (post.comments ? post.comments.length : 0),
    isBookmarked: post.isBookmarked !== undefined ? post.isBookmarked : (post.bookmarks ? post.bookmarks.some((b: any) => b.userId === currentUserId) : false),
    isReposted: post.isReposted !== undefined ? post.isReposted : (post.reposts ? post.reposts.some((r: any) => r.authorId === currentUserId) : false),
    repostsCount: post.repostsCount !== undefined ? post.repostsCount : (post.reposts ? post.reposts.length : 0),
    author: {
      ...post.author,
      username: post.author?.email ? post.author.email.split("@")[0] : post.author?.username || "edebi_uye",
    },
    poll: post.poll
      ? {
          ...post.poll,
          options: post.poll.options.map((opt: any) => ({
            id: opt.id,
            label: opt.text || opt.label,
            percentage: totalVotes > 0 ? Math.round(((opt.votes?.length || 0) / totalVotes) * 100) : 0,
            voteCount: opt.votes?.length || 0,
          })),
          totalVotes,
          userVoteOptionId,
        }
      : null,
  };

  if (post.repostOf) {
    const rTotalVotes = post.repostOf.poll && post.repostOf.poll.options
      ? post.repostOf.poll.options.reduce((sum: number, opt: any) => sum + (opt.votes?.length || 0), 0)
      : 0;
    
    const rUserVoteOptionId = post.repostOf.poll && post.repostOf.poll.options
      ? post.repostOf.poll.options.find((opt: any) => opt.votes?.some((v: any) => v.userId === currentUserId))?.id
      : null;

    formattedPost.repostOf = {
      ...post.repostOf,
      likesCount: post.repostOf.likesCount !== undefined ? post.repostOf.likesCount : (post.repostOf.likes ? post.repostOf.likes.length : 0),
      isLiked: post.repostOf.isLiked !== undefined ? post.repostOf.isLiked : (post.repostOf.likes ? post.repostOf.likes.some((l: any) => l.userId === currentUserId) : false),
      commentsCount: post.repostOf.commentsCount !== undefined ? post.repostOf.commentsCount : (post.repostOf.comments ? post.repostOf.comments.length : 0),
      isBookmarked: post.repostOf.isBookmarked !== undefined ? post.repostOf.isBookmarked : (post.repostOf.bookmarks ? post.repostOf.bookmarks.some((b: any) => b.userId === currentUserId) : false),
      isReposted: post.repostOf.isReposted !== undefined ? post.repostOf.isReposted : (post.repostOf.reposts ? post.repostOf.reposts.some((r: any) => r.authorId === currentUserId) : false),
      repostsCount: post.repostOf.repostsCount !== undefined ? post.repostOf.repostsCount : (post.repostOf.reposts ? post.repostOf.reposts.length : 0),
      author: {
        ...post.repostOf.author,
        username: post.repostOf.author?.email ? post.repostOf.author.email.split("@")[0] : post.repostOf.author?.username || "edebi_uye",
      },
      poll: post.repostOf.poll
        ? {
            ...post.repostOf.poll,
            options: post.repostOf.poll.options.map((opt: any) => ({
              id: opt.id,
              label: opt.text || opt.label,
              percentage: rTotalVotes > 0 ? Math.round(((opt.votes?.length || 0) / rTotalVotes) * 100) : 0,
              voteCount: opt.votes?.length || 0,
            })),
            totalVotes: rTotalVotes,
            userVoteOptionId: rUserVoteOptionId,
          }
        : null,
    };
  }

  return formattedPost;
};

export function ProfilePostsList({ initialPosts, themeColor, buttonColor }: ProfilePostsListProps) {
  const { data: session } = useSession();
  const { toast } = useToast();
  const router = useRouter();

  const currentUserId = session?.user?.id;
  const [posts, setPosts] = React.useState<any[]>([]);

  // Comment states
  const [showCommentInput, setShowCommentInput] = React.useState<Record<string, boolean>>({});
  const [newCommentText, setNewCommentText] = React.useState<Record<string, string>>({});
  
  // Library Recommendation states for comments
  const [commentAttachedWork, setCommentAttachedWork] = React.useState<Record<string, any | null>>({});
  const [commentAttachedEntry, setCommentAttachedEntry] = React.useState<Record<string, any | null>>({});
  const [showLibraryPicker, setShowLibraryPicker] = React.useState(false);
  const [libraryWorks, setLibraryWorks] = React.useState<any[]>([]);
  const [loadingLibrary, setLoadingLibrary] = React.useState(false);
  const [activeCommentPostId, setActiveCommentPostId] = React.useState<string | null>(null);

  // Sync initialPosts on prop change or session load
  React.useEffect(() => {
    const serialized = initialPosts.map(p => serializePost(p, currentUserId));
    setPosts(serialized);
  }, [initialPosts, currentUserId]);

  // Poll states for comments
  const [commentShowPollBuilder, setCommentShowPollBuilder] = React.useState<Record<string, boolean>>({});
  const [commentPollQuestion, setCommentPollQuestion] = React.useState<Record<string, string>>({});
  const [commentPollOptions, setCommentPollOptions] = React.useState<Record<string, string[]>>({});

  // Image states for comments
  const [commentAttachedImage, setCommentAttachedImage] = React.useState<Record<string, string | null>>({});
  const [commentUploadingImage, setCommentUploadingImage] = React.useState<Record<string, boolean>>({});
  
  const commentImageInputRef = React.useRef<HTMLInputElement>(null);



  const renderPostContent = (text: string) => {
    if (!text) return null;
    return <PostMarkdownContent content={text} />;
  };

  // Handlers
  const handleLikePost = async (postId: string, isComment?: boolean) => {
    try {
      const url = isComment 
        ? `/api/community/comments/${postId}/like`
        : `/api/community/posts/${postId}/like`;
      const res = await fetch(url, { method: "POST" });
      const data = await res.json();
      if (res.ok && data.success) {
        setPosts(prev => prev.map(p => {
          if (p.id === postId) {
            return {
              ...p,
              isLiked: data.liked,
              likesCount: data.liked ? (p.likesCount || 0) + 1 : Math.max(0, (p.likesCount || 0) - 1)
            };
          }
          if (p.repostOf && p.repostOf.id === postId) {
            return {
              ...p,
              repostOf: {
                ...p.repostOf,
                isLiked: data.liked,
                likesCount: data.liked ? (p.repostOf.likesCount || 0) + 1 : Math.max(0, (p.repostOf.likesCount || 0) - 1)
              }
            };
          }
          return p;
        }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRepostPost = async (postId: string, isComment?: boolean) => {
    try {
      const url = isComment
        ? `/api/community/comments/${postId}/repost`
        : `/api/community/posts/${postId}/repost`;
      const res = await fetch(url, { method: "POST" });
      const data = await res.json();
      if (res.ok && data.success) {
        toast({ title: "Başarılı", description: data.message });
        setPosts(prev => prev.map(p => {
          if (p.id === postId) {
            return {
              ...p,
              isReposted: data.isReposted,
              repostsCount: data.isReposted ? (p.repostsCount || 0) + 1 : Math.max(0, (p.repostsCount || 0) - 1)
            };
          }
          if (p.repostOf && p.repostOf.id === postId) {
            return {
              ...p,
              repostOf: {
                ...p.repostOf,
                isReposted: data.isReposted,
                repostsCount: data.isReposted ? (p.repostOf.repostsCount || 0) + 1 : Math.max(0, (p.repostOf.repostsCount || 0) - 1)
              }
            };
          }
          return p;
        }));
      } else {
        toast({ title: "Hata", description: data.error || "İşlem başarısız oldu.", variant: "destructive" });
      }
    } catch (err) {
      console.error(err);
      toast({ title: "Hata", description: "Bağlantı hatası.", variant: "destructive" });
    }
  };

  const handleBookmarkPost = async (postId: string, isComment?: boolean) => {
    try {
      const url = isComment
        ? `/api/community/comments/${postId}/bookmark`
        : `/api/community/posts/${postId}/bookmark`;
      const res = await fetch(url, { method: "POST" });
      const data = await res.json();
      if (res.ok && data.success) {
        toast({ title: "Başarılı", description: data.message });
        setPosts(prev => prev.map(p => {
          if (p.id === postId) {
            return {
              ...p,
              isBookmarked: data.isBookmarked
            };
          }
          if (p.repostOf && p.repostOf.id === postId) {
            return {
              ...p,
              repostOf: {
                ...p.repostOf,
                isBookmarked: data.isBookmarked
              }
            };
          }
          return p;
        }));
      } else {
        toast({ title: "Hata", description: data.error || "İşlem başarısız oldu.", variant: "destructive" });
      }
    } catch (err) {
      console.error(err);
      toast({ title: "Hata", description: "Bağlantı hatası.", variant: "destructive" });
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!(await islandConfirm("Bu gönderiyi silmek istediğinizden emin misiniz?"))) return;
    try {
      const res = await fetch(`/api/community/posts/${postId}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok && data.success) {
        toast({ title: "Silindi", description: "Gönderi başarıyla kaldırıldı." });
        setPosts(prev => prev.filter(p => p.id !== postId));
      } else {
        toast({ title: "Hata", description: data.error || "Gönderi silinemedi.", variant: "destructive" });
      }
    } catch (err) {
      console.error(err);
      toast({ title: "Hata", description: "Silme işlemi sırasında hata oluştu.", variant: "destructive" });
    }
  };

  const handleVotePoll = async (postId: string, optionId: string) => {
    try {
      const res = await fetch(`/api/community/posts/${postId}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optionId }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPosts(prev => prev.map(p => {
          if (p.id === postId) {
            return {
              ...p,
              poll: data.poll
            };
          }
          return p;
        }));
        toast({ title: "Oy Kullanıldı", description: "Oyunuz başarıyla kaydedildi." });
      } else {
        toast({ title: "Hata", description: data.error || "Oy kullanılamadı.", variant: "destructive" });
      }
    } catch (err) {
      console.error(err);
      toast({ title: "Hata", description: "Bağlantı hatası oluştu.", variant: "destructive" });
    }
  };

  const handleSharePost = async (post: any) => {
    const shareUrl = `${window.location.origin}/topluluk/${post.id}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${post.author.name} Gönderisi`,
          text: post.content,
          url: shareUrl,
        });
      } catch (err) {
        console.error(err);
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);
        toast({ title: "Başarılı", description: "Bağlantı panoya kopyalandı." });
      } catch (err) {
        toast({ title: "Hata", description: "Bağlantı kopyalanamadı.", variant: "destructive" });
      }
    }
  };

  const toggleCommentInput = (postId: string) => {
    setShowCommentInput(prev => ({ ...prev, [postId]: !prev[postId] }));
  };

  const handleCommentImageUpload = async (postId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCommentUploadingImage(prev => ({ ...prev, [postId]: true }));
    const formDataUpload = new FormData();
    formDataUpload.append("image", file);
    formDataUpload.append("entityId", "temp-comment-" + Date.now());
    formDataUpload.append("entityType", "COMMUNITY_POST_COMMENT");
    formDataUpload.append("purpose", "COMMENT_IMAGE");

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formDataUpload,
      });

      if (!response.ok) {
        throw new Error("Görsel yüklenemedi.");
      }

      const data = await response.json();
      if (data.success && data.url) {
        setCommentAttachedImage(prev => ({ ...prev, [postId]: data.url }));
        toast({
          title: "Görsel Eklendi",
          description: "Görsel yoruma başarıyla iliştirildi.",
        });
      }
    } catch (err: any) {
      toast({
        title: "Hata",
        description: err.message || "Görsel yüklenirken bir hata oluştu.",
        variant: "destructive",
      });
    } finally {
      setCommentUploadingImage(prev => ({ ...prev, [postId]: false }));
    }
  };

  const openCommentLibraryPicker = async (postId: string) => {
    setActiveCommentPostId(postId);
    setShowLibraryPicker(true);
    setLoadingLibrary(true);
    try {
      const res = await fetch("/api/community/library");
      if (res.ok) {
        const data = await res.json();
        const myWorks = data.works || [];
        setLibraryWorks(myWorks);
      }
    } catch (err) {
      console.error("Loading library failed:", err);
    } finally {
      setLoadingLibrary(false);
    }
  };

  const handlePublishComment = async (targetPost: any, parentFeedPostId: string) => {
    const keyId = targetPost.id;
    const content = newCommentText[keyId] || "";
    const img = commentAttachedImage[keyId] || null;
    const work = commentAttachedWork[keyId] || null;
    const entry = commentAttachedEntry[keyId] || null;

    if (content.trim() === "" && !img) return;

    const actualPostId = targetPost.isComment ? targetPost.postId : targetPost.id;
    const parentId = targetPost.isComment ? targetPost.id : null;

    if (!actualPostId) return;

    try {
      const res = await fetch(`/api/community/posts/${actualPostId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          image: img,
          attachedWorkId: work?.id || null,
          attachedEntryId: entry?.id || null,
          parentId,
          poll: null,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPosts(prev => prev.map(p => {
          if (p.id === parentFeedPostId) {
            return { 
              ...p, 
              commentsCount: (p.commentsCount || 0) + 1,
              repostOf: p.repostOf ? {
                ...p.repostOf,
                commentsCount: (p.repostOf.commentsCount || 0) + 1
              } : null
            };
          }
          if (p.id === keyId) {
            return { ...p, commentsCount: (p.commentsCount || 0) + 1 };
          }
          if (p.repostOf && p.repostOf.id === keyId) {
            return {
              ...p,
              repostOf: {
                ...p.repostOf,
                commentsCount: (p.repostOf.commentsCount || 0) + 1
              }
            };
          }
          return p;
        }));
        setNewCommentText(prev => ({ ...prev, [keyId]: "" }));
        setShowCommentInput(prev => ({ ...prev, [keyId]: false }));
        setCommentAttachedImage(prev => ({ ...prev, [keyId]: null }));
        setCommentAttachedWork(prev => ({ ...prev, [keyId]: null }));
        setCommentAttachedEntry(prev => ({ ...prev, [keyId]: null }));
        toast({ title: "Başarılı", description: "Yorumunuz paylaşıldı." });
      } else {
        toast({ title: "Hata", description: data.error || "Yorum eklenemedi.", variant: "destructive" });
      }
    } catch (err) {
      console.error(err);
      toast({ title: "Hata", description: "Yorum gönderilirken bir hata oluştu.", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto pb-20">
      {posts.map((post) => {
        const displayPost = post.repostOf || post;
        const targetPost = displayPost;
        const isOwnPost = post.author.id === session?.user?.id;

        return (
          <div 
            key={post.id}
            onClick={() => router.push(`/topluluk/${targetPost.id}`)}
            className="cursor-pointer rounded-[24px] backdrop-blur-lg flex gap-4 items-start hover:bg-black/10 dark:hover:bg-white/10 transition-all p-6 relative border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]"
            style={themeColor ? { backgroundColor: 'var(--user-theme-bg)', borderColor: 'var(--user-theme-border)' } : undefined}
          >
            {/* Left Column: Profile Avatar */}
            <div 
              onClick={(e) => {
                e.stopPropagation();
                router.push(`/kullanicilar/${targetPost.author.id}?tab=posts`);
              }}
              className="w-12 h-12 rounded-full overflow-hidden bg-blue-600 flex items-center justify-center text-white font-semibold text-base shrink-0 mt-0.5 hover:opacity-85 transition-opacity cursor-pointer z-10"
            >
              {targetPost.author.image ? (
                <img src={targetPost.author.image} alt={targetPost.author.name} className="w-full h-full object-cover" />
              ) : (
                targetPost.author.name.substring(0, 2).toUpperCase()
              )}
            </div>

            {/* Right Column: Content */}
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

              {/* Upper Header: Name, Handle, Time, and Actions */}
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
                          <span className="text-[10px] font-semibold uppercase tracking-widest text-rose-600 dark:text-rose-400 bg-rose-200 dark:bg-rose-500/20 px-2.5 py-0.5 rounded-md select-none shrink-0">
                            Duyuru
                          </span>
                        )}
                        {targetPost.category === "PROJE" && (
                          <span className="text-[10px] font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400 bg-blue-200 dark:bg-blue-500/20 px-2.5 py-0.5 rounded-md select-none shrink-0">
                            Proje
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                      {formatRelativeTime(post.createdAt)}
                    </span>
                    {(isOwnPost || session?.user?.email === 'admin@admin.com') && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handleDeletePost(post.id); }}
                        className="text-neutral-400 hover:text-red-500 hover:bg-red-500/10 rounded-xl p-1 transition-all z-10"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Text Content */}
                {targetPost.content && (
                  <div className="text-base leading-relaxed text-neutral-900 dark:text-neutral-100 font-sans break-words w-full mt-2">
                    {renderPostContent(targetPost.content)}
                  </div>
                )}
              </div>

              {/* Image attachment */}
              {targetPost.image && (
                <div 
                  className="rounded-2xl overflow-hidden border border-black/5 dark:border-white/5 max-h-[280px] max-w-full flex items-center justify-center bg-black/[0.03] dark:bg-white/[0.04] relative group/img self-start cursor-zoom-in"
                >
                  <img
                    src={targetPost.image}
                    alt="Gönderi görseli"
                    className="w-full h-full object-cover max-h-[280px] transition-transform duration-300 group-hover/img:scale-[1.01]"
                  />
                </div>
              )}

              {/* Attached Library Work Recommendation */}
              {(targetPost.attachedWork || targetPost.attachedEntry) && (
                <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 p-4 flex flex-col gap-2 hover:scale-[1.01] active:scale-[0.99] transition-transform">
                  <div className="flex items-center gap-2 text-xs text-blue-500 font-semibold uppercase tracking-[0.06em]">
                    <BookOpen size={14} />
                    <span>Kütüphane Önerisi</span>
                  </div>
                  <div>
                    <h4 className="text-base font-semibold text-neutral-800 dark:text-white">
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
                    className="self-start text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mt-2 flex items-center gap-1 z-10"
                  >
                    Kütüphanede Oku →
                  </Link>
                </div>
              )}

              {/* Ekli Yazar Kartı */}
              {targetPost.attachedArtist && (
                <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 flex items-center justify-between gap-3 hover:scale-[1.01] active:scale-[0.99] transition-all">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="w-12 h-12 rounded-full overflow-hidden bg-amber-500/10 border border-amber-500/20 shrink-0 flex items-center justify-center">
                      {targetPost.attachedArtist.image ? (
                        <img src={targetPost.attachedArtist.image} alt={targetPost.attachedArtist.name} className="w-full h-full object-cover" />
                      ) : (
                        <User size={20} className="text-amber-500" />
                      )}
                    </div>
                    <div className="overflow-hidden">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-amber-600 dark:text-amber-400">
                        <User size={12} />
                        <span>Yazar Önerisi</span>
                      </div>
                      <h4 className="text-base font-semibold text-neutral-800 dark:text-white truncate">
                        {targetPost.attachedArtist.name}
                      </h4>
                      {targetPost.attachedArtist.content_tr && (
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-1 mt-0.5">
                          {targetPost.attachedArtist.content_tr}
                        </p>
                      )}
                    </div>
                  </div>
                  <Link
                    href={`/sanatci/${targetPost.attachedArtist.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="shrink-0 text-xs font-semibold px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white transition-all shadow-sm z-10"
                  >
                    İncele →
                  </Link>
                </div>
              )}

              {/* Ekli Kitap Kartı */}
              {targetPost.attachedBook && (
                <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 flex items-center justify-between gap-3 hover:scale-[1.01] active:scale-[0.99] transition-all">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="w-10 h-14 rounded-lg overflow-hidden bg-emerald-500/10 border border-emerald-500/20 shrink-0 flex items-center justify-center shadow-sm">
                      {targetPost.attachedBook.image ? (
                        <img src={targetPost.attachedBook.image} alt={targetPost.attachedBook.name} className="w-full h-full object-cover" />
                      ) : (
                        <BookIcon size={18} className="text-emerald-500" />
                      )}
                    </div>
                    <div className="overflow-hidden">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-emerald-600 dark:text-emerald-400">
                        <BookIcon size={12} />
                        <span>Kitap Önerisi</span>
                      </div>
                      <h4 className="text-base font-semibold text-neutral-800 dark:text-white truncate">
                        {targetPost.attachedBook.name}
                      </h4>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                        {targetPost.attachedBook.artist?.name ? `Yazar: ${targetPost.attachedBook.artist.name}` : "Edebi Eser"}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/eser/${targetPost.attachedBook.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="shrink-0 text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-sm z-10"
                  >
                    İncele →
                  </Link>
                </div>
              )}

              {/* Ekli Rota Kartı */}
              {targetPost.attachedRoute && (
                <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-4 flex items-center justify-between gap-3 hover:scale-[1.01] active:scale-[0.99] transition-all">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 shrink-0 flex items-center justify-center">
                      <Compass size={22} />
                    </div>
                    <div className="overflow-hidden">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-blue-600 dark:text-blue-400">
                        <MapPin size={12} />
                        <span>Edebi Rota</span>
                      </div>
                      <h4 className="text-base font-semibold text-neutral-800 dark:text-white truncate">
                        {targetPost.attachedRoute.title}
                      </h4>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                        {targetPost.attachedRoute.markerCount ? `${targetPost.attachedRoute.markerCount} Durak` : "Rota"}
                        {targetPost.attachedRoute.user?.name && ` • ${targetPost.attachedRoute.user.name}`}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/harita/rotalar/${targetPost.attachedRoute.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="shrink-0 text-xs font-semibold px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-all shadow-sm z-10"
                  >
                    Rotayı Gör →
                  </Link>
                </div>
              )}

              {/* Ekli Koleksiyon Kartı */}
              {targetPost.attachedCollection && (
                <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-4 flex items-center justify-between gap-3 hover:scale-[1.01] active:scale-[0.99] transition-all">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 shrink-0 overflow-hidden flex items-center justify-center">
                      {targetPost.attachedCollection.banner ? (
                        <img src={targetPost.attachedCollection.banner} alt={targetPost.attachedCollection.title} className="w-full h-full object-cover" />
                      ) : (
                        <FolderHeart size={22} />
                      )}
                    </div>
                    <div className="overflow-hidden">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-rose-600 dark:text-rose-400">
                        <FolderHeart size={12} />
                        <span>Koleksiyon</span>
                      </div>
                      <h4 className="text-base font-semibold text-neutral-800 dark:text-white truncate">
                        {targetPost.attachedCollection.title}
                      </h4>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                        {targetPost.attachedCollection.itemCount ? `${targetPost.attachedCollection.itemCount} İçerik` : "Koleksiyon"}
                        {targetPost.attachedCollection.user?.name && ` • ${targetPost.attachedCollection.user.name}`}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/koleksiyonlar/${targetPost.attachedCollection.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="shrink-0 text-xs font-semibold px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white transition-all shadow-sm z-10"
                  >
                    Koleksiyonu Gör →
                  </Link>
                </div>
              )}

              {/* Poll display with percentages */}
              {targetPost.poll && (
                <div onClick={(e) => e.stopPropagation()} className="rounded-2xl border border-black/10 dark:border-white/10 p-4 flex flex-col gap-3 bg-neutral-100/50 dark:bg-neutral-900/50 z-10">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-sm text-neutral-800 dark:text-white"> {targetPost.poll.question} </p>
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-blue-500 bg-blue-500/10 px-2 py-0.5 rounded-lg border border-blue-500/20">Anket</span>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    {targetPost.poll.options.map((option: any) => {
                      const isVoted = targetPost.poll?.userVoteOptionId === option.id;
                      const hasVotedAny = !!targetPost.poll?.userVoteOptionId;
                      const totalVotes = targetPost.poll.options.reduce((sum: number, o: any) => sum + (o.votes?.length || 0), 0);
                      const optVotes = option.votes?.length || 0;
                      const percentage = totalVotes > 0 ? Math.round((optVotes / totalVotes) * 100) : 0;

                      return (
                        <button
                          type="button"
                          key={option.id}
                          disabled={hasVotedAny}
                          onClick={(e) => { e.stopPropagation(); handleVotePoll(targetPost.id, option.id); }}
                          className="w-full relative overflow-hidden rounded-xl border border-black/5 dark:border-white/5 py-3.5 px-4 transition-all text-left group disabled:cursor-default"
                        >
                          <div
                            className={`absolute inset-y-0 left-0 transition-all duration-700 ease-out z-0 ${
                              isVoted 
                                ? "bg-blue-500/20 dark:bg-blue-500/35 border-r border-blue-500/20" 
                                : "bg-neutral-500/10 dark:bg-white/10"
                            } ${widthPct(hasVotedAny ? percentage : 0)}`}
                          />

                          <div className="relative z-10 flex items-center justify-between text-sm font-semibold text-neutral-800 dark:text-white">
                            <span className="flex items-center gap-2">
                              {option.label}
                              {isVoted && <Check size={14} className="text-blue-500 font-semibold shrink-0" />}
                            </span>
                            {hasVotedAny && (
                              <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                                %{percentage}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                    {targetPost.poll.options.reduce((sum: number, o: any) => sum + (o.votes?.length || 0), 0)} oy kullanıldı
                  </span>
                </div>
              )}

              {/* Interaction Buttons */}
              <div className="flex items-center justify-between w-full text-sm z-10" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center gap-6">
                  {/* Like */}
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); handleLikePost(targetPost.id, false); }}
                    className={`flex items-center gap-1.5 transition-colors ${targetPost.isLiked ? "text-red-500 hover:text-red-600" : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"}`}
                  >
                    <motion.div
                      whileTap={{ scale: 1.4 }}
                      transition={{ type: "spring", stiffness: 450, damping: 12 }}
                    >
                      <Heart className={`w-4 h-4 ${targetPost.isLiked ? "fill-red-500 text-red-500" : ""}`} />
                    </motion.div>
                    <AnimatedCounter count={targetPost.likesCount || 0} />
                  </button>

                  {/* Comment Toggle */}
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
                    <AnimatedCounter count={targetPost.commentsCount || 0} />
                  </button>

                  {/* Repost */}
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); handleRepostPost(targetPost.id, false); }}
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
                    onClick={(e) => { e.stopPropagation(); handleBookmarkPost(targetPost.id, false); }}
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

              {/* Collapsed Comment Quick Form */}
              {showCommentInput[targetPost.id] && (
                <div onClick={(e) => e.stopPropagation()} className="mt-4 border-t border-black/5 dark:border-white/5 pt-4 flex flex-col gap-3">
                  <textarea
                    placeholder="Yanıtını paylaş..."
                    value={newCommentText[targetPost.id] || ""}
                    onChange={(e) => setNewCommentText(prev => ({ ...prev, [targetPost.id]: e.target.value }))}
                    className="w-full text-xs rounded-xl px-4 py-3 bg-neutral-100 dark:bg-neutral-800 outline-none border border-transparent focus:border-blue-500/20 text-neutral-800 dark:text-white resize-none font-sans min-h-[50px]"
                    autoFocus
                  />

                  {/* Comment Image upload preview */}
                  {commentAttachedImage[targetPost.id] && (
                    <div className="relative rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 max-h-[150px] bg-black/[0.03] dark:bg-white/[0.04] flex items-center justify-center group/img self-start max-w-full my-1">
                      <img src={commentAttachedImage[targetPost.id]!} alt="Yüklenen yorum görseli" className="max-h-[150px] object-contain rounded-2xl" />
                      <button
                        type="button"
                        onClick={() => setCommentAttachedImage(prev => ({ ...prev, [targetPost.id]: null }))}
                        className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white rounded-full p-1 transition-all"
                        title="Görseli kaldır"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  )}

                  {/* Comment Library Attachment badge */}
                  {(commentAttachedWork[targetPost.id] || commentAttachedEntry[targetPost.id]) && (
                    <div className="flex items-center gap-2 self-start bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/20 rounded-xl px-2.5 py-1 text-[10px] font-semibold my-1">
                      <BookOpen size={12} className="shrink-0" />
                      <span>
                        Ekli: {commentAttachedEntry[targetPost.id] ? `"${commentAttachedEntry[targetPost.id].title}" (Bölüm)` : `"${commentAttachedWork[targetPost.id]?.title}" (Eser)`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCommentAttachedWork(prev => ({ ...prev, [targetPost.id]: null }));
                          setCommentAttachedEntry(prev => ({ ...prev, [targetPost.id]: null }));
                        }}
                        className="hover:bg-blue-500/20 rounded-full p-0.5 transition-colors ml-1"
                      >
                        <X size={10} />
                      </button>
                    </div>
                  )}

                  {/* Comment Tool bar icons */}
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
                    </div>

                    <button
                      type="button"
                      onClick={() => handlePublishComment(targetPost, post.id)}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1 transition-all active:scale-[0.97] cursor-pointer"
                      style={buttonColor ? { backgroundColor: buttonColor, color: getContrastTextColor(buttonColor) } : undefined}
                    >
                      <span>Yanıtla</span>
                      <SendHorizontal size={11} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}

      {/* Comment Hidden Input */}
      <input
        type="file"
        ref={commentImageInputRef}
        onChange={(e) => {
          if (activeCommentPostId) {
            handleCommentImageUpload(activeCommentPostId, e);
          }
        }}
        accept="image/*"
        className="hidden"
      />

      {/* Library recommendation modal picker */}
      <AnimatePresence>
        {showLibraryPicker && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLibraryPicker(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-lg bg-neutral-100 dark:bg-neutral-900 border dark:border-white/10 border-black/10 rounded-[24px] p-6 z-10 max-h-[80vh] flex flex-col"
            >
              <div className="flex items-center justify-between border-b dark:border-white/5 border-black/5 pb-4 mb-4">
                <h3 className="text-xl font-semibold flex items-center gap-2">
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

              {loadingLibrary ? (
                <div className="flex flex-col items-center justify-center py-12 gap-2">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                  <span className="text-xs text-neutral-500">Kütüphane yükleniyor...</span>
                </div>
              ) : libraryWorks.length > 0 ? (
                <div className="overflow-y-auto flex-1 pr-1 space-y-3">
                  {libraryWorks.map((work) => (
                    <div key={work.id} className="rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] p-4 border border-black/5 dark:border-white/5 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-semibold text-sm dark:text-white text-neutral-900">{work.title}</h4>
                          <p className="text-[10px] text-blue-500 font-semibold uppercase">{libraryCategoryLabels[work.category] || work.category}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (activeCommentPostId) {
                              setCommentAttachedWork(prev => ({ ...prev, [activeCommentPostId]: work }));
                              setCommentAttachedEntry(prev => ({ ...prev, [activeCommentPostId]: null }));
                            }
                            setShowLibraryPicker(false);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                        >
                          Eseri Seç
                        </button>
                      </div>
                      
                      {work.entries && work.entries.length > 0 && (
                        <div className="pt-2 border-t border-black/5 dark:border-white/5 flex flex-col gap-1.5">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-neutral-400">Bölümler</p>
                          {work.entries.map((entry: any) => (
                            <div key={entry.id} className="flex items-center justify-between text-xs py-1 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg px-2">
                              <span className="font-medium text-neutral-700 dark:text-neutral-300">
                                {entry.title} {entry.season ? `(S${entry.season}E${entry.episode})` : ''}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  if (activeCommentPostId) {
                                    setCommentAttachedWork(prev => ({ ...prev, [activeCommentPostId]: work }));
                                    setCommentAttachedEntry(prev => ({ ...prev, [activeCommentPostId]: entry }));
                                  }
                                  setShowLibraryPicker(false);
                                }}
                                className="text-[10px] text-blue-500 hover:underline font-semibold"
                              >
                                Bölümü Seç
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <AlertCircle className="w-10 h-10 text-neutral-500 mx-auto mb-2" />
                  <p className="text-sm text-neutral-500">Kütüphanenizde henüz kendi yazdığınız eser bulunmamaktadır.</p>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
