'use client';

import { useState, useRef, useEffect, use } from 'react';
import { Button } from '@/components/ui/button';
import {
  Send,
  User,
  ArrowLeft,
  BookOpen,
  Feather,
  Sparkles,
  RotateCcw,
  Copy,
  Check,
  ExternalLink,
  Bot,
  Compass,
  Eye,
  Info,
  Layers,
  HelpCircle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Image from 'next/image';
import aiGif from '@/public/ai.gif';
import { PageBreadcrumb } from '@/components/ui/PageBreadcrumb';

interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
}

type AgentStatus = 'idle' | 'ready' | 'researching' | 'thinking' | 'finalizing';

const statusConfig: Record<AgentStatus, { text: string; color: string; ring: string }> = {
  idle: { text: 'Boşta', color: 'bg-neutral-400', ring: 'ring-neutral-400/20' },
  ready: { text: 'Çevrimiçi & Hazır', color: 'bg-emerald-500', ring: 'ring-emerald-500/20' },
  researching: { text: 'Veritabanı taranıyor...', color: 'bg-cyan-500', ring: 'ring-cyan-500/20' },
  thinking: { text: 'Edebi analiz yapılıyor...', color: 'bg-amber-500', ring: 'ring-amber-500/20' },
  finalizing: { text: 'Cevap düzenleniyor...', color: 'bg-indigo-500', ring: 'ring-indigo-500/20' },
};

interface EntityData {
  type: 'artist' | 'book';
  id: string;
  name: string;
  image?: string;
  content?: string;
  bookCount?: number;
  bookType?: string;
  artistName?: string;
  views?: number;
}

