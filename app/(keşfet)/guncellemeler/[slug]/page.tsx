'use client';

import ai from "@/public/ai.gif"
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowLeft, Calendar, Check, ChevronLeft, Copy, Eye, Pin, Sparkles, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';
import Image from "next/image";
import { promptSignInIfNeeded } from "@/lib/sign-in-prompt";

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
  const { toast } = useToast();

  useEffect(() => {
    if (slug) {
      fetchUpdate();
    }
  }, [slug]);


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
      if (await promptSignInIfNeeded(response)) return;

      if (!response.ok) throw new Error('Özet oluşturulamadı');

      const data = await response.json();
      setSummary(data.summary);
    } catch (err) {
      console.error('Özetleme hatası:', err);
      toast({ variant: 'destructive', title: 'Özet oluşturulamadı', description: 'Biraz sonra tekrar deneyin.' });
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
      <div className="mx-auto max-w-3xl animate-pulse px-5 pt-14">
        <div className="mx-auto h-4 w-32 rounded-full bg-black/[0.06] dark:bg-white/[0.07]" />
        <div className="mx-auto mt-4 h-12 w-3/4 rounded-2xl bg-black/[0.07] dark:bg-white/[0.08]" />
        <div className="mt-12 space-y-3">
          {[90, 82, 74, 66, 58].map((w) => (
            <div key={w} className={`h-4 rounded-full bg-black/[0.05] dark:bg-white/[0.05] ${w === 90 ? 'w-[90%]' : w === 82 ? 'w-[82%]' : w === 74 ? 'w-[74%]' : w === 66 ? 'w-[66%]' : 'w-[58%]'}`} />
          ))}
        </div>
      </div>
    );
  }

  if (error || !update) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-5 py-32 text-center">
        <Sparkles className="size-8 text-neutral-400" strokeWidth={1.5} />
        <h1 className="mt-4 text-2xl font-semibold tracking-[-0.02em]">Güncelleme bulunamadı</h1>
        <p className="mt-1 text-[15px] text-neutral-500">{error || 'Kaldırılmış olabilir.'}</p>
        <Link href="/guncellemeler" className="press mt-6 inline-flex h-10 items-center rounded-full bg-neutral-900 px-5 text-[14px] font-medium text-white dark:bg-white dark:text-neutral-900">
          Tüm yenilikler
        </Link>
      </div>
    );
  }

  const tags = (update.tags ?? '').split(',').map((t) => t.trim()).filter(Boolean);
  const minutes = Math.max(1, Math.ceil(update.content.split(/\s+/).length / 200));

  return (
    <article className="pb-24">
      <header className="mx-auto max-w-3xl px-5 pt-8 text-center lg:pt-14">
        <div className="flex flex-wrap items-center justify-center gap-2 text-[13px]">
          <Link href="/guncellemeler" className="font-semibold uppercase tracking-[0.08em] text-blue-600 hover:underline dark:text-blue-400">
            Yenilikler
          </Link>
          {update.version && <span className="rounded-full bg-neutral-900 px-2.5 py-0.5 font-semibold tabular-nums text-white dark:bg-white dark:text-neutral-900">v{update.version}</span>}
          <span className="rounded-full bg-black/[0.05] px-2.5 py-0.5 font-medium text-neutral-600 dark:bg-white/[0.08] dark:text-neutral-300">{categoryLabels[update.category] ?? 'Diğer'}</span>
        </div>
        <h1 className="mt-4 text-balance text-4xl font-semibold leading-[1.08] tracking-[-0.04em] sm:text-[50px]">{update.title}</h1>
        <p className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[14px] text-neutral-500">
          <span className="font-medium text-neutral-800 dark:text-neutral-200">{update.author?.name || 'Edebî Haritam'}</span>
          <span>·</span>
          <time>{formatDate(update.publishedAt || update.createdAt)}</time>
          <span>·</span>
          <span>{minutes} dk okuma</span>
          <span>·</span>
          <span className="flex items-center gap-1"><Eye className="size-3.5" /> {update.views}</span>
        </p>
      </header>

      <div className="mx-auto mt-10 max-w-2xl px-5">
        {/* İsteğe bağlı AI özeti */}
        <div className="mb-10 overflow-hidden rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.08] dark:bg-white/[0.03]">
          {summary ? (
            <div className="p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-[12.5px] font-semibold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-400">
                  <Sparkles className="size-4" /> Kısaca
                </p>
                <button onClick={copyToClipboard} className="flex items-center gap-1.5 text-[13px] font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white">
                  {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? 'Kopyalandı' : 'Kopyala'}
                </button>
              </div>
              <p className="mt-2 text-[15.5px] leading-relaxed text-neutral-700 dark:text-neutral-300">{summary}</p>
            </div>
          ) : (
            <button onClick={handleSummarize} disabled={summarizing} className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-black/[0.02] disabled:opacity-70 dark:hover:bg-white/[0.03]">
              <span className="flex size-10 items-center justify-center rounded-full bg-blue-600/10 text-blue-600 dark:bg-blue-400/15 dark:text-blue-400">
                {summarizing ? <Image src={ai} alt="" width={20} height={20} unoptimized /> : <Sparkles className="size-5" />}
              </span>
              <span className="flex-1">
                <span className="block text-[15px] font-medium">{summarizing ? 'Özetleniyor…' : 'Yapay zekâ ile özetle'}</span>
                <span className="block text-[13px] text-neutral-500">Uzun notu birkaç cümlede okuyun.</span>
              </span>
            </button>
          )}
        </div>

        <div className="text-[17px] leading-[1.75] text-neutral-700 dark:text-neutral-300">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              h1: ({ children }) => <h2 className="mb-4 mt-12 text-[28px] font-semibold leading-tight tracking-[-0.03em] text-neutral-900 dark:text-white">{children}</h2>,
              h2: ({ children }) => <h2 className="mb-4 mt-12 text-[26px] font-semibold leading-tight tracking-[-0.03em] text-neutral-900 dark:text-white">{children}</h2>,
              h3: ({ children }) => <h3 className="mb-3 mt-10 text-[21px] font-semibold leading-snug tracking-[-0.02em] text-neutral-900 dark:text-white">{children}</h3>,
              h4: ({ children }) => <h4 className="mb-2 mt-8 text-[18px] font-semibold text-neutral-900 dark:text-white">{children}</h4>,
              p: ({ children }) => <p className="mb-5">{children}</p>,
              strong: ({ children }) => <strong className="font-semibold text-neutral-900 dark:text-white">{children}</strong>,
              a: ({ children, href }) => (
                <a href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-blue-600 underline decoration-blue-600/30 underline-offset-4 hover:decoration-blue-600 dark:text-blue-400">
                  {children}
                </a>
              ),
              ul: ({ children }) => <ul className="mb-6 list-disc space-y-2 pl-6 marker:text-neutral-400">{children}</ul>,
              ol: ({ children }) => <ol className="mb-6 list-decimal space-y-2 pl-6 marker:text-neutral-400">{children}</ol>,
              li: ({ children }) => <li className="pl-1">{children}</li>,
              hr: () => <hr className="my-10 border-black/[0.08] dark:border-white/[0.1]" />,
              blockquote: ({ children }) => <blockquote className="my-6 border-l-2 border-blue-600 pl-5 text-neutral-600 dark:text-neutral-400">{children}</blockquote>,
              code: ({ children }) => <code className="rounded-md bg-black/[0.05] px-1.5 py-0.5 font-mono text-[0.9em] dark:bg-white/[0.08]">{children}</code>,
              img: ({ src, alt }) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={typeof src === 'string' ? src : ''} alt={alt ?? ''} className="my-8 w-full rounded-[20px]" />
              ),
              table: ({ children }) => (
                <div className="my-6 overflow-x-auto rounded-2xl border border-black/[0.06] dark:border-white/[0.08]">
                  <table className="w-full text-[15px]">{children}</table>
                </div>
              ),
              th: ({ children }) => <th className="border-b border-black/[0.06] px-4 py-2.5 text-left font-semibold dark:border-white/[0.08]">{children}</th>,
              td: ({ children }) => <td className="border-b border-black/[0.04] px-4 py-2.5 dark:border-white/[0.05]">{children}</td>,
            }}
          >
            {update.content}
          </ReactMarkdown>
        </div>

        {tags.length > 0 && (
          <div className="mt-12 flex flex-wrap gap-2 border-t border-black/[0.06] pt-6 dark:border-white/[0.08]">
            {tags.map((t) => (
              <span key={t} className="inline-flex h-8 items-center rounded-full bg-black/[0.04] px-3.5 text-[13px] font-medium text-neutral-600 dark:bg-white/[0.06] dark:text-neutral-300">
                #{t}
              </span>
            ))}
          </div>
        )}

        <Link href="/guncellemeler" className="mt-10 inline-flex items-center gap-1 text-[15px] font-medium text-blue-600 hover:underline dark:text-blue-400">
          <ChevronLeft className="size-4" /> Tüm yenilikler
        </Link>
      </div>
    </article>
  );
}
