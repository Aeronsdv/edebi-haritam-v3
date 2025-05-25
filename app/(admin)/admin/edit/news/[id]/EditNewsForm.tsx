"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import BackButton from "@/components/BackButton";
import dynamic from "next/dynamic";
import "@uiw/react-md-editor/markdown-editor.css";
import "@uiw/react-markdown-preview/markdown.css";

const MDEditor = dynamic(
    () => import("@uiw/react-md-editor").then((mod) => mod.default),
    { ssr: false }
);

interface NewsData {
    title: string;
    content: string;
    tags: string;
    image: string | null;
    slug: string;
}

export default function EditNewsForm({ id }: { id: string }) {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState<NewsData>({
        title: "",
        content: "",
        tags: "",
        image: "",
        slug: "",
    });

    const fetchNews = useCallback(async () => {
        try {
            const res = await fetch(`/api/admin/news/${id}`);
            if (!res.ok) throw new Error("Failed to fetch news");
            const data = await res.json();
            setFormData({
                title: data.title,
                content: data.content,
                tags: data.tags,
                image: data.image || "",
                slug: data.slug,
            });
        } catch (error) {
            console.error("Error fetching news:", error);
            alert("Failed to fetch news");
            router.push("/admin/manage/news");
        } finally {
            setLoading(false);
        }
    }, [id, router]);

    useEffect(() => {
        fetchNews();
    }, [fetchNews]);

    // ... rest of your component code
}
