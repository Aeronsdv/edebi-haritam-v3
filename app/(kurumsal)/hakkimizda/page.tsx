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
        <section id="hero" className="flex flex-col mx-auto justify-between max-w-[98.6rem] min-h-[40vh] pr-10 pl-10 max-sm:pl-2.5 max-sm:pr-2.5">
            <div className="aboutbg rounded-3xl flex flex-wrap items-center w-full relative justify-between border-3 border-white/5">
                <div className=" py-20 max-md:pb-10 px-3 flex-col flex-[0_0_52%] max-md:flex-[0_0_100%] relative">
                    <h3 className="font-semibold text-3xl mb-1 max-md:text-center">Karmaşadan Uzak, Potansiyele Yakın!</h3>
                    <p className=" text-neutral-400  max-md:text-center">Bizler sizleri karmaşık bir çok dikkat dağıtıcı içeriklerden arındırarak araştırma potansiyelinizi en üst seviyeye taşımak için platformumuzu geliştirmeye devam ediyoruz.</p>
                    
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
                <div className="absolute flex list-none bottom-3 gap-3 left-3">
                    <li className="rounded-xl flex items-center bg-amber-500/15 text-amber-500 backdrop-blur-2xl font-semibold py-2 px-3"><User width={22} className="mr-1"></User>4</li>
                    <li className="rounded-xl flex items-center bg-blue-500/15 text-blue-500 backdrop-blur-2xl font-semibold py-2 px-3"><Clock width={22} className="mr-1"></Clock>2022</li>
                </div>
            </div>

            <div className="mb-24">
                <div className="list-none flex max-md:flex-wrap max-md:gap-4 justify-between mt-4">
                    <li className="bg-white/5 p-3 pr-4 rounded-3xl flex items-center max-md:flex-[0_0_100%]">
                        <Image alt="naime" src={naime} className={`mr-2 h-[50px] w-[50px] bg-left bg-no-repeat rounded-full bg-cover`}/>
                        <div className="flex flex-col">
                            <h4 className="font-medium">Naime Polat</h4>
                            <span className=" text-neutral-400">Proje Sahibi</span>
                        </div>
                    </li>
                    <li className="bg-white/5 p-3 pr-4 rounded-3xl flex items-center max-md:flex-[0_0_100%]">
                        <Image alt="ahmet" src={ahmet} className={`mr-2 h-[50px] w-[50px] bg-left bg-no-repeat rounded-full bg-cover`}/>
                        <div className="flex flex-col">
                            <h4 className=" font-medium">Ahmet Emin Gündoğdu</h4>
                            <span className=" text-neutral-400">Geliştirici</span>
                        </div>
                    </li>
                    <li className="bg-white/5 p-3 pr-4 rounded-3xl flex items-center max-md:flex-[0_0_100%]">
                        <Image alt="berat" src={berat} className={`mr-2 h-[50px] w-[50px] bg-left bg-no-repeat rounded-full bg-cover`}/>
                        <div className="flex flex-col">
                            <h4 className=" font-medium">Berat Yasin Kalafat</h4>
                            <span className=" text-neutral-400">Veri Yöneticisi</span>
                        </div>
                    </li>
                    <li className="bg-white/5 p-3 pr-4 rounded-3xl flex items-center max-md:flex-[0_0_100%]">
                        <Image alt="talha" src={talha} className={`mr-2 h-[50px] w-[50px] bg-left bg-no-repeat rounded-full bg-cover`}/>
                        <div className="flex flex-col">
                            <h4 className=" font-medium">Talha Mert</h4>
                            <span className=" text-neutral-400">Sponsor</span>
                        </div>
                    </li>
                </div>
            </div>
            
            <h3 className="mb-4 mt-8 font-semibold text-3xl ml-2">Görevimiz</h3>
            <div className="mb-24">
                <div className="bg-white/5 rounded-3xl px-4 py-3">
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

            <h3 className="mb-4 mt-8 font-semibold text-3xl ml-2">Videolar</h3>
            <section className="flex gap-4 flex-wrap justify-start w-full">
                 <div className="flex flex-col items-center gap-4 w-[48%] max-md:w-full mb-4">
                    <div className="flex items-center justify-between w-full">
                        <h4 className="bg-blue-500 rounded-3xl text-base font-medium px-4 py-2">Yeni Edebi Haritam V3 🎉</h4>
                        <span className="bg-white/5 border-2 border-white/5 py-2 px-4 rounded-3xl flex items-center gap-2">4 <AlignJustify /></span>
                    </div>
                    <iframe className="rounded-3xl w-full h-[400px]" src="https://www.youtube.com/embed/coming-soon" title="Edebi Haritam İlk Tanıtım" frameBorder="0" allowFullScreen></iframe>
                </div>
                <div className="flex flex-col items-center gap-4 w-[48%] max-md:w-full mb-4">
                    <div className="flex items-center justify-between w-full">
                        <h4 className="bg-blue-500 rounded-3xl text-base font-medium px-4 py-2">Yeni Edebi Haritam V2 😎</h4>
                        <span className="bg-white/5 border-2 border-white/5 py-2 px-4 rounded-3xl flex items-center gap-2">3 <AlignJustify /></span>
                    </div>
                    <iframe className="rounded-3xl w-full h-[400px]" src="https://www.youtube.com/embed/gIQN2XB9AiI" title="Edebi Haritam İlk Tanıtım" frameBorder="0" allowFullScreen></iframe>
                </div>
                <div className="flex flex-col items-center gap-4 w-[48%] max-md:w-full">
                    <div className="flex items-center justify-between w-full">
                        <h4 className="bg-blue-500 rounded-3xl text-base font-medium px-4 py-2">Tanıtım Filmi 📹</h4>
                        <span className="bg-white/5 border-2 border-white/5 py-2 px-4 rounded-3xl flex items-center gap-2">2 <AlignJustify /></span>
                    </div>
                    <iframe className="rounded-3xl w-full h-[400px]" src="https://www.youtube.com/embed/ymWWfknJPeU" title="Edebi Haritam İlk Tanıtım" frameBorder="0" allowFullScreen></iframe>
                </div>
                <div className="flex flex-col items-center gap-4 w-[48%] max-md:w-full">
                    <div className="flex items-center justify-between w-full">
                        <h4 className="bg-blue-500 rounded-3xl text-base font-medium px-4 py-2">İlk Lansman 💪</h4>
                        <span className="bg-white/5 border-2 border-white/5 py-2 px-4 rounded-3xl flex items-center gap-2">1 <AlignJustify /></span>
                    </div>
                    <iframe className="rounded-3xl w-full h-[400px]" src="https://www.youtube.com/embed/_1IMGEO1-nY" title="Edebi Haritam İlk Tanıtım" frameBorder="0" allowFullScreen></iframe>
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
