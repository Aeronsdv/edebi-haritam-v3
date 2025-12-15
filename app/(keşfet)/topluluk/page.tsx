"use client"

import * as React from "react"
import { PencilLine, Brain, ChevronRight, Languages, Volume1, Book, Eye, Group, MapPin, Users, Sparkle, Sparkles, Handshake, Calendar, Map, ChevronUp, ChevronDown, ChartLine, SendHorizontal, Mic, Smile, Hash, Image as ImageIcon, LibraryBig, Compass, Megaphone, FolderKanban, TrainFrontTunnel, Settings, Heart, Repeat2, MessageCircle, Bookmark, Share2, BarChart3, X, Plus, Loader2 } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import hero from "@/public/hero.svg";
import { motion, AnimatePresence } from 'framer-motion';
import ai from "@/public/ai.gif"
import dynamic from 'next/dynamic';
import { useSession } from "next-auth/react";
import { createPost, getPosts, searchTags, votePoll } from "@/app/actions/community";
import { toast } from "sonner"; // Assuming sonner is used based on package.json

// Harita bileşenini dinamik olarak yükle (SSR hatalarını önlemek için)
const ClientMap = dynamic(
  () => import('@/app/(araştırmaya başla)/harita/ClientMap'),
  { 
    ssr: false,
    loading: () => <div className="flex items-center justify-center h-96 bg-white/5 rounded-3xl">Harita yükleniyor...</div>
  }
);

interface PollOption {
  id: string;
  label: string;
  voteCount: number;
  percentage?: number;
}

interface FeedPost {
  id: string;
  author: {
    id: string;
    name: string | null;
    image: string | null;
    username?: string;
    initials?: string;
    gradient?: string;
    timeAgo?: string;
  };
  content: string;
  media?: {
    type: "image";
    url: string;
    alt: string;
  };
  tags: string[];
  poll?: {
    id: string;
    question: string;
    options: PollOption[];
    totalVotes: number;
    timeRemaining?: string;
    userVotedOptionId?: string | null;
  };
  stats: { likes: number; reposts: number; comments: number; bookmarks: number; shares: number };
  createdAt: Date;
  highlights?: any; // Keeping existing structure support
}

