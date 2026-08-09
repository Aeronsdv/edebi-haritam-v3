'use client';

import edebi from "@/public/edebiharitam.png";
import Image from "next/image";
import Link from "next/link";

const Footer = () => {
    return ( 
        <footer className="flex mx-auto flex-col items-center justify-between max-w-[98.6rem] pr-10 pl-10 mt-10 w-full">
            <div className="flex flex-row justify-between items-center">
                <div className="flex flex-col w-[100%] xl:w-[50%]">
                    <div className="flex items-center mb-4 gap-4">
                        <Image src={edebi} width={48} alt="edebi" className="rounded-xl" />
                        <p className="text-2xl font-semibold">Edebi Haritam</p>
                    </div>

                    <p className="dark:text-neutral-400 text-neutral-500 break-words max-sm:text-justify">İstanbul Edebiyatçılar Haritası, İstanbul&apos;un kültürel zenginliğini edebiyatla keşfeder, yerel yazarları bir araya getirir ve genç yeteneklere yaratıcı bir platform sunar. Edebiyatseverleri, şehrin hikayelerini birlikte keşfetmeye davet eder.</p>
                </div>
                
                <div className="items-start justify-between gap-4 w-[40%] hidden xl:flex">
                    <div>
                        <p className="text-xl font-semibold mb-2">Hızlı Erişimler</p>
                        <div className="flex flex-col">
                            <Link href="/" className="dark:text-neutral-400 text-neutral-500">Anasayfa</Link>
                            <Link href="/sanatcilar" className="dark:text-neutral-400 text-neutral-500">Sanatçılar</Link>
                            <Link href="/eserler" className="dark:text-neutral-400 text-neutral-500">Eserler</Link>
                            <Link href="/harita" className="dark:text-neutral-400 text-neutral-500">Harita</Link>
                        </div>
                    </div>

                    <div>
                        <p className="text-xl font-semibold mb-2">Kurumsal</p>
                        <div className="flex flex-col">
                            <Link href="/hakkimizda" className="dark:text-neutral-400 text-neutral-500">Hakkımızda</Link>
                            <Link href="/misyonumuz" className="dark:text-neutral-400 text-neutral-500">Misyonumuz</Link>
                            <Link href="/vizyonumuz" className="dark:text-neutral-400 text-neutral-500">Vizyonumuz</Link>
                            <Link href="/gizlilik-politikasi" className="dark:text-neutral-400 text-neutral-500">Gizlilik Politikası</Link>
                            <button
                              onClick={() => {
                                if (typeof window !== 'undefined') {
                                  window.dispatchEvent(new Event('open-cookie-settings'));
                                }
                              }}
                              className="text-left dark:text-neutral-400 text-neutral-500 hover:text-amber-500 transition-colors cursor-pointer"
                            >
                              Çerez Tercihleri
                            </button>
                        </div>
                    </div>

                    <div>
                        <p className="text-xl font-semibold mb-2">Sosyal Medya</p>
                        <div className="flex flex-col">
                            <a href="https://www.youtube.com/@edebiharitam" className="dark:text-neutral-400 text-neutral-500">Youtube</a>
                            <a href="https://www.instagram.com/edebiharitam/" className="dark:text-neutral-400 text-neutral-500">Instagram</a>
                            <a href="#" className="dark:text-neutral-400 text-neutral-500">Tiktok</a>
                        </div>
                    </div>
                </div>
            </div>

           <div className="border-t-2 max-md:mb-[125px] dark:border-white/5 border-black/5 w-full mt-15 pt-5 mb-5 flex justify-between items-center max-lg:flex-col max-lg:gap-2 max-sm:text-sm">
                <p className="text-center lg:text-left">© 2022 - {new Date().getFullYear()} <strong>Edebi Haritam</strong>, Tüm Hakları Saklıdır.</p>

                <p><strong><Link target="_blank" href="https://aentstudio.com.tr">Aent Studio</Link></strong> tarafından 💙 ile geliştirildi.</p>
           </div>
        </footer>
     );
}
 
export default Footer;
