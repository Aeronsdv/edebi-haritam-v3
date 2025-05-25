import edebi from "@/public/edebiharitam.png"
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

                    <p className="text-neutral-400 break-words max-sm:text-justify">İstanbul Edebiyatçılar Haritası, İstanbul&apos;un kültürel zenginliğini edebiyatla keşfeder, yerel yazarları bir araya getirir ve genç yeteneklere yaratıcı bir platform sunar. Edebiyatseverleri, şehrin hikayelerini birlikte keşfetmeye davet eder.</p>
                </div>
                
                <div className="items-start justify-between gap-4 w-[40%] hidden xl:flex">
                    <div>
                        <p className="text-xl font-semibold mb-2">Hızlı Erişimler</p>
                        <div className="flex flex-col">
                            <Link href="/" className="text-neutral-400">Anasayfa</Link>
                            <Link href="/sanatcilar" className="text-neutral-400">Sanatçılar</Link>
                            <Link href="/eserler" className="text-neutral-400">Eserler</Link>
                            <Link href="/harita" className="text-neutral-400">Harita</Link>
                        </div>
                    </div>

                    <div>
                        <p className="text-xl font-semibold mb-2">Kurumsal</p>
                        <div className="flex flex-col">
                            <Link href="/hakkimizda" className="text-neutral-400">Hakkımızda</Link>
                            <Link href="/misyonumuz" className="text-neutral-400">Misyonumuz</Link>
                            <Link href="/vizyonumuz" className="text-neutral-400">Vizyonumuz</Link>
                            <Link href="/gizlilik-politikasi" className="text-neutral-400">Gizlilk Politikası</Link>
                        </div>
                    </div>

                    <div>
                        <p className="text-xl font-semibold mb-2">Sosyal Medya</p>
                        <div className="flex flex-col">
                            <a href="https://www.youtube.com/@edebiharitam" className="text-neutral-400">Youtube</a>
                            <a href="https://www.instagram.com/edebiharitam/" className="text-neutral-400">İnstagram</a>
                            <a href="#" className="text-neutral-400">Tiktok</a>
                        </div>
                    </div>
                </div>
            </div>

           <div className="border-t-2 border-neutral-900 w-full mt-15 pt-5 mb-5 flex justify-between items-center max-lg:flex-col max-lg:gap-2 max-sm:text-sm">
                <p className="text-center lg:text-left">© 2022 - {new Date().getFullYear()} Edebi Haritam, Tüm Hakları Saklıdır.</p>

                <p>Aent Development tarafından 💙 ile geliştirildi.</p>
           </div>
        </footer>
     );
}
 
export default Footer;