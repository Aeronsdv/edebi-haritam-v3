"use client"

import * as React from "react"
import { PencilLine, Brain, ChevronRight, Languages, Volume1, Book, Eye, Group, MapPin, Users, Sparkle, Sparkles, Handshake, Calendar, Map, ChevronUp, ChevronDown, ChartLine, SendHorizontal, Mic, Smile, Hash, Image as ImageIcon, LibraryBig, Compass, Megaphone, FolderKanban, TrainFrontTunnel, Settings, Heart, Repeat2, MessageCircle, Bookmark, Share2, BarChart3, Loader2 } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import hero from "@/public/hero.svg";
import { motion } from 'framer-motion';
import ai from "@/public/ai.gif"
import dynamic from 'next/dynamic';
import { useSession } from "next-auth/react";
import CreatePost from "./_components/CreatePost";
import { getPosts } from "@/app/actions/community";

// Harita bileşenini dinamik olarak yükle (SSR hatalarını önlemek için)
const ClientMap = dynamic(
  () => import('@/app/(araştırmaya başla)/harita/ClientMap'),
  { 
    ssr: false,
    loading: () => <div className="flex items-center justify-center h-96 bg-white/5 rounded-3xl">Harita yükleniyor...</div>
  }
);

export default function Home() {
  const { data: session } = useSession();
  const [posts, setPosts] = React.useState<any[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  const quickModes = ["Standart", "Soru", "Etkinlik"];
  const tasks = [
    { title: "Yeni rota ekle", progress: 71, points: 60, progressLabel: "5/7" },
    { title: "Yeni bir başlık ekle", progress: 20, points: 140, progressLabel: "3/15" },
    { title: "Bir kitap ekle", progress: 34, points: 25, progressLabel: "1/3" },
  ];

  const fetchPosts = async () => {
    try {
      setIsLoading(true);
      const data = await getPosts();
      // Map DB posts to UI format
      const mappedPosts = data.map(post => ({
        id: post.id,
        author: {
          name: post.author.name || "Anonim",
          username: post.author.email?.split('@')[0] || "anonim",
          userId: post.author.email?.split('@')[0] || "anonim",
          initials: post.author.name?.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase() || "AN",
          gradient: "from-blue-500 to-indigo-500", // Default gradient
          timeAgo: new Date(post.createdAt).toLocaleDateString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
        },
        content: post.content,
        media: post.image ? { url: post.image, alt: "Post görseli", type: "image" } : undefined,
        tags: post.hashtags.map((h: any) => h.name),
        poll: post.poll ? {
          question: post.poll.question,
          options: post.poll.options.map((opt: any) => ({
            label: opt.label,
            percentage: post.poll?.totalVotes && post.poll.totalVotes > 0 
              ? Math.round((opt.votes / post.poll.totalVotes) * 100) 
              : 0
          })),
          totalVotes: post.poll.totalVotes,
          timeRemaining: "Devam ediyor"
        } : undefined,
        stats: {
          likes: post.likes,
          reposts: post.reposts,
          comments: post.comments,
          bookmarks: post.bookmarks,
          shares: post.shares
        }
      }));
      setPosts(mappedPosts);
    } catch (error) {
      console.error("Failed to fetch posts:", error);
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    fetchPosts();
  }, []);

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

              {/* Gönderi Oluşturma Alanı */}
              <div className="w-full">
                {session?.user ? (
                  <CreatePost 
                    user={{
                      name: session.user.name || "Kullanıcı",
                      initials: session.user.name?.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase() || "B",
                      image: session.user.image
                    }}
                    onPostCreated={fetchPosts}
                  />
                ) : (
                  <div className="rounded-3xl border-2 border-black/5 dark:border-white/5 dark:bg-white/5 bg-black/5 p-6 flex flex-col gap-3 backdrop-blur-lg shadow-lg shadow-black/5 text-center">
                    <p className="text-neutral-600 dark:text-neutral-300">Paylaşım yapmak için giriş yapmalısınız.</p>
                    <Link href="/giris" className="text-blue-500 font-semibold hover:underline">Giriş Yap</Link>
                  </div>
                )}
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
                {isLoading ? (
                  <div className="flex justify-center p-10">
                    <Loader2 className="animate-spin text-neutral-400" size={32} />
                  </div>
                ) : posts.length > 0 ? (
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
                              <span className="text-sm text-neutral-500 dark:text-neutral-400">@{post.author.userId}</span>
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
                            {post.poll.options.map((option: any) => (
                              <div key={option.label} className="flex flex-col gap-2">
                                <button type="button" className="w-full flex items-center justify-between text-sm font-medium text-left px-4 py-2 rounded-xl dark:bg-white/5 bg-black/5 hover:scale-[1.01] transition-transform">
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
  
                      {post.highlights && (
                        <div className="rounded-2xl border border-black/10 dark:border-white/10 p-4 flex flex-col gap-4">
                          {post.highlights.collections && (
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
                          )}
  
                          {post.highlights.works && (
                            <div className="space-y-3">
                              <span className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-400">Öne çıkan eserler</span>
                              <div className="grid gap-2">
                                {post.highlights.works.map((work: any) => (
                                  <div key={work.title} className="rounded-2xl dark:bg-white/5 bg-black/5 px-4 py-3">
                                    <p className="text-sm font-semibold">{work.title}</p>
                                    <p className="text-xs text-neutral-500 dark:text-neutral-400">{work.detail}</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
  
                          {post.highlights.artists && (
                            <div className="space-y-3">
                              <span className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-400">Öne çıkan sanatçılar</span>
                              <div className="grid gap-2">
                                {post.highlights.artists.map((artist: any) => (
                                  <div key={artist.title} className="rounded-2xl dark:bg-white/5 bg-black/5 px-4 py-3 flex items-center justify-between">
                                    <div>
                                      <p className="text-sm font-semibold">{artist.title}</p>
                                      <p className="text-xs text-neutral-500 dark:text-neutral-400">{artist.detail}</p>
                                    </div>
                                    <span className="text-xs text-blue-500 font-medium">Takip</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
  
                      {post.tags && post.tags.length > 0 && (
                        <div className="flex flex-wrap gap-4">
                          {post.tags.map((tag: string) => (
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
                ) : (
                  <div className="text-center py-10 text-neutral-500">
                    Henüz paylaşım yapılmamış. İlk paylaşımı sen yap!
                  </div>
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
