"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useEffect, useState } from "react";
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

// Params artık Promise olduğu için interface'i güncelliyoruz
interface PageProps {
    params: Promise<{ id: string }>;
}

export default function EditNews({ params }: PageProps) {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [newsId, setNewsId] = useState<string>("");
    const [formData, setFormData] = useState<NewsData>({
        title: "",
        content: "",
        tags: "",
        image: "",
        slug: "",
    });

    // params'ı resolve etmek için useEffect kullanıyoruz
    useEffect(() => {
        const resolveParams = async () => {
            const resolvedParams = await params;
            setNewsId(resolvedParams.id);
        };
        resolveParams();
    }, [params]);

    // newsId set edildikten sonra fetchNews çalıştırıyoruz
    useEffect(() => {
        if (newsId) {
            fetchNews();
        }
    }, [newsId]);

    const fetchNews = async () => {
        try {
            const res = await fetch(`/api/admin/news/${newsId}`);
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
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const res = await fetch(`/api/admin/news/${newsId}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(formData),
            });

            if (!res.ok) {
                throw new Error("Failed to update news");
            }

            router.push("/admin/news");
            router.refresh();
        } catch (error) {
            console.error("Error updating news:", error);
            alert("Failed to update news");
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement>
    ) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleContentChange = (value?: string) => {
        setFormData((prev) => ({
            ...prev,
            content: value || "",
        }));
    };

    if (loading || !newsId) {
        return <div className="p-4">Yükleniyor...</div>;
    }

    return (
        <div className="container mx-auto px-4 py-8">
            <div className='flex items-center mb-4'>
                <BackButton />
                <h1 className="text-4xl font-semibold mx-4">Haber Düzenle</h1>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                    <label className="block text-sm font-medium mb-2">
                        Başlık
                    </label>
                    <Input
                        name="title"
                        value={formData.title}
                        onChange={handleChange}
                        required
                        placeholder="Örnek Haber Başlığı"
                        className="bg-neutral-900 rounded-xl text-neutral-400"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium mb-2">
                        URL Slug
                    </label>
                    <Input
                        name="slug"
                        value={formData.slug}
                        onChange={handleChange}
                        required
                        placeholder="ornek-haber-basligi"
                        className="bg-neutral-900 rounded-xl text-neutral-400"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium mb-2">
                        Etiketler (virgülle ayırın)
                    </label>
                    <Input
                        name="tags"
                        value={formData.tags}
                        onChange={handleChange}
                        required
                        placeholder="edebiyat, roman, şiir"
                        className="bg-neutral-900 rounded-xl text-neutral-400"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium mb-2">
                        Görsel URL (opsiyonel)
                    </label>
                    <Input
                        name="image"
                        value={formData.image || ""}
                        onChange={handleChange}
                        placeholder="https://example.com/image.jpg"
                        className="bg-neutral-900 rounded-xl text-neutral-400"                        
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium mb-2">
                        İçerik
                    </label>                    
                    <div data-color-mode="dark" className="mb-4 markdown-wrapper">
                        <MDEditor
                            value={formData.content}
                            onChange={handleContentChange}
                            height={500}
                            preview="live"
                            hideToolbar={false}
                            enableScroll={true}
                            textareaProps={{
                                placeholder: "Haber içeriğini markdown formatında yazın..."
                            }}
                        />
                    </div>
                </div>

                <Button type="submit" disabled={loading} className="w-full">
                    {loading ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
                </Button>
            </form>
        </div>
    );
}