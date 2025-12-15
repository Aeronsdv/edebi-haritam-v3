"use client";

import { useState, useRef, useEffect } from "react";
import { Image as ImageIcon, Hash, BarChart3, SendHorizontal, X, Loader2, Plus, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { createPost, getHashtagSuggestions } from "@/app/actions/community";
import Image from "next/image";
import { useRouter } from "next/navigation";

export default function CreatePost({ 
  user,
  onPostCreated
}: { 
  user: { name: string; username?: string; initials: string; image?: string | null };
  onPostCreated?: () => void;
}) {
  const [content, setContent] = useState("");
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [suggestions, setSuggestions] = useState<{ id: string; name: string; count: number }[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [cursorPosition, setCursorPosition] = useState(0);
  const [activeTagWord, setActiveTagWord] = useState<string | null>(null);
  
  // Image state
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Poll state
  const [showPoll, setShowPoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState(["", ""]);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();

  // Handle Text Change & Hashtag Detection
  const handleContentChange = async (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setContent(val);
    const pos = e.target.selectionStart;
    setCursorPosition(pos);

    // Detect hashtag being typed
    const left = val.slice(0, pos);
    const words = left.split(/\s/);
    const currentWord = words[words.length - 1];

    if (currentWord.startsWith("#")) {
      setActiveTagWord(currentWord);
      const query = currentWord.slice(1);
      if (query.length > 0) {
        const results = await getHashtagSuggestions(query);
        setSuggestions(results);
        setShowSuggestions(true);
      } else {
        setSuggestions([]);
        setShowSuggestions(false);
      }
    } else {
      setShowSuggestions(false);
      setActiveTagWord(null);
    }
  };

  const insertHashtag = (tag: string) => {
    if (!activeTagWord) return;
    
    const before = content.slice(0, content.lastIndexOf(activeTagWord));
    const after = content.slice(content.lastIndexOf(activeTagWord) + activeTagWord.length);
    const newContent = `${before}#${tag} ${after}`;
    
    setContent(newContent);
    setShowSuggestions(false);
    setActiveTagWord(null);
    textareaRef.current?.focus();
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const uploadImage = async (): Promise<string | null> => {
    if (!selectedImage) return null;

    const formData = new FormData();
    formData.append("image", selectedImage);
    formData.append("entityId", "temp-post"); // Temporary ID
    formData.append("entityType", "POST");
    formData.append("purpose", "content");

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        return data.url;
      }
      return null;
    } catch (error) {
      console.error("Upload failed", error);
      return null;
    }
  };

  const handleSubmit = async () => {
    if (!content.trim() && !selectedImage) return;
    
    setIsSubmitting(true);
    setIsUploading(true);

    try {
      // 1. Upload Image if exists
      let imageUrl = null;
      if (selectedImage) {
        imageUrl = await uploadImage();
        if (!imageUrl) {
          alert("Resim yüklenemedi.");
          setIsSubmitting(false);
          setIsUploading(false);
          return;
        }
      }
      setIsUploading(false);

      // 2. Extract all hashtags from content
      // Regex to find #word
      const extractedHashtags = content.match(/#[a-zA-Z0-9_ğüşıöçĞÜŞİÖÇ]+/g) || [];

      // 3. Create Post
      const result = await createPost({
        content,
        image: imageUrl || undefined,
        hashtags: extractedHashtags as string[],
        poll: showPoll && pollQuestion && pollOptions.filter(o => o.trim()).length >= 2 ? {
          question: pollQuestion,
          options: pollOptions.filter(o => o.trim()),
          expiresIn: 1 // default 1 day
        } : undefined
      });

      if (result.success) {
        // Reset form
        setContent("");
        setSelectedImage(null);
        setImagePreview(null);
        setShowPoll(false);
        setPollQuestion("");
        setPollOptions(["", ""]);
        router.refresh(); 
        if (onPostCreated) onPostCreated();
      } else {
        alert("Post oluşturulamadı.");
      }
    } catch (error) {
      console.error(error);
      alert("Bir hata oluştu.");
    } finally {
      setIsSubmitting(false);
      setIsUploading(false);
    }
  };

  // Poll Helpers
  const addPollOption = () => {
    if (pollOptions.length < 5) {
      setPollOptions([...pollOptions, ""]);
    }
  };

  const updatePollOption = (index: number, val: string) => {
    const newOptions = [...pollOptions];
    newOptions[index] = val;
    setPollOptions(newOptions);
  };

  const removePollOption = (index: number) => {
    if (pollOptions.length > 2) {
      setPollOptions(pollOptions.filter((_, i) => i !== index));
    }
  };

  return (
    <div className="rounded-3xl border-2 border-black/5 dark:border-white/5 dark:bg-white/5 bg-black/5 p-6 flex flex-col gap-5 backdrop-blur-lg shadow-lg shadow-black/5">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-semibold text-lg">
          {user.initials}
        </div>
        <div className="flex flex-col">
          <span className="text-xs uppercase tracking-widest text-neutral-500 dark:text-neutral-400">Hızlı paylaşımlar</span>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">Gözlemlerini, kaynak önerilerini veya rota güncellemelerini toplulukla paylaş.</p>
        </div>
      </div>

      <div className="relative rounded-2xl dark:bg-white/5 bg-black/5 px-4 py-3">
        <textarea
          ref={textareaRef}
          value={content}
          onChange={handleContentChange}
          className="w-full bg-transparent resize-none outline-none text-base text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 min-h-[120px]"
          placeholder="Bugün İstanbul'un hangi köşesinde edebiyatla karşılaştın?"
          aria-label="Topluluk paylaşımı yaz"
        />

        {/* Hashtag Suggestions */}
        <AnimatePresence>
          {showSuggestions && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="absolute left-0 bottom-full mb-2 w-64 bg-white dark:bg-neutral-900 rounded-xl shadow-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden z-20"
            >
              <div className="p-2 text-xs font-semibold text-neutral-500 dark:text-neutral-400 border-b border-neutral-200 dark:border-neutral-800">
                Önerilen Etiketler
              </div>
              <ul className="max-h-48 overflow-y-auto">
                {suggestions.map((tag) => (
                  <li key={tag.id}>
                    <button
                      type="button"
                      onClick={() => insertHashtag(tag.name)}
                      className="w-full text-left px-3 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 flex justify-between items-center group"
                    >
                      <span className="text-sm font-medium text-blue-600 dark:text-blue-400">#{tag.name}</span>
                      <span className="text-xs text-neutral-400">{tag.count} post</span>
                    </button>
                  </li>
                ))}
                {suggestions.length === 0 && (
                  <li className="px-3 py-2 text-sm text-neutral-500 italic">
                    Yeni etiket oluşturulacak...
                  </li>
                )}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Image Preview */}
        {imagePreview && (
          <div className="mt-4 relative rounded-xl overflow-hidden group">
             <div className="relative h-64 w-full">
              <Image 
                src={imagePreview} 
                alt="Preview" 
                fill
                className="object-cover"
              />
            </div>
            <button
              onClick={() => {
                setSelectedImage(null);
                setImagePreview(null);
              }}
              className="absolute top-2 right-2 p-1 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/70"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Poll Creator */}
        {showPoll && (
           <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            className="mt-4 border-t border-neutral-200 dark:border-neutral-800 pt-4"
           >
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-semibold">Anket Oluştur</span>
                <button onClick={() => setShowPoll(false)} className="text-neutral-500 hover:text-red-500">
                  <X size={16} />
                </button>
              </div>
              <input
                type="text"
                placeholder="Soru sor..."
                value={pollQuestion}
                onChange={(e) => setPollQuestion(e.target.value)}
                className="w-full bg-transparent border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-sm mb-3 outline-none focus:border-blue-500"
              />
              <div className="space-y-2">
                {pollOptions.map((opt, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      type="text"
                      placeholder={`Seçenek ${idx + 1}`}
                      value={opt}
                      onChange={(e) => updatePollOption(idx, e.target.value)}
                      className="flex-1 bg-transparent border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500"
                    />
                    {pollOptions.length > 2 && (
                       <button onClick={() => removePollOption(idx)} className="text-neutral-400 hover:text-red-500">
                         <Trash2 size={16} />
                       </button>
                    )}
                  </div>
                ))}
              </div>
              {pollOptions.length < 5 && (
                <button 
                  onClick={addPollOption}
                  className="mt-2 text-sm text-blue-500 flex items-center gap-1 hover:text-blue-600"
                >
                  <Plus size={16} /> Seçenek Ekle
                </button>
              )}
           </motion.div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <input
            type="file"
            accept="image/*"
            className="hidden"
            ref={fileInputRef}
            onChange={handleImageSelect}
          />
          <button 
            type="button" 
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 dark:font-medium hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
          >
            <ImageIcon className="w-4 h-4" />
            Görsel
          </button>

          <button 
            type="button" 
            onClick={() => {
              setContent(prev => prev + " #");
              textareaRef.current?.focus();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 dark:font-medium hover:scale-105 active:scale-95 active:rounded-3xl transition-all"
          >
            <Hash className="w-4 h-4" />
            Etiket
          </button>

          <button 
            type="button"
            onClick={() => setShowPoll(!showPoll)} 
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all hover:scale-105 active:scale-95 active:rounded-3xl ${showPoll ? 'bg-blue-600 text-white' : 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 dark:font-medium'}`}
          >
            <BarChart3 className="w-4 h-4" />
            Anket
          </button>

        </div>

        <div className="flex items-center justify- gap-3">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting || (!content.trim() && !selectedImage)}
            className="inline-flex items-center gap-2 bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-semibold hover:scale-105 active:scale-95 active:rounded-3xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                 <Loader2 className="w-4 h-4 animate-spin" />
                 {isUploading ? 'Yükleniyor...' : 'Paylaşılıyor...'}
              </>
            ) : (
              <>
                Paylaş
                <SendHorizontal className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

