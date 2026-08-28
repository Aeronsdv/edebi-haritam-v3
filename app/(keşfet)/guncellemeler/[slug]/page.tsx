'use client';

import ai from "@/public/ai.gif"
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowLeft,
  Calendar,
  Eye,
  Tag,
  Pin,
  Sparkles,
  Copy,
  Check
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { PageBreadcrumb } from '@/components/ui/PageBreadcrumb';
import { cn } from '@/lib/utils';
import Image from "next/image";

interface Update {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  category: string;
  version?: string;
  tags?: string;
  isPinned: boolean;
  views: number;
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    name: string;
    email: string;
    image?: string;
  };
}

const categoryColors: Record<string, string> = {
  FEATURE: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-400',
  BUGFIX: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-400',
  IMPROVEMENT: 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-400',
  DESIGN: 'bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-400',
  PERFORMANCE: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-400',
  SECURITY: 'bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-400',
  CONTENT: 'bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-500/20 dark:text-fuchsia-400',
  OTHER: 'bg-slate-100 text-slate-800 dark:bg-slate-500/20 dark:text-slate-400',
};

const categoryLabels: Record<string, string> = {
  FEATURE: 'Yeni Özellik',
  BUGFIX: 'Hata Düzeltme',
  IMPROVEMENT: 'İyileştirme',
  DESIGN: 'Tasarım',
  PERFORMANCE: 'Performans',
  SECURITY: 'Güvenlik',
  CONTENT: 'İçerik',
  OTHER: 'Diğer',
};

