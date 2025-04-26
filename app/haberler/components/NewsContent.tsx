"use client";

import dynamic from "next/dynamic";
import "@uiw/react-markdown-preview/markdown.css";

const MarkdownPreview = dynamic(
    () => import("@uiw/react-markdown-preview").then((mod) => mod.default),
    { ssr: false }
);

interface NewsContentProps {
    content: string;
}

export default function NewsContent({ content }: NewsContentProps) {    
    return (
        <div className="prose prose-lg dark:prose-invert max-w-none">            
        <MarkdownPreview 
                source={content}
                wrapperElement={{
                    "data-color-mode": "dark",
                    style: { backgroundColor: "transparent" }
                }}
                style={{ 
                    backgroundColor: "transparent",
                    fontFamily: "Montserrat, sans-serif"
                }}
            />
        </div>
    );
}
