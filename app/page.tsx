import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import * as React from "react"
import { PencilLine, Brain, ChevronRight, Languages, Volume1, Book } from "lucide-react";

import Image from "next/image";
import hero from "@/public/hero.svg";

export default async function Home() {
  const session = await getServerSession(authOptions);

  return (
    <>
      <div className="pb-24">
        <section id="hero" className="flex mx-auto items-center justify-center max-w-[98.6rem] min-h-[40vh] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5">
          <div className="w-full flex flex-col 2xl:flex-row justify-between items-center gap-24 max-lg:gap-0">
            <div className="w-max">
              <span className="flex text-center items-center gap-3 mb-8 text-neutral-300 max-2xl:justify-center max-2xl:w-full max-2xl:mb-6">
                <h5 className="bg-blue-600 text-sm font-medium text-white px-3 py-1.5 rounded-full">Neler Yeni</h5>
                <p className="text-sm">Yeni V3 şimdi yayında!</p>
              </span>
              <h1 className="2xl:text-6xl max-2xl:text-5xl max-md:text-4xl max-sm:text-2xl max-2xl:text-center mb-4 font-bold text-white text-start">
                İstanbul Edebiyatçılar Haritası
              </h1>
              <p className="text-start text-lg max-md:text-base max-sm:text-sm text-neutral-300 max-2xl:max-w-[50rem] max-md:max-w-[40rem] max-sm:max-w-[25rem] max-2xl:text-center">
              İstanbul'un büyülü dokusundan ilham alarak literatüre imza atmış sanatçılarımızın bulunduğu en keyifli ortam Edebi Haritam.
              </p>
              <div className="w-full text-center hidden max-2xl:block mt-6">
                <a href="#artist" className="bg-white/5 px-6 py-3 font-medium rounded-3xl">Araştırmaya Başla</a>
              </div>
            </div>
            
            <div className="flex">
              <Image src={hero} alt="hero" className="relative hidden 2xl:block hero h-[10%] w-min" />
            </div>
          </div>
        </section>

        <section id="artist" className="flex gap-6 flex-col mx-auto items-start justify-start max-w-[98.6rem] mt-24 pr-10 pl-10 max-sm:pl-5 max-sm:pr-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-blue-600">
              <PencilLine color="white" size={25} />    
            </div>
            <h1 className="text-3xl text-white font-semibold">Sanatçılar</h1>
          </div>

          <div className="flex flex-wrap max-sm:flex-col w-full justify-between">
            <span className="pop1 wow bg-neutral-900 p-3 rounded-3xl flex flex-col justify-between card max-lg:flex-[0_0_47.49%] lg:flex-[0_0_32%] shadow-sm mb-3">
              <div>
                <Image alt="images" className="rounded-xl max-md:rounded-2xl !w-full" src="https://diyanethabercomtr.teimg.com/crop/1280x720/diyanethaber-com-tr/uploads/2023/07/erdembayazityazisiz.jpg" width={293} height={165} />
                <h3 className="mt-5 mb-1 text-white font-medium text-xl">Adil Erdem Bayazıt</h3>
                <p className="text-base text-justify text-neutral-400">Adil Erdem Bayazıt, 1939 yılında dünyaya geldi. İlk ve orta öğrenimini...</p>
              </div>
              <a title="adil erdem" href={`/sanatci/adil_erdem_bayazit`} className="mt-4 text-lg hover:bg-transparent hover:border-transparent bg-white/5 text-white text-center py-2 rounded-xl font-semibold w-full transition-all">Daha fazla</a>
            </span>
            <span className="pop2 wow bg-neutral-900 p-3 rounded-3xl flex flex-col justify-between card max-lg:flex-[0_0_47.49%] lg:flex-[0_0_32%] shadow-sm mb-3 max-sm:hidden">
              <div>
                <Image alt="images" className="rounded-xl max-md:rounded-2xl !w-full" src="https://alternatifgazetesicom.teimg.com/crop/1280x720/alternatifgazetesi-com/uploads/2023/09/ahmet-umit-kapak-758x429.jpg" width={293} height={165}  />
                <h3 className="mt-5 mb-1 text-white font-medium text-xl">Ahmet Ümit</h3>
                <p className="text-base text-justify text-neutral-400">Ahmet Ümit Türk şair ve yazar. 30 Eylül 1960’ta Gaziantep’te doğdu...</p>
              </div>
              <a title="ahmet ümit" href={`/sanatci/ahmet_umit`} className="mt-4 text-lg hover:bg-transparent hover:border-transparent bg-white/5 text-white text-center py-2 rounded-xl font-semibold w-full transition-all">Daha fazla</a>
            </span>
            <span className="pop3 wow bg-neutral-900 p-3 max-md:hidden rounded-3xl flex-col justify-between card max-md:flex-[0_0_47.49%] lg:flex-[0_0_32%] shadow-sm mb-3 hidden lg:flex">
              <div>
                <Image alt="images" className="rounded-xl max-md:rounded-2xl !w-full" src="https://habervakticom.teimg.com/crop/1280x720/habervakti-com/uploads/2022/01/ahmet-hamdi-tanpinar.jpg" width={293} height={165}  />
                <h3 className="mt-5 mb-1 text-white font-medium text-xl">Ahmet Hamdi T.</h3>
                <p className="text-base text-justify text-neutral-400">Ahmet Hamdi Tanpınar, Türk şair, romancı, deneme yazarı...</p>
              </div>
              <a title="ahmet hamdi" href={`/sanatci/ahmet_hamdi_tanpinar`} className="mt-4 text-lg hover:bg-transparent hover:border-transparent bg-white/5 text-white text-center py-2 rounded-xl font-semibold w-full transition-all">Daha fazla</a>
            </span>
          </div>

          <div className="flex flex-wrap justify-center gap-6">
            <span className="border-3 border-neutral-900 rounded-3xl p-3">
              <div className="flex items-center gap-2 mb-3">
                <div className="bg-neutral-900 p-2 rounded-xl">
                  <Brain size={22} />
                </div>
                <h4 className="text-lg font-medium">Yapay Zeka Desteği</h4>
              </div>
              <p className="px-1 text-base mb-3 text-justify text-neutral-400">Sistemimiz, yapay zeka desteğiyle kullanıcı deneyimini en üst seviyeye çıkarıyor. Gelişmiş algoritmalarımız sayesinde içerikler yalnızca bilgi sunmakla kalmıyor, aynı zamanda kişiselleştirilmiş ve etkileşimli hale geliyor. Akıllı öneri sistemi, ilgi alanlarınıza göre en uygun içerikleri seçerken, yapay zeka destekli sesli asistanımız araştırmalarınızı kolaylaştırıyor ve anlık yanıtlar sunuyor. Ayrıca, metin özetleme ve anahtar noktaları çıkarma gibi özelliklerle bilgiye hızlı ve verimli bir şekilde ulaşmanızı sağlıyor.</p>
              <div className="px-1 flex items-center">
                <a className="text-blue-500 font-semibold hover:mr-1 transition-all" href="/sanatci/ai/adil_erdem_bayazit">Hemen Dene</a>
                <ChevronRight className="hover:rotate-360 transition-all" color="oklch(0.623 0.214 259.815)" size={20} />
              </div>
            </span>

            <div className="flex justify-between max-sm:flex-col gap-6">
              <span className="border-3 border-neutral-900 rounded-3xl p-3">
                <div className="flex items-center gap-2 mb-3">
                  <div className="bg-neutral-900 p-2 rounded-xl">
                    <Languages size={22} />
                  </div>
                  <h4 className="text-lg font-medium">Dil Desteği</h4>
                </div>
                <p className="px-1 text-base mb-3 text-justify text-neutral-400">Sistemimiz, üç dili destekleyerek geniş ufuklara yelken açıyor. İçeriklerimiz, bu üç ana dil sayesinde büyük bir kitleye hitap etmekle kalmıyor, aynı zamanda yabancılara da Türk edebiyatının imgelerini ve detaylarını tanıtıyor.</p>
                <div className="px-1 flex items-center">
                  <a className="text-blue-500 font-semibold hover:mr-1 transition-all" href="/sanatci/adil_erdem_bayazit">Hemen Dene</a>
                  <ChevronRight className="hover:rotate-360 transition-all" color="oklch(0.623 0.214 259.815)" size={20} />
                </div>
              </span>
              <span className="border-3 border-neutral-900 rounded-3xl p-3">
                <div className="flex items-center gap-2 mb-3">
                  <div className="bg-neutral-900 p-2 rounded-xl">
                    <Volume1 size={22} />
                  </div>
                  <h4 className="text-lg font-medium">Sesli Okuma Asistanı</h4>
                </div>
                <p className="px-1 text-base mb-3 text-justify text-neutral-400">Çok amaçlı olarak programladığımız sesli okuma asistanı, dışarıda kulaklığınızı takarak araştırma yapmanıza, dinleyerek yazmanıza gibi işlevlerde size yardımcı oluyor. Sizin hangi durumda olduğunuza bağlı olarak araştırmanızı kolaylaştırıyor.</p>
                <div className="px-1 flex items-center">
                  <a className="text-blue-500 font-semibold hover:mr-1 transition-all" href="/sanatci/adil_erdem_bayazit">Hemen Dene</a>
                  <ChevronRight className="hover:rotate-360 transition-all" color="oklch(0.623 0.214 259.815)" size={20} />
                </div>
              </span>
            </div>
          </div>
        </section>

        <section id="books" className="flex gap-6 flex-col mx-auto items-end justify-start max-w-[98.6rem] mt-24 pr-10 pl-10 max-sm:pl-5 max-sm:pr-5">
          <div className="flex items-center gap-2">
            <h1 className="text-3xl text-white font-semibold">Eserler</h1>
            <div className="p-2.5 rounded-2xl bg-blue-600">
              <Book color="white" size={25} />    
            </div>
          </div>

          <div className="flex gap-6 justify-between max-sm:w-full max-sm:flex-col">
            <ul className="flex flex-row gap-6 w-auto justify-between">
              <li className="bg-neutral-900 p-3 max-sm:w-full rounded-3xl flex flex-col">
                <span className="bg-white/5 w-[282px] h-[350px] max-sm:w-full relative rounded-xl"></span>
                <div className="px-1">
                  <h3 className="mt-4 mb-1 text-white font-medium text-xl">Sebeb Ey</h3>
                  <p className="text-base text-justify text-neutral-400">Adil Erdem Bayazıt</p>
                </div>
              </li>

              <li className="bg-neutral-900 p-3 rounded-3xl flex flex-col max-lg:hidden">
                <span className="bg-white/5 w-[282px] h-[350px] relative rounded-xl"></span>
                <div className="px-1">
                  <h3 className="mt-4 mb-1 text-white font-medium text-xl">Sokağın Zulası</h3>
                  <p className="text-base text-justify text-neutral-400">Ahmet Ümit</p>
                </div>
              </li>

              <li className="bg-neutral-900 p-3 rounded-3xl flex flex-col max-2xl:hidden">
                <span className="bg-white/5 w-[282px] h-[350px] relative rounded-xl"></span>
                <div className="px-1">
                  <h3 className="mt-4 mb-1 text-white font-medium text-xl">Huzur</h3>
                  <p className="text-base text-justify text-neutral-400">Ahmet Hamdi Tanpınar</p>
                </div>
              </li> 
            </ul>

            <div className="flex flex-col w-[34%] max-2xl:w-auto">
              <div className="bg-neutral-900 p-3 px-4 rounded-3xl">
                <p className="text-justify">260'dan fazla eser koleksiyonu ile Edebî Haritam her zaman akademik araştırmalara yardımcı olmaktadır. Eserler, farklı dönemlerden ve türlerden gelerek geniş bir perspektif sunmaktadır. Bu eserler, edebi çalışmalar yaparken derinlemesine inceleme imkanı sağlamakla kalmıyor çeşitli temalar etrafında zengin bir analiz yapılmasına da olanak tanıyor.</p>
                <div className="flex items-center mt-4 -mx-1">
                  <a className="bg-white/5 text-white rounded-xl py-3 w-full text-center font-semibold hover:bg-transparent transition-all" href="/eserler">Eserleri İncele</a>
                </div>
              </div>

            </div>
          </div>
        </section>
      </div>
    </>
  );
}
