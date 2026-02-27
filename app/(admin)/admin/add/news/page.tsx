"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useRouter } from "next/navigation";
import BackButton from "@/components/BackButton";
import dynamic from "next/dynamic";
import "@uiw/react-md-editor/markdown-editor.css";
import "@uiw/react-markdown-preview/markdown.css";

const MDEditor = dynamic(
    () => import("@uiw/react-md-editor").then((mod) => mod.default),
    { ssr: false }
);

export default function AddNews() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        title: "",
        content: "",
        tags: "",
        image: "",
        slug: "",
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const res = await fetch("/api/admin/news", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(formData),
            });

            if (!res.ok) {
                throw new Error("Failed to create news");
            }

            router.push("/admin/manage/news");
            router.refresh();
        } catch (error) {
            console.error("Error creating news:", error);
            alert("Failed to create news");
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

    return (
        <div className="container mx-auto px-4 py-8">
            <div className='flex items-center mb-4'>
                <BackButton />
                <h1 className="text-4xl font-semibold mx-4">Yeni Haber Ekle</h1>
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
                        placeholder="Örnek Haber Başlığı"
                        required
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
                        value={formData.image}
                        onChange={handleChange}
                        placeholder="https://example.com/image.jpg"
                        className="bg-neutral-900 rounded-xl text-neutral-400"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium mb-2">
                        İçerik
                    </label>
                    <div data-color-mode="auto" className="mb-4">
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
                    {loading ? "Ekleniyor..." : "Haberi Ekle"}
                </Button>
            </form>
        </div>
    );
}
