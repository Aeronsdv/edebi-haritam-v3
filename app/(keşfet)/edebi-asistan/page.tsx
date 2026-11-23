'use client';

import { useState, useRef, useEffect } from 'react';
import { Sparkles, ArrowUp, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/components/ui/use-toast';
import { useSession } from 'next-auth/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { promptSignInIfNeeded } from "@/lib/sign-in-prompt";

interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
}

type AgentStatus = 'idle' | 'ready' | 'researching' | 'thinking' | 'finalizing';

const statusTexts: Record<AgentStatus, string> = {
  idle: 'Boşta',
  ready: 'Hazır',
  researching: 'Araştırıyor',
  thinking: 'Yazıyor…',
  finalizing: 'Toparlıyor'
};



export default function EdebiAsistanPage() {
  const { data: session } = useSession();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [agentStatus, setAgentStatus] = useState<AgentStatus>('ready');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { toast } = useToast();

  // Custom markdown components
  const markdownComponents = {
    h1: ({children}: any) => <h3 className="mb-2 mt-4 text-[18px] font-semibold tracking-[-0.02em] text-neutral-900 dark:text-white">{children}</h3>,
    h2: ({children}: any) => <h3 className="mb-2 mt-4 text-[17px] font-semibold tracking-[-0.015em] text-neutral-900 dark:text-white">{children}</h3>,
    h3: ({children}: any) => <h4 className="mb-2 mt-3 text-[16px] font-semibold text-neutral-900 dark:text-white">{children}</h4>,
    h4: ({children}: any) => <h4 className="mb-1.5 mt-3 text-[15px] font-semibold text-neutral-900 dark:text-white">{children}</h4>,
    h5: ({children}: any) => <h5 className="mb-1 mt-2 text-[15px] font-semibold">{children}</h5>,
    h6: ({children}: any) => <h6 className="mb-1 mt-2 text-[14px] font-semibold">{children}</h6>,
    p: ({children}: any) => <p className="mb-3 last:mb-0">{children}</p>,
    strong: ({children}: any) => <strong className="font-semibold text-neutral-900 dark:text-white">{children}</strong>,
    em: ({children}: any) => <em className="italic">{children}</em>,
    del: ({children}: any) => <del className="line-through opacity-70">{children}</del>,
    hr: () => <hr className="my-4 border-black/[0.08] dark:border-white/[0.1]" />,
    ul: ({children}: any) => <ul className="mb-3 list-disc space-y-1 pl-5 marker:text-neutral-400">{children}</ul>,
    ol: ({children}: any) => <ol className="mb-3 list-decimal space-y-1 pl-5 marker:text-neutral-400">{children}</ol>,
    li: ({children}: any) => <li className="pl-0.5">{children}</li>,
    blockquote: ({children}: any) => (
      <blockquote className="mb-3 border-l-2 border-blue-600 pl-4 text-neutral-600 dark:text-neutral-400">
        {children}
      </blockquote>
    ),
    code: ({children, className}: any) => {
      const isInline = !className;
      if (isInline) {
        return (
          <code className="rounded-md bg-black/[0.05] px-1.5 py-0.5 font-mono text-[0.9em] dark:bg-white/[0.08]">
            {children}
          </code>
        );
      }
      return children;
    },
    pre: ({children}: any) => (
      <pre className="mb-3 overflow-x-auto rounded-2xl bg-black/[0.04] p-4 font-mono text-[13px] dark:bg-white/[0.06]">
        {children}
      </pre>
    ),
    a: ({href, children}: any) => (
      <a 
        href={href} 
        target="_blank" 
        rel="noopener noreferrer"
        className="font-medium text-blue-600 underline decoration-blue-600/30 underline-offset-4 hover:decoration-blue-600 dark:text-blue-400"
      >
        {children}
      </a>
    ),
    img: ({src, alt, title}: any) => (
      <div className="my-4">
        <img 
          src={src} 
          alt={alt}
          title={title}
          className="h-auto max-w-full rounded-2xl"
          loading="lazy"
        />
        {alt && <p className="text-xs text-neutral-400 mt-1 text-center italic">{alt}</p>}
      </div>
    ),
    // Table components
    table: ({children}: any) => (
      <div className="my-4 overflow-x-auto rounded-2xl border border-black/[0.06] dark:border-white/[0.08]">
        <table className="w-full border-collapse overflow-hidden rounded-2xl text-[14px]">
          {children}
        </table>
      </div>
    ),
    thead: ({children}: any) => (
      <thead className="bg-black/[0.03] dark:bg-white/[0.05]">
        {children}
      </thead>
    ),
    tbody: ({children}: any) => (
      <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
        {children}
      </tbody>
    ),
    tr: ({children}: any) => (
      <tr>
        {children}
      </tr>
    ),
    th: ({children}: any) => (
      <th className="px-4 py-2.5 text-left font-semibold">
        {children}
      </th>
    ),
    td: ({children}: any) => (
      <td className="px-4 py-2.5">
        {children}
      </td>
    ),
    // Task list items
    input: ({type, checked, disabled}: any) => {
      if (type === 'checkbox') {
        return (
          <input 
            type="checkbox" 
            checked={checked} 
            disabled={disabled}
            className="mr-2 accent-blue-600"
            readOnly
          />
        );
      }
      return null;
    },
    // Details/Summary for expandable content
    details: ({children, open}: any) => (
      <details className="mb-3 rounded-2xl bg-black/[0.03] p-3 dark:bg-white/[0.05]" open={open}>
        {children}
      </details>
    ),
    summary: ({children}: any) => (
      <summary className="cursor-pointer font-medium">
        {children}
      </summary>
    ),
    // Mark/highlight text
    mark: ({children}: any) => (
      <mark className="rounded bg-blue-600/15 px-1 text-inherit">
        {children}
      </mark>
    ),
    // Keyboard key styling
    kbd: ({children}: any) => (
      <kbd className="kbd">
        {children}
      </kbd>
    ),
    // Subscript and superscript
    sub: ({children}: any) => <sub className="text-xs">{children}</sub>,
    sup: ({children}: any) => <sup className="text-xs">{children}</sup>,
  };

  // Initialize welcome message when session loads
  useEffect(() => {
    const userName = session?.user?.name;
    const welcomeContent = userName 
      ? `Merhaba ${userName}! Ben Edebi Asistanınızım. Size nasıl yardımcı olabilirim? Sitemizdeki sayfalar, eserler, sanatçılar hakkında sorularınızı yanıtlayabilirim.`
      : 'Merhaba! Ben Edebi Asistanınızım. Size nasıl yardımcı olabilirim? Sitemizdeki sayfalar, eserler, sanatçılar hakkında sorularınızı yanıtlayabilirim.';

    setMessages([{
      id: '1',
      content: welcomeContent,
      role: 'assistant',
      timestamp: new Date()
    }]);
  }, [session]);

  const scrollToBottom = () => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || isLoading) return;
    const userMessage: Message = { id: Date.now().toString(), content, role: 'user', timestamp: new Date() };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setAgentStatus('thinking');
    try {
      const response = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: content, conversationHistory: messages.slice(-5) }),
      });
      if (await promptSignInIfNeeded(response)) { setAgentStatus('idle'); return; }
      if (!response.ok) throw new Error('AI response failed');
      const data = await response.json();
      setMessages((prev) => [...prev, { id: (Date.now() + 1).toString(), content: data.message, role: 'assistant', timestamp: new Date() }]);
      setAgentStatus('ready');
    } catch (error) {
      console.error('Error sending message:', error);
      toast({ variant: 'destructive', title: 'Yanıt alınamadı', description: 'Biraz sonra tekrar deneyin.' });
      setAgentStatus('idle');
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    send(input);
  };

  const hasConversation = messages.length > 1;

  return (
    <div className="mx-auto flex max-w-3xl flex-col px-4 pb-6 sm:px-5 lg:h-[calc(100dvh-6.5rem)]">
      {/* Başlık */}
      <header className="flex items-center justify-between gap-3 py-4 lg:pt-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-blue-500 to-blue-700 text-white shadow-[0_6px_16px_-6px_rgba(69,82,230,0.6)]">
            <Sparkles className="size-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-[19px] font-semibold tracking-[-0.02em]">Edebî Asistan</h1>
            <p className="flex items-center gap-1.5 text-[12.5px] text-neutral-500">
              <span className={`size-1.5 rounded-full ${agentStatus === 'idle' ? 'bg-neutral-400' : agentStatus === 'ready' ? 'bg-[#30d158]' : 'animate-pulse bg-blue-600'}`} />
              {statusTexts[agentStatus]}
            </p>
          </div>
        </div>
        {hasConversation && (
          <button
            onClick={() => setMessages((m) => m.slice(0, 1))}
            className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-black/[0.05] px-3.5 text-[13px] font-medium hover:bg-black/[0.08] dark:bg-white/[0.08]"
          >
            <RotateCcw className="size-3.5" /> Yeni sohbet
          </button>
        )}
      </header>

      {/* Mesajlar */}
      <div ref={chatContainerRef} className="min-h-[55vh] flex-1 space-y-5 overflow-y-auto overscroll-contain py-4 lg:min-h-0">
        <AnimatePresence initial={false}>
          {messages.map((m) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.role === 'user' ? (
                <div className="max-w-[85%] whitespace-pre-wrap rounded-[22px] rounded-br-md bg-blue-600 px-4 py-2.5 text-[15px] leading-relaxed text-white">{m.content}</div>
              ) : (
                <div className="flex max-w-full gap-3">
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-blue-600 dark:bg-white/[0.08] dark:text-blue-400">
                    <Sparkles className="size-3.5" />
                  </span>
                  <div className="min-w-0 text-[15px] leading-relaxed text-neutral-800 dark:text-neutral-200">
                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                      {m.content}
                    </ReactMarkdown>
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
                <motion.span
                  key={i}
                  className="size-1.5 rounded-full bg-neutral-400"
                  animate={{ opacity: [0.3, 1, 0.3], y: [0, -2, 0] }}
                  transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
                />
              ))}
            </span>
          </motion.div>
        )}

        {/* Önerilen sorular (sohbet başlamadan) */}
        {!hasConversation && !isLoading && (
          <div className="pt-6">
            <p className="mb-3 text-[13px] font-medium text-neutral-500">Şunlardan biriyle başlayın</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => send(q)}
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
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            rows={1}
            placeholder="Bir yazar, eser ya da site hakkında sorun…"
            className="max-h-40 min-h-10 flex-1 resize-none bg-transparent py-2.5 text-[15px] outline-none [field-sizing:content] placeholder:text-neutral-400"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            aria-label="Gönder"
            className="press flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white transition-opacity hover:bg-blue-500 disabled:opacity-30"
          >
            <ArrowUp className="size-5" />
          </button>
        </div>
        <p className="mt-2 text-center text-[11.5px] text-neutral-400">Asistan hata yapabilir; önemli bilgileri sanatçı ve eser sayfalarından doğrulayın.</p>
      </form>
    </div>
  );
}

const QUICK_QUESTIONS = [
  'Ahmet Hamdi Tanpınar İstanbul’da nerelerde yaşadı?',
  'Bana Servet-i Fünun dönemini anlatır mısın?',
  'Haritada sanatçıları nasıl bulabilirim?',
  'Nasıl koleksiyon oluşturabilirim?',
  'Edebi rota nasıl planlanır?',
  'Şiir sevenler için hangi eserleri önerirsin?',
];
