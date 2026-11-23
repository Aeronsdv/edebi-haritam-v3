'use client';

import { useState, useRef, useEffect, use } from 'react';
import { Sparkles, ArrowUp, RotateCcw, Copy, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/components/ui/use-toast';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Image from 'next/image';
import aiGif from '@/public/ai.gif';
import { promptSignInIfNeeded } from "@/lib/sign-in-prompt";

interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
}

type AgentStatus = 'idle' | 'ready' | 'researching' | 'thinking' | 'finalizing';

const statusConfig: Record<AgentStatus, { text: string; color: string; ring: string }> = {
  idle: { text: 'Boşta', color: 'bg-neutral-400', ring: 'ring-neutral-400/20' },
  ready: { text: 'Hazır', color: 'bg-emerald-500', ring: 'ring-emerald-500/20' },
  researching: { text: 'Veritabanı taranıyor...', color: 'bg-blue-500', ring: 'ring-blue-500/20' },
  thinking: { text: 'Yazıyor…', color: 'bg-amber-500', ring: 'ring-amber-500/20' },
  finalizing: { text: 'Cevap düzenleniyor...', color: 'bg-blue-500', ring: 'ring-blue-500/20' },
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
  const { toast: notify } = useToast();
  const toast = {
    success: (title: string) => notify({ title }),
    error: (title: string) => notify({ variant: 'destructive', title }),
  };

  // Fetch entity data
  useEffect(() => {
    async function fetchEntity() {
      setEntityLoading(true);
      try {
        // Try artist first
        let res = await fetch(`/api/artists/${id}`);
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
      setAgentStatus('thinking');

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
      if (await promptSignInIfNeeded(response)) { setAgentStatus('idle'); return; }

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

  const markdownComponents = {
    h1: ({ children }: any) => <h3 className="mb-2 mt-4 text-[18px] font-semibold tracking-[-0.02em] text-neutral-900 dark:text-white">{children}</h3>,
    h2: ({ children }: any) => <h3 className="mb-2 mt-4 text-[17px] font-semibold tracking-[-0.015em] text-neutral-900 dark:text-white">{children}</h3>,
    h3: ({ children }: any) => <h4 className="mb-1.5 mt-3 text-[16px] font-semibold text-neutral-900 dark:text-white">{children}</h4>,
    p: ({ children }: any) => <p className="mb-3 last:mb-0">{children}</p>,
    strong: ({ children }: any) => <strong className="font-semibold text-neutral-900 dark:text-white">{children}</strong>,
    em: ({ children }: any) => <em className="italic">{children}</em>,
    ul: ({ children }: any) => <ul className="mb-3 list-disc space-y-1 pl-5 marker:text-neutral-400">{children}</ul>,
    ol: ({ children }: any) => <ol className="mb-3 list-decimal space-y-1 pl-5 marker:text-neutral-400">{children}</ol>,
    li: ({ children }: any) => <li className="pl-0.5">{children}</li>,
    blockquote: ({ children }: any) => <blockquote className="my-3 border-l-2 border-blue-600 pl-4 text-neutral-600 dark:text-neutral-400">{children}</blockquote>,
    code: ({ children, className }: any) =>
      !className ? (
        <code className="rounded-md bg-black/[0.05] px-1.5 py-0.5 font-mono text-[0.9em] dark:bg-white/[0.08]">{children}</code>
      ) : (
        <pre className="my-3 overflow-x-auto rounded-2xl bg-black/[0.04] p-4 font-mono text-[13px] dark:bg-white/[0.06]">
          <code>{children}</code>
        </pre>
      ),
    a: ({ href, children }: any) => (
      <a href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-blue-600 underline decoration-blue-600/30 underline-offset-4 hover:decoration-blue-600 dark:text-blue-400">
        {children}
      </a>
    ),
    table: ({ children }: any) => (
      <div className="my-3 overflow-x-auto rounded-2xl border border-black/[0.06] dark:border-white/[0.08]">
        <table className="w-full text-left text-[14px]">{children}</table>
      </div>
    ),
    thead: ({ children }: any) => <thead className="bg-black/[0.03] dark:bg-white/[0.05]">{children}</thead>,
    tbody: ({ children }: any) => <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">{children}</tbody>,
    th: ({ children }: any) => <th className="px-3 py-2.5 font-semibold">{children}</th>,
    td: ({ children }: any) => <td className="px-3 py-2.5">{children}</td>,
    hr: () => <hr className="my-4 border-black/[0.08] dark:border-white/[0.1]" />,
  };

  if (entityLoading) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-5 text-center">
        <Image src={aiGif} alt="" width={44} height={44} unoptimized />
        <p className="mt-4 text-[16px] font-semibold">Asistan hazırlanıyor…</p>
      </div>
    );
  }

  if (!entity) return null;

  const isArtist = entity.type === 'artist';
  const entityUrl = isArtist ? `/sanatci/${entity.id}` : `/eser/${entity.id}`;
  const hasConversation = messages.length > 1;

  return (
    <div className="mx-auto flex max-w-3xl flex-col px-4 pb-6 sm:px-5 lg:h-[calc(100dvh-6.5rem)]">
      {/* Konu başlığı */}
      <header className="flex items-center gap-3 py-4 lg:pt-6">
        <Link href={entityUrl} className={`relative size-12 shrink-0 overflow-hidden bg-neutral-200 shadow-[0_8px_20px_-10px_rgba(0,0,0,0.4)] dark:bg-white/[0.06] ${isArtist ? 'rounded-full' : 'aspect-[2/3] h-14 w-auto rounded-md'}`}>
          {entity.image ? <Image src={entity.image} alt={entity.name} fill sizes="56px" className="object-cover" /> : <Sparkles className="absolute inset-0 m-auto size-5 text-neutral-400" />}
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-medium text-neutral-500">{isArtist ? 'Sanatçı' : entity.artistName ? `${entity.artistName} · eser` : 'Eser'} hakkında sohbet</p>
          <h1 className="truncate text-[19px] font-semibold tracking-[-0.02em]">
            <Link href={entityUrl} className="hover:underline">
              {entity.name}
            </Link>
          </h1>
          <p className="flex items-center gap-1.5 text-[12.5px] text-neutral-500">
            <span className={`size-1.5 rounded-full ${agentStatus === 'idle' ? 'bg-neutral-400' : agentStatus === 'ready' ? 'bg-[#30d158]' : 'animate-pulse bg-blue-600'}`} />
            {statusConfig[agentStatus].text}
          </p>
        </div>
        {hasConversation && (
          <button onClick={handleResetChat} className="press inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-black/[0.05] px-3.5 text-[13px] font-medium hover:bg-black/[0.08] dark:bg-white/[0.08]">
            <RotateCcw className="size-3.5" /> <span className="max-sm:hidden">Yeni sohbet</span>
          </button>
        )}
      </header>

      {/* Mesajlar */}
      <div ref={chatContainerRef} className="min-h-[55vh] flex-1 space-y-5 overflow-y-auto overscroll-contain py-4 lg:min-h-0">
        <AnimatePresence initial={false}>
          {messages.map((m) => (
            <motion.div key={m.id} initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {m.role === 'user' ? (
                <div className="max-w-[85%] whitespace-pre-wrap rounded-[22px] rounded-br-md bg-blue-600 px-4 py-2.5 text-[15px] leading-relaxed text-white">{m.content}</div>
              ) : (
                <div className="group flex max-w-full gap-3">
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-blue-600 dark:bg-white/[0.08] dark:text-blue-400">
                    <Sparkles className="size-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[15px] leading-relaxed text-neutral-800 dark:text-neutral-200">
                      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                        {m.content}
                      </ReactMarkdown>
                    </div>
                    {m.id !== 'welcome-message' && (
                      <button onClick={() => handleCopy(m.content, m.id)} className="mt-1.5 inline-flex items-center gap-1 text-[12.5px] text-neutral-400 opacity-100 transition-opacity hover:text-neutral-700 dark:hover:text-neutral-200 sm:opacity-0 sm:group-hover:opacity-100">
                        {copiedId === m.id ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {copiedId === m.id ? 'Kopyalandı' : 'Kopyala'}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {isLoading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-blue-600 dark:bg-white/[0.08] dark:text-blue-400">
              <Sparkles className="size-3.5" />
            </span>
            <span className="flex items-center gap-1 rounded-full bg-black/[0.04] px-3.5 py-2.5 dark:bg-white/[0.06]">
              {[0, 1, 2].map((i) => (
                <motion.span key={i} className="size-1.5 rounded-full bg-neutral-400" animate={{ opacity: [0.3, 1, 0.3], y: [0, -2, 0] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }} />
              ))}
            </span>
          </motion.div>
        )}

        {!hasConversation && !isLoading && (
          <div className="pt-4">
            <p className="mb-3 text-[13px] font-medium text-neutral-500">Örnek sorular</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {quickQuestions.map((q) => (
                <button
                  key={q}
                  onClick={() => handleSubmit(undefined, q)}
                  className="press group flex items-center justify-between gap-3 rounded-2xl border border-black/[0.06] bg-white px-4 py-3 text-left text-[14px] transition-colors hover:border-black/[0.12] dark:border-white/[0.07] dark:bg-white/[0.03] dark:hover:border-white/[0.14]"
                >
                  {q}
                  <ArrowUp className="size-4 shrink-0 rotate-45 text-neutral-400 transition-transform group-hover:rotate-90" />
                </button>
              ))}
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Yazma alanı */}
      <form onSubmit={handleSubmit} className="sticky bottom-[8.75rem] z-20 pt-2 lg:bottom-0">
        <div className="flex items-end gap-2 rounded-[26px] border border-black/[0.08] bg-white/90 p-1.5 pl-4 shadow-[0_10px_40px_-14px_rgba(0,0,0,0.25)] backdrop-blur-xl focus-within:border-blue-500/40 dark:border-white/10 dark:bg-neutral-900/90">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder={`${entity.name} hakkında sorun…`}
            className="max-h-40 min-h-10 flex-1 resize-none bg-transparent py-2.5 text-[15px] outline-none [field-sizing:content] placeholder:text-neutral-400"
            disabled={isLoading}
          />
          <button type="submit" disabled={isLoading || !input.trim()} aria-label="Gönder" className="press flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-30">
            <ArrowUp className="size-5" />
          </button>
        </div>
        <p className="mt-2 text-center text-[11.5px] text-neutral-400">Yanıtlar yapay zekâ ile üretilir; ayrıntıları {isArtist ? 'sanatçı' : 'eser'} sayfasından doğrulayın.</p>
      </form>
    </div>
  );
}
