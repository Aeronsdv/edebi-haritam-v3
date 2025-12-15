"use client"

import * as React from "react"
import { useState, useEffect, useRef } from "react";
import { PencilLine, Brain, ChevronRight, Languages, Volume1, Book, Eye, Group, MapPin, Users, Sparkle, Sparkles, Handshake, Calendar, Map, ChevronUp, ChevronDown, ChartLine, SendHorizontal, Mic, Smile, Hash, Image as ImageIcon, LibraryBig, Compass, Megaphone, FolderKanban, TrainFrontTunnel, Settings, Heart, Repeat2, MessageCircle, Bookmark, Share2, BarChart3, X, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import hero from "@/public/hero.svg";
import { motion } from 'framer-motion';
import ai from "@/public/ai.gif"
import dynamic from 'next/dynamic';

// Harita bileşenini dinamik olarak yükle (SSR hatalarını önlemek için)
const ClientMap = dynamic(
  () => import('@/app/(araştırmaya başla)/harita/ClientMap'),
  { 
    ssr: false,
    loading: () => <div className="flex items-center justify-center h-96 bg-white/5 rounded-3xl">Harita yükleniyor...</div>
  }
);

interface PollOption {
  label: string;
  votes: number;
  percentage?: number;
}

interface Post {
  id: string;
  content: string;
  author: {
    name: string;
    username?: string; // API might not return this, we can derive or use email
    image?: string;
    userId?: string; // for display
  };
  mediaUrl?: string;
  tags: { tag: { name: string } }[] | string[];
  poll?: {
    question: string;
    options: PollOption[];
    totalVotes?: number;
    timeRemaining?: string;
  };
  likes: number;
  reposts: number;
  comments: number;
  bookmarks: number;
  shares: number;
  createdAt: string;
}

export default function Home() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [newPostContent, setNewPostContent] = useState("");
  const [media, setMedia] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [isPollOpen, setIsPollOpen] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState(["", ""]);
  
  // Tag Autocomplete State
  const [tagSearch, setTagSearch] = useState("");
  const [suggestedTags, setSuggestedTags] = useState<{ id: string, name: string, usageCount: number }[]>([]);
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);
  const [cursorPosition, setCursorPosition] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const res = await fetch('/api/posts');
      if (res.ok) {
        const data = await res.json();
        // Transform data to match UI if necessary
        const mappedPosts = data.map((p: any) => ({
          ...p,
          author: {
            ...p.author,
            userId: p.author.email ? p.author.email.split('@')[0] : 'user', // Fallback
            initials: p.author.name ? p.author.name.substring(0, 2).toUpperCase() : 'U',
            gradient: "from-blue-500 to-indigo-500", // Default gradient
            timeAgo: new Date(p.createdAt).toLocaleDateString('tr-TR'),
          },
          poll: p.poll ? {
            ...p.poll,
            totalVotes: p.poll.options.reduce((acc: number, opt: any) => acc + opt.votes, 0),
            options: p.poll.options.map((opt: any) => ({
              ...opt,
              percentage: p.poll.options.reduce((acc: number, o: any) => acc + o.votes, 0) > 0 
                ? Math.round((opt.votes / p.poll.options.reduce((acc: number, o: any) => acc + o.votes, 0)) * 100) 
                : 0
            }))
          } : undefined
        }));
        setPosts(mappedPosts);
      }
    } catch (error) {
      console.error("Failed to fetch posts", error);
    }
  };

  const handleInputChange = async (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setNewPostContent(val);
    
    const selectionStart = e.target.selectionStart;
    setCursorPosition(selectionStart);

    // Check for hashtag at cursor position
    const textBeforeCursor = val.slice(0, selectionStart);
    const words = textBeforeCursor.split(/\s/);
    const lastWord = words[words.length - 1];

    if (lastWord.startsWith('#')) {
      const query = lastWord.slice(1);
      setTagSearch(query);
      setShowTagSuggestions(true);
      
      // Fetch suggestions
      if (query.length > 0) {
        try {
          const res = await fetch(`/api/tags?q=${query}`);
          if (res.ok) {
            const tags = await res.json();
            setSuggestedTags(tags);
          }
        } catch (error) {
          console.error("Tag search error", error);
        }
      } else {
        setSuggestedTags([]);
      }
    } else {
      setShowTagSuggestions(false);
    }
  };

  const addTag = (tagName: string) => {
    const textBeforeCursor = newPostContent.slice(0, cursorPosition);
    const textAfterCursor = newPostContent.slice(cursorPosition);
    const words = textBeforeCursor.split(/\s/);
    words.pop(); // Remove the incomplete tag
    const newText = [...words, `#${tagName} `].join(' ') + textAfterCursor;
    setNewPostContent(newText);
    setShowTagSuggestions(false);
    textareaRef.current?.focus();
  };

  const handleMediaUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setMedia(file);
      setMediaPreview(URL.createObjectURL(file));
    }
  };

  const handlePostSubmit = async () => {
    if (!newPostContent.trim() && !media) return;

    try {
      let uploadedMediaUrl = null;

      if (media) {
        const formData = new FormData();
        formData.append('image', media);
        formData.append('entityId', 'temp-post');
        formData.append('entityType', 'POST');
        formData.append('purpose', 'feed_post');

        const uploadRes = await fetch('/api/upload', {
          method: 'POST',
          body: formData
        });

        if (uploadRes.ok) {
          const uploadData = await uploadRes.json();
          uploadedMediaUrl = uploadData.url;
        }
      }

      // Extract tags
      const tags = newPostContent.match(/#[\wşŞıİğĞüÜöÖçÇ]+/g) || [];

      const postBody: any = {
        content: newPostContent,
        mediaUrl: uploadedMediaUrl,
        tags: tags,
      };

      if (isPollOpen && pollQuestion.trim() && pollOptions.every(o => o.trim())) {
        postBody.poll = {
          question: pollQuestion,
          options: pollOptions
        };
      }

      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(postBody)
      });

      if (res.ok) {
        setNewPostContent("");
        setMedia(null);
        setMediaPreview(null);
        setIsPollOpen(false);
        setPollQuestion("");
        setPollOptions(["", ""]);
        fetchPosts(); // Refresh feed
      } else {
        alert("Gönderi oluşturulurken bir hata oluştu.");
      }
    } catch (error) {
      console.error("Post creation failed", error);
      alert("Bir hata oluştu.");
    }
  };

  const quickModes = ["Standart", "Soru", "Etkinlik"];
  const tasks = [
    { title: "Yeni rota ekle", progress: 71, points: 60, progressLabel: "5/7" },
    { title: "Yeni bir başlık ekle", progress: 20, points: 140, progressLabel: "3/15" },
    { title: "Bir kitap ekle", progress: 34, points: 25, progressLabel: "1/3" },
  ];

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

                  {/* Gönderi */}
                  <div className="w-full">
                    <div className="rounded-3xl border-2 border-black/5 dark:border-white/5 dark:bg-white/5 bg-black/5 p-6 flex flex-col gap-5 backdrop-blur-lg shadow-lg shadow-black/5">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-semibold text-lg">
                          EH
                        </div>
                        <div className="flex flex-col">
                          <span className="text-xs uppercase tracking-widest text-neutral-500 dark:text-neutral-400">Hızlı paylaşımlar</span>
                          <p className="text-sm text-neutral-600 dark:text-neutral-300">Gözlemlerini, kaynak önerilerini veya rota güncellemelerini toplulukla paylaş.</p>
                        </div>
                      </div>

                      <div className="rounded-2xl dark:bg-white/5 bg-black/5 px-4 py-3 relative">
                        <textarea
                          ref={textareaRef}
                          className="w-full bg-transparent resize-none outline-none text-base text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 min-h-[120px]"
                          placeholder="Bugün İstanbul'un hangi köşesinde edebiyatla karşılaştın?"
                          aria-label="Topluluk paylaşımı yaz"
                          value={newPostContent}
                          onChange={handleInputChange}
                        />
                        {/* Tag Suggestions */}
                        {showTagSuggestions && suggestedTags.length > 0 && (
                          <div className="absolute left-0 bottom-full mb-2 w-64 bg-white dark:bg-neutral-800 rounded-xl shadow-lg border border-neutral-200 dark:border-neutral-700 z-50 overflow-hidden">
                            <div className="p-2 border-b border-neutral-100 dark:border-neutral-700">
                              <span className="text-xs font-medium text-neutral-500">Önerilen Etiketler</span>
                            </div>
                            <ul>
                              {suggestedTags.map((tag) => (
                                <li key={tag.id}>
                                  <button
                                    onClick={() => addTag(tag.name)}
                                    className="w-full text-left px-4 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-sm flex justify-between items-center"
                                  >
                                    <span>#{tag.name}</span>
                                    <span className="text-xs text-neutral-400">{tag.usageCount} post</span>
                                  </button>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        
                        {/* Media Preview */}
                        {mediaPreview && (
                          <div className="mt-4 relative inline-block">
                            <img src={mediaPreview} alt="Preview" className="h-32 rounded-lg object-cover" />
                            <button 
                              onClick={() => { setMedia(null); setMediaPreview(null); }}
                              className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full hover:bg-red-600"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        )}

                        {/* Poll Creator */}
                        {isPollOpen && (
                          <div className="mt-4 p-4 rounded-xl bg-neutral-100 dark:bg-neutral-900/50 space-y-3">
                            <div className="flex justify-between items-center">
                              <span className="text-sm font-semibold">Anket Oluştur</span>
                              <button onClick={() => setIsPollOpen(false)} className="text-neutral-500 hover:text-red-500">
                                <X size={16} />
                              </button>
                            </div>
                            <input
                              type="text"
                              placeholder="Sorunuzu buraya yazın..."
                              className="w-full p-2 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm"
                              value={pollQuestion}
                              onChange={(e) => setPollQuestion(e.target.value)}
                            />
                            {pollOptions.map((opt, idx) => (
                              <div key={idx} className="flex gap-2">
                                <input
                                  type="text"
                                  placeholder={`Seçenek ${idx + 1}`}
                                  className="flex-1 p-2 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm"
                                  value={opt}
                                  onChange={(e) => {
                                    const newOpts = [...pollOptions];
                                    newOpts[idx] = e.target.value;
                                    setPollOptions(newOpts);
                                  }}
                                />
                                {pollOptions.length > 2 && (
                                  <button 
                                    onClick={() => setPollOptions(pollOptions.filter((_, i) => i !== idx))}
                                    className="text-neutral-500 hover:text-red-500"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                )}
                              </div>
                            ))}
                            {pollOptions.length < 5 && (
                              <button 
                                onClick={() => setPollOptions([...pollOptions, ""])}
                                className="text-xs flex items-center gap-1 text-blue-500 hover:text-blue-600"
                              >
                                <Plus size={14} /> Seçenek Ekle
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-4 text-sm">
                          <input 
                            type="file" 
                            ref={fileInputRef} 
                            className="hidden" 
                            accept="image/*"
                            onChange={handleMediaUpload}
                          />
                          <button 
                            type="button" 
                            onClick={() => fileInputRef.current?.click()}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 dark:font-medium hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
                          >
                            <ImageIcon className="w-4 h-4" />
                            Görsel
                          </button>

                          <button 
                            type="button" 
                            onClick={() => {
                              setNewPostContent(prev => prev + " #");
                              textareaRef.current?.focus();
                            }}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 dark:font-medium hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
                          >
                            <Hash className="w-4 h-4" />
                            Etiket
                          </button>

                          <button 
                            type="button" 
                            onClick={() => setIsPollOpen(!isPollOpen)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl ${isPollOpen ? 'bg-blue-600 text-white' : 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900'} dark:font-medium hover:scale-105 active:scale-95 active:rounded-3xl transition-all`}
                          >
                            <BarChart3 className="w-4 h-4" />
                            Anket
                          </button>

                        </div>

                        <div className="flex items-center justify- gap-3">
                          <button
                            type="button"
                            onClick={handlePostSubmit}
                            disabled={!newPostContent.trim() && !media}
                            className="inline-flex items-center gap-2 bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-semibold hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Paylaş
                            <SendHorizontal className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Navbar */}
                  <div className="flex items-center justify-between">
                    {/* ... existing navbar ... */}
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
                    {posts.length === 0 ? (
                      <div className="text-center py-10 text-neutral-500">Henüz gönderi yok. İlk paylaşımı sen yap!</div>
                    ) : (
                      posts.map((post) => (
                        <article key={post.id} className="rounded-3xl border-2 border-black/5 dark:border-white/5 dark:bg-white/5 bg-black/5 p-6 flex flex-col gap-5 backdrop-blur-lg shadow-lg shadow-black/5">
                          <header className="flex gap-4">
                            <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-semibold text-lg`}>
                              {post.author.name ? post.author.name.substring(0, 2).toUpperCase() : 'U'}
                            </div>
                            <div className="flex-1 flex flex-col gap-2">
                              <div className="flex items-start justify-between gap-4 flex-wrap">
                                <div className="flex flex-col gap-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-base font-semibold">{post.author.name}</span>
                                    <span className="text-sm text-neutral-500 dark:text-neutral-400">{post.author.username || post.author.userId}</span>
                                  </div>
                                  <span className="text-sm text-neutral-500 dark:text-neutral-400">@{post.author.userId}</span>
                                </div>
                                <span className="text-sm text-neutral-500 dark:text-neutral-400 whitespace-nowrap">{typeof post.author.timeAgo === 'string' ? post.author.timeAgo : 'Yeni'}</span>
                              </div>
                            </div>
                          </header>

                          <p className="text-base leading-relaxed text-neutral-900 dark:text-neutral-100">
                            {post.content}
                          </p>

                          {post.mediaUrl && (
                            <div className="w-full h-64 rounded-2xl overflow-hidden relative">
                              <div
                                className="absolute inset-0 bg-cover bg-center"
                                style={{ backgroundImage: `url(${post.mediaUrl})` }}
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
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
                              <span className="text-xs text-neutral-500 dark:text-neutral-400">{post.poll.totalVotes} oy</span>
                            </div>
                          )}

                          {post.tags && post.tags.length > 0 && (
                            <div className="flex flex-wrap gap-4">
                              {post.tags.map((tagObj: any) => {
                                const tagName = typeof tagObj === 'string' ? tagObj : tagObj.tag.name;
                                return (
                                  <button key={tagName} type="button" className="text-sm font-semibold text-blue-500 hover:text-blue-400 transition-colors">
                                    #{tagName}
                                  </button>
                                )
                              })}
                            </div>
                          )}

                          <div className="h-px bg-black/10 dark:bg-white/10" />

                          <div className="flex items-center justify-between flex-wrap gap-4 text-sm">
                            <div className="flex items-center gap-6">
                              <button type="button" className="flex items-center gap-2 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors">
                                <Heart className="w-4 h-4" />
                                <span>{post.likes}</span>
                              </button>
                              <button type="button" className="flex items-center gap-2 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors">
                                <Repeat2 className="w-4 h-4" />
                                <span>{post.reposts}</span>
                              </button>
                              <button type="button" className="flex items-center gap-2 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors">
                                <MessageCircle className="w-4 h-4" />
                                <span>{post.comments}</span>
                              </button>
                            </div>

                            <div className="flex items-center gap-6">
                              <button type="button" className="flex items-center gap-2 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors">
                                <Bookmark className="w-4 h-4" />
                                <span>{post.bookmarks}</span>
                              </button>
                              <button type="button" className="flex items-center gap-2 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors">
                                <Share2 className="w-4 h-4" />
                                <span>{post.shares}</span>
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
