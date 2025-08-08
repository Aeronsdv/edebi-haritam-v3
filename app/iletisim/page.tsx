"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import MDEditor from "@uiw/react-md-editor";
import { useToast } from "@/components/ui/use-toast";
import { motion } from "framer-motion";
import { MessageCircle, Clock } from "lucide-react";

const ALL_CATEGORIES = [
  { value: "GENERAL", label: "Genel İletişim" },
  { value: "FEEDBACK", label: "Geri Bildirim" },
  { value: "REQUEST", label: "İstek" },
  { value: "COMPLAINT", label: "Şikayet" },
];

const PUBLIC_CATEGORIES = [
  { value: "FEEDBACK", label: "Geri Bildirim" },
  { value: "REQUEST", label: "İstek" },
  { value: "COMPLAINT", label: "Şikayet" },
];

export default function ContactPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Kullanıcının giriş durumuna göre kategorileri belirle
  const availableCategories = session ? ALL_CATEGORIES : PUBLIC_CATEGORIES;
  const defaultCategory = session ? "GENERAL" : "FEEDBACK";
  
  const [formData, setFormData] = useState({
    title: "",
    category: defaultCategory,
    content: "",
    name: session?.user?.name || "",
    email: session?.user?.email || "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim() || !formData.content.trim() || !formData.name.trim() || !formData.email.trim()) {
      toast({
        title: "Hata",
        description: "Lütfen tüm alanları doldurunuz",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        const data = await response.json();
        toast({
          title: "Başarılı",
          description: `İletişim mesajınız başarıyla gönderildi! Takip numaranız: ${data.id.slice(-8)}`,
        });
        
        // Form'u resetle
        setFormData({
          title: "",
          category: defaultCategory,
          content: "",
          name: session?.user?.name || "",
          email: session?.user?.email || "",
        });
      } else {
        throw new Error("Mesaj gönderilemedi");
      }
    } catch (error) {
      console.error("Contact form error:", error);
      toast({
        title: "Hata",
        description: "Mesaj gönderilirken bir hata oluştu",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <div className="mx-auto max-w-[98.6rem] px-10 max-sm:px-5 pb-24">
      {/* Hero Section */}
      <motion.section 
        className="text-center mb-8"
        initial={{ opacity: 0, y: -25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.5, delay: 0.3 }}
      >
        <div className="flex items-center gap-3 justify-center mb-4">
          <h1 className="text-4xl font-bold text-white">İletişim</h1>
        </div>
        <p className="text-lg text-neutral-300 max-w-2xl mx-auto">
          Bizimle iletişime geçin, görüş ve önerilerinizi paylaşın
        </p>
      </motion.section>

      <div className={`grid grid-cols-1 ${session ? 'xl:grid-cols-3' : ''} gap-8`}>
        {/* Contact Form */}
        <motion.div 
          className={session ? "xl:col-span-2" : ""}
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.5, delay: 0.5 }}
        >
          <div className="rounded-3xl bg-white/5 border-2 border-white/5 backdrop-blur-3xl p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Başlık */}
              <div>
                <label htmlFor="title" className="block text-sm font-semibold text-white mb-2">
                  Başlık <span className="text-red-400">*</span>
                </label>
                <Input
                  id="title"
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Mesajınızın konusu"
                  required
                  className="w-full bg-white/5 border-white/5 text-white placeholder:text-neutral-400 focus:border-blue-500"
                />
              </div>

              {/* Kategori */}
              <div>
                <label htmlFor="category" className="block text-sm font-semibold text-white mb-2">
                  Kategori <span className="text-red-400">*</span>
                </label>
                <select
                  id="category"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full p-3 bg-white/5 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white"
                  required
                >
                  {availableCategories.map((cat) => (
                    <option key={cat.value} value={cat.value} className="bg-gray-800 text-white">
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* İsim ve Email */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="name" className="block text-sm font-semibold text-white mb-2">
                    İsim <span className="text-red-400">*</span>
                  </label>
                  <Input
                    id="name"
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Adınız Soyadınız"
                    required
                    readOnly={!!session?.user?.name}
                    className={`w-full bg-white/5 text-white placeholder:text-neutral-400 focus:border-blue-500 ${
                      session?.user?.name ? 'opacity-60 cursor-not-allowed' : ''
                    }`}
                  />
                  {session?.user?.name && (
                    <p className="text-xs text-neutral-400 mt-1">
                      Kayıtlı kullanıcı bilginiz otomatik doldurulmuştur
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-semibold text-white mb-2">
                    E-posta <span className="text-red-400">*</span>
                  </label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="ornek@email.com"
                    required
                    readOnly={!!session?.user?.email}
                    className={`w-full bg-white/5 border-white/20 text-white placeholder:text-neutral-400 focus:border-blue-500 ${
                      session?.user?.email ? 'opacity-60 cursor-not-allowed' : ''
                    }`}
                  />
                  {session?.user?.email && (
                    <p className="text-xs text-neutral-400 mt-1">
                      Kayıtlı kullanıcı bilginiz otomatik doldurulmuştur
                    </p>
                  )}
                </div>
              </div>

              {/* Mesaj İçeriği */}
              <div>
                <label className="block text-sm font-semibold text-white mb-2">
                  Mesaj İçeriği <span className="text-red-400">*</span>
                </label>
                <div className="border border-white/20 rounded-md overflow-hidden bg-white/5">
                  <MDEditor
                    value={formData.content}
                    onChange={(value) => setFormData({ ...formData, content: value || "" })}
                    preview="edit"
                    hideToolbar={false}
                    data-color-mode="dark"
                    height={300}
                  />
                </div>
                <p className="text-xs text-neutral-400 mt-1">
                  Markdown formatını kullanarak mesajınızı yazabilirsiniz
                </p>
              </div>

              {/* Gönder Butonu */}
              <div className="pt-4">
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-blue-600 hover:bg-white/5 text-white  font-semibold py-3 px-6 rounded-md transition duration-300 "
                >
                  {isSubmitting ? "Gönderiliyor..." : "Mesajı Gönder"}
                </Button>
              </div>
            </form>
          </div>
        </motion.div>

        {/* Bilgi Kartları - Sadece giriş yapmış kullanıcılar için */}
        {session && (
          <motion.div 
            className="space-y-6"
            initial={{ opacity: 0, x: 25 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1.5, delay: 0.7 }}
          >
            <div className="rounded-3xl bg-white/5 border-2 border-white/5 backdrop-blur-3xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-blue-600">
                  <MessageCircle color="white" size={20} />
                </div>
                <h3 className="text-lg font-semibold text-white">Mesajlarım</h3>
              </div>
              <p className="text-neutral-300 mb-4">
                Gönderdiğiniz mesajları takip etmek ve geçmiş iletişimlerinizi görüntülemek için:
              </p>
              <Button 
                onClick={() => router.push('/iletisim/mesajlarim')}
                className="w-full bg-white/5 hover:bg-blue-600 text-white font-medium py-2 px-4 rounded-md transition duration-300"
              >
                Mesajlarımı Görüntüle
              </Button>
            </div>

            <div className="rounded-3xl bg-white/5 border-2 border-white/5 backdrop-blur-3xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-green-600">
                  <Clock color="white" size={20} />
                </div>
                <h3 className="text-lg font-semibold text-white">Yanıt Süresi</h3>
              </div>
              <p className="text-neutral-300">
                Mesajlarınıza genellikle 24-48 saat içerisinde yanıt vermeye çalışıyoruz.
              </p>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