export default function Home() {
  const { data: session } = useSession();
  const [posts, setPosts] = React.useState<FeedPost[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [content, setContent] = React.useState("");
  const [imageFile, setImageFile] = React.useState<File | null>(null);
  const [imagePreview, setImagePreview] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  
  // Tag Logic
  const [tagQuery, setTagQuery] = React.useState("");
  const [tagSuggestions, setTagSuggestions] = React.useState<{id: string, name: string, usageCount: number}[]>([]);
  const [showTagSuggestions, setShowTagSuggestions] = React.useState(false);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  
  // Poll Logic
  const [showPollCreator, setShowPollCreator] = React.useState(false);
  const [pollQuestion, setPollQuestion] = React.useState("");
  const [pollOptions, setPollOptions] = React.useState(["", ""]);

  const quickModes = ["Standart", "Soru", "Etkinlik"];
  const tasks = [
    { title: "Yeni rota ekle", progress: 71, points: 60, progressLabel: "5/7" },
    { title: "Yeni bir başlık ekle", progress: 20, points: 140, progressLabel: "3/15" },
    { title: "Bir kitap ekle", progress: 34, points: 25, progressLabel: "1/3" },
  ];

  const fetchPosts = async () => {
    try {
      setLoading(true);
      const data = await getPosts();
      
      // Transform Prisma data to UI data
      const mappedPosts: FeedPost[] = data.map((post: any) => {
        const timeDiff = new Date().getTime() - new Date(post.createdAt).getTime();
        const hours = Math.floor(timeDiff / (1000 * 60 * 60));
        const minutes = Math.floor(timeDiff / (1000 * 60));
        let timeAgo = "Az önce";
        if (hours > 0) timeAgo = `${hours} saat önce`;
        else if (minutes > 0) timeAgo = `${minutes} dakika önce`;

        const initials = post.author.name ? post.author.name.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase() : "EH";
        
        // Calculate poll percentages
        let pollData = undefined;
        if (post.poll) {
             const total = post.poll.totalVotes || 0;
             const optionsWithPercent = post.poll.options.map((opt: any) => ({
                 id: opt.id,
                 label: opt.label,
                 voteCount: opt.voteCount,
                 percentage: total > 0 ? Math.round((opt.voteCount / total) * 100) : 0
             }));

             // Check if user voted
             const userVote = post.poll.votes.find((v: any) => v.userId === session?.user?.id);

             pollData = {
                 id: post.poll.id,
                 question: post.poll.question,
                 options: optionsWithPercent,
                 totalVotes: total,
                 timeRemaining: "Sona erdi", // TODO: Calc real time
                 userVotedOptionId: userVote?.optionId
             };
        }

        return {
            id: post.id,
            author: {
                id: post.author.id,
                name: post.author.name,
                image: post.author.image,
                username: "Üye", // TODO: add username to schema
                initials: initials,
                gradient: "from-blue-500 to-indigo-500",
                timeAgo: timeAgo
            },
            content: post.content,
            media: post.image ? { type: "image", url: post.image, alt: "Post image" } : undefined,
            tags: post.tags.map((t: any) => t.name),
            poll: pollData,
            stats: {
                likes: post.likesCount || 0,
                reposts: post.repostsCount || 0,
                comments: post.commentsCount || 0,
                bookmarks: post.bookmarksCount || 0,
                shares: post.sharesCount || 0
            },
            createdAt: new Date(post.createdAt)
        };
      });
      
      setPosts(mappedPosts);
    } catch (error) {
      console.error("Failed to fetch posts", error);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchPosts();
  }, [session]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadImageToServer = async (file: File) => {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('entityId', 'temp');
    formData.append('entityType', 'POST');
    formData.append('purpose', 'feed');

    const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
    });
    
    if (!res.ok) throw new Error("Resim yüklenemedi");
    const data = await res.json();
    return data.url;
  };

  const handleContentChange = async (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setContent(val);

    // Detect hashtag
    const cursor = e.target.selectionStart;
    const textBeforeCursor = val.slice(0, cursor);
    const lastWord = textBeforeCursor.split(/\s+/).pop();

    if (lastWord && lastWord.startsWith('#') && lastWord.length > 1) {
        setTagQuery(lastWord.slice(1)); // remove #
        setShowTagSuggestions(true);
        const results = await searchTags(lastWord.slice(1));
        setTagSuggestions(results);
    } else {
        setShowTagSuggestions(false);
    }
  };

  const insertTag = (tagName: string) => {
    if (!textareaRef.current) return;
    
    const cursor = textareaRef.current.selectionStart;
    const textBeforeCursor = content.slice(0, cursor);
    const textAfterCursor = content.slice(cursor);
    
    const lastWordIndex = textBeforeCursor.lastIndexOf('#');
    const newText = textBeforeCursor.substring(0, lastWordIndex) + `#${tagName} ` + textAfterCursor;
    
    setContent(newText);
    setShowTagSuggestions(false);
    textareaRef.current.focus();
  };

  const handleCreatePost = async () => {
    if (!content.trim() && !imageFile && !pollQuestion) {
        toast.error("Lütfen içerik girin.");
        return;
    }
    
    setIsSubmitting(true);
    try {
        let imageUrl = null;
        if (imageFile) {
            imageUrl = await uploadImageToServer(imageFile);
        }

        // Extract tags from content
        const tags = content.match(/#[\wşçöğüiı]+/gi) || [];
        
        const formData = new FormData();
        formData.append("content", content);
        if (imageUrl) formData.append("image", imageUrl);
        formData.append("tags", JSON.stringify(tags));
        
        if (showPollCreator && pollQuestion) {
            const validOptions = pollOptions.filter(o => o.trim() !== "");
            if (validOptions.length < 2) {
                toast.error("Anket için en az 2 seçenek gerekli.");
                setIsSubmitting(false);
                return;
            }
            formData.append("poll", JSON.stringify({
                question: pollQuestion,
                options: validOptions,
                endDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24h default
            }));
        }

        const result = await createPost(formData);
        if (result.success) {
            toast.success("Paylaşıldı!");
            setContent("");
            setImageFile(null);
            setImagePreview(null);
            setShowPollCreator(false);
            setPollQuestion("");
            setPollOptions(["", ""]);
            fetchPosts(); // Refresh feed
        } else {
            toast.error(result.error as string);
        }

    } catch (error) {
        console.error(error);
        toast.error("Bir hata oluştu.");
    } finally {
        setIsSubmitting(false);
    }
  };

  const handleVote = async (pollId: string, optionId: string) => {
      const res = await votePoll(pollId, optionId);
      if (res.success) {
          toast.success("Oyunuz kaydedildi");
          fetchPosts();
      } else {
          toast.error(res.error as string);
      }
  };

  return (
    <>
      <div className="pb-24">
        <section id="hero" className="flex mx-auto items-start justify-between max-w-[98.6rem] min-h-[40vh] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5">
          <div className="flex relative gap-6 w-full">
            {/* Sol Taraf */}
            <div className="flex flex-col gap-6 w-1/4 sticky top-6 self-start">
              <div className="flex flex-col gap-6 rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                  <div className="flex flex-col ">
                      <h1 className="text-2xl font-bold">Topluluk Merkezi</h1>
                      <p className="text-sm dark:text-neutral-400 text-neutral-500">Edebiyat meraklılarının buluşma noktası.</p>
                  </div>

                  {/* Topluluk Bilgileri */}
                  <div>
                    <ul className="flex flex-col gap-2">
                      <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                        <Link className="flex items-center gap-4 w-full" href="/topluluk/gorevler">
                          <LibraryBig size={20} />
                          <div className="flex flex-col">
                            <h3 className="text-base font-medium">Kütüphane</h3>
                            <p className="text-base dark:text-neutral-400 text-neutral-500">Sende bir kitap yaz!</p>
                          </div>
                        </Link>
                      </li>
                      <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                        <Link className="flex items-center gap-4 w-full" href="/topluluk/gorevler">
                          <Handshake size={20} />
                          <div className="flex flex-col">
                            <h3 className="text-base font-medium">Kulüpler</h3>
                            <p className="text-base dark:text-neutral-400 text-neutral-500">Kulüpleri keşfet</p>
                          </div>
                        </Link>
                      </li>
                      <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                        <Link className="flex items-center gap-4 w-full" href="/topluluk/gorevler">
                          <Calendar size={20} />
                          <div className="flex flex-col">
                            <h3 className="text-base font-medium">Etkinlikler</h3>
                            <p className="text-base dark:text-neutral-400 text-neutral-500">Etkinlikleri keşfet</p>
                          </div>
                        </Link>
                      </li>
                      <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                        <Link className="flex items-center gap-4 w-full" href="/harita">
                          <Map size={20} />
                          <div className="flex flex-col">
                            <h3 className="text-base font-medium">Edebi Harita</h3>
                            <p className="text-base dark:text-neutral-400 text-neutral-500">Sanal haritayı keşfet</p>
                          </div>
                        </Link>
                      </li>
                    </ul>
                  </div>

                  {/* Topluluk İstatistikleri */}
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <Users size={16} className="" />
                      <p className="text-base dark:text-neutral-400 text-neutral-500">4.6k</p>
                    </div>
                    <div className="h-2 w-px bg-neutral-300 dark:bg-neutral-600"></div>
                    <div className="flex items-center gap-2">
                      <Book size={16} className="" />
                      <p className="text-base dark:text-neutral-400 text-neutral-500">263</p>
                    </div>
                    <div className="h-2 w-px bg-neutral-300 dark:bg-neutral-600"></div>
                    <div className="flex items-center gap-2">
                      <Eye size={16} className="" />
                      <p className="text-base dark:text-neutral-400 text-neutral-500">1.4k</p>
                    </div>
                  </div>

                  {/* Topluluk Puanı */}
                  <div className="dark:bg-blue-500/15 dark:text-white bg-blue-100 text-blue-700 rounded-xl p-4"> 
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles className="font-semibold" size={16} />
                      <p className="font-semibold">Topluluk Puanın: 2.230</p>
                    </div>
                    <p className="">Hedefine ulaşabilmen için görevleri tamamla!</p>
                  </div>
              </div>
              <div className="rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                  <div className="flex flex-col">
                    <div className="flex flex-col mb-6">
                      <h1 className="text-2xl font-bold">Görevler</h1>
                      <p className="text-sm dark:text-neutral-400 text-neutral-500">Görevlerini asla aksatma!</p>
                    </div>

                    <div className="flex flex-col">
                      <ul className="flex flex-col gap-2">
                        {tasks.map((task, index) => (
                          <li key={task.title} className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
                            <Link href="/topluluk/gorevler" className="w-full">
                              <div className="relative w-full flex flex-col gap-3">
                                <div className="absolute top-0 right-0 flex items-center gap-2 dark:bg-blue-500/15 dark:text-blue-400 bg-neutral-900 text-white rounded-xl px-3 py-1 text-sm font-semibold">
                                  +{task.points} puan
                                </div>
                                <div className="flex flex-col gap-3">
                                  <div className="flex flex-col">
                                    <span className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-400">Görev {String(index + 1).padStart(2, "0")}</span>
                                    <h2 className="text-base font-medium">{task.title}</h2>
                                  </div>
                                  <div className="flex items-center gap-3 w-full">
                                    <div className="w-full h-1.5 rounded-full bg-neutral-200/70 dark:bg-white/10 overflow-hidden">
                                      <div className="h-full rounded-full bg-neutral-900 dark:bg-blue-400 transition-[width] duration-500 ease-out" style={{ width: `${task.progress}%` }}></div>
                                    </div>
                                    <span className="text-sm font-medium text-neutral-600 dark:text-neutral-300">{task.progressLabel}</span>
                                  </div>
                                </div>
                              </div>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
              </div>
            </div>

            {/* Orta Taraf */}
            <div className="flex-1 flex-col gap-6 flex">
              <div className="w-full flex items-start justify-between">
                <div>
                  <h1 className="text-4xl font-bold">Topluluk Akışı</h1>
                  <p className="text-sm dark:text-neutral-400 text-neutral-500">Edebi Haritam topluluğunun güncel paylaşımlarını takip edebilirsin.</p>
                </div>
                <div>
                  <div className="flex pr-4 pl-3 py-2 items-center gap-2 dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-2 hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
                    <Image src={ai} alt="AI Asistan" className="w-5 h-5 rounded-2xl" />
                    <button className="font-medium" type="button">İlham kartı</button>
                  </div>
                </div>
              </div>

              {/* Gönderi Oluşturma */}
              <div className="w-full">
                <div className="rounded-3xl border-2 border-black/5 dark:border-white/5 dark:bg-white/5 bg-black/5 p-6 flex flex-col gap-5 backdrop-blur-lg shadow-lg shadow-black/5">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-semibold text-lg">
                      {session?.user?.name ? session.user.name[0] : "EH"}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs uppercase tracking-widest text-neutral-500 dark:text-neutral-400">Hızlı paylaşımlar</span>
                      <p className="text-sm text-neutral-600 dark:text-neutral-300">Gözlemlerini, kaynak önerilerini veya rota güncellemelerini toplulukla paylaş.</p>
                    </div>
                  </div>

                  <div className="rounded-2xl dark:bg-white/5 bg-black/5 px-4 py-3 relative">
                    <textarea
                      ref={textareaRef}
                      value={content}
                      onChange={handleContentChange}
                      className="w-full bg-transparent resize-none outline-none text-base text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 min-h-[120px]"
                      placeholder="Bugün İstanbul'un hangi köşesinde edebiyatla karşılaştın?"
                      aria-label="Topluluk paylaşımı yaz"
                    />
                    
                    {/* Hashtag Suggestions */}
                    <AnimatePresence>
                        {showTagSuggestions && tagSuggestions.length > 0 && (
                            <motion.div 
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 10 }}
                                className="absolute bottom-2 left-4 z-50 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-xl overflow-hidden max-h-48 w-64"
                            >
                                <div className="p-2 border-b border-neutral-100 dark:border-neutral-800 text-xs text-neutral-500 font-medium">
                                    Önerilen Etiketler
                                </div>
                                <ul className="flex flex-col">
                                    {tagSuggestions.map(tag => (
                                        <li key={tag.id}>
                                            <button 
                                                onClick={() => insertTag(tag.name)}
                                                className="w-full text-left px-3 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-sm flex justify-between items-center"
                                            >
                                                <span className="font-medium text-blue-500">#{tag.name}</span>
                                                <span className="text-xs text-neutral-400">{tag.usageCount} kullanım</span>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </motion.div>
                        )}
                    </AnimatePresence>
                  </div>

                  {/* Image Preview */}
                  {imagePreview && (
                      <div className="relative w-full h-48 rounded-xl overflow-hidden group">
                          <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                          <button 
                            onClick={() => { setImageFile(null); setImagePreview(null); }}
                            className="absolute top-2 right-2 bg-black/50 p-1 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                              <X size={16} />
                          </button>
                      </div>
                  )}

                  {/* Poll Creator */}
                  {showPollCreator && (
                      <div className="flex flex-col gap-3 p-4 rounded-xl bg-neutral-100 dark:bg-white/5 border border-neutral-200 dark:border-white/10">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold">Anket Oluştur</span>
                            <button onClick={() => setShowPollCreator(false)}><X size={16} /></button>
                          </div>
                          <input 
                            type="text" 
                            placeholder="Anket sorusu..." 
                            className="w-full bg-transparent border-b border-neutral-300 dark:border-neutral-700 pb-2 outline-none text-sm"
                            value={pollQuestion}
                            onChange={(e) => setPollQuestion(e.target.value)}
                          />
                          <div className="flex flex-col gap-2">
                              {pollOptions.map((opt, idx) => (
                                  <input 
                                    key={idx}
                                    type="text"
                                    placeholder={`${idx + 1}. Seçenek`}
                                    className="w-full bg-white dark:bg-black/20 rounded-lg px-3 py-2 text-sm outline-none"
                                    value={opt}
                                    onChange={(e) => {
                                        const newOpts = [...pollOptions];
                                        newOpts[idx] = e.target.value;
                                        setPollOptions(newOpts);
                                    }}
                                  />
                              ))}
                              {pollOptions.length < 4 && (
                                  <button 
                                    onClick={() => setPollOptions([...pollOptions, ""])}
                                    className="text-xs text-blue-500 flex items-center gap-1 hover:underline"
                                  >
                                      <Plus size={14} /> Seçenek Ekle
                                  </button>
                              )}
                          </div>
                      </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-4 text-sm">
                      <label className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 dark:font-medium hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
                        <ImageIcon className="w-4 h-4" />
                        Görsel
                        <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                      </label>

                      <button 
                        type="button" 
                        onClick={() => {
                            setContent(content + " #");
                            textareaRef.current?.focus();
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 dark:font-medium hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
                      >
                        <Hash className="w-4 h-4" />
                        Etiket
                      </button>

                      <button 
                        type="button" 
                        onClick={() => setShowPollCreator(!showPollCreator)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all hover:scale-105 active:scale-95 active:rounded-3xl ${showPollCreator ? 'bg-blue-600 text-white' : 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 dark:font-medium'}`}
                      >
                        <BarChart3 className="w-4 h-4" />
                        Anket
                      </button>

                    </div>

                    <div className="flex items-center justify- gap-3">
                      <button
                        type="button"
                        onClick={handleCreatePost}
                        disabled={isSubmitting}
                        className="inline-flex items-center gap-2 bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-semibold hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isSubmitting ? <Loader2 className="animate-spin w-4 h-4" /> : "Paylaş"}
                        {!isSubmitting && <SendHorizontal className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Navbar */}
              <div className="flex items-center justify-between">
                <ul className="flex flex-row items-center group">
                  <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-l-3xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 hover:rounded-3xl group-hover:rounded-3xl group-hover:mr-2">
                    <Link className="flex items-center gap-2 w-full" href="/topluluk/gorevler">
                      <Compass size={20} />
                      <span className="text-base font-medium">Keşfet</span>
                    </Link>
                  </li>
                
                  <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10  p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 hover:rounded-3xl group-hover:rounded-3xl group-hover:mr-2">
                    <Link className="flex items-center gap-2 w-full" href="/topluluk/gorevler">
                      <Megaphone size={20} />
                      <span className="text-base font-medium">Duyurular</span>
                    </Link>
                  </li>

                  <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-r-3xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 hover:rounded-3xl group-hover:rounded-3xl group-hover:mr-2">
                    <Link className="flex items-center gap-2 w-full" href="/topluluk/gorevler">
                      <FolderKanban size={20} />
                      <span className="text-base font-medium">Projeler</span>
                    </Link>
                  </li>
                </ul>
                <span className="flex items-center gap-2 dark:bg-white/5 bg-black/5 rounded-3xl p-4 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all"><Settings />Akışı Özeleştir</span>
              </div>

              {/* Akış */}
              <div className="flex flex-col gap-6">
                {loading ? (
                    <div className="text-center py-10 text-neutral-500">Yükleniyor...</div>
                ) : posts.length === 0 ? (
                    <div className="text-center py-10 text-neutral-500">Henüz paylaşım yok. İlk paylaşan sen ol!</div>
                ) : (
                    posts.map((post) => (
                    <article key={post.id} className="rounded-3xl border-2 border-black/5 dark:border-white/5 dark:bg-white/5 bg-black/5 p-6 flex flex-col gap-5 backdrop-blur-lg shadow-lg shadow-black/5">
                        <header className="flex gap-4">
                        <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${post.author.gradient} flex items-center justify-center text-white font-semibold text-lg`}>
                            {post.author.initials}
                        </div>
                        <div className="flex-1 flex flex-col gap-2">
                            <div className="flex items-start justify-between gap-4 flex-wrap">
                            <div className="flex flex-col gap-1">
                                <div className="flex flex-wrap items-center gap-2">
                                <span className="text-base font-semibold">{post.author.name}</span>
                                <span className="text-sm text-neutral-500 dark:text-neutral-400">{post.author.username}</span>
                                </div>
                                {/* <span className="text-sm text-neutral-500 dark:text-neutral-400">@{post.author.userId}</span> */}
                            </div>
                            <span className="text-sm text-neutral-500 dark:text-neutral-400 whitespace-nowrap">{post.author.timeAgo}</span>
                            </div>
                        </div>
                        </header>

                        <p className="text-base leading-relaxed text-neutral-900 dark:text-neutral-100 whitespace-pre-wrap">
                        {post.content}
                        </p>

                        {post.media && (
                        <div className="w-full h-64 rounded-2xl overflow-hidden relative">
                            <div
                            className="absolute inset-0 bg-cover bg-center"
                            style={{ backgroundImage: `url(${post.media.url})` }}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                            <span className="sr-only">{post.media.alt}</span>
                        </div>
                        )}

                        {post.poll && (
                        <div className="rounded-2xl border border-black/10 dark:border-white/10 p-4 flex flex-col gap-3">
                            <div className="flex items-center justify-between">
                            <p className="font-semibold"> {post.poll.question} </p>
                            <span className="text-xs uppercase tracking-wide text-blue-500">Anket</span>
                            </div>
                            <div className="flex flex-col gap-3">
                            {post.poll.options.map((option) => (
                                <div key={option.id} className="flex flex-col gap-2">
                                <button 
                                    type="button" 
                                    onClick={() => !post.poll?.userVotedOptionId && handleVote(post.poll!.id, option.id)}
                                    disabled={!!post.poll?.userVotedOptionId}
                                    className={`w-full flex items-center justify-between text-sm font-medium text-left px-4 py-2 rounded-xl transition-all ${
                                        post.poll?.userVotedOptionId === option.id 
                                            ? 'bg-blue-500/20 border-blue-500 border' 
                                            : 'dark:bg-white/5 bg-black/5 hover:scale-[1.01]'
                                    }`}
                                >
                                    <span>{option.label}</span>
                                    <span>{option.percentage}%</span>
                                </button>
                                <div className="h-1.5 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                                    <div className="h-full rounded-full bg-blue-500" style={{ width: `${option.percentage}%` }} />
                                </div>
                                </div>
                            ))}
                            </div>
                            <span className="text-xs text-neutral-500 dark:text-neutral-400">{post.poll.totalVotes} oy · {post.poll.timeRemaining}</span>
                        </div>
                        )}

                        {post.highlights && post.highlights.collections && (
                        <div className="rounded-2xl border border-black/10 dark:border-white/10 p-4 flex flex-col gap-4">
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                <span className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-400">Öne çıkan koleksiyonlar</span>
                                <button type="button" className="text-xs font-medium text-blue-500 hover:text-blue-400">Tümü</button>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                {post.highlights.collections.map((collection: any) => (
                                    <div key={collection.title} className="relative rounded-2xl overflow-hidden h-32">
                                    <div
                                        className="absolute inset-0 bg-cover bg-center"
                                        style={{ backgroundImage: `url(${collection.image})` }}
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-black/10" />
                                    <div className="relative z-10 h-full w-full p-3 flex flex-col justify-end text-white">
                                        <span className="text-sm font-semibold">{collection.title}</span>
                                        <span className="text-xs text-white/80">{collection.meta}</span>
                                    </div>
                                    </div>
                                ))}
                                </div>
                            </div>
                        </div>
                        )}

                        {post.tags && post.tags.length > 0 && (
                        <div className="flex flex-wrap gap-4">
                            {post.tags.map((tag) => (
                            <button key={tag} type="button" className="text-sm font-semibold text-blue-500 hover:text-blue-400 transition-colors">
                                #{tag}
                            </button>
                            ))}
                        </div>
                        )}

                        <div className="h-px bg-black/10 dark:bg-white/10" />

                        <div className="flex items-center justify-between flex-wrap gap-4 text-sm">
                        <div className="flex items-center gap-6">
                            <button type="button" className="flex items-center gap-2 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors">
                            <Heart className="w-4 h-4" />
                            <span>{post.stats.likes}</span>
                            </button>
                            <button type="button" className="flex items-center gap-2 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors">
                            <Repeat2 className="w-4 h-4" />
                            <span>{post.stats.reposts}</span>
                            </button>
                            <button type="button" className="flex items-center gap-2 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors">
                            <MessageCircle className="w-4 h-4" />
                            <span>{post.stats.comments}</span>
                            </button>
                        </div>

                        <div className="flex items-center gap-6">
                            <button type="button" className="flex items-center gap-2 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors">
                            <Bookmark className="w-4 h-4" />
                            <span>{post.stats.bookmarks}</span>
                            </button>
                            <button type="button" className="flex items-center gap-2 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors">
                            <Share2 className="w-4 h-4" />
                            <span>{post.stats.shares}</span>
                            </button>
                        </div>
                        </div>
                    </article>
                    ))
                )}
              </div>
            </div>

            {/* Sağ Taraf */}
            <div className="flex flex-col gap-6 w-1/4 sticky top-6 self-start">
              <div className="flex flex-col gap-6 rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                  {/* Popüler Başlıklar */}
                  <div className="flex flex-col ">
                      <h1 className="text-2xl font-bold">Şu an Popüler</h1>
                      <p className="text-sm dark:text-neutral-400 text-neutral-500">En çok konuşulan başlıklar.</p>
                  </div>

                  <div>
                    <ul className="flex flex-col gap-2">
                      <li className="dark:bg-blue-500/15 bg-blue-100 dark:hover:bg-blue-500/25 hover:bg-blue-200 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                        <Link className="flex items-center justify-between gap-4 w-full" href="/topluluk/gorevler">
                          <div className="flex flex-col">
                            <h3 className="text-base font-medium">#İstanbulŞiiri</h3>
                            <div className="flex items-center gap-2 mt-1">
                              <div className="flex items-center gap-1">
                                <Eye size={12} className="dark:text-neutral-400 text-neutral-500" />
                                <span className="text-xs dark:text-neutral-400 text-neutral-500">2.3k</span>
                              </div>
                              <span className="text-xs dark:text-neutral-400 text-neutral-500">·</span>
                              <span className="text-xs dark:text-green-400 text-green-600">↑ 24%</span>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <ChevronUp size={20} className="dark:text-green-400 text-green-700" />
                            <span className="text-xs dark:text-neutral-400 text-neutral-500">popüler</span>
                          </div>
                        </Link>
                      </li>
                      <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                        <Link className="flex items-center justify-between gap-4 w-full" href="/topluluk/gorevler">
                          <div className="flex flex-col">
                            <h3 className="text-base font-medium">#DünyaRomanı</h3>
                            <div className="flex items-center gap-2 mt-1">
                              <div className="flex items-center gap-1">
                                <Eye size={12} className="dark:text-neutral-400 text-neutral-500" />
                                <span className="text-xs dark:text-neutral-400 text-neutral-500">1.8k</span>
                              </div>
                              <span className="text-xs dark:text-neutral-400 text-neutral-500">·</span>
                              <span className="text-xs dark:text-red-400 text-red-600">↓ 12%</span>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <ChevronDown size={20} className="dark:text-red-400 text-red-700" />
                            <span className="text-xs dark:text-neutral-400 text-neutral-500">düşen</span>
                          </div>
                        </Link>
                      </li>
                      <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between transition-all hover:scale-105 active:scale-95 active:rounded-3xl">
                        <Link className="flex items-center justify-between gap-4 w-full" href="/harita">
                          <div className="flex flex-col">
                            <h3 className="text-base font-medium">#Roman</h3>
                            <div className="flex items-center gap-2 mt-1">
                              <div className="flex items-center gap-1">
                                <Eye size={12} className="dark:text-neutral-400 text-neutral-500" />
                                <span className="text-xs dark:text-neutral-400 text-neutral-500">3.1k</span>
                              </div>
                              <span className="text-xs dark:text-neutral-400 text-neutral-500">·</span>
                              <span className="text-xs dark:text-yellow-400 text-yellow-600">→ 3%</span>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <ChartLine size={20} className="dark:text-yellow-400 text-yellow-700" />
                            <span className="text-xs dark:text-neutral-400 text-neutral-500">sabit</span>
                          </div>
                        </Link>
                      </li>
                    </ul>
                  </div>
              </div>

                {/* Senin için */}
                <div className="rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                    <div className="flex flex-col">
                      <div className="flex flex-col mb-6">
                        <h1 className="text-2xl font-bold">Senin için</h1>
                        <p className="text-sm dark:text-neutral-400 text-neutral-500">Senin için özel kullanıcılar.</p>
                      </div>
                      <div className="flex flex-col">
                        <ul className="flex flex-col gap-2">
                          <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
                            <Link href="/kullanicilar/ahmet-yazar" className="flex items-center gap-4 w-full">
                              <div className="w-12 h-12 rounded-full dark:bg-white bg-black flex items-center justify-center">
                                <span className="dark:text-black text-white font-bold text-lg">A</span>
                              </div>
                              <div className="flex flex-col flex-1">
                                <h3 className="text-base font-medium">Ahmet Yazar</h3>
                                <p className="text-sm dark:text-neutral-400 text-neutral-500">@ahmetyazar</p>
                              </div>
                              <div className="flex items-center gap-2 dark:bg-blue-500/15 dark:text-blue-400 bg-neutral-900 text-white rounded-xl px-3 py-1 text-sm font-semibold">
                                Takip Et
                              </div>
                            </Link>
                          </li>
                          <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
                            <Link href="/kullanicilar/elif-kritik" className="flex items-center gap-4 w-full">
                              <div className="w-12 h-12 rounded-full dark:bg-white bg-black flex items-center justify-center">
                                <span className="dark:text-black text-white font-bold text-lg">E</span>
                              </div>
                              <div className="flex flex-col flex-1">
                                <h3 className="text-base font-medium">Elif Kritik</h3>
                                <p className="text-sm dark:text-neutral-400 text-neutral-500">@elifkritik</p>
                              </div>
                              <div className="flex items-center gap-2 dark:bg-blue-500/15 dark:text-blue-400 bg-neutral-900 text-white rounded-xl px-3 py-1 text-sm font-semibold">
                                Takip Et
                              </div>
                            </Link>
                          </li>
                          <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
                            <Link href="/kullanicilar/mert-cevirmen" className="flex items-center gap-4 w-full">
                              <div className="w-12 h-12 rounded-full dark:bg-white bg-black flex items-center justify-center">
                                <span className="dark:text-black text-white font-bold text-lg">M</span>
                              </div>
                              <div className="flex flex-col flex-1">
                                <h3 className="text-base font-medium">Mert Çevirmen</h3>
                                <p className="text-sm dark:text-neutral-400 text-neutral-500">@mertcevirmen</p>
                              </div>
                              <div className="flex items-center gap-2 dark:bg-blue-500/15 dark:text-blue-400 bg-neutral-900 text-white rounded-xl px-3 py-1 text-sm font-semibold">
                                Takip Et
                              </div>
                            </Link>
                          </li>
                        </ul>
                      </div>
                    </div>
                </div>

                {/* Haftanın Yıldızları */}
                <div className="rounded-3xl p-6 dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5">
                  <div className="flex flex-col">
                      <div className="flex flex-col mb-6">
                        <h1 className="text-2xl font-bold">Haftanın Yıldızları</h1>
                        <p className="text-sm dark:text-neutral-400 text-neutral-500">Haftanın en iyi içerikleri.</p>
                      </div>

                      <div className="flex flex-col">
                        <ul className="flex flex-col gap-2">
                          <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
                            <Link href="/topluluk/gorevler" className="w-full">
                              <div className="flex items-center justify-between w-full">
                                <div className="flex flex-col">
                                  <h2 className="text-base font-medium">Adil Erdem Bayazıt</h2>
                                  <p className="text-base dark:text-neutral-400 text-neutral-500">Şair</p>
                                </div>
                                <div className="flex items-center gap-2 dark:bg-blue-500/15 dark:text-blue-400 bg-neutral-900 text-white rounded-xl px-3 py-1 text-sm font-semibold">
                              Keşfet
                                </div>
                              </div>
                            </Link>
                          </li>
                          <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
                            <Link href="/topluluk/gorevler" className="w-full">
                              <div className="flex items-center justify-between w-full">
                                <div className="flex flex-col">
                                  <h2 className="text-base font-medium">Çalıkuşu</h2>
                                  <p className="text-base dark:text-neutral-400 text-neutral-500">Reşat Nuri Güntekin</p>
                                </div>
                                <div className="flex items-center gap-2 dark:bg-blue-500/15 dark:text-blue-400 bg-neutral-900 text-white rounded-xl px-3 py-1 text-sm font-semibold">
                                Oku
                                </div>
                              </div>
                            </Link>
                          </li>
                          <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
                            <Link href="/topluluk/gorevler" className="w-full">
                              <div className="flex items-center justify-between w-full">
                                <div className="flex flex-col">
                                  <h2 className="text-base font-medium">İstanbul'un Rotası</h2>
                                  <p className="text-base dark:text-neutral-400 text-neutral-500">7 durak</p>
                                </div>
                                <div className="flex items-center gap-2 dark:bg-blue-500/15 dark:text-blue-400 bg-neutral-900 text-white rounded-xl px-3 py-1 text-sm font-semibold">
                                İncele
                                </div>
                              </div>
                            </Link>
                          </li>
                          <li className="dark:bg-white/5 bg-black/5 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl p-4 flex items-center justify-between hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
                            <Link href="/topluluk/gorevler" className="w-full">
                              <div className="flex items-center justify-between w-full">
                                <div className="flex flex-col">
                                  <h2 className="text-base font-medium">Mert Akkoyun</h2>
                                  <p className="text-base dark:text-neutral-400 text-neutral-500">En çok ilgi alan.</p>
                                </div>
                                <div className="flex items-center gap-2 dark:bg-blue-500/15 dark:text-blue-400 bg-neutral-900 text-white rounded-xl px-3 py-1 text-sm font-semibold">
                                İncele
                                </div>
                              </div>
                            </Link>
                          </li>
                        </ul>
                      </div>
                  </div>
                </div>
            </div>
          </div>
        </section>

      </div>
    </>
  );
}
