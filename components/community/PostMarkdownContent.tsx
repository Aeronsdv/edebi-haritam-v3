"use client";

import React, { memo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Quote } from "lucide-react";

interface PostMarkdownContentProps {
  content: string;
  className?: string;
}

/**
 * Text node parser to turn #hashtags and @mentions into clickable interactive links.
 */
function renderTextWithTags(text: string): React.ReactNode {
  if (!text || typeof text !== "string") return text;
  
  const tagRegex = /(#[a-zA-Z0-9ığüşöçİĞÜŞÖÇ_]+|@[a-zA-Z0-9ığüşöçİĞÜŞÖÇ_.-]+)/g;
  if (!tagRegex.test(text)) {
    return text;
  }

  const parts = text.split(tagRegex);
  return parts.map((part, index) => {
    if (part.startsWith("#")) {
      const tag = part.substring(1);
      return (
        <a
          key={index}
          href={`/topluluk?tag=${encodeURIComponent(tag)}`}
          onClick={(e) => {
            e.stopPropagation();
          }}
          className="text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 font-semibold hover:underline transition-colors"
        >
          {part}
        </a>
      );
    }

    if (part.startsWith("@")) {
      const username = part.substring(1);
      return (
        <a
          key={index}
          href={`/kullanicilar/${encodeURIComponent(username)}`}
          onClick={(e) => {
            e.stopPropagation();
          }}
          className="text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 font-semibold hover:underline transition-colors"
        >
          {part}
        </a>
      );
    }

    return part;
  });
}

function recursivelyTransformChildren(children: React.ReactNode): React.ReactNode {
  if (typeof children === "string") {
    return renderTextWithTags(children);
  }
  if (Array.isArray(children)) {
    return children.map((child, i) => (
      <React.Fragment key={i}>
        {recursivelyTransformChildren(child)}
      </React.Fragment>
    ));
  }
  return children;
}

export const PostMarkdownContent: React.FC<PostMarkdownContentProps> = memo(({
  content,
  className = "",
}) => {
  if (!content) return null;

  return (
    <div className={`post-markdown-root ${className} text-neutral-800 dark:text-neutral-200`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children }) => (
            <p className="my-1.5 leading-relaxed text-sm sm:text-[14.5px] text-neutral-800 dark:text-neutral-200 break-words first:mt-0 last:mb-0">
              {recursivelyTransformChildren(children)}
            </p>
          ),
          h1: ({ children }) => (
            <h1 className="mt-3 mb-2 text-base sm:text-lg font-black tracking-tight text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <span className="inline-block w-1.5 h-4 bg-blue-500 rounded-full shrink-0" />
              <span>{recursivelyTransformChildren(children)}</span>
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="mt-2.5 mb-1.5 text-sm sm:text-base font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
              <span className="inline-block w-1.5 h-3.5 bg-blue-500/70 rounded-full shrink-0" />
              <span>{recursivelyTransformChildren(children)}</span>
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-2 mb-1 text-sm font-bold text-neutral-850 dark:text-neutral-200">
              {recursivelyTransformChildren(children)}
            </h3>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-2.5 relative overflow-hidden rounded-2xl border-l-4 border-blue-500 bg-gradient-to-r from-blue-500/10 via-blue-500/5 to-transparent dark:from-blue-400/15 dark:via-blue-400/5 dark:to-transparent px-4 py-2.5 text-sm text-neutral-800 dark:text-neutral-200 shadow-sm">
              <div className="flex items-start gap-2.5">
                <Quote size={16} className="text-blue-500 shrink-0 mt-1 opacity-75" />
                <div className="flex-1 font-serif italic text-xs sm:text-[13.5px] leading-relaxed">
                  {children}
                </div>
              </div>
            </blockquote>
          ),
          strong: ({ children }) => (
            <strong className="font-bold text-neutral-950 dark:text-white">
              {recursivelyTransformChildren(children)}
            </strong>
          ),
          em: ({ children }) => (
            <em className="italic font-serif text-neutral-850 dark:text-neutral-200">
              {recursivelyTransformChildren(children)}
            </em>
          ),
          del: ({ children }) => (
            <del className="line-through text-neutral-400 dark:text-neutral-500">
              {recursivelyTransformChildren(children)}
            </del>
          ),
          ul: ({ children }) => (
            <ul className="my-2 space-y-1 pl-4 list-disc marker:text-blue-500 text-sm text-neutral-800 dark:text-neutral-200">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="my-2 space-y-1 pl-4 list-decimal marker:text-blue-500 text-sm font-medium text-neutral-800 dark:text-neutral-200">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="text-xs sm:text-sm text-neutral-800 dark:text-neutral-200 leading-relaxed">
              {recursivelyTransformChildren(children)}
            </li>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 font-semibold underline underline-offset-2 decoration-blue-500/40 hover:decoration-blue-500 transition-colors"
            >
              {children}
            </a>
          ),
          hr: () => (
            <hr className="my-3.5 border-t border-black/10 dark:border-white/10" />
          ),
          code: ({ inline, className: codeClassName, children, ...props }: any) => {
            const isInline = inline ?? (!String(children).includes("\n") && !codeClassName);
            if (isInline) {
              return (
                <code
                  className="rounded-md bg-black/5 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[12px] text-blue-600 dark:text-blue-400 border border-black/5 dark:border-white/10 font-semibold"
                  {...props}
                >
                  {children}
                </code>
              );
            }
            return (
              <div className="my-3 overflow-hidden rounded-2xl border border-black/10 dark:border-white/10 bg-neutral-950 text-neutral-100 shadow-md">
                <div className="flex items-center justify-between px-3.5 py-1.5 bg-neutral-900 border-b border-neutral-800 text-[10px] font-mono text-neutral-400">
                  <span>Metin / Kod Bloğu</span>
                </div>
                <pre className="p-3.5 overflow-x-auto text-xs font-mono leading-relaxed">
                  <code>{children}</code>
                </pre>
              </div>
            );
          },
          table: ({ children }) => (
            <div className="my-3 overflow-x-auto rounded-2xl border border-black/10 dark:border-white/10">
              <table className="w-full text-xs text-left border-collapse">
                {children}
              </table>
            </div>
          ),
          th: ({ children }) => (
            <th className="bg-black/5 dark:bg-white/5 px-3.5 py-2 font-bold border-b border-black/10 dark:border-white/10 text-neutral-900 dark:text-neutral-100">
              {recursivelyTransformChildren(children)}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-3.5 py-2 border-b border-black/5 dark:border-white/5 text-neutral-700 dark:text-neutral-300">
              {recursivelyTransformChildren(children)}
            </td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
});

PostMarkdownContent.displayName = "PostMarkdownContent";
