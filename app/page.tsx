"use client"

import * as React from "react"
import { PencilLine, Brain, ChevronRight, Languages, Volume1, Book, Eye, Group, MapPin } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import hero from "@/public/hero.svg";
import { motion } from 'framer-motion';
import ai from "@/public/ai.gif"
import dynamic from 'next/dynamic';

// Harita bileşenini dinamik olarak yükle (SSR hatalarını önlemek için)
const ClientMap = dynamic(
  () => import('@/app/(araştırmaya başla)/harita/ClientMap'),
  { 
    ssr: false,
    loading: () => <div className="flex items-center justify-center h-96 bg-white/5 rounded-3xl">Harita yükleniyor...</div>
  }
);

export default function Home() {

  return (
    <>
      <div className="pb-24">
        <section id="hero" className="flex mx-auto items-center justify-center max-w-[98.6rem] min-h-[40vh] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5">
          <div className="w-full flex flex-col 2xl:flex-row justify-between items-center gap-24 max-lg:gap-0">
            <div className="w-max">
              <motion.div
                initial={{ opacity: 0, y: -25}}
                animate={{ opacity: 1, y: 0}}
                transition={{ duration: 1.5, delay: 1.4 }}
              >
                <span className="flex text-center items-center gap-3 mb-8 text-neutral-300 max-2xl:justify-center max-2xl:w-full max-2xl:mb-6">
                  <h5 className="bg-blue-600 text-sm font-medium text-white px-3 py-1.5 rounded-full">Neler Yeni</h5>
                  <p className="text-sm dark:text-neutral-300 text-neutral-500">Yeni V3 şimdi yayında!</p>
                </span>
                <h1 className="2xl:text-6xl max-2xl:text-5xl max-md:text-4xl max-sm:text-2xl max-2xl:text-center mb-4 font-bold dark:text-white text-neutral-900 text-start">
                  İstanbul Edebiyatçılar Haritası
                </h1>
              </motion.div>
              
              <motion.div
                initial={{ opacity: 0, y: 25}}
                animate={{ opacity: 1, y: 0}}
                transition={{ duration: 1.5, delay: 1.4 }}
              >
                <p className="text-start text-lg max-md:text-base max-sm:text-sm dark:text-neutral-300 text-neutral-500 max-2xl:max-w-[50rem] max-md:max-w-[40rem] max-sm:max-w-[25rem] max-2xl:text-center">
                İstanbul&apos;un büyülü dokusundan ilham alarak literatüre imza atmış sanatçılarımızın bulunduğu en keyifli ortam Edebi Haritam.
                </p>
                <div className="w-full text-center hidden max-2xl:block mt-6">
                  <Link href="#artist" className="dark:bg-white/5 bg-black/5 px-5 py-3 font-medium rounded-3xl">Araştırmaya Başla</Link>
                  <Link href="/edebi-asistan" className="dark:bg-white bg-neutral-900 dark:text-neutral-900 text-white px-5 py-3 pl-0 hover:pl-4 ease-in-out font-medium rounded-3xl ml-4 ai transition-all dark:hover:bg-white/25 hover:bg-transparent group hover:text-neutral-900">
                    <Image src={ai} alt="AI Icon" width={26} height={26} unoptimized className="inline-block mr-0 group-hover:mr-2 opacity-0 group-hover:opacity-100 transition-all ease-in-out" />
                    Yapay Zeka
                  </Link>
                </div>
              </motion.div>
            </div>
            
            <motion.div
              initial={{ opacity: 0, x: 25}}
              animate={{ opacity: 1, x: 0}}
              transition={{ duration: 1.5, delay: 1.4 }}
            >
              <div className="flex">
                <Image src={hero} alt="hero" className="relative hidden 2xl:block hero h-[10%] w-min" />
              </div>
            </motion.div>
            
          </div>
        </section>

        <section id="artist" className="flex gap-6 flex-col mx-auto items-start justify-start max-w-[98.6rem] mt-24 pr-10 pl-10 max-sm:pl-5 max-sm:pr-5">
          <motion.div
            initial={{ opacity: 0, y: 5}}
            animate={{ opacity: 1, y: 0}}
            transition={{ duration: 1.5, delay: 1.8 }}
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-blue-600">
                <PencilLine color="white" size={25} />    
              </div>
              <h1 className="text-3xl dark:text-white text-neutral-900 font-semibold">Sanatçılar</h1>
            </div>
          </motion.div>
          

          <div className="grid grid-cols-3 gap-6 w-full max-lg:grid-cols-2 max-md:grid-cols-1">
            <motion.div
              initial={{ opacity: 0, y: -20}}
              animate={{ opacity: 1, y: 0}}
              transition={{ duration: 1.5, delay: 1.8 }}
            >
              <Link href="/sanatci/adil_erdem_bayazit" className="w-full">
                <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl overflow-hidden hover:scale-105 transition-all h-full">
                  <div className="relative h-48 w-full">
                    <Image 
                      src="https://diyanethabercomtr.teimg.com/crop/1280x720/diyanethaber-com-tr/uploads/2023/07/erdembayazityazisiz.jpg"
                      alt="Adil Erdem Bayazıt"
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="p-4 mt-2">
                    <h2 className="text-xl font-semibold mb-2">Adil Erdem Bayazıt</h2>
                    <p className="dark:text-neutral-400 text-neutral-500 mb-4 text-base line-clamp-3 text-justify">
                      Adil Erdem Bayazıt, 1939 yılında dünyaya geldi. İlk ve orta öğrenimini...
                    </p>
                    
                    <div className='flex justify-between items-center'>
                      <p className="flex items-center gap-1 text-sm dark:text-neutral-400 text-neutral-500">
                        <Book size={16} />
                        3
                      </p>
                      <div className="flex items-center gap-1 text-sm dark:text-neutral-400 text-neutral-500">
                        <Eye size={16} />
                        322
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0, y: -20}}
              animate={{ opacity: 1, y: 0}}
              transition={{ duration: 1.5, delay: 2 }}
            >
              <Link href="/sanatci/ahmet_umit" className="w-full">
                <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl overflow-hidden hover:scale-105 transition-all h-full">
                  <div className="relative h-48 w-full">
                    <Image 
                      src="https://alternatifgazetesicom.teimg.com/crop/1280x720/alternatifgazetesi-com/uploads/2023/09/ahmet-umit-kapak-758x429.jpg"
                      alt="Ahmet Ümit"
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="p-4 mt-2">
                    <h2 className="text-xl font-semibold mb-2">Ahmet Ümit</h2>
                    <p className="dark:text-neutral-400 text-neutral-500 mb-4 text-base line-clamp-3 text-justify">
                      Ahmet Ümit Türk şair ve yazar. 30 Eylül 1960&apos;ta Gaziantep&apos;te doğdu...
                    </p>
                    
                    <div className='flex justify-between items-center'>
                      <p className="flex items-center gap-1 text-sm dark:text-neutral-400 text-neutral-500">
                        <Book size={16} />
                        5
                      </p>
                      <div className="flex items-center gap-1 text-sm dark:text-neutral-400 text-neutral-500">
                        <Eye size={16} />
                        952
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0, y: -20}}
              animate={{ opacity: 1, y: 0}}
              transition={{ duration: 1.5, delay: 2.2 }}
            >
              <Link href="/sanatci/ahmet_hamdi_tanpinar" className="w-full">
                <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl overflow-hidden hover:scale-105 transition-all h-full">
                  <div className="relative h-48 w-full">
                    <Image 
                      src="https://habervakticom.teimg.com/crop/1280x720/habervakti-com/uploads/2022/01/ahmet-hamdi-tanpinar.jpg"
                      alt="Ahmet Hamdi Tanpınar"
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="p-4 mt-2">
                    <h2 className="text-xl font-semibold mb-2">Ahmet Hamdi T.</h2>
                    <p className="dark:text-neutral-400 text-neutral-500 mb-4 text-base line-clamp-3 text-justify">
                      Ahmet Hamdi Tanpınar, Türk şair, romancı, deneme yazarı...
                    </p>
                    
                    <div className='flex justify-between items-center'>
                      <p className="flex items-center gap-1 text-sm dark:text-neutral-400 text-neutral-500">
                        <Book size={16} />
                        4
                      </p>
                      <div className="flex items-center gap-1 text-sm dark:text-neutral-400 text-neutral-500">
                        <Eye size={16} />
                        630
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>
            
          </div>

          <div className="flex flex-wrap justify-center gap-6">
            <motion.div
              initial={{ opacity: 0}}
              animate={{ opacity: 1}}
              transition={{ duration: 1.5, delay: 2 }}
            >
              <div className="flex flex-wrap justify-center gap-6">
                <span className="border-2 dark:border-white/5 border-black/5 rounded-3xl p-3">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="dark:bg-white/5 bg-black/5 p-2 rounded-xl">
                      <Brain size={22} />
                    </div>
                    <h4 className="text-lg font-medium">Yapay Zeka Desteği</h4>
                  </div>
                  <p className="px-1 text-base mb-3 text-justify dark:text-neutral-400 text-neutral-500">Sistemimiz, yapay zeka desteğiyle kullanıcı deneyimini en üst seviyeye çıkarıyor. Gelişmiş algoritmalarımız sayesinde içerikler yalnızca bilgi sunmakla kalmıyor, aynı zamanda kişiselleştirilmiş ve etkileşimli hale geliyor. Akıllı öneri sistemi, ilgi alanlarınıza göre en uygun içerikleri seçerken, yapay zeka destekli sesli asistanımız araştırmalarınızı kolaylaştırıyor ve anlık yanıtlar sunuyor. Ayrıca, metin özetleme ve anahtar noktaları çıkarma gibi özelliklerle bilgiye hızlı ve verimli bir şekilde ulaşmanızı sağlıyor.</p>
                  <div className="px-1 flex items-center">
                    <Link className="text-blue-500 font-semibold hover:mr-1 transition-all" href="/sanatci/ai/adil_erdem_bayazit">Hemen Dene</Link>
                    <ChevronRight className="hover:rotate-360 transition-all" color="oklch(0.623 0.214 259.815)" size={20} />
                  </div>
                </span>
              </div>
            </motion.div>
            
          
            <div className="flex justify-between max-sm:flex-col gap-6">
              <motion.div
                initial={{ opacity: 0}}
                animate={{ opacity: 1}}
                transition={{ duration: 1.5, delay: 2.2 }}
              >
                <div className="flex justify-between max-sm:flex-col gap-6">
                  <span className="border-2 dark:border-white/5 border-black/5 rounded-3xl p-3">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="dark:bg-white/5 bg-black/5 p-2 rounded-xl">
                        <Languages size={22} />
                      </div>
                      <h4 className="text-lg font-medium">Dil Desteği</h4>
                    </div>
                    <p className="px-1 text-base mb-3 text-justify dark:text-neutral-400 text-neutral-500">Sistemimiz, üç dili destekleyerek geniş ufuklara yelken açıyor. İçeriklerimiz, bu üç ana dil sayesinde büyük bir kitleye hitap etmekle kalmıyor, aynı zamanda yabancılara da Türk edebiyatının imgelerini ve detaylarını tanıtıyor.</p>
                    <div className="px-1 flex items-center">
                      <Link className="text-blue-500 font-semibold hover:mr-1 transition-all" href="/sanatci/adil_erdem_bayazit">Hemen Dene</Link>
                      <ChevronRight className="hover:rotate-360 transition-all" color="oklch(0.623 0.214 259.815)" size={20} />
                    </div>
                  </span>
                </div>
              </motion.div>
              
              <motion.div
                initial={{ opacity: 0}}
                animate={{ opacity: 1}}
                transition={{ duration: 1.5, delay: 2.2 }}
              >
                <div className="flex justify-between max-sm:flex-col gap-6">
                  <span className="border-2 dark:border-white/5 border-black/5 rounded-3xl p-3">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="dark:bg-white/5 bg-black/5 p-2 rounded-xl">
                        <Volume1 size={22} />
                      </div>
                      <h4 className="text-lg font-medium">Sesli Okuma Asistanı</h4>
                    </div>
                    <p className="px-1 text-base mb-3 text-justify dark:text-neutral-400 text-neutral-500">Çok amaçlı olarak programladığımız sesli okuma asistanı, dışarıda kulaklığınızı takarak araştırma yapmanıza, dinleyerek yazmanıza gibi işlevlerde size yardımcı oluyor. Sizin hangi durumda olduğunuza bağlı olarak araştırmanızı kolaylaştırıyor.</p>
                    <div className="px-1 flex items-center">
                      <Link className="text-blue-500 font-semibold hover:mr-1 transition-all" href="/sanatci/adil_erdem_bayazit">Hemen Dene</Link>
                      <ChevronRight className="hover:rotate-360 transition-all" color="oklch(0.623 0.214 259.815)" size={20} />
                    </div>
                  </span>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        <section id="books" className="flex gap-6 flex-col mx-auto items-end justify-start max-w-[98.6rem] mt-24 pr-10 pl-10 max-sm:pl-5 max-sm:pr-5">
          <div className="flex items-center gap-2">
            <h1 className="text-3xl dark:text-white text-neutral-900 font-semibold">Eserler</h1>
            <div className="p-2.5 rounded-2xl bg-blue-600">
              <Book color="white" size={25} />    
            </div>
          </div>

          <div className="flex gap-6 justify-between max-sm:w-full max-sm:flex-col">
            <ul className="flex flex-row gap-6 w-auto justify-between">
              <li className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-3 max-sm:w-full rounded-3xl flex flex-col">
                <span className="dark:bg-white/5 bg-black/5 w-[282px] h-[350px] max-sm:w-full relative rounded-xl">,
                   <Image 
                      src="https://1k-cdn.com/resimler/kitaplar/302707_85e2e_1565366986.jpg"
                      alt="Ahmet Hamdi Tanpınar"
                      fill
                      className="object-cover rounded-xl"
                    />
                </span>
                <div className="px-1">
                  <h3 className="mt-4 mb-1 dark:text-white text-neutral-900 font-medium text-xl">Sebeb Ey</h3>
                  <p className="text-base text-justify dark:text-neutral-400 text-neutral-500">Adil Erdem Bayazıt</p>
                </div>
              </li>

              <li className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-3 rounded-3xl flex flex-col max-lg:hidden">
                <span className="dark:bg-white/5 bg-black/5 w-[282px] h-[350px] relative rounded-xl">
                  <Image 
                      src="https://static.nadirkitap.com/fotograf/1326448/21/Kitap_2021020108543013264487.jpg"
                      alt="Ahmet Hamdi Tanpınar"
                      fill
                      className="object-cover rounded-xl"
                    />
                </span>
                <div className="px-1">
                  <h3 className="mt-4 mb-1 dark:text-white text-neutral-900 font-medium text-xl">Sokağın Zulası</h3>
                  <p className="text-base text-justify dark:text-neutral-400 text-neutral-500">Ahmet Ümit</p>
                </div>
              </li>

              <li className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 p-3 rounded-3xl flex flex-col max-2xl:hidden">
                <span className="dark:bg-white/5 bg-black/5 w-[282px] h-[350px] relative rounded-xl">
                  <Image 
                      src="https://m.media-amazon.com/images/I/41a7TndHDuL._UF894,1000_QL80_.jpg"
                      alt="Ahmet Hamdi Tanpınar"
                      fill
                      className="object-cover rounded-xl"
                    />
                </span>
                <div className="px-1">
                  <h3 className="mt-4 mb-1 dark:text-white text-neutral-900 font-medium text-xl">Huzur</h3>
                  <p className="text-base text-justify dark:text-neutral-400 text-neutral-500">Ahmet Hamdi Tanpınar</p>
                </div>
              </li> 
            </ul>

            <div className="flex flex-col w-[34%] max-2xl:w-auto">
              <div className="dark:bg-white/5 bg-black/5 p-3 px-4 rounded-3xl">
                <p className="text-justify">260&apos;dan fazla eser koleksiyonu ile Edebî Haritam her zaman akademik araştırmalara yardımcı olmaktadır. Eserler, farklı dönemlerden ve türlerden gelerek geniş bir perspektif sunmaktadır. Bu eserler, edebi çalışmalar yaparken derinlemesine inceleme imkanı sağlamakla kalmıyor çeşitli temalar etrafında zengin bir analiz yapılmasına da olanak tanıyor.</p>
                <div className="flex items-center mt-4 -mx-1">
                  <Link className="dark:bg-white/5 bg-black/5 dark:text-white text-neutral-900 rounded-xl py-3 w-full text-center font-semibold hover:bg-transparent transition-all" href="/eserler">Eserleri İncele</Link>
                </div>
              </div>

            </div>
          </div>
        </section>

        <section id="collections" className="flex gap-6 flex-col mx-auto items-start justify-start max-w-[98.6rem] mt-24 pr-10 pl-10 max-sm:pl-5 max-sm:pr-5">
          <motion.div
            initial={{ opacity: 0, y: 5}}
            animate={{ opacity: 1, y: 0}}
            transition={{ duration: 1.5, delay: 2.4 }}
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-blue-600">
                <Group color="white" size={25} />    
              </div>
              <h1 className="text-3xl dark:text-white text-neutral-900 font-semibold">Koleksiyonlar</h1>
            </div>
          </motion.div>

          {/* Koleksiyonlar Tanıtım Bölümü */}
          <motion.div
            initial={{ opacity: 0, y: 10}}
            animate={{ opacity: 1, y: 0}}
            transition={{ duration: 1.5, delay: 2.6 }}
            className="w-full"
          >
            <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-6 mb-8">
              <p className="dark:text-neutral-400 text-neutral-500 text-base text-justify leading-relaxed mb-6">
                Koleksiyonlar, kullanıcıların belirli bir konu, kişi veya eser etrafında özenle seçtikleri sanatçıları, eserleri ve harita rotalarını 
                bir araya getirerek oluşturdukları kişisel edebiyat arşivleridir. Bu sistem sayesinde ilgi alanlarınıza göre organize edilmiş 
                tematik gruplar oluşturabilir ve bunları toplulukla paylaşabilirsiniz.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Sol Taraf - Nasıl Çalışır */}
                <div className="space-y-4">
                  <div className="dark:bg-white/5 bg-black/5 rounded-xl p-4">
                    <h4 className="dark:text-white text-neutral-900 font-medium mb-3 flex items-center gap-2">
                      <span className="text-lg">📚</span> İçerik Organizasyonu
                    </h4>
                    <p className="dark:text-neutral-400 text-neutral-500 text-sm leading-relaxed">
                      Sanatçılar, eserleri ve harita rotalarını birleştirerek kapsamlı koleksiyonlar oluşturun. 
                      Her koleksiyon farklı içerik türlerini bir arada barındırabilir.
                    </p>
                  </div>
                  
                  <div className="dark:bg-white/5 bg-black/5 rounded-xl p-4">
                    <h4 className="dark:text-white text-neutral-900 font-medium mb-3 flex items-center gap-2">
                      <span className="text-lg">🎯</span> Tematik Gruplandırma
                    </h4>
                    <p className="dark:text-neutral-400 text-neutral-500 text-sm leading-relaxed">
                      Belirli bir tema, dönem, coğrafya veya edebî akım etrafında içerikleri organize ederek 
                      araştırmacılar için değerli kaynaklar oluşturun.
                    </p>
                  </div>
                </div>

                {/* Sağ Taraf - Özellikler */}
                <div className="space-y-4">
                  <div className="dark:bg-white/5 bg-black/5 rounded-xl p-4">
                    <h4 className="dark:text-white text-neutral-900 font-medium mb-3 flex items-center gap-2">
                      <span className="text-lg">🌍</span> Paylaşım ve Keşif
                    </h4>
                    <p className="dark:text-neutral-400 text-neutral-500 text-sm leading-relaxed">
                      Oluşturduğunuz koleksiyonları toplulukla paylaşın ve diğer kullanıcıların 
                      koleksiyonlarını keşfederek yeni perspektifler kazanın.
                    </p>
                  </div>
                  
                  <div className="dark:bg-white/5 bg-black/5 rounded-xl p-4">
                    <h4 className="dark:text-white text-neutral-900 font-medium mb-3 flex items-center gap-2">
                      <span className="text-lg">📊</span> İstatistik Takibi
                    </h4>
                    <p className="dark:text-neutral-400 text-neutral-500 text-sm leading-relaxed">
                      Koleksiyonlarınızın görüntülenme sayılarını takip edin ve hangi içeriklerin 
                      daha çok ilgi gördüğünü analiz edin.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Örnek Koleksiyon Kartları */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
            <motion.div
              initial={{ opacity: 0, y: -20}}
              animate={{ opacity: 1, y: 0}}
              transition={{ duration: 1.5, delay: 2.8 }}
            >
              <Link href="/koleksiyonlar/kesfet" className="w-full">
                <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl overflow-hidden hover:scale-105 transition-all h-full">
                  <div className="relative h-48 w-full bg-gradient-to-br from-blue-500/10 to-cyan-500/10 flex items-center justify-center">
                    <div className="text-center">
                      <div className="dark:bg-white/10 bg-black/10 rounded-full p-4 mx-auto mb-3 w-16 h-16 flex items-center justify-center backdrop-blur-sm">
                        <span className="text-2xl">🏙️</span>
                      </div>
                      <span className="dark:text-white text-neutral-900 font-semibold text-lg">İstanbul Edebiyatı</span>
                    </div>
                  </div>
                  <div className="p-5">
                    <h2 className="text-xl font-semibold mb-2 dark:text-white text-neutral-900">Şehrin Kalbi</h2>
                    <p className="dark:text-neutral-400 text-neutral-500 mb-4 text-sm line-clamp-3 text-justify leading-relaxed">
                      İstanbul&apos;da yaşamış ve şehirden ilham almış sanatçılar, onların eserleri ve yaşadıkları semtlerin haritası.
                    </p>
                    
                    <div className='flex justify-between items-center text-xs'>
                      <div className="flex gap-3 dark:text-neutral-500 text-neutral-400">
                        <span>45 eser</span>
                        <span>12 sanatçı</span>
                        <span>8 rota</span>
                      </div>
                      <div className="flex items-center gap-1 dark:text-neutral-500 text-neutral-400">
                        <Eye size={14} />
                        <span>1.2k</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: -20}}
              animate={{ opacity: 1, y: 0}}
              transition={{ duration: 1.5, delay: 3 }}
            >
              <Link href="/koleksiyonlar/kesfet" className="w-full">
                <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl overflow-hidden hover:scale-105 transition-all h-full">
                  <div className="relative h-48 w-full bg-gradient-to-br from-pink-500/10 to-rose-500/10 flex items-center justify-center">
                    <div className="text-center">
                      <div className="dark:bg-white/10 bg-black/10 rounded-full p-4 mx-auto mb-3 w-16 h-16 flex items-center justify-center backdrop-blur-sm">
                        <span className="text-2xl">💝</span>
                      </div>
                      <span className="dark:text-white text-neutral-900 font-semibold text-lg">Aşk Edebiyatı</span>
                    </div>
                  </div>
                  <div className="p-5">
                    <h2 className="text-xl font-semibold mb-2 dark:text-white text-neutral-900">Kalbin Sesi</h2>
                    <p className="dark:text-neutral-400 text-neutral-500 mb-4 text-sm line-clamp-3 text-justify leading-relaxed">
                      Aşk temalı şiir ve romanları, bu eserleri yazan sanatçıları ve aşk hikayelerinin geçtiği mekanları içeren koleksiyon.
                    </p>
                    
                    <div className='flex justify-between items-center text-xs'>
                      <div className="flex gap-3 dark:text-neutral-500 text-neutral-400">
                        <span>32 eser</span>
                        <span>8 sanatçı</span>
                        <span>3 rota</span>
                      </div>
                      <div className="flex items-center gap-1 dark:text-neutral-500 text-neutral-400">
                        <Eye size={14} />
                        <span>856</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: -20}}
              animate={{ opacity: 1, y: 0}}
              transition={{ duration: 1.5, delay: 3.2 }}
            >
              <Link href="/koleksiyonlar/kesfet" className="w-full">
                <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl overflow-hidden hover:scale-105 transition-all h-full">
                  <div className="relative h-48 w-full bg-gradient-to-br from-emerald-500/10 to-green-500/10 flex items-center justify-center">
                    <div className="text-center">
                      <div className="dark:bg-white/10 bg-black/10 rounded-full p-4 mx-auto mb-3 w-16 h-16 flex items-center justify-center backdrop-blur-sm">
                        <span className="text-2xl">🏛️</span>
                      </div>
                      <span className="dark:text-white text-neutral-900 font-semibold text-lg">Cumhuriyet Dönemi</span>
                    </div>
                  </div>
                  <div className="p-5">
                    <h2 className="text-xl font-semibold mb-2 dark:text-white text-neutral-900">Yeni Çağın Sesi</h2>
                    <p className="dark:text-neutral-400 text-neutral-500 mb-4 text-sm line-clamp-3 text-justify leading-relaxed">
                      Cumhuriyet döneminin öncü yazarları, bu dönemde yazılan eserler ve modernleşme sürecinin yaşandığı yerler.
                    </p>
                    
                    <div className='flex justify-between items-center text-xs'>
                      <div className="flex gap-3 dark:text-neutral-500 text-neutral-400">
                        <span>67 eser</span>
                        <span>15 sanatçı</span>
                        <span>12 rota</span>
                      </div>
                      <div className="flex items-center gap-1 dark:text-neutral-500 text-neutral-400">
                        <Eye size={14} />
                        <span>2.1k</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>
          </div>

          {/* Koleksiyon Oluşturma Çağrısı */}
          <motion.div
            initial={{ opacity: 0}}
            animate={{ opacity: 1}}
            transition={{ duration: 1.5, delay: 3.4 }}
            className="w-full"
          >
            <div className="dark:bg-blue-500/5 bg-blue-600/5 border-2 dark:border-blue-500/5 border-blue-600/5 p-6 rounded-3xl">
              <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex-1">
                  <h4 className="text-xl font-semibold dark:text-white text-neutral-900 mb-3 flex items-center gap-2">
                    <span className="text-2xl">🚀</span>
                    Kendi Koleksiyonunuzu Oluşturun
                  </h4>
                  <p className="text-justify dark:text-neutral-400 text-neutral-500 leading-relaxed">
                    Edebî Haritam&apos;da dilediğiniz sanatçıları, eserleri ve rotaları bir araya getirerek benzersiz koleksiyonlar oluşturun. 
                    İlgi alanlarınıza göre düzenlediğiniz bu koleksiyonları toplulukla paylaşarak edebi araştırmalara katkı sağlayın 
                    ve diğer kullanıcıların oluşturduğu zengin koleksiyonları keşfedin.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 flex-shrink-0">
                  <Link className="dark:bg-blue-500/5 bg-blue-600/5 dark:text-blue-400 text-blue-500 rounded-xl px-5 py-3 text-sm font-medium hover:scale-105 transition-all text-center" href="/koleksiyonlar/kesfet">
                    Koleksiyonları Keşfet
                  </Link>
                  <Link className="dark:bg-white/5 bg-black/5 dark:text-white text-neutral-900 rounded-xl px-5 py-3 text-sm font-medium hover:scale-105 transition-all text-center" href="/koleksiyonlar/yeni">
                    Koleksiyon Oluştur
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        <section id="maps" className="flex gap-6 flex-col mx-auto items-end justify-start max-w-[98.6rem] mt-24 pr-10 pl-10 max-sm:pl-5 max-sm:pr-5">
          <motion.div
            initial={{ opacity: 0, y: 5}}
            animate={{ opacity: 1, y: 0}}
            transition={{ duration: 1.5, delay: 3.6 }}
          >
            <div className="flex items-center gap-2">
              <h1 className="text-3xl dark:text-white text-neutral-900 font-semibold">İnteraktif Edebi Harita</h1>
              <div className="p-2.5 rounded-2xl bg-blue-600">
                <MapPin color="white" size={25} />
              </div>
            </div>
          </motion.div>

          {/* Harita Tanıtım Bölümü */}
          <motion.div
            initial={{ opacity: 0, y: 10}}
            animate={{ opacity: 1, y: 0}}
            transition={{ duration: 1.5, delay: 3.8 }}
            className="w-full"
          >
            <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-6 mb-8">
              <p className="dark:text-neutral-400 text-neutral-500 text-base text-justify leading-relaxed mb-4">
                Aşağıdaki interaktif haritada İstanbul'un edebi coğrafyasını gerçek zamanlı olarak keşfedebilirsiniz. 
                Sanatçıların yaşadığı yerler, çalıştığı mekânlar ve defnedildiği yerler kategorilere göre filtrelenebilir. 
                Ayrıca hazır rotaları inceleyebilir veya kendiniz yeni rotalar oluşturabilirsiniz.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="dark:bg-white/5 bg-black/5 rounded-xl p-4">
                  <h4 className="dark:text-white text-neutral-900 font-medium mb-2 flex items-center gap-2">
                    <span className="text-lg">🏠</span> Yaşam Alanları
                  </h4>
                  <p className="dark:text-neutral-400 text-neutral-500 text-sm">Sanatçıların hayatlarını sürdürdükleri ev ve semtler</p>
                </div>
                <div className="dark:bg-white/5 bg-black/5 rounded-xl p-4">
                  <h4 className="dark:text-white text-neutral-900 font-medium mb-2 flex items-center gap-2">
                    <span className="text-lg">📖</span> Çalışma Alanları
                  </h4>
                  <p className="dark:text-neutral-400 text-neutral-500 text-sm">Eserlerini yazdıkları kütüphaneler, kafeler ve ofisler</p>
                </div>
                <div className="dark:bg-white/5 bg-black/5 rounded-xl p-4">
                  <h4 className="dark:text-white text-neutral-900 font-medium mb-2 flex items-center gap-2">
                    <span className="text-lg">🎓</span> Eğitim Merkezleri
                  </h4>
                  <p className="dark:text-neutral-400 text-neutral-500 text-sm">Eğitim aldıkları ve verdikleri okullar, üniversiteler</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Gerçek Harita Bileşeni */}
          <motion.div
            initial={{ opacity: 0, y: 20}}
            animate={{ opacity: 1, y: 0}}
            transition={{ duration: 1.5, delay: 4 }}
            className="w-full"
          >
            <div>
              <div className="-mr-10 -ml-10">
                <ClientMap />
              </div>

              {/* Harita Altı Bilgi */}
              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                <div className="dark:bg-white/5 bg-black/5 rounded-3xl p-3">
                  <div className="text-2xl font-bold dark:text-white text-neutral-900">250+</div>
                  <div className="text-sm dark:text-neutral-400 text-neutral-500">Kayıtlı Lokasyon</div>
                </div>
                <div className="dark:bg-white/5 bg-black/5 rounded-3xl p-3">
                  <div className="text-2xl font-bold dark:text-white text-neutral-900">45</div>
                  <div className="text-sm dark:text-neutral-400 text-neutral-500">Sanatçı Profili</div>
                </div>
                <div className="dark:bg-white/5 bg-black/5 rounded-3xl p-3">
                  <div className="text-2xl font-bold dark:text-white text-neutral-900">24</div>
                  <div className="text-sm dark:text-neutral-400 text-neutral-500">Hazır Rota</div>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        
      </div>
    </>
  );
}