export default function AiAgentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: session } = useSession();
  const router = useRouter();

  const [entity, setEntity] = useState<EntityData | null>(null);
  const [entityLoading, setEntityLoading] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [agentStatus, setAgentStatus] = useState<AgentStatus>('ready');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Fetch entity data
  useEffect(() => {
    async function fetchEntity() {
      setEntityLoading(true);
      try {
        // Try artist first
        let res = await fetch(`/api/artist/${id}`);
        if (res.ok) {
          const data = await res.json();
          setEntity({
            type: 'artist',
            id: data.id,
            name: data.name,
            image: data.image,
            content: data.content_tr?.substring(0, 300) || data.content_edb?.substring(0, 300) || '',
            bookCount: data.books?.length || 0,
            views: data.views,
          });
          setAgentStatus('ready');
          return;
        }

        // Try book
        res = await fetch(`/api/book/${id}`);
        if (res.ok) {
          const data = await res.json();
          setEntity({
            type: 'book',
            id: data.id,
            name: data.name,
            image: data.image,
            content: data.content_summary?.substring(0, 300) || data.content?.substring(0, 300) || '',
            bookType: data.book_type,
            artistName: data.artist?.name,
            views: data.views,
          });
          setAgentStatus('ready');
          return;
        }

        toast.error('İçerik bulunamadı');
        router.push('/');
      } catch {
        toast.error('Veri yüklenirken hata oluştu');
      } finally {
        setEntityLoading(false);
      }
    }
    fetchEntity();
  }, [id, router]);

  // Initial welcome message
  useEffect(() => {
    if (!entity) return;
    const userName = session?.user?.name;
    const isArtist = entity.type === 'artist';
    const welcomeContent = userName
      ? `Merhaba **${userName}**! Hoş geldiniz. **${entity.name}** adlı ${isArtist ? 'sanatçı' : 'eser'} hakkında merak ettiğiniz tüm edebi, tarihi ve biyografik soruları yanıtlamak için buradayım.

Aşağıdaki hızlı soru önerilerinden birini seçebilir veya aklınıza gelen herhangi bir soruyu sorabilirsiniz.`
      : `Merhaba! Hoş geldiniz. **${entity.name}** adlı ${isArtist ? 'sanatçı' : 'eser'} hakkında merak ettiğiniz tüm edebi, tarihi ve biyografik soruları yanıtlamak için buradayım.

Aşağıdaki hızlı soru önerilerinden birini seçebilir veya doğrudan sorunuzu yazabilirsiniz.`;

    setMessages([
      {
        id: 'welcome-message',
        content: welcomeContent,
        role: 'assistant',
        timestamp: new Date(),
      },
    ]);
  }, [entity, session]);

  const scrollToBottom = () => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleCopy = (content: string, messageId: string) => {
    navigator.clipboard.writeText(content);
    setCopiedId(messageId);
    toast.success('Metin kopyalandı');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleResetChat = () => {
    if (!entity) return;
    const isArtist = entity.type === 'artist';
    setMessages([
      {
        id: Date.now().toString(),
        content: `Sohbet sıfırlandı. **${entity.name}** hakkında sormak istediğiniz yeni bir konuyu yazabilirsiniz.`,
        role: 'assistant',
        timestamp: new Date(),
      },
    ]);
    setAgentStatus('ready');
    toast.success('Sohbet temizlendi');
  };

  const handleSubmit = async (e?: React.FormEvent, customPrompt?: string) => {
    if (e) e.preventDefault();
    const query = (customPrompt || input).trim();
    if (!query || isLoading || !entity) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      content: query,
      role: 'user',
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      setAgentStatus('researching');
      await new Promise((resolve) => setTimeout(resolve, 600));

      setAgentStatus('thinking');
      await new Promise((resolve) => setTimeout(resolve, 800));

      setAgentStatus('finalizing');

      const response = await fetch('/api/ai/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          conversationHistory: messages.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          entityId: entity.id,
        }),
      });

      if (!response.ok) {
        throw new Error('AI yanıt veremedi');
      }

      const data = await response.json();

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: data.message || 'Üzgünüm, şu an yanıt oluşturulamadı.',
        role: 'assistant',
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
      setAgentStatus('ready');
    } catch {
      toast.error('AI yanıtı alınırken bir sorun oluştu. Lütfen tekrar deneyin.');
      setAgentStatus('idle');
    } finally {
      setIsLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const quickQuestions =
    entity?.type === 'artist'
      ? [
          `${entity?.name} kimdir ve hangi dönemde yaşamıştır?`,
          `En bilinen başyapıtları ve edebi temaları nelerdir?`,
          `Edebi kişiliği, üslubu ve bağlı olduğu akım nedir?`,
          `Hayatındaki dönüm noktaları ve ilginç detaylar neler?`,
          `Türk edebiyatına en büyük katkısı nedir?`,
        ]
      : [
          `${entity?.name} kitabının ana konusu ve teması nedir?`,
          `Eserdeki başlıca karakterler ve tahlilleri nelerdir?`,
          `Eserin yazıldığı dönem ve edebi değeri nedir?`,
          `Yazarın bu eserindeki dili ve anlatım tekniği nasıldır?`,
          `Kitabın verdiği temel mesaj ve edebi eleştirisi nedir?`,
        ];

  // Custom markdown renderer components
  const markdownComponents = {
    h1: ({ children }: any) => (
      <h1 className="text-lg sm:text-xl font-bold dark:text-white text-neutral-900 mt-4 mb-2 pb-1.5 border-b border-black/10 dark:border-white/10">
        {children}
      </h1>
    ),
    h2: ({ children }: any) => (
      <h2 className="text-base sm:text-lg font-semibold dark:text-white text-neutral-900 mt-3 mb-2 flex items-center gap-1.5">
        <Sparkles size={16} className="text-cyan-500 shrink-0" />
        {children}
      </h2>
    ),
    h3: ({ children }: any) => (
      <h3 className="text-sm sm:text-base font-semibold dark:text-neutral-200 text-neutral-800 mt-3 mb-1.5">
        {children}
      </h3>
    ),
    p: ({ children }: any) => (
      <p className="text-sm leading-relaxed dark:text-neutral-200 text-neutral-800 mb-3 last:mb-0">
        {children}
      </p>
    ),
    strong: ({ children }: any) => (
      <strong className="font-semibold text-neutral-950 dark:text-white">{children}</strong>
    ),
    em: ({ children }: any) => <em className="italic opacity-90">{children}</em>,
    ul: ({ children }: any) => <ul className="space-y-1.5 mb-3 pl-4 list-disc marker:text-cyan-500">{children}</ul>,
    ol: ({ children }: any) => (
      <ol className="space-y-1.5 mb-3 pl-4 list-decimal marker:text-cyan-500 marker:font-semibold">{children}</ol>
    ),
    li: ({ children }: any) => (
      <li className="text-sm dark:text-neutral-200 text-neutral-800 leading-relaxed">{children}</li>
    ),
    blockquote: ({ children }: any) => (
      <blockquote className="border-l-4 border-cyan-500 pl-4 py-2 my-3 rounded-r-2xl bg-cyan-500/5 dark:bg-cyan-500/10 text-sm dark:text-neutral-200 text-neutral-800 italic">
        {children}
      </blockquote>
    ),
    code: ({ children, className }: any) => {
      const isInline = !className;
      if (isInline) {
        return (
          <code className="px-1.5 py-0.5 rounded-md text-xs font-mono bg-black/5 dark:bg-white/10 text-cyan-600 dark:text-cyan-300 border border-black/5 dark:border-white/10">
            {children}
          </code>
        );
      }
      return (
        <pre className="p-3.5 rounded-2xl text-xs font-mono bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 overflow-x-auto my-3 text-neutral-900 dark:text-neutral-100">
          <code>{children}</code>
        </pre>
      );
    },
    a: ({ href, children }: any) => (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-cyan-600 dark:text-cyan-400 hover:underline font-medium inline-flex items-center gap-0.5"
      >
        <span>{children}</span>
        <ExternalLink size={12} className="inline opacity-70" />
      </a>
    ),
    table: ({ children }: any) => (
      <div className="overflow-x-auto my-3 rounded-2xl border border-black/10 dark:border-white/10">
        <table className="w-full text-left text-xs sm:text-sm">{children}</table>
      </div>
    ),
    thead: ({ children }: any) => (
      <thead className="bg-black/5 dark:bg-white/5 border-b border-black/10 dark:border-white/10 font-semibold">{children}</thead>
    ),
    tbody: ({ children }: any) => <tbody className="divide-y divide-black/5 dark:divide-white/5">{children}</tbody>,
    tr: ({ children }: any) => <tr className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">{children}</tr>,
    th: ({ children }: any) => <th className="p-2.5 sm:p-3 font-semibold">{children}</th>,
    td: ({ children }: any) => <td className="p-2.5 sm:p-3">{children}</td>,
    hr: () => <hr className="border-black/10 dark:border-white/10 my-4" />,
  };

  if (entityLoading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-5">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="relative flex items-center justify-center">
            <div className="w-20 h-20 rounded-3xl bg-cyan-500/10 dark:bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center animate-pulse">
              <Sparkles size={36} className="text-cyan-500 animate-spin" style={{ animationDuration: '8s' }} />
            </div>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Edebi Asistan Hazırlanıyor</h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">İçerik bilgileri ve yapay zeka taranıyor...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!entity) return null;

  const isArtist = entity.type === 'artist';
  const entityUrl = isArtist ? `/sanatci/${entity.id}` : `/eser/${entity.id}`;
  const breadcrumbItems = [
    { label: 'Ana Sayfa', href: '/' },
    { label: isArtist ? 'Sanatçılar' : 'Eserler', href: isArtist ? '/sanatcilar' : '/eserler' },
    { label: entity.name, href: entityUrl },
    { label: 'Edebi AI Asistan' },
  ];

  return (
    <div className="min-h-screen pb-20 pt-4">
      <div className="mx-auto max-w-[98.6rem] px-5 sm:px-10 space-y-6">
        {/* Breadcrumb Header */}
        <PageBreadcrumb
          items={breadcrumbItems}
          backHref={entityUrl}
          backTitle={`${entity.name} sayfasına dön`}
          actions={
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleResetChat}
                className="rounded-2xl gap-1.5 text-xs h-9 bg-black/5 dark:bg-white/5 border-black/10 dark:border-white/10 hover:bg-black/10 dark:hover:bg-white/10"
                title="Sohbeti Sıfırla"
              >
                <RotateCcw size={14} />
                <span className="hidden sm:inline">Sohbeti Sıfırla</span>
              </Button>

              <Link
                href={entityUrl}
                className="flex items-center gap-1.5 text-xs font-medium h-9 px-3.5 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-neutral-800 dark:text-neutral-200 hover:bg-black/10 dark:hover:bg-white/10 transition-all hover:scale-105 active:scale-95 shrink-0"
              >
                <span>{isArtist ? 'Sanatçı Profili' : 'Eser Detayı'}</span>
                <ExternalLink size={13} />
              </Link>
            </div>
          }
        />

        {/* Entity Banner Card */}
        <div className="relative overflow-hidden rounded-3xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-neutral-900/60 backdrop-blur-xl p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Left: Thumbnail & Details */}
            <div className="flex items-center gap-4 min-w-0">
              <div className="relative shrink-0">
                {entity.image ? (
                  <img
                    src={entity.image}
                    alt={entity.name}
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border-2 border-black/10 dark:border-white/10 shadow-md"
                  />
                ) : (
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-cyan-500/30 flex items-center justify-center">
                    {isArtist ? <Feather size={26} className="text-cyan-500" /> : <BookOpen size={26} className="text-cyan-500" />}
                  </div>
                )}
                <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-cyan-500 text-white flex items-center justify-center shadow-md">
                  <Sparkles size={12} />
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20">
                    {isArtist ? 'Sanatçı AI Rehberi' : 'Eser AI Rehberi'}
                  </span>
                  {entity.bookType && (
                    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-black/5 dark:bg-white/5 text-neutral-600 dark:text-neutral-400 border border-black/5 dark:border-white/10">
                      {entity.bookType}
                    </span>
                  )}
                </div>

                <h1 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white mt-1 truncate">
                  {entity.name}
                </h1>

                <p className="text-xs text-neutral-500 dark:text-neutral-400 flex flex-wrap items-center gap-2 mt-0.5">
                  {isArtist && entity.bookCount ? (
                    <span className="flex items-center gap-1">
                      <BookOpen size={13} /> {entity.bookCount} kayıtlı eser
                    </span>
                  ) : null}
                  {!isArtist && entity.artistName ? (
                    <span className="flex items-center gap-1">
                      <Feather size={13} /> {entity.artistName}
                    </span>
                  ) : null}
                  {entity.views !== undefined && (
                    <span className="flex items-center gap-1">
                      <Eye size={13} /> {entity.views.toLocaleString('tr-TR')} görüntülenme
                    </span>
                  )}
                </p>
              </div>
            </div>

            {/* Right: Live AI Status Indicator */}
            <div className="flex items-center gap-2.5 shrink-0 px-4 py-2 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/10">
              <span className="relative flex h-3 w-3">
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    isLoading ? 'bg-cyan-400' : 'bg-emerald-400'
                  }`}
                />
                <span
                  className={`relative inline-flex rounded-full h-3 w-3 ${
                    isLoading ? statusConfig[agentStatus].color : 'bg-emerald-500'
                  }`}
                />
              </span>
              <div className="text-xs">
                <span className="font-semibold text-neutral-900 dark:text-white block">
                  {isLoading ? statusConfig[agentStatus].text : 'Çevrimiçi AI'}
                </span>
                <span className="text-[10px] text-neutral-500 dark:text-neutral-400 block">
                  Edebi Bilgi Tabanı Aktif
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Grid: Chat Area + Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Chat Area (8 Cols) */}
          <div className="lg:col-span-8 flex flex-col rounded-3xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-neutral-900/60 backdrop-blur-xl shadow-xl shadow-black/5 overflow-hidden">
            {/* Chat Messages Container */}
            <div
              ref={chatContainerRef}
              className="h-[520px] sm:h-[580px] p-4 sm:p-6 overflow-y-auto space-y-5 scroll-smooth
                [&::-webkit-scrollbar]:w-2
                [&::-webkit-scrollbar-track]:bg-transparent
                [&::-webkit-scrollbar-thumb]:bg-black/10 dark:[&::-webkit-scrollbar-thumb]:bg-white/10
                [&::-webkit-scrollbar-thumb]:rounded-full"
            >
              <AnimatePresence initial={false}>
                {messages.map((message) => {
                  const isUser = message.role === 'user';
                  return (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 12, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.25, ease: 'easeOut' }}
                      className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                    >
                      {/* Avatar */}
                      <div
                        className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                          isUser
                            ? 'bg-neutral-800 text-white dark:bg-neutral-200 dark:text-neutral-900'
                            : 'bg-gradient-to-tr from-cyan-500 to-blue-600 text-white'
                        }`}
                      >
                        {isUser ? (
                          session?.user?.image ? (
                            <img
                              src={session.user.image}
                              alt="Profil"
                              className="w-full h-full object-cover rounded-2xl"
                            />
                          ) : (
                            <User size={18} />
                          )
                        ) : (
                          <Sparkles size={18} />
                        )}
                      </div>

                      {/* Message Bubble */}
                      <div className="flex flex-col max-w-[85%] sm:max-w-[78%] group">
                        <div
                          className={`relative p-4 sm:p-5 rounded-3xl shadow-sm text-sm leading-relaxed ${
                            isUser
                              ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 rounded-tr-md font-medium'
                              : 'bg-black/[0.03] dark:bg-white/[0.05] border border-black/5 dark:border-white/10 text-neutral-800 dark:text-neutral-100 rounded-tl-md'
                          }`}
                        >
                          {isUser ? (
                            <p className="whitespace-pre-wrap">{message.content}</p>
                          ) : (
                            <div className="prose prose-sm dark:prose-invert max-w-none">
                              <ReactMarkdown components={markdownComponents} remarkPlugins={[remarkGfm]}>
                                {message.content}
                              </ReactMarkdown>
                            </div>
                          )}

                          {/* Action Bar for Assistant Messages */}
                          {!isUser && (
                            <div className="flex items-center justify-between pt-3 mt-3 border-t border-black/5 dark:border-white/10 text-[11px] text-neutral-400 dark:text-neutral-500">
                              <span className="flex items-center gap-1 font-mono">
                                {new Date(message.timestamp).toLocaleTimeString('tr-TR', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>

                              <button
                                onClick={() => handleCopy(message.content, message.id)}
                                className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-neutral-500 dark:text-neutral-400 transition-colors"
                                title="Metni Kopyala"
                              >
                                {copiedId === message.id ? (
                                  <>
                                    <Check size={12} className="text-emerald-500" />
                                    <span className="text-emerald-500">Kopyalandı</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy size={12} />
                                    <span>Kopyala</span>
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Timestamp for user message */}
                        {isUser && (
                          <span className="text-[10px] text-neutral-400 dark:text-neutral-500 text-right mt-1 px-1 font-mono">
                            {new Date(message.timestamp).toLocaleTimeString('tr-TR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {/* Loading Thinking Bubble */}
              {isLoading && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-start gap-3"
                >
                  <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                    <Sparkles size={18} className="animate-spin" style={{ animationDuration: '3s' }} />
                  </div>
                  <div className="p-4 rounded-3xl rounded-tl-md bg-black/[0.03] dark:bg-white/[0.05] border border-black/5 dark:border-white/10 space-y-2 max-w-[80%]">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full bg-cyan-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-2 h-2 rounded-full bg-cyan-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-2 h-2 rounded-full bg-cyan-500 animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                      {statusConfig[agentStatus].text}
                    </p>
                  </div>
                </motion.div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input Bar */}
            <div className="p-4 sm:p-5 border-t border-black/10 dark:border-white/10 bg-white/40 dark:bg-neutral-900/40 backdrop-blur-md">
              <form onSubmit={(e) => handleSubmit(e)} className="flex items-end gap-2.5">
                <div className="flex-1 relative rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-neutral-950/80 focus-within:ring-2 focus-within:ring-cyan-500 focus-within:border-transparent transition-all shadow-inner">
                  <textarea
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={`${entity.name} hakkında ne öğrenmek istersiniz?`}
                    disabled={isLoading}
                    rows={1}
                    className="w-full p-3.5 pr-10 text-sm bg-transparent resize-none focus:outline-none placeholder-neutral-400 dark:placeholder-neutral-500 text-neutral-900 dark:text-white max-h-32 min-h-[46px]"
                    maxLength={1000}
                  />
                  {input.trim() && (
                    <span className="absolute right-3 bottom-3 text-[10px] font-mono text-neutral-400">
                      {input.length}/1000
                    </span>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={isLoading || !input.trim()}
                  className="h-[46px] w-[46px] rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white flex items-center justify-center shrink-0 shadow-md shadow-cyan-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all hover:scale-105 active:scale-95 border-0"
                >
                  <Send size={18} />
                </Button>
              </form>

              <div className="flex items-center justify-between mt-2.5 px-1 text-[11px] text-neutral-400 dark:text-neutral-500">
                <span>Enter: Gönder · Shift+Enter: Yeni satır</span>
                <span className="hidden sm:inline">Edebi Haritam Yapay Zekâ Motoru</span>
              </div>
            </div>
          </div>

          {/* Right Sidebar: Quick Questions & Context Info (4 Cols) */}
          <div className="lg:col-span-4 space-y-6">
            {/* Quick Questions Card */}
            <div className="rounded-3xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-neutral-900/60 backdrop-blur-xl p-5 sm:p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles size={18} className="text-cyan-500" />
                <h3 className="font-semibold text-neutral-900 dark:text-white text-sm">
                  Önerilen Edebi Sorular
                </h3>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-3.5">
                Aşağıdaki sorulardan birine tıklayarak anında kapsamlı yanıt alabilirsiniz:
              </p>

              <div className="space-y-2">
                {quickQuestions.map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSubmit(undefined, q)}
                    disabled={isLoading}
                    className="w-full text-left p-3 rounded-2xl text-xs font-medium border border-black/5 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03] text-neutral-800 dark:text-neutral-200 hover:bg-cyan-500/10 hover:border-cyan-500/30 hover:text-cyan-700 dark:hover:text-cyan-300 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed group flex items-start gap-2"
                  >
                    <span className="shrink-0 text-cyan-500 font-mono mt-0.5">✦</span>
                    <span className="leading-snug">{q}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Entity Summary Card */}
            <div className="rounded-3xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-neutral-900/60 backdrop-blur-xl p-5 sm:p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                {isArtist ? <Feather size={18} className="text-cyan-500" /> : <BookOpen size={18} className="text-cyan-500" />}
                <h3 className="font-semibold text-neutral-900 dark:text-white text-sm">
                  {isArtist ? 'Sanatçı Özeti' : 'Eser Özeti'}
                </h3>
              </div>

              {entity.content ? (
                <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400 line-clamp-4">
                  {entity.content.replace(/<[^>]*>/g, '')}
                </p>
              ) : (
                <p className="text-xs text-neutral-500 italic">Detaylı biyografi bilgisi kayıtlı.</p>
              )}

              <div className="mt-4 pt-3 border-t border-black/5 dark:border-white/10 flex items-center justify-between">
                <span className="text-[11px] text-neutral-500">Kapsamlı İçerik</span>
                <Link
                  href={entityUrl}
                  className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-1"
                >
                  Sayfayı Görüntüle <ExternalLink size={12} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
