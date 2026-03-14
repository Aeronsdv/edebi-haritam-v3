'use client';

import { useState, useRef, useEffect, use } from 'react';
import { Button } from '@/components/ui/button';
import { Send, User, ArrowLeft, Globe, BookOpen, Feather, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Image from 'next/image';
import aiGif from '@/public/ai.gif';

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
  thinking: 'Düşünüyor',
  finalizing: 'Son dokunuşları yapıyor'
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

const markdownComponents = {
  h1: ({ children }: any) => <h1 className="text-xl font-bold dark:text-white mb-3 border-b dark:border-white/10 border-black/10 pb-2">{children}</h1>,
  h2: ({ children }: any) => <h2 className="text-lg font-semibold dark:text-white mb-3 mt-4">{children}</h2>,
  h3: ({ children }: any) => <h3 className="text-base font-medium dark:text-white mb-2 mt-3">{children}</h3>,
  h4: ({ children }: any) => <h4 className="text-sm font-medium dark:text-white mb-2 mt-2">{children}</h4>,
  p: ({ children }: any) => <p className="text-sm leading-relaxed dark:text-white text-neutral-900 mb-3 last:mb-0">{children}</p>,
  strong: ({ children }: any) => <strong className="font-semibold dark:text-white">{children}</strong>,
  em: ({ children }: any) => <em className="italic dark:text-white">{children}</em>,
  ul: ({ children }: any) => <ul className="list-disc list-inside space-y-1 mb-3 ml-4">{children}</ul>,
  ol: ({ children }: any) => <ol className="list-decimal list-inside space-y-1 mb-3 ml-4">{children}</ol>,
  li: ({ children }: any) => <li className="text-sm dark:text-white text-neutral-900 leading-relaxed">{children}</li>,
  blockquote: ({ children }: any) => (
    <blockquote className="border-l-4 border-cyan-500 pl-4 py-2 dark:bg-white/5 bg-black/5 rounded-r-lg text-sm dark:text-white mb-3 italic">
      {children}
    </blockquote>
  ),
  code: ({ children, className }: any) => {
    const isInline = !className;
    if (isInline) {
      return (
        <code className="dark:bg-white/15 bg-black/10 px-2 py-1 rounded text-xs font-mono dark:text-cyan-200 text-cyan-800 border dark:border-white/10 border-black/10">
          {children}
        </code>
      );
    }
    return children;
  },
  pre: ({ children }: any) => (
    <pre className="dark:bg-white/10 bg-black/5 p-4 rounded-lg text-xs font-mono dark:text-cyan-200 text-cyan-800 overflow-x-auto mb-3 border dark:border-white/10 border-black/10">
      {children}
    </pre>
  ),
  a: ({ href, children }: any) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-cyan-400 hover:text-cyan-300 underline decoration-cyan-400/50 hover:decoration-cyan-300 transition-colors"
    >
      {children}
    </a>
  ),
  table: ({ children }: any) => (
    <div className="overflow-x-auto my-4">
      <table className="w-full border-collapse border dark:border-white/20 border-black/10 rounded-lg overflow-hidden dark:bg-white/5 bg-black/5">
        {children}
      </table>
    </div>
  ),
  thead: ({ children }: any) => <thead className="dark:bg-white/15 bg-black/10">{children}</thead>,
  tbody: ({ children }: any) => <tbody className="divide-y dark:divide-white/10 divide-black/10">{children}</tbody>,
  tr: ({ children }: any) => <tr className="dark:hover:bg-white/10 hover:bg-black/5 transition-colors">{children}</tr>,
  th: ({ children }: any) => <th className="px-4 py-3 text-left text-sm font-semibold dark:text-white text-neutral-900">{children}</th>,
  td: ({ children }: any) => <td className="px-4 py-3 text-sm dark:text-white text-neutral-900">{children}</td>,
  hr: () => <hr className="dark:border-white/20 border-black/10 my-4" />,
};

