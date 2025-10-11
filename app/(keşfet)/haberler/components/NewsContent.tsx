"use client";

import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import "@uiw/react-markdown-preview/markdown.css";

const MarkdownPreview = dynamic(
    () => import("@uiw/react-markdown-preview").then((mod) => mod.default),
    { ssr: false }
);

interface NewsContentProps {
    content: string;
}

export default function NewsContent({ content }: NewsContentProps) {
    const { theme, systemTheme } = useTheme();

    const currentTheme = theme === 'system' ? systemTheme : theme;
    const isDark = currentTheme === 'dark';
    
    return (
        <div className="prose prose-lg dark:prose-invert max-w-none">            
            <MarkdownPreview 
                source={content}
                wrapperElement={{
                    "data-color-mode": isDark ? "dark" : "light",
                    style: { backgroundColor: "transparent" }
                }}
                style={{ 
                    backgroundColor: "transparent",
                    fontFamily: "Montserrat, sans-serif",
                    color: isDark ? "#e5e5e5" : "#171717"
                }}
            />
        </div>
    );
}
