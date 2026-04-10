import { AlignJustify, Clock, User } from "lucide-react";
import instagram from "@/public/social/instagram.png"
import youtube from "@/public/social/youtube.png"
import tiktok from "@/public/social/tiktok.png"
import facebook from "@/public/social/facebook.png"
import naime from "@/public/crew/naime.jpg"
import ahmet from "@/public/crew/ahmet.jpg"
import talha from "@/public/crew/talha.jpg"
import berat from "@/public/crew/berat.jpg"
import Image from "next/image";

export default async function About() {

  return (
    <div className="pb-24">
        <section id="hero" className="flex flex-col mx-auto justify-between max-w-[98.6rem] min-h-[40vh] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5">
            <div className="aboutbg rounded-3xl flex flex-wrap items-center w-full relative justify-between border-3 dark:border-white/5 border-black/5">
                <div className=" py-20 max-md:pb-10 px-6 flex-col flex-[0_0_52%] max-md:flex-[0_0_100%] relative">
                    <h1 className="font-bold text-4xl max-md:text-4xl mb-3 max-md:text-center leading-tight">
                        <span className="block dark:text-white text-neutral-900">Karmaşadan Uzak,</span>
                        <span className="block bg-gradient-to-r from-blue-400 via-blue-500 to-blue-600 bg-clip-text text-transparent">
                            Potansiyele Yakın!
                        </span>
                    </h1>
                    <p className="dark:text-neutral-400 text-neutral-500 text-base max-md:text-center leading-relaxed">Bizler sizleri karmaşık bir çok dikkat dağıtıcı içeriklerden arındırarak araştırma potansiyelinizi en üst seviyeye taşımak için platformumuzu geliştirmeye devam ediyoruz.</p>
                    
                </div>
                <div className="flex-[0_0_48%] max-md:flex-[0_0_100%] gap-3 flex relative items-center justify-end -translate-x-3">
                    <div className="w-44">
                        <div className="relative">
                            <Image width={200} height={200} className="object-cover aspect-[5/6] rounded-xl" src="https://images.unsplash.com/photo-1485217988980-11786ced9454?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&h=528&q=80" alt=""/>
                        </div>
                    </div>
                    <div className="w-44 flex gap-3 flex-col py-3">
                        <div className="relative">
                            <Image width={200} height={200} className="object-cover aspect-[5/6] rounded-xl" src="https://images.unsplash.com/photo-1557804506-669a67965ba0?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&h=528&q=80" alt=""/>
                        </div>
                        <div className="relative">
                            <Image width={200} height={200} className="object-cover aspect-[5/6] rounded-xl" src="https://images.unsplash.com/photo-1559136555-9303baea8ebd?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&crop=focalpoint&fp-x=.4&w=396&h=528&q=80" alt=""/>
                        </div>
                    </div>
                </div>
                <div className="absolute flex list-none bottom-4 gap-3 left-4">
                    <li className="rounded-xl flex items-center gap-2 dark:bg-white/5 bg-black/5 backdrop-blur-2xl py-2.5 px-4">
                        <User width={18} className="text-blue-500" strokeWidth={2.5} />
                        <span className="dark:text-white text-neutral-900 font-semibold">4</span>
                    </li>
                    <li className="rounded-xl flex items-center gap-2 dark:bg-white/5 bg-black/5 backdrop-blur-2xl py-2.5 px-4">
                        <Clock width={18} className="text-blue-500" strokeWidth={2.5} />
                        <span className="dark:text-white text-neutral-900 font-semibold">2022</span>
                    </li>
                </div>
            </div>

            {/* Ekip Bölümü */}
            <div className="mb-24 mt-20">
                <div className="text-center mb-10">
                    <h2 className="text-4xl max-md:text-3xl font-bold dark:text-white text-neutral-900 mb-2">
                        Bizimle Tanışın
                    </h2>
                    <p className="dark:text-neutral-400 text-neutral-500 text-base max-w-2xl mx-auto">
                        Edebi Haritam'ı hayata geçiren tutkulu ekibimiz
                    </p>
                </div>
                
                <div className="grid grid-cols-4 max-lg:grid-cols-2 max-sm:grid-cols-1 gap-6">
                    {/* Naime Polat - Proje Sahibi */}
                    <div className="group relative cursor-pointer">
                        <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-6 flex flex-col items-center text-center hover:scale-105 transition-all duration-300 h-[240px]">
                            <div className="relative mb-4 group/tooltip">
                                <Image alt="naime" src={naime} width={110} height={110} className="rounded-full object-cover border-4 dark:border-white/10 border-black/10 group-hover:border-blue-500/30 transition-all duration-300"/>
                                <div className="absolute -bottom-0 -right-0 p-2 rounded-full bg-blue-500 shadow-lg">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/>
                                    </svg>
                                </div>
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 dark:bg-white bg-black dark:text-neutral-900 text-white text-xs rounded-xl opacity-0 invisible group-hover/tooltip:opacity-100 group-hover/tooltip:visible transition-all duration-200 whitespace-nowrap z-10 pointer-events-none">
                                    <div className="font-medium">Projenin kurucusu ve vizyoneri 🎩</div>
                                </div>
                            </div>
                            <div className="flex-1 flex flex-col justify-center">
                                <h3 className="text-base font-bold dark:text-white text-neutral-900 mb-1 leading-tight">Naime Polat</h3>
                                <span className="text-sm dark:text-neutral-400 text-neutral-500 font-medium">Proje Sahibi</span>
                            </div>
                        </div>
                    </div>

                    {/* Ahmet Emin Gündoğdu - Geliştirici */}
                    <div className="group relative cursor-pointer">
                        <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-6 flex flex-col items-center text-center hover:scale-105 transition-all duration-300 h-[240px]">
                            <div className="relative mb-4 group/tooltip">
                                <Image alt="ahmet" src={ahmet} width={110} height={110} className="rounded-full object-cover border-4 dark:border-white/10 border-black/10 group-hover:border-blue-500/30 transition-all duration-300"/>
                                <div className="absolute -bottom-0 -right-0 p-2 rounded-full bg-blue-500 shadow-lg">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="16 18 22 12 16 6"/>
                                        <polyline points="8 6 2 12 8 18"/>
                                    </svg>
                                </div>
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 dark:bg-white bg-black dark:text-neutral-900 text-white text-xs rounded-xl opacity-0 invisible group-hover/tooltip:opacity-100 group-hover/tooltip:visible transition-all duration-200 whitespace-nowrap z-10 pointer-events-none">
                                    <div className="font-medium">Platformun mimarı 😎</div>
                                </div>
                            </div>
                            <div className="flex-1 flex flex-col justify-center">
                                <h3 className="text-base font-bold dark:text-white text-neutral-900 mb-1 leading-tight">Ahmet Emin<br/>Gündoğdu</h3>
                                <span className="text-sm dark:text-neutral-400 text-neutral-500 font-medium">Geliştirici & Tasarımcı</span>
                            </div>
                        </div>
                    </div>

                    {/* Berat Yasin Kalafat - Veri Yöneticisi */}
                    <div className="group relative cursor-pointer">
                        <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-6 flex flex-col items-center text-center hover:scale-105 transition-all duration-300 h-[240px]">
                            <div className="relative mb-4 group/tooltip">
                                <Image alt="berat" src={berat} width={110} height={110} className="rounded-full object-cover border-4 dark:border-white/10 border-black/10 group-hover:border-blue-500/30 transition-all duration-300"/>
                                <div className="absolute -bottom-0 -right-0 p-2 rounded-full bg-blue-500 shadow-lg">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <ellipse cx="12" cy="5" rx="9" ry="3"/>
                                        <path d="M3 5V19A9 3 0 0 0 21 19V5"/>
                                        <path d="M3 12A9 3 0 0 0 21 12"/>
                                    </svg>
                                </div>
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 dark:bg-white bg-black dark:text-neutral-900 text-white text-xs rounded-xl opacity-0 invisible group-hover/tooltip:opacity-100 group-hover/tooltip:visible transition-all duration-200 whitespace-nowrap z-10 pointer-events-none">
                                    <div className="font-medium">Veritabanı ve içerik yöneticisi ✨</div>
                                </div>
                            </div>
                            <div className="flex-1 flex flex-col justify-center">
                                <h3 className="text-base font-bold dark:text-white text-neutral-900 mb-1 leading-tight">Berat Yasin<br/>Kalafat</h3>
                                <span className="text-sm dark:text-neutral-400 text-neutral-500 font-medium">Veri Yöneticisi</span>
                            </div>
                        </div>
                    </div>

                    {/* Talha Mert - Sponsor */}
                    <div className="group relative cursor-pointer">
                        <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-6 flex flex-col items-center text-center hover:scale-105 transition-all duration-300 h-[240px]">
                            <div className="relative mb-4 group/tooltip">
                                <Image alt="talha" src={talha} width={110} height={110} className="rounded-full object-cover border-4 dark:border-white/10 border-black/10 group-hover:border-blue-500/30 transition-all duration-300"/>
                                <div className="absolute -bottom-0 -right-0 p-2 rounded-full bg-blue-500 shadow-lg">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                                    </svg>
                                </div>
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 dark:bg-white bg-black dark:text-neutral-900 text-white text-xs rounded-xl opacity-0 invisible group-hover/tooltip:opacity-100 group-hover/tooltip:visible transition-all duration-200 whitespace-nowrap z-10 pointer-events-none">
                                    <div className="font-medium">Kısacası yardımcı patron 💪</div>
                                </div>
                            </div>
                            <div className="flex-1 flex flex-col justify-center">
                                <h3 className="text-base font-bold dark:text-white text-neutral-900 mb-1 leading-tight">Talha Mert</h3>
                                <span className="text-sm dark:text-neutral-400 text-neutral-500 font-medium">Ekip Yöneticisi</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            {/* Görevimiz Bölümü */}
            <div className="mb-40 mt-20">
                <div className="text-center mb-10">
                    <h2 className="text-4xl max-md:text-3xl font-bold dark:text-white text-neutral-900 mb-2">
                        Görevimiz
                    </h2>
                    <p className="dark:text-neutral-400 text-neutral-500 text-base max-w-2xl mx-auto">
                        İstanbul'un edebi mirasını koruyup geleceğe taşıyoruz
                    </p>
                </div>
                
                <div className="dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 rounded-3xl p-6 max-md:p-6">
                    <p className="text-justify">
                        İstanbul Edebiyatçılar Haritası olarak, amacımız İstanbul’un kültürel zenginliğini ve tarihini edebiyatla harmanlayarak okurlarımıza sunmaktır. İstanbul&#39;un dört bir yanında yetişen yerel yazarları bir araya getirerek, bu eşsiz şehrin sokaklarını, meydanlarını ve gizemli köşelerini edebiyatın gözüyle aydınlatmayı hedefliyoruz. Yazarlarımızın duyarlı kalemlerinden çıkan hikayeler aracılığıyla, okurlarımızı İstanbul&#39;un farklı renklerini ve dokularını keşfetmeye davet ediyoruz.
                    </p>
                    <br></br>
                    <p className="text-justify">
                        Edebiyatın birleştirici gücüne inanarak, farklı kültürlerden gelen yazarları ortak bir dilde buluşturmayı amaçlıyoruz. Genç ve yeni sesleri destekleyerek, onlara yaratıcı bir platform sağlıyoruz. Bu sayede, İstanbul&#39;un edebiyat sahnesine katkıda bulunarak, şehrin geçmişini ve geleceğini edebiyatın derinlikli perspektifiyle keşfetmeyi hedefliyoruz. Yaratıcılığı teşvik eden bir ortam yaratarak, sanatçılara ilham verip yeni edebiyat dünyasına katkıda bulunmayı amaçlıyoruz.
                    </p>
                    <br></br>
                    <p className="text-justify">
                        İstanbul&#39;un edebi zenginliklerini keşfetmeye hevesli olan edebiyatseverleri sitemizde bir araya getiriyoruz. Okurlarımızla sürekli etkileşimde bulunarak, onların geri bildirimlerini değerlendiriyor ve bu büyülü şehrin edebi hazinelerini birlikte keşfetmeyi önemsiyoruz. İstanbul’u sadece fiziksel bir mekan olarak değil, aynı zamanda zengin kültürel bağlamı ve hikayeleriyle bir bütün olarak sunmayı görev ediniyoruz. Bu misyonla, İstanbul’un edebiyat yolculuğuna katılmaya hazır olan herkesi kelimelerle örülü bu serüvene davet ediyoruz.
                    </p>
                </div>
            </div>

            <div className="text-center mb-10">
                <h2 className="text-4xl max-md:text-3xl font-bold dark:text-white text-neutral-900 mb-2">
                    Videolar
                </h2>
                <p className="dark:text-neutral-400 text-neutral-500 text-base max-w-2xl mx-auto">
                    Edebi Haritam'ın gelişim sürecini ve tanıtımlarını keşfedin
                </p>
            </div>
            <section className="flex gap-4 flex-wrap justify-start w-full">
                 <div className="flex flex-col items-center gap-4 w-[48%] max-md:w-full mb-4">
                    <div className="flex items-center justify-between w-full">
                        <h4 className="bg-blue-500 rounded-3xl text-base font-medium px-4 py-2">Yeni Edebi Haritam V3 🎉</h4>
                        <span className="bg-white/5 border-2 border-white/5 py-2 px-4 rounded-3xl flex items-center gap-2">4 <AlignJustify /></span>
                    </div>
                    <iframe className="rounded-3xl w-full h-[400px]" src="https://www.youtube.com/embed/3KugKFqroOo" title="Edebi Haritam V3 Tanıtım" frameBorder="0" allowFullScreen></iframe>
                </div>
                <div className="flex flex-col items-center gap-4 w-[48%] max-md:w-full mb-4">
                    <div className="flex items-center justify-between w-full">
                        <h4 className="bg-blue-500 rounded-3xl text-base font-medium px-4 py-2">Yeni Edebi Haritam V2 😎</h4>
                        <span className="bg-white/5 border-2 border-white/5 py-2 px-4 rounded-3xl flex items-center gap-2">3 <AlignJustify /></span>
                    </div>
                    <iframe className="rounded-3xl w-full h-[400px]" src="https://www.youtube.com/embed/gIQN2XB9AiI" title="Edebi Haritam V2 Tanıtım" frameBorder="0" allowFullScreen></iframe>
                </div>
                <div className="flex flex-col items-center gap-4 w-[48%] max-md:w-full">
                    <div className="flex items-center justify-between w-full">
                        <h4 className="bg-blue-500 rounded-3xl text-base font-medium px-4 py-2">Tanıtım Filmi 📹</h4>
                        <span className="bg-white/5 border-2 border-white/5 py-2 px-4 rounded-3xl flex items-center gap-2">2 <AlignJustify /></span>
                    </div>
                    <iframe className="rounded-3xl w-full h-[400px]" src="https://www.youtube.com/embed/ymWWfknJPeU" title="Edebi Haritam Tanıtım Filmi" frameBorder="0" allowFullScreen></iframe>
                </div>
                <div className="flex flex-col items-center gap-4 w-[48%] max-md:w-full">
                    <div className="flex items-center justify-between w-full">
                        <h4 className="bg-blue-500 rounded-3xl text-base font-medium px-4 py-2">İlk Lansman 💪</h4>
                        <span className="bg-white/5 border-2 border-white/5 py-2 px-4 rounded-3xl flex items-center gap-2">1 <AlignJustify /></span>
                    </div>
                    <iframe className="rounded-3xl w-full h-[400px]" src="https://www.youtube.com/embed/_1IMGEO1-nY" title="Edebi Haritam İlk Lansman" frameBorder="0" allowFullScreen></iframe>
                </div>
            </section>

            <h3 className="mb-4 mt-8 font-semibold text-3xl ml-2">Sosyal Medya</h3>
            <section className="flex gap-4 flex-wrap justify-start">
                <a href="https://instagram.com/edebiharitam/" className="flex bg-white/5 rounded-[20px] items-center p-2 pr-3">
                    <Image src={instagram} width="35" className="rounded-xl" alt="instagram" />
                    <p className="font-medium ml-2">İnstagram</p>
                </a>
                <a href="https://www.tiktok.com/@edebiharitam" className="flex bg-white/5 rounded-[20px] items-center p-2 pr-3">
                    <Image src={tiktok} width="35" className="rounded-xl" alt="tiktok" />
                    <p className="font-medium ml-2">TikTok</p>
                </a>
                <a href="https://www.youtube.com/@edebiharitam" className="flex bg-white/5 rounded-[20px] items-center p-2 pr-3">
                    <Image src={youtube} width="35" className="rounded-xl" alt="youtube" />
                    <p className="font-medium ml-2">YouTube</p>
                </a>
                <a href="https://www.facebook.com/profile.php?id=61555017608780" className="flex bg-white/5 rounded-[20px] items-center p-2 pr-3">
                    <Image src={facebook} width="35" className="rounded-xl" alt="facebook" />
                    <p className="font-medium ml-2">Facebook</p>
                </a>
            </section>
        </section>
    </div>
  );
}