export default function GuncellemeDetayPage() {
  const params = useParams();
  const slug = params?.slug as string;

  const [update, setUpdate] = useState<Update | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [summarizing, setSummarizing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (slug) {
      fetchUpdate();
    }
  }, [slug]);

  useEffect(() => {
    if (update && !summary) {
      handleSummarize();
    }
  }, [update]);

  const fetchUpdate = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/updates?slug=${slug}`);
      if (!response.ok) throw new Error('Güncelleme bulunamadı');

      const data = await response.json();
      setUpdate(data.update);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const handleSummarize = async () => {
    if (!update) return;

    setSummarizing(true);
    try {
      const response = await fetch('/api/ai/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: update.content,
          maxLength: 300,
          context: 'güncelleme'
        })
      });

      if (!response.ok) throw new Error('Özet oluşturulamadı');

      const data = await response.json();
      setSummary(data.summary);
    } catch (err) {
      console.error('Özetleme hatası:', err);
      alert('Özet oluşturulurken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setSummarizing(false);
    }
  };

  const copyToClipboard = () => {
    if (summary) {
      navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600" />
        </div>
      </div>
    );
  }

  if (error || !update) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="p-8 text-center">
          <p className="text-red-600 dark:text-red-400 mb-4">
            {error || 'Güncelleme bulunamadı'}
          </p>
          <Button asChild variant="default">
            <Link href="/guncellemeler">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Güncellemelere Dön
            </Link>
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Navigation Breadcrumb Bar */}
      <PageBreadcrumb
        backHref="/guncellemeler"
        backTitle="Güncellemelere Dön"
        className="mb-6"
        items={[
          { label: "Güncellemeler", href: "/guncellemeler" },
          { label: update.title, isCurrent: true },
        ]}
      />

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Ana İçerik */}
        <div className="lg:col-span-8 order-2 lg:order-1">
          <Card className="p-6 md:p-8 border-2 dark:border-white/5 border-black/5 rounded-3xl dark:bg-white/5 bg-black/5">
            {/* Başlık Bölümü */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                {update.isPinned && (
                  <div className="flex items-center gap-2 text-orange-500 dark:text-orange-400">
                    <Pin className="h-4 w-4" />
                    <span className="text-sm font-medium">Öne Çıkan Güncelleme</span>
                  </div>
                )}

                {update.version && (
                  <div className="inline-block px-2 py-1 bg-black/5 dark:bg-white/5 rounded-md text-sm font-medium text-neutral-500 dark:text-neutral-400">
                    {update.version}
                  </div>
                )}
              </div>

              <h1 className="text-3xl md:text-4xl font-bold text-neutral-900 dark:text-white mb-4">
                {update.title}
              </h1>

              {/* Meta Bilgiler */}
              <div className="flex flex-wrap items-center gap-4 text-sm text-neutral-500 dark:text-neutral-400">
                <Badge className={cn('text-xs rounded-md py-1 px-2', categoryColors[update.category] || categoryColors.OTHER)}>
                  {categoryLabels[update.category] || update.category}
                </Badge>

                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {formatDate(update.publishedAt)}
                </div>

                <div className="flex items-center gap-1">
                  <Eye className="h-4 w-4" />
                  {update.views} görüntülenme
                </div>

                {update.author && (
                  <div className="flex items-center gap-2">
                    {update.author.image && (
                      <img
                        src={update.author.image}
                        alt={update.author.name}
                        className="w-6 h-6 rounded-full"
                      />
                    )}
                    <span>{update.author.name}</span>
                  </div>
                )}
              </div>

              {/* Etiketler */}
              {update.tags && (
                <div className="flex flex-wrap items-center gap-2 mt-4">
                  <Tag className="h-4 w-4 text-neutral-500 dark:text-neutral-400" />
                  {update.tags.split(',').map((tag, index) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-black/5 dark:bg-white/5 rounded-md text-xs text-neutral-500 dark:text-neutral-400"
                    >
                      {tag.trim()}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Özet */}
            {update.excerpt && (
              <div className="mb-6 p-4 bg-black/5 dark:bg-white/5 rounded-r-xl border-l-4 border-blue-500">
                <p className="text-gray-700 dark:text-gray-300 italic">
                  {update.excerpt}
                </p>
              </div>
            )}

            {/* Markdown İçerik */}
            <div className="prose prose-lg dark:prose-invert max-w-none">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  // Başlıklar
                  h1: ({ children, ...props }) => (
                    <h1 className="text-3xl md:text-4xl font-extrabold text-neutral-900 dark:text-white mt-10 mb-5 pb-3 border-b-2 border-neutral-200 dark:border-white/10 tracking-tight" {...props}>
                      {children}
                    </h1>
                  ),
                  h2: ({ children, ...props }) => (
                    <h2 className="text-2xl md:text-3xl font-extrabold text-neutral-900 dark:text-white mt-10 mb-4 tracking-tight" {...props}>
                      {children}
                    </h2>
                  ),
                  h3: ({ children, ...props }) => (
                    <h3 className="text-xl md:text-2xl font-bold text-neutral-900 dark:text-white mt-8 mb-3 tracking-tight" {...props}>
                      {children}
                    </h3>
                  ),
                  h4: ({ children, ...props }) => (
                    <h4 className="text-lg md:text-xl font-bold text-neutral-900 dark:text-white mt-6 mb-3" {...props}>
                      {children}
                    </h4>
                  ),
                  h5: ({ children, ...props }) => (
                    <h5 className="text-base md:text-lg font-semibold text-neutral-900 dark:text-white mt-5 mb-2" {...props}>
                      {children}
                    </h5>
                  ),
                  h6: ({ children, ...props }) => (
                    <h6 className="text-sm md:text-base font-semibold text-neutral-700 dark:text-neutral-300 mt-4 mb-2 uppercase tracking-wide" {...props}>
                      {children}
                    </h6>
                  ),

                  // Paragraf
                  p: ({ children, ...props }) => (
                    <p className="text-neutral-600 dark:text-neutral-300 leading-[1.8] mb-5 text-[15px]" {...props}>
                      {children}
                    </p>
                  ),

                  // Strong (Kalın)
                  strong: ({ children, ...props }) => (
                    <strong className="font-bold text-neutral-800 dark:text-white" {...props}>
                      {children}
                    </strong>
                  ),

                  // Em (İtalik)
                  em: ({ children, ...props }) => (
                    <em className="italic text-neutral-700 dark:text-neutral-200" {...props}>
                      {children}
                    </em>
                  ),

                  // Link
                  a: ({ children, href, ...props }) => (
                    <a
                      href={href}
                      className="text-blue-500 dark:text-blue-400 hover:text-blue-400 dark:hover:text-blue-300 underline decoration-blue-500/30 hover:decoration-blue-500 underline-offset-4 font-medium transition-all duration-200"
                      target="_blank"
                      rel="noopener noreferrer"
                      {...props}
                    >
                      {children}
                    </a>
                  ),

                  code: ({ children, className }: any) => {
                    const isInline = !className;
                    if (isInline) {
                      return (
                        <code className="bg-neutral-200 dark:bg-neutral-800 px-[7px] py-[3px] rounded-md text-[13px] font-mono text-neutral-800 dark:text-neutral-200 border border-neutral-300 dark:border-neutral-700">
                          {children}
                        </code>
                      );
                    }
                    return children;
                  },

                  // Code Block
                  pre: ({ children, ...props }: any) => (
                    <pre
                      className="p-5 my-6 bg-[#1a1b26] dark:bg-[#0d1117] rounded-xl overflow-x-auto border border-neutral-200 dark:border-neutral-800 shadow-lg"
                      {...props}
                    >
                      <code className="text-neutral-100 text-sm font-mono leading-relaxed">
                        {children}
                      </code>
                    </pre>
                  ),

                  // Blockquote
                  blockquote: ({ children, ...props }) => (
                    <blockquote
                      className="border-l-4 border-blue-500 dark:border-blue-400 pl-5 py-3 my-6 bg-blue-50 dark:bg-blue-500/10 rounded-r-xl text-[15px] text-neutral-700 dark:text-neutral-300 italic"
                    >
                      {children}
                    </blockquote>
                  ),

                  // Unordered List
                  ul: ({ children, ...props }) => (
                    <ul className="list-disc list-outside ml-6 my-5 space-y-2.5 text-neutral-600 dark:text-neutral-300" {...props}>
                      {children}
                    </ul>
                  ),

                  // Ordered List
                  ol: ({ children, ...props }) => (
                    <ol className="list-decimal list-outside ml-6 my-5 space-y-2.5 text-neutral-600 dark:text-neutral-300" {...props}>
                      {children}
                    </ol>
                  ),

                  // List Item
                  li: ({ children, ...props }) => (
                    <li className="leading-[1.8] text-[15px] text-neutral-600 dark:text-neutral-300 marker:text-neutral-400 dark:marker:text-neutral-500" {...props}>
                      {children}
                    </li>
                  ),

                  // Horizontal Rule
                  hr: ({ ...props }) => (
                    <hr className="my-10 border-t border-neutral-200 dark:border-neutral-800" {...props} />
                  ),

                  table: ({ children }: any) => (
                    <div className="overflow-x-auto my-6 rounded-xl border border-neutral-200 dark:border-neutral-800">
                      <table className="w-full border-collapse">
                        {children}
                      </table>
                    </div>
                  ),
                  thead: ({ children }: any) => (
                    <thead className="bg-neutral-100 dark:bg-white/5">
                      {children}
                    </thead>
                  ),
                  tbody: ({ children }: any) => (
                    <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                      {children}
                    </tbody>
                  ),
                  tr: ({ children }: any) => (
                    <tr className="hover:bg-neutral-50 dark:hover:bg-white/5 transition-colors duration-150">
                      {children}
                    </tr>
                  ),
                  th: ({ children }: any) => (
                    <th className="px-4 py-3 text-left text-[13px] font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider border-r border-neutral-200 dark:border-neutral-800 last:border-r-0">
                      {children}
                    </th>
                  ),
                  td: ({ children }: any) => (
                    <td className="px-4 py-3 text-sm text-neutral-600 dark:text-neutral-300 border-r border-neutral-200 dark:border-neutral-800 last:border-r-0">
                      {children}
                    </td>
                  ),

                  // Image
                  img: ({ src, alt, ...props }) => (
                    <img
                      src={src}
                      alt={alt}
                      className="rounded-xl shadow-lg my-8 max-w-full h-auto border border-neutral-200 dark:border-neutral-800"
                      {...props}
                    />
                  ),

                  // Checkbox (for task lists)
                  input: ({ type, checked, ...props }: any) => {
                    if (type === 'checkbox') {
                      return (
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled
                          className="mr-2 h-4 w-4 rounded border-neutral-300 text-blue-600 focus:ring-blue-500"
                          {...props}
                        />
                      );
                    }
                    return <input type={type} {...props} />;
                  },
                }}
              >
                {update.content}
              </ReactMarkdown>
            </div>
          </Card>
        </div>

        {/* Yan Panel */}
        <div className="lg:col-span-4 order-1 lg:order-2">
          <div className="sticky top-4 space-y-6">
            {/* AI Özet */}
            <Card className="p-6 border-2 dark:border-white/5 border-black/5 rounded-3xl dark:bg-white/5 bg-black/5">
              <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-blue-500" />
                Özet
              </h3>

              {!summary ? (
                <Button
                  onClick={handleSummarize}
                  disabled={summarizing}
                  className="w-full"
                  variant="default"
                >
                  {summarizing ? (
                    <>
                      <Image src={ai} alt="AI" className="h-5 w-5 mr-2" />
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2" />
                      Özetle
                    </>
                  )}
                </Button>
              ) : (
                <div>
                  <div className="p-4 bg-blue-100 dark:bg-blue-500/20 rounded-xl text-sm text-blue-800 dark:text-blue-400 mb-3">
                    {summary}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={copyToClipboard}
                      size="sm"
                      variant="default"
                      className="flex-1 rounded-xl"
                    >
                      {copied ? (
                        <>
                          <Check className="h-4 w-4 mr-2" />
                          Kopyalandı
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4 mr-2" />
                          Kopyala
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}

              <p className="text-xs text-justify text-neutral-500 dark:text-neutral-400 mt-3">
                Edebi AI, güncelleme içeriğini otomatik olarak özetler.
              </p>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
