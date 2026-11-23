"use client";

import dynamic from "next/dynamic";
import "@uiw/react-markdown-preview/markdown.css";

const MarkdownPreview = dynamic(() => import("@uiw/react-markdown-preview").then((mod) => mod.default), { ssr: false });

interface NewsContentProps {
  content: string;
}

/** Haber metni: renk ve yazı tipi, sitenin okuma stili (`.artist-markdown.reading`) üzerinden gelir. */
export default function NewsContent({ content }: NewsContentProps) {
  return <MarkdownPreview source={content} className="!bg-transparent !p-0" />;
}
