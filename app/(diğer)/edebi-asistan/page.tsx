'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Send, Bot, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';

interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
}

type AgentStatus = 'idle' | 'ready' | 'researching' | 'thinking' | 'finalizing';

const statusTexts: Record<AgentStatus, string> = {
  idle: '💤 Boşta',
  ready: '✅ Hazır',
  researching: '🔍 Araştırıyor',
  thinking: '🤔 Düşünüyor',
  finalizing: '✨ Son dokunuşları yapıyor'
};

const statusColors: Record<AgentStatus, string> = {
  idle: 'bg-gray-500',
  ready: 'bg-green-500',
  researching: 'bg-blue-500',
  thinking: 'bg-yellow-500',
  finalizing: 'bg-purple-500'
};

export default function EdebiAsistanPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      content: 'Merhaba! Ben Edebi Haritam AI Asistanınızım. Size nasıl yardımcı olabilirim? Sitemizdeki sayfalar, eserler, sanatçılar hakkında sorularınızı yanıtlayabilirim.',
      role: 'assistant',
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [agentStatus, setAgentStatus] = useState<AgentStatus>('ready');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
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

      const response = await fetch('/api/ai-agent', {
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
      
      // Eğer arama sonuçları varsa, bunları da göster
      if (data.searchResults && data.searchResults.total > 0) {
        setTimeout(() => {
          const searchMessage: Message = {
            id: (Date.now() + 2).toString(),
            content: `🔍 **Site içi arama sonuçları:**\n\n${data.searchResults.artists.length > 0 ? `**Sanatçılar:**\n${data.searchResults.artists.map((a: any) => `• ${a.name}`).join('\n')}\n\n` : ''}${data.searchResults.books.length > 0 ? `**Eserler:**\n${data.searchResults.books.map((b: any) => `• ${b.name}`).join('\n')}\n\n` : ''}${data.searchResults.collections.length > 0 ? `**Koleksiyonlar:**\n${data.searchResults.collections.map((c: any) => `• ${c.title}`).join('\n')}` : ''}`,
            role: 'assistant',
            timestamp: new Date()
          };
          setMessages(prev => [...prev, searchMessage]);
        }, 500);
      }

      // Web arama sonuçları varsa göster
      if (data.webResults && data.webResults.length > 0) {
        setTimeout(() => {
          const webMessage: Message = {
            id: (Date.now() + 3).toString(),
            content: `🌐 **Web arama sonuçları:**\n\n${data.webResults.map((result: any) => `• **${result.title}**\n  ${result.snippet}\n  🔗 ${result.url}\n`).join('\n')}`,
            role: 'assistant',
            timestamp: new Date()
          };
          setMessages(prev => [...prev, webMessage]);
        }, 1000);
      }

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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            🤖 Edebi Asistan
          </h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Edebi Haritam&apos;ın yapay zeka asistanı ile tanışın. Site içeriği, eserler, 
            sanatçılar ve daha fazlası hakkında sorularınızı yanıtlayabilirim.
          </p>
            {/* Status Bar */}
          <div className="mt-6 bg-white rounded-lg p-4 shadow-sm border">
            <div className="flex items-center justify-center gap-4">
              <div className="flex items-center gap-3">
                <div className={`w-4 h-4 rounded-full ${statusColors[agentStatus]} ${isLoading ? 'animate-pulse' : ''}`}></div>
                <span className="text-sm font-medium text-gray-700">
                  {statusTexts[agentStatus]}
                </span>
              </div>
              {isLoading && (
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <div className="flex gap-1">
                    <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                  <span>İşleniyor...</span>
                </div>
              )}
            </div>
            {agentStatus === 'researching' && (
              <div className="mt-2 text-xs text-center text-gray-500">
                Site verileri ve web kaynaklarından bilgi topluyorum...
              </div>
            )}
            {agentStatus === 'thinking' && (
              <div className="mt-2 text-xs text-center text-gray-500">
                Yanıtınızı hazırlayıp en uygun bilgiyi sunuyorum...
              </div>
            )}
            {agentStatus === 'finalizing' && (
              <div className="mt-2 text-xs text-center text-gray-500">
                Yanıtı düzenleyip size sunuyorum...
              </div>
            )}
          </div>
        </div>

        <Card className="h-[600px] flex flex-col">
          {/* Messages Area */}
          <div className="flex-1 p-6 overflow-y-auto space-y-4">
            <AnimatePresence>
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className={`flex items-start gap-3 ${
                    message.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    message.role === 'user' 
                      ? 'bg-blue-500 text-white' 
                      : 'bg-purple-500 text-white'
                  }`}>
                    {message.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                  </div>
                  
                  <div className={`max-w-[80%] p-4 rounded-lg ${
                    message.role === 'user'
                      ? 'bg-blue-500 text-white'
                      : 'bg-white border shadow-sm'
                  }`}>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {message.content}
                    </p>
                    <div className={`text-xs mt-2 ${
                      message.role === 'user' ? 'text-blue-100' : 'text-gray-500'
                    }`}>
                      {message.timestamp.toLocaleTimeString('tr-TR', { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            
            {isLoading && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-start gap-3"
              >
                <div className="w-8 h-8 rounded-full bg-purple-500 text-white flex items-center justify-center">
                  <Bot size={16} />
                </div>
                <div className="bg-white border shadow-sm p-4 rounded-lg">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </motion.div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="border-t p-4">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Sorunuzu yazın... (örn: Harita nasıl kullanılır?)"
                disabled={isLoading}
                className="flex-1"
                maxLength={500}
              />
              <Button 
                type="submit" 
                disabled={isLoading || !input.trim()}
                className="px-6"
              >
                <Send size={18} />
              </Button>
            </form>
            <div className="text-xs text-gray-500 mt-2 text-center">
              AI asistanı siteniz hakkında bilgi sahibidir ve web araması yapabilir
            </div>
          </div>
        </Card>        {/* Quick Questions */}
        <div className="mt-8">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">💡 Hızlı Sorular</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              "Harita nasıl kullanılır?",
              "İstanbul'daki sanatçılar kimler?",
              "Koleksiyonlar nasıl oluşturulur?",
              "Eser ekleme nasıl yapılır?",
              "Rota planlama özelliği nedir?",
              "Admin paneli nasıl çalışır?",
              "Nazım Hikmet'i ara",
              "Popüler eserler hangileri?",
              "Web'de Türk edebiyatını araştır",
              "Site istatistikleri neler?",
              "Yeni eklenen kitaplar",
              "En çok görüntülenen koleksiyonlar"
            ].map((question, index) => (
              <Button
                key={index}
                variant="outline"
                className="text-left justify-start h-auto p-3 text-sm hover:bg-blue-50 hover:border-blue-300 transition-all"
                onClick={() => setInput(question)}
                disabled={isLoading}
              >
                {question}
              </Button>
            ))}
          </div>
        </div>

        {/* Features */}
        <div className="mt-8 bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">🚀 AI Asistan Özellikleri</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  🗺️
                </div>
                <div>
                  <h4 className="font-medium text-gray-800">Site Rehberi</h4>
                  <p className="text-sm text-gray-600">Site haritası ve sayfalar hakkında detaylı bilgi</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  🔍
                </div>
                <div>
                  <h4 className="font-medium text-gray-800">Akıllı Arama</h4>
                  <p className="text-sm text-gray-600">Site içi ve web araması ile kapsamlı sonuçlar</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  📚
                </div>
                <div>
                  <h4 className="font-medium text-gray-800">İçerik Bilgisi</h4>
                  <p className="text-sm text-gray-600">Sanatçılar, eserler ve koleksiyonlar hakkında bilgi</p>
                </div>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-yellow-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  📍
                </div>
                <div>
                  <h4 className="font-medium text-gray-800">Lokasyon Bilgisi</h4>
                  <p className="text-sm text-gray-600">Şehir bazında sanatçı ve eser bilgileri</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  📈
                </div>
                <div>
                  <h4 className="font-medium text-gray-800">Trend Analizi</h4>
                  <p className="text-sm text-gray-600">Popüler içerikler ve istatistikler</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  🌐
                </div>
                <div>
                  <h4 className="font-medium text-gray-800">Web Araştırması</h4>
                  <p className="text-sm text-gray-600">Güncel edebiyat bilgileri için web araması</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