export default function AiAgentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: session } = useSession();
  const router = useRouter();

  const [entity, setEntity] = useState<EntityData | null>(null);
  const [entityLoading, setEntityLoading] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [agentStatus, setAgentStatus] = useState<AgentStatus>('idle');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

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
            content: data.content_tr?.substring(0, 200) || data.content_edb?.substring(0, 200) || '',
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
            content: data.content_summary?.substring(0, 200) || data.content?.substring(0, 200) || '',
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

  // Welcome message
  useEffect(() => {
    if (!entity) return;
    const userName = session?.user?.name;
    const typeTr = entity.type === 'artist' ? 'sanatçı' : 'eser';
    const welcomeContent = userName
      ? `Merhaba ${userName}! **${entity.name}** adlı ${typeTr} hakkında her şeyi sorabilirsiniz. Hayatı, eserleri, edebi kişiliği ve daha fazlası için buradayım.`
      : `Merhaba! **${entity.name}** adlı ${typeTr} hakkında her şeyi sorabilirsiniz. Hayatı, eserleri, edebi kişiliği ve daha fazlası için buradayım.`;

    setMessages([{
      id: '1',
      content: welcomeContent,
      role: 'assistant',
      timestamp: new Date(),
    }]);
  }, [entity, session]);

  const scrollToBottom = () => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || !entity) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      content: input.trim(),
      role: 'user',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = input.trim();
    setInput('');
    setIsLoading(true);

    try {
      setAgentStatus('researching');
      await new Promise(resolve => setTimeout(resolve, 800));

      setAgentStatus('thinking');
      await new Promise(resolve => setTimeout(resolve, 1200));

      setAgentStatus('finalizing');

      const response = await fetch('/api/ai/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: currentInput,
          conversationHistory: messages.slice(-6).map(m => ({
            role: m.role,
            content: m.content,
          })),
          entityId: entity.id,
        }),
      });

      if (!response.ok) {
        throw new Error('AI response failed');
      }

      const data = await response.json();

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: data.message,
        role: 'assistant',
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);
      setAgentStatus('ready');
    } catch {
      toast.error('Bir hata oluştu. Lütfen tekrar deneyin.');
      setAgentStatus('idle');
    } finally {
      setIsLoading(false);
    }
  };

  const quickQuestions = entity?.type === 'artist'
    ? [
        `${entity?.name} kimdir?`,
        `Hangi dönemde yaşamıştır?`,
        `En önemli eserleri nelerdir?`,
        `Edebi kişiliği nasıldır?`,
        `Hangi akıma bağlıdır?`,
        `Hayatındaki önemli olaylar neler?`,
      ]
    : [
        `${entity?.name} neyi anlatıyor?`,
        `Eserin türü ve dönemi nedir?`,
        `Ana karakterler kimler?`,
        `Eserin edebi değeri nedir?`,
        `Yazarın bu eserdeki üslubu nasıl?`,
        `Hangi edebi akıma aittir?`,
      ];

  if (entityLoading) {
    return (
      <div className="pb-24">
        <section className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] px-10 max-sm:px-5 mt-20">
          <div className="flex flex-col items-center gap-4">
            <Image src={aiGif} alt="AI" width={64} height={64} className="rounded-2xl" unoptimized />
            <p className="ai-active-text text-lg font-medium">Yükleniyor...</p>
          </div>
        </section>
      </div>
    );
  }

  if (!entity) return null;

  return (
    <div className="pb-24 relative overflow-hidden">
      {/* Beta Badge */}
      <div className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center" aria-hidden="true">
        <span className="rotate-[-45deg]  text-[8rem] max-sm:text-[4rem] font-black tracking-widest uppercase opacity-10 select-none">
          BETA
        </span>
      </div>
      <section className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
        {/* Header */}
        <div className="flex flex-row items-center justify-between gap-4 mb-4 w-full">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.back()}
              className="p-2 rounded-xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 dark:hover:bg-white/10 hover:bg-black/10 transition-all hover:scale-105 active:scale-95"
            >
              <ArrowLeft size={20} className="dark:text-white text-neutral-900" />
            </button>
            <div className="flex items-center gap-3">
              {entity.image ? (
                <img
                  src={entity.image}
                  alt={entity.name}
                  className="w-10 h-10 rounded-xl object-cover border-2 dark:border-white/10 border-black/10"
                />
              ) : (
                <div className="w-10 h-10 rounded-xl ai-active flex items-center justify-center">
                  {entity.type === 'artist' ? <Feather size={20} className="text-white" /> : <BookOpen size={20} className="text-white" />}
                </div>
              )}
              <div>
                <h4 className="text-2xl max-sm:text-lg font-semibold dark:text-white text-neutral-900">
                  {entity.name}
                </h4>
                <p className="text-xs dark:text-neutral-400 text-neutral-500">
                  {entity.type === 'artist' ? 'Sanatçı' : 'Eser'}
                  {entity.type === 'artist' && entity.bookCount ? ` · ${entity.bookCount} eser` : ''}
                  {entity.type === 'book' && entity.artistName ? ` · ${entity.artistName}` : ''}
                  {entity.type === 'book' && entity.bookType ? ` · ${entity.bookType}` : ''}
                </p>
              </div>
            </div>
          </div>

          {/* Status Bar */}
          <motion.div
            className="dark:bg-white/5 bg-black/5 backdrop-blur-3xl border-2 ai-card-border rounded-3xl overflow-hidden max-sm:hidden"
            layout
            transition={{ type: 'tween', duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
          >
            <motion.div className="p-3 px-4" layout="position">
              <motion.div className="flex items-center gap-3" layout="position">
                <Image src={aiGif} alt="AI" width={24} height={24} className="rounded-lg" unoptimized />
                <div className="flex items-center gap-2">
                  <motion.div
                    className={`w-3 h-3 rounded-full ${
                      agentStatus === 'ready' ? 'bg-emerald-500' :
                      agentStatus === 'researching' ? 'bg-cyan-500' :
                      agentStatus === 'thinking' ? 'bg-blue-500' :
                      agentStatus === 'finalizing' ? 'bg-teal-500' :
                      'bg-gray-500'
                    }`}
                    animate={{
                      scale: isLoading ? [1, 1.06, 1] : 1,
                      opacity: isLoading ? [1, 0.8, 1] : 1,
                    }}
                    transition={{ duration: 2.2, repeat: isLoading ? Infinity : 0, ease: 'easeInOut', repeatType: 'reverse' }}
                  />
                  <motion.span
                    className="text-sm font-medium dark:text-white text-neutral-900"
                    key={agentStatus}
                    initial={{ opacity: 0, y: -1 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    {statusTexts[agentStatus]}
                  </motion.span>
                </div>
                <AnimatePresence mode="wait">
                  {isLoading && (
                    <motion.div
                      className="flex items-center gap-1"
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 8 }}
                      transition={{ duration: 0.2 }}
                    >
                      {[0, 0.15, 0.3].map((delay, i) => (
                        <motion.div
                          key={i}
                          className="w-1 h-1 bg-cyan-400 rounded-full"
                          animate={{ y: [0, -2, 0] }}
                          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut', delay, repeatType: 'reverse' }}
                        />
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>

        <div className="w-full flex flex-col gap-6">
          {/* Chat Card */}
          <div className="rounded-3xl ai-card dark:bg-white/5 bg-black/5 border-2 ai-card-border backdrop-blur-3xl overflow-hidden">
            {/* Messages Area */}
            <div
              ref={chatContainerRef}
              className="h-[600px] max-sm:h-[450px] p-6 overflow-y-auto space-y-4 scroll-smooth
                [&::-webkit-scrollbar]:w-2
                [&::-webkit-scrollbar-track]:bg-transparent
                [&::-webkit-scrollbar-thumb]:bg-white/20
                [&::-webkit-scrollbar-thumb]:rounded-full
                hover:[&::-webkit-scrollbar-thumb]:bg-white/10
                scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/20"
              style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255, 255, 255, 0.1) transparent' }}
            >
              <AnimatePresence>
                {messages.map((message) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 20, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -15, scale: 0.98 }}
                    transition={{ type: 'tween', duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
                    className={`flex items-start gap-3 ${message.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
                  >
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0 ${
                      message.role === 'user' ? '' : 'ai-active'
                    }`}>
                      {message.role === 'user' ? (
                        session?.user?.image ? (
                          <img src={session.user.image} alt="User" className="w-full h-full object-cover rounded-full" />
                        ) : (
                          <div className="w-full h-full dark:bg-white/10 bg-black/10 flex items-center justify-center rounded-full">
                            <User size={20} className="dark:text-white text-neutral-900" />
                          </div>
                        )
                      ) : (
                        <Sparkles size={20} className="text-white" />
                      )}
                    </div>

                    <div className={`max-w-[80%] p-4 rounded-3xl ${
                      message.role === 'user'
                        ? 'ai-active text-white'
                        : 'dark:bg-white/5 bg-black/5 backdrop-blur-sm dark:text-white text-neutral-900'
                    }`}>
                      <motion.div
                        className="text-sm leading-relaxed"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.1, duration: 0.25 }}
                      >
                        {message.role === 'assistant' ? (
                          <ReactMarkdown components={markdownComponents} remarkPlugins={[remarkGfm]}>
                            {message.content}
                          </ReactMarkdown>
                        ) : (
                          <p className="text-sm leading-relaxed whitespace-pre-wrap text-white">
                            {message.content}
                          </p>
                        )}
                      </motion.div>
                      <motion.div
                        className={`text-xs mt-2 ${
                          message.role === 'user' ? 'text-white/70' : 'dark:text-neutral-400 text-neutral-500'
                        }`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.2, duration: 0.2 }}
                      >
                        {message.timestamp.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                      </motion.div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {isLoading && (
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ type: 'tween', duration: 0.25 }}
                  className="flex items-start gap-3"
                >
                  <div className="w-10 h-10 rounded-full ai-active flex items-center justify-center flex-shrink-0">
                    <Image src={aiGif} alt="AI" width={24} height={24} className="rounded-full" unoptimized />
                  </div>
                  <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm p-4 rounded-3xl">
                    <div className="flex items-center gap-2">
                      {[0, 0.15, 0.3].map((delay, i) => (
                        <motion.div
                          key={i}
                          className="w-2 h-2 bg-cyan-500 rounded-full"
                          animate={{ y: [0, -3, 0] }}
                          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut', delay, repeatType: 'reverse' }}
                        />
                      ))}
                    </div>
                    <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-2">
                      {agentStatus === 'researching' && 'Veritabanı ve web kaynaklarından bilgi topluyorum...'}
                      {agentStatus === 'thinking' && 'Yanıtınızı hazırlıyorum...'}
                      {agentStatus === 'finalizing' && 'Son dokunuşları yapıyorum...'}
                    </p>
                  </div>
                </motion.div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 backdrop-blur-3xl border-t dark:border-white/5 border-black/5">
              <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={`${entity.name} hakkında bir soru sorun...`}
                  disabled={isLoading}
                  className="flex-1 p-3 rounded-xl border-2 dark:border-white/5 border-black/5 dark:bg-transparent bg-white dark:text-white text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all"
                  maxLength={500}
                />
                <Button
                  type="submit"
                  disabled={isLoading || !input.trim()}
                  className="p-6 ai-active text-white rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-50 disabled:cursor-not-allowed border-0"
                >
                  <Send size={18} />
                </Button>
              </form>
              <div className="text-xs dark:text-neutral-400 text-neutral-500 mt-2 text-center">
                AI hata yapabilir. Önemli bilgileri kontrol edin.
              </div>
            </div>
          </div>

          {/* Quick Questions */}
          <div>
            <h3 className="text-lg font-semibold dark:text-white text-neutral-900 mb-3 flex items-center gap-2">
              <Sparkles size={18} className="text-cyan-500" />
              Hızlı Sorular
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {quickQuestions.map((question, index) => (
                <button
                  key={index}
                  className="text-left p-3 text-sm dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-xl dark:text-white text-neutral-900 dark:hover:bg-white/10 hover:bg-black/10 hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => setInput(question)}
                  disabled={isLoading}
                >
                  {question}
                </button>
              ))}
            </div>
          </div>

          {/* Entity Info Card */}
          <div className="rounded-3xl ai-card dark:bg-white/5 bg-black/5 border-2 ai-card-border backdrop-blur-3xl p-6">
            <h3 className="text-lg font-semibold dark:text-white text-neutral-900 mb-4 flex items-center gap-2">
              <Globe size={18} className="text-cyan-500" />
              {entity.type === 'artist' ? 'Sanatçı Bilgisi' : 'Eser Bilgisi'}
            </h3>
            <div className="flex flex-col sm:flex-row gap-4">
              {entity.image && (
                <img
                  src={entity.image}
                  alt={entity.name}
                  className="w-24 h-24 rounded-2xl object-cover border-2 dark:border-white/10 border-black/10"
                />
              )}
              <div className="flex-1 space-y-2">
                <h4 className="font-medium dark:text-white text-neutral-900">{entity.name}</h4>
                {entity.content && (
                  <p className="text-sm dark:text-neutral-400 text-neutral-500 line-clamp-3">
                    {entity.content.replace(/<[^>]*>/g, '')}
                  </p>
                )}
                <div className="flex flex-wrap gap-2 mt-2">
                  {entity.type === 'artist' && (
                    <a
                      href={`/sanatci/${entity.id}`}
                      className="text-xs px-3 py-1.5 rounded-lg ai-active text-white hover:scale-105 active:scale-95 transition-all inline-flex items-center gap-1"
                    >
                      <Feather size={12} /> Sanatçı Sayfası
                    </a>
                  )}
                  {entity.type === 'book' && (
                    <>
                      <a
                        href={`/eser/${entity.id}`}
                        className="text-xs px-3 py-1.5 rounded-lg ai-active text-white hover:scale-105 active:scale-95 transition-all inline-flex items-center gap-1"
                      >
                        <BookOpen size={12} /> Eser Sayfası
                      </a>
                      {entity.artistName && (
                        <span className="text-xs px-3 py-1.5 rounded-lg dark:bg-white/5 bg-black/5 border dark:border-white/10 border-black/10 dark:text-white text-neutral-900 inline-flex items-center gap-1">
                          <Feather size={12} /> {entity.artistName}
                        </span>
                      )}
                    </>
                  )}
                  {entity.views !== undefined && (
                    <span className="text-xs px-3 py-1.5 rounded-lg dark:bg-white/5 bg-black/5 border dark:border-white/10 border-black/10 dark:text-neutral-400 text-neutral-500">
                      {entity.views} görüntülenme
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
