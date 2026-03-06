'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Send, Bot, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { useSession } from 'next-auth/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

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

const statusColors: Record<AgentStatus, string> = {
  idle: 'bg-gray-500',
  ready: 'bg-green-500',
  researching: 'bg-blue-500',
  thinking: 'bg-yellow-500',
  finalizing: 'bg-purple-500'
};

export default function EdebiAsistanPage() {
  const { data: session } = useSession();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [agentStatus, setAgentStatus] = useState<AgentStatus>('ready');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Custom markdown components
  const markdownComponents = {
    h1: ({children}: any) => <h1 className="text-xl font-bold dark:text-white mb-3 border-b border-white/10 pb-2">{children}</h1>,
    h2: ({children}: any) => <h2 className="text-lg font-semibold dark:text-white mb-3 mt-4">{children}</h2>,
    h3: ({children}: any) => <h3 className="text-base font-medium dark:text-white mb-2 mt-3">{children}</h3>,
    h4: ({children}: any) => <h4 className="text-sm font-medium dark:text-white mb-2 mt-2">{children}</h4>,
    h5: ({children}: any) => <h5 className="text-sm font-medium dark:text-white mb-1 mt-2">{children}</h5>,
    h6: ({children}: any) => <h6 className="text-xs font-medium dark:text-white mb-1 mt-2">{children}</h6>,
    p: ({children}: any) => <p className="text-sm leading-relaxed dark:text-white mb-3 last:mb-0">{children}</p>,
    strong: ({children}: any) => <strong className="font-semibold dark:text-white">{children}</strong>,
    em: ({children}: any) => <em className="italic dark:text-white">{children}</em>,
    del: ({children}: any) => <del className="line-through dark:text-white opacity-70">{children}</del>,
    hr: () => <hr className="border-white/20 my-4" />,
    ul: ({children}: any) => <ul className="list-disc list-inside space-y-1 mb-3 ml-4">{children}</ul>,
    ol: ({children}: any) => <ol className="list-decimal list-inside space-y-1 mb-3 ml-4">{children}</ol>,
    li: ({children}: any) => <li className="text-sm dark:text-white leading-relaxed">{children}</li>,
    blockquote: ({children}: any) => (
      <blockquote className="border-l-4 border-blue-500 pl-4 py-2 dark:bg-white/5 bg-black/5 rounded-r-lg text-sm dark:text-white mb-3 italic">
        {children}
      </blockquote>
    ),
    code: ({children, className}: any) => {
      const isInline = !className;
      if (isInline) {
        return (
          <code className="bg-white/15 px-2 py-1 rounded text-xs font-mono text-blue-200 border border-white/10">
            {children}
          </code>
        );
      }
      return children;
    },
    pre: ({children}: any) => (
      <pre className="bg-white/10 p-4 rounded-lg text-xs font-mono text-blue-200 overflow-x-auto mb-3 border border-white/10">
        {children}
      </pre>
    ),
    a: ({href, children}: any) => (
      <a 
        href={href} 
        target="_blank" 
        rel="noopener noreferrer"
        className="text-blue-300 hover:text-blue-200 underline decoration-blue-300/50 hover:decoration-blue-200 transition-colors"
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
          className="max-w-full h-auto rounded-lg border border-white/10"
          loading="lazy"
        />
        {alt && <p className="text-xs text-neutral-400 mt-1 text-center italic">{alt}</p>}
      </div>
    ),
    // Table components
    table: ({children}: any) => (
      <div className="overflow-x-auto my-4">
        <table className="w-full border-collapse border border-white/20 rounded-lg overflow-hidden bg-white/5">
          {children}
        </table>
      </div>
    ),
    thead: ({children}: any) => (
      <thead className="bg-white/15">
        {children}
      </thead>
    ),
    tbody: ({children}: any) => (
      <tbody className="divide-y divide-white/10">
        {children}
      </tbody>
    ),
    tr: ({children}: any) => (
      <tr className="hover:bg-white/10 transition-colors duration-200">
        {children}
      </tr>
    ),
    th: ({children}: any) => (
      <th className="px-4 py-3 text-left text-sm font-semibold dark:text-white border-r border-white/10 last:border-r-0 bg-white/5">
        {children}
      </th>
    ),
    td: ({children}: any) => (
      <td className="px-4 py-3 text-sm dark:text-white border-r border-white/10 last:border-r-0">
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
            className="mr-2 rounded border-white/20 bg-white/10 text-blue-500 focus:ring-blue-500"
            readOnly
          />
        );
      }
      return null;
    },
    // Details/Summary for expandable content
    details: ({children, open}: any) => (
      <details className="border border-white/20 rounded-lg p-3 mb-3 bg-white/5" open={open}>
        {children}
      </details>
    ),
    summary: ({children}: any) => (
      <summary className="cursor-pointer font-medium dark:text-white hover:text-blue-300 transition-colors">
        {children}
      </summary>
    ),
    // Mark/highlight text
    mark: ({children}: any) => (
      <mark className="bg-yellow-300/30 text-yellow-100 px-1 rounded">
        {children}
      </mark>
    ),
    // Keyboard key styling
    kbd: ({children}: any) => (
      <kbd className="bg-white/20 border border-white/30 rounded px-1.5 py-0.5 text-xs font-mono dark:text-white">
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      content: input.trim(),
      role: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Status updates simulation
      setAgentStatus('researching');
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setAgentStatus('thinking');
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      setAgentStatus('finalizing');
      await new Promise(resolve => setTimeout(resolve, 800));

      const response = await fetch('/api/ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: input.trim(),
          conversationHistory: messages.slice(-5) // Son 5 mesajı gönder
        }),
      });

      if (!response.ok) {
        throw new Error('AI response failed');
      }      const data = await response.json();

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: data.message,
        role: 'assistant',
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);
      
      setAgentStatus('ready');
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Bir hata oluştu. Lütfen tekrar deneyin.');
      setAgentStatus('idle');
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <div className="pb-24">
      <section id="hero" className="flex flex-col mx-auto items-center justify-center max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5 max-2xl:mt-20">
        {/* Header */}
        <div className="flex flex-row items-center justify-between gap-4 mb-4 w-full">
          <div className="flex flex-col items-start">
            <h4 className="text-4xl font-semibold dark:text-white text-neutral-900 text-center">
              Edebi Asistan
            </h4>
          </div>
            {/* Status Bar */}             
            <motion.div 
            className="dark:bg-white/5 bg-black/5 backdrop-blur-3xl border-2 dark:border-white/5 border-black/5 rounded-3xl overflow-hidden"
            layout
            transition={{ 
              type: "tween", 
              duration: 0.4,
              ease: [0.25, 0.46, 0.45, 0.94]
            }}
            style={{
              willChange: "auto",
              transform: "translateZ(0)",
              backfaceVisibility: "hidden"
            }}
          >
            <motion.div 
              className="p-4"
              layout="position"
              transition={{ 
                type: "tween", 
                duration: 0.35,
                ease: [0.25, 0.46, 0.45, 0.94]
              }}
              style={{
                willChange: "transform",
                transform: "translateZ(0)"
              }}
            >
              <motion.div 
                className="flex items-center justify-center gap-4"
                layout="position"
                transition={{
                  type: "tween",
                  duration: 0.3,
                  ease: [0.25, 0.46, 0.45, 0.94]
                }}
                style={{
                  willChange: "transform",
                  transform: "translateZ(0)"
                }}
              >
                <div className="flex items-center gap-2">                    
                  <motion.div 
                    className={`w-4 h-4 rounded-full ${statusColors[agentStatus]}`}
                    animate={{ 
                      scale: isLoading ? [1, 1.06, 1] : 1,
                      opacity: isLoading ? [1, 0.8, 1] : 1
                    }}
                    transition={{ 
                      duration: 2.2, 
                      repeat: isLoading ? Infinity : 0,
                      ease: "easeInOut",
                      repeatType: "reverse"
                    }}
                    style={{
                      willChange: isLoading ? "transform, opacity" : "auto",
                      transform: "translateZ(0)",
                      backfaceVisibility: "hidden"
                    }}
                  />                  
                  <motion.span 
                    className="text-sm font-medium dark:text-white text-neutral-900"
                    key={agentStatus}
                    initial={{ opacity: 0, y: -1, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ 
                      type: "tween", 
                      duration: 0.25,
                      ease: [0.25, 0.46, 0.45, 0.94]
                    }}
                    style={{
                      willChange: "transform, opacity",
                      transform: "translateZ(0)",
                      backfaceVisibility: "hidden"
                    }}
                  >
                    {statusTexts[agentStatus]}
                  </motion.span>
                </div>                
                <AnimatePresence mode="wait">
                  {isLoading && (                      
                    <motion.div 
                      className="flex items-center gap-2 text-xs dark:text-neutral-400 text-neutral-500"
                      initial={{ opacity: 0, x: -8, scale: 0.98 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: 8, scale: 0.98 }}
                      transition={{ 
                        type: "tween", 
                        duration: 0.2,
                        ease: [0.25, 0.46, 0.45, 0.94]
                      }}
                      style={{
                        willChange: "transform, opacity",
                        transform: "translateZ(0)",
                        backfaceVisibility: "hidden"
                      }}
                    ><div className="flex gap-1">                        
                    <motion.div 
                          className="w-1 h-1 dark:bg-neutral-400 bg-neutral-500 rounded-full"
                          animate={{ y: [0, -2, 0] }}
                          transition={{ 
                            duration: 1.6, 
                            repeat: Infinity, 
                            ease: "easeInOut",
                            delay: 0,
                            repeatType: "reverse"
                          }}
                          style={{ 
                            willChange: "transform",
                            transform: "translateZ(0)",
                            backfaceVisibility: "hidden"
                          }}
                        />
                        <motion.div 
                          className="w-1 h-1 dark:bg-neutral-400 bg-neutral-500 rounded-full"
                          animate={{ y: [0, -2, 0] }}
                          transition={{ 
                            duration: 1.6, 
                            repeat: Infinity, 
                            ease: "easeInOut",
                            delay: 0.2,
                            repeatType: "reverse"
                          }}
                          style={{ 
                            willChange: "transform",
                            transform: "translateZ(0)",
                            backfaceVisibility: "hidden"
                          }}
                        />
                        <motion.div 
                          className="w-1 h-1 dark:bg-neutral-400 bg-neutral-500 rounded-full"
                          animate={{ y: [0, -2, 0] }}
                          transition={{ 
                            duration: 1.6, 
                            repeat: Infinity, 
                            ease: "easeInOut",
                            delay: 0.4,
                            repeatType: "reverse"
                          }}
                          style={{ 
                            willChange: "transform",
                            transform: "translateZ(0)",
                            backfaceVisibility: "hidden"
                          }}
                        />
                      </div>                      
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>                
              <AnimatePresence mode="wait">
                {(agentStatus === 'researching' || agentStatus === 'thinking' || agentStatus === 'finalizing') && (                  
                  <motion.div 
                    key={agentStatus}
                    className="mt-3 text-xs text-center dark:text-neutral-400 text-neutral-500"
                    initial={{ 
                      opacity: 0, 
                      y: 8,
                      scale: 0.98
                    }}
                    animate={{ 
                      opacity: 1, 
                      y: 0,
                      scale: 1
                    }}
                    exit={{ 
                      opacity: 0, 
                      y: -8,
                      scale: 0.98
                    }}
                    transition={{ 
                      type: "tween",
                      duration: 0.25,
                      ease: [0.25, 0.46, 0.45, 0.94]
                    }}
                    style={{
                      willChange: "transform, opacity",
                      transform: "translateZ(0)",
                      backfaceVisibility: "hidden"
                    }}
                  >
                    {agentStatus === 'researching' && 'Site verileri ve web kaynaklarından bilgi topluyorum...'}
                    {agentStatus === 'thinking' && 'Yanıtınızı hazırlayıp en uygun bilgiyi sunuyorum...'}
                    {agentStatus === 'finalizing' && 'Yanıtı düzenleyip size sunuyorum...'}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        </div>
        <div className='w-full flex flex-col gap-8'>          
          {/* Chat Card */}
          <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl overflow-hidden">
            {/* Messages Area */}            
            <div 
              ref={chatContainerRef}
              className="h-[600px] p-6 overflow-y-auto space-y-4 scroll-smooth
                [&::-webkit-scrollbar]:w-2
                [&::-webkit-scrollbar]:h-2
                [&::-webkit-scrollbar-track]:bg-transparent
                [&::-webkit-scrollbar-track]:rounded-full
                [&::-webkit-scrollbar-thumb]:bg-white/20
                [&::-webkit-scrollbar-thumb]:rounded-full
                [&::-webkit-scrollbar-thumb]:border-transparent
                hover:[&::-webkit-scrollbar-thumb]:bg-white/10
                [&::-webkit-scrollbar-corner]:bg-transparent
                scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/20 hover:scrollbar-thumb-white/10"
              style={{
                scrollbarWidth: 'thin',
                scrollbarColor: 'rgba(255, 255, 255, 0.1) transparent'
              }}
            >
              <AnimatePresence>
                {messages.map((message) => (                
                  <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 20, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -15, scale: 0.98 }}
                  transition={{
                    type: "tween",
                    duration: 0.3,
                    ease: [0.25, 0.46, 0.45, 0.94]
                  }}
                  style={{
                    willChange: "transform, opacity",
                    transform: "translateZ(0)",
                    backfaceVisibility: "hidden"
                  }}
                  className={`flex items-start gap-3 ${
                    message.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >                    
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center overflow-hidden ${
                      message.role === 'user' 
                        ? 'dark:text-white text-neutral-900' 
                        : 'bg-blue-500 dark:text-white text-white'
                    }`}>
                      {message.role === 'user' ? (
                        session?.user?.image ? (
                          <img 
                            src={session.user.image} 
                            alt="User Avatar"
                            className="w-full h-full object-cover rounded-full"
                          />
                        ) : (
                          <User size={20} />
                        )
                      ) : (
                        <Bot size={20} />
                      )}
                    </div>
                      <div className={`max-w-[80%] p-4 rounded-3xl ${
                      message.role === 'user'
                        ? 'bg-blue-500 dark:text-white text-white'
                        : 'dark:bg-white/5 bg-black/5 backdrop-blur-sm dark:text-white text-neutral-900'
                    }`}>                        <motion.div 
                        className="text-sm leading-relaxed"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ 
                          delay: 0.1, 
                          duration: 0.25,
                          ease: "easeOut"
                        }}
                        style={{
                          willChange: "opacity",
                          transform: "translateZ(0)"
                        }}
                      >                        {message.role === 'assistant' ? (
                          <ReactMarkdown 
                            components={markdownComponents}
                            remarkPlugins={[remarkGfm]}
                          >
                            {message.content}
                          </ReactMarkdown>
                        ) : (
                          <p className="text-sm leading-relaxed whitespace-pre-wrap dark:text-white">
                            {message.content}
                          </p>
                        )}
                      </motion.div>
                      <motion.div 
                        className={`text-xs mt-2 ${
                          message.role === 'user' ? 'text-blue-100' : 'dark:text-neutral-400 text-neutral-500'
                        }`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ 
                          delay: 0.2, 
                          duration: 0.2,
                          ease: "easeOut"
                        }}
                        style={{
                          willChange: "opacity",
                          transform: "translateZ(0)"
                        }}
                      >
                        {message.timestamp.toLocaleTimeString('tr-TR', { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </motion.div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
                {isLoading && (
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    type: "tween",
                    duration: 0.25,
                    ease: [0.25, 0.46, 0.45, 0.94]
                  }}
                  style={{
                    willChange: "transform, opacity",
                    transform: "translateZ(0)",
                    backfaceVisibility: "hidden"
                  }}
                  className="flex items-start gap-3"
                >
                  <div className="w-8 h-8 rounded-full bg-blue-500 dark:text-white text-white flex items-center justify-center">
                    <Bot size={16} />
                  </div>                 
                  <div className="dark:bg-white/5 bg-black/5 backdrop-blur-sm dark:border-white/5 border-black/5 p-4 rounded-lg">
                    <div className="flex items-center gap-2">
                      <motion.div 
                        className="w-2 h-2 bg-blue-500 rounded-full"
                        animate={{ y: [0, -3, 0] }}
                        transition={{ 
                          duration: 1.4, 
                          repeat: Infinity, 
                          ease: "easeInOut",
                          delay: 0,
                          repeatType: "reverse"
                        }}
                        style={{
                          willChange: "transform",
                          transform: "translateZ(0)",
                          backfaceVisibility: "hidden"
                        }}
                      />
                      <motion.div 
                        className="w-2 h-2 bg-blue-500 rounded-full"
                        animate={{ y: [0, -3, 0] }}
                        transition={{ 
                          duration: 1.4, 
                          repeat: Infinity, 
                          ease: "easeInOut",
                          delay: 0.15,
                          repeatType: "reverse"
                        }}
                        style={{
                          willChange: "transform",
                          transform: "translateZ(0)",
                          backfaceVisibility: "hidden"
                        }}
                      />
                      <motion.div 
                        className="w-2 h-2 bg-blue-500 rounded-full"
                        animate={{ y: [0, -3, 0] }}
                        transition={{ 
                          duration: 1.4, 
                          repeat: Infinity, 
                          ease: "easeInOut",
                          delay: 0.3,
                          repeatType: "reverse"
                        }}
                        style={{
                          willChange: "transform",
                          transform: "translateZ(0)",
                          backfaceVisibility: "hidden"
                        }}
                      />
                    </div>
                  </div>
                </motion.div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 backdrop-blur-3xl">
              <form onSubmit={handleSubmit} className="flex items-center justify-center gap-2">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Sorunuzu yazın... (örn: Harita nasıl kullanılır?)"
                  disabled={isLoading}
                  className="flex-1 p-3 rounded-xl border-2 dark:border-white/5 border-black/5 dark:bg-transparent bg-white dark:text-white text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  maxLength={500}
                />
                <Button 
                  type="submit" 
                  disabled={isLoading || !input.trim()}
                  className="p-6 !bg-blue-600 hover:!bg-blue-700 dark:text-white text-white rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
                >
                  <Send size={18} />
                </Button>
              </form>
              <div className="text-xs dark:text-neutral-400 text-neutral-500 mt-2 text-center">
               Edebi Asistan hata yapabilir. Önemli bilgileri kontrol edin.
              </div>
            </div>
          </div>            {/* Quick Questions */}
          <div>
            <h3 className="text-xl font-semibold dark:text-white text-neutral-900 mb-4">💡 Hızlı Sorular</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 ">
              {[
                "Edebi Haritam sitesi ne işe yarar?",
                "Haritada sanatçıları nasıl bulabilirim?",
                "Eser arama nasıl yapılır?",
                "Nasıl koleksiyon oluşturabilirim?",
                "Edebi rota planlaması nedir?",
                "Haritada hangi bilgiler var?",
                "Site üye olmadan kullanılabilir mi?",
                "Sanatçı profilleri neyi içerir?",
                "Eserler hangi kategorilerde?",
                "Haritada şehir bazında arama yapabilir miyim?",
                "İnteraktif harita nasıl çalışır?",
                "Site mobil cihazlarda kullanılabilir mi?",
                "Yeni içerikler nasıl eklenir?",
                "Hangi dönemlere ait eserler var?",
                "Edebi geziler nasıl planlanır?"
              ].map((question, index) => (
                <button
                  key={index}
                  className="text-left justify-start h-auto p-3 text-sm dark:bg-white/5 bg-black/5 border-2 dark:border-white/10 border-black/10 rounded-xl dark:text-white text-neutral-900 dark:hover:bg-white/10 hover:bg-black/10 hover:border-white/10 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
                  onClick={() => setInput(question)}
                  disabled={isLoading}
                >
                  {question}
                </button>
              ))}
            </div>
          </div>

          {/* Features */}
          <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl p-6">
            <h3 className="text-xl font-semibold dark:text-white text-neutral-900 mb-6">🚀 AI Asistan Özellikleri</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                    🗺️
                  </div>
                  <div>
                    <h4 className="font-medium dark:text-white text-neutral-900 mb-1">Site Rehberi</h4>
                    <p className="text-sm dark:text-neutral-400 text-neutral-500">Site haritası ve sayfalar hakkında detaylı bilgi</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-green-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                    🔍
                  </div>
                  <div>
                    <h4 className="font-medium dark:text-white text-neutral-900 mb-1">Akıllı Arama</h4>
                    <p className="text-sm dark:text-neutral-400 text-neutral-500">Site içi ve web araması ile kapsamlı sonuçlar</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                    📚
                  </div>
                  <div>
                    <h4 className="font-medium dark:text-white text-neutral-900 mb-1">İçerik Bilgisi</h4>
                    <p className="text-sm dark:text-neutral-400 text-neutral-500">Sanatçılar, eserler ve koleksiyonlar hakkında bilgi</p>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-yellow-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                    📍
                  </div>
                  <div>
                    <h4 className="font-medium dark:text-white text-neutral-900 mb-1">Lokasyon Bilgisi</h4>
                    <p className="text-sm dark:text-neutral-400 text-neutral-500">Şehir bazında sanatçı ve eser bilgileri</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-red-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                    📈
                  </div>
                  <div>
                    <h4 className="font-medium dark:text-white text-neutral-900 mb-1">Trend Analizi</h4>
                    <p className="text-sm dark:text-neutral-400 text-neutral-500">Popüler içerikler ve istatistikler</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-indigo-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                    🌐
                  </div>
                  <div>
                    <h4 className="font-medium dark:text-white text-neutral-900 mb-1">Web Araştırması</h4>
                    <p className="text-sm dark:text-neutral-400 text-neutral-500">Güncel edebiyat bilgileri için web araması</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
