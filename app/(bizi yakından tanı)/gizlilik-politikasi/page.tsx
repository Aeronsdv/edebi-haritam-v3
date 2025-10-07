
export default async function About() {

  return (
    <>
        <div className="pb-24">
            <section id="hero" className="flex flex-col mx-auto justify-between max-w-[98.6rem] pr-10 pl-10 max-sm:pl-5 max-sm:pr-5">
                <h4 className="text-4xl font-semibold dark:dark:text-white text-center mb-6">Gizlilik Politikası ve Kişisel Verilerin Korunması</h4>
                
                <div className="space-y-6 text-justify leading-relaxed">
                    <p>
                        Edebi Haritam ("biz", "bizim", "platform") olarak, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) 
                        ve diğer ilgili mevzuat hükümleri doğrultusunda kişisel verilerinizin güvenliği konusunda azami 
                        hassasiyeti göstermekteyiz. Bu politika, kişisel verilerinizin nasıl işlendiği, korunduğu ve haklarınız 
                        hakkında sizi bilgilendirmek amacıyla hazırlanmıştır.
                    </p>

                    <div>
                        <h5 className="text-xl font-semibold dark:text-white mb-3">1. Veri Sorumlusu</h5>
                        <p>
                            Kişisel verilerinizin işlenmesinden sorumlu olan veri sorumlusu Edebi Haritam platformudur. 
                            İletişim bilgilerimiz: <a href="mailto:info@edebiharitam.com.tr" className="text-blue-500 underline">info@edebiharitam.com.tr</a>
                        </p>
                    </div>

                    <div>
                        <h5 className="text-xl font-semibold dark:text-white mb-3">2. İşlenen Kişisel Veriler</h5>
                        <p>Platformumuzda aşağıdaki kişisel verileriniz işlenmektedir:</p>
                        <ul className="list-disc ml-6 mt-2 space-y-1">
                            <li><strong>Kimlik Verileri:</strong> Ad, soyad, e-posta adresi</li>
                            <li><strong>İletişim Verileri:</strong> E-posta adresi, mesaj içerikleri</li>
                            <li><strong>Kullanıcı İçerik Verileri:</strong> Paylaştığınız edebi eserler, yorumlar, değerlendirmeler</li>
                            <li><strong>Teknik Veriler:</strong> Çerez bilgileri, cihaz bilgileri</li>
                            <li><strong>İşlem Verileri:</strong> Platform kullanım geçmişi, etkileşim verileri</li>
                        </ul>
                    </div>

                    <div>
                        <h5 className="text-xl font-semibold dark:text-white mb-3">3. Kişisel Verilerin İşlenme Amaçları ve Hukuki Dayanakları</h5>
                        <p>Kişisel verileriniz aşağıdaki amaçlarla işlenmektedir:</p>
                        <ul className="list-disc ml-6 mt-2 space-y-2">
                            <li><strong>Hizmet Sunumu (KVKK m.5/2-c):</strong> Platform hizmetlerinin sunulması, üyelik işlemleri</li>
                            <li><strong>Sözleşmenin İfası (KVKK m.5/2-c):</strong> Kullanım koşulları ve üyelik sözleşmesinin yerine getirilmesi</li>
                            <li><strong>Meşru Menfaat (KVKK m.5/2-f):</strong> Platform güvenliği, hizmet iyileştirme, analitik</li>
                            <li><strong>Açık Rıza (KVKK m.5/2-a):</strong> Pazarlama iletişimi, kişiselleştirilmiş içerik</li>
                            <li><strong>Hukuki Yükümlülük (KVKK m.5/2-c):</strong> Yasal düzenlemelere uyum</li>
                        </ul>
                    </div>

                    <div>
                        <h5 className="text-xl font-semibold dark:text-white mb-3">4. Üçüncü Taraf Hizmet Sağlayıcıları</h5>
                        <p>Platformumuzda kullanılan üçüncü taraf hizmetler:</p>
                        <ul className="list-disc ml-6 mt-2 space-y-1">
                            <li><strong>Google Analytics:</strong> Site kullanım analizi (anonimleştirilmiş)</li>
                            <li><strong>Google AdSense:</strong> Reklam hizmetleri</li>
                            <li><strong>Hosting Sağlayıcısı:</strong> Veri depolama ve barındırma</li>
                        </ul>
                        <p className="mt-2">
                            Bu hizmet sağlayıcıları, kendi gizlilik politikaları çerçevesinde veri işlemektedir ve 
                            uluslararası veri koruma standartlarına uygun olarak faaliyet göstermektedir.
                        </p>
                    </div>

                    <div>
                        <h5 className="text-xl font-semibold dark:text-white mb-3">5. Kişisel Verilerin Saklanma Süresi</h5>
                        <ul className="list-disc ml-6 space-y-1">
                            <li>Hesap verileri: Hesap silininceye kadar</li>
                            <li>İşlem kayıtları: Yasal zorunluluklar doğrultusunda (genelde 10 yıl)</li>
                            <li>Pazarlama rızası: Rıza geri çekilene kadar</li>
                            <li>Pasif hesaplar: 2 yıl süreyle giriş yapılmayan hesaplar silinir</li>
                            <li>Log kayıtları: 1 yıl</li>
                        </ul>
                    </div>

                    <div>
                        <h5 className="text-xl font-semibold dark:text-white mb-3">6. KVKK Kapsamında Sahip Olduğunuz Haklar</h5>
                        <p>KVKK madde 11 uyarınca aşağıdaki haklara sahipsiniz:</p>
                        <ul className="list-disc ml-6 mt-2 space-y-1">
                            <li>Kişisel verilerinizin işlenip işlenmediğini öğrenme</li>
                            <li>İşlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme</li>
                            <li>Yurt içinde/dışında aktarıldığı üçüncü kişileri bilme</li>
                            <li>Eksik/yanlış işlenen verilerin düzeltilmesini isteme</li>
                            <li>Verilerin silinmesi veya yok edilmesini isteme</li>
                            <li>Düzeltme/silme işlemlerinin üçüncü kişilere bildirilmesini isteme</li>
                            <li>Münhasıran otomatik sistemler ile analiz edilmeme</li>
                            <li>Zararın giderilmesini talep etme</li>
                        </ul>
                    </div>

                    <div>
                        <h5 className="text-xl font-semibold dark:text-white mb-3">7. Veri Güvenliği</h5>
                        <p>
                            Kişisel verilerinizin güvenliği için teknik ve idari tedbirler almaktayız:
                        </p>
                        <ul className="list-disc ml-6 mt-2 space-y-1">
                            <li>SSL sertifikası ile şifrelenmiş veri iletimi</li>
                            <li>Güvenli veri merkezlerinde barındırma</li>
                            <li>Erişim kontrolleri ve yetkilendirme sistemleri</li>
                            <li>Düzenli güvenlik denetimleri</li>
                            <li>Veri yedekleme ve kurtarma prosedürleri</li>
                        </ul>
                    </div>

                    <div>
                        <h5 className="text-xl font-semibold dark:text-white mb-3">8. Çerez Politikası</h5>
                        <p>
                            Platformumuzda kullanılan çerez türleri:
                        </p>
                        <ul className="list-disc ml-6 mt-2 space-y-1">
                            <li><strong>Zorunlu Çerezler:</strong> Oturum yönetimi, güvenlik</li>
                            <li><strong>Analitik Çerezler:</strong> Google Analytics (anonim)</li>
                            <li><strong>Reklam Çerezleri:</strong> Google AdSense</li>
                            <li><strong>Fonksiyonel Çerezler:</strong> Tercih kayıtları</li>
                        </ul>
                        <p className="mt-2">
                            Çerez tercihlerinizi tarayıcınız üzerinden yönetebilir veya 
                            <a href="https://myadcenter.google.com/" className="text-blue-500 underline ml-1">Google Reklam Ayarları</a> 
                            üzerinden kişiselleştirilmiş reklamları devre dışı bırakabilirsiniz.
                        </p>
                    </div>

                    <div>
                        <h5 className="text-xl font-semibold dark:text-white mb-3">9. Başvuru Hakkı</h5>
                        <p>
                            KVKK kapsamındaki haklarınızı kullanmak için aşağıdaki yollarla başvurabilirsiniz:
                        </p>
                        <ul className="list-disc ml-6 mt-2 space-y-1">
                            <li>E-posta: <a href="mailto:kvkk@edebiharitam.com.tr" className="text-blue-500 underline">kvkk@edebiharitam.com.tr</a></li>
                            <li>İletişim formu üzerinden</li>
                        </ul>
                        <p className="mt-2">
                            Başvurularınız en geç 30 gün içerisinde ücretsiz olarak yanıtlanacaktır. 
                        </p>
                    </div>

                    <div>
                        <h5 className="text-xl font-semibold dark:text-white mb-3">10. Politika Güncellemeleri</h5>
                        <p>
                            Bu politika gerektiğinde güncellenebilir. Önemli değişiklikler kayıtlı kullanıcılarımıza 
                            e-posta ile bildirilecektir. Güncel politikaya web sitemizden ulaşabilirsiniz.
                        </p>
                    </div>

                    <div>
                        <h5 className="text-xl font-semibold dark:text-white mb-3">11. İletişim</h5>
                        <p>
                            Bu politika ile ilgili sorularınız için:
                        </p>
                        <ul className="list-disc ml-6 mt-2 space-y-1">
                            <li>E-posta: <a href="mailto:info@edebiharitam.com.tr" className="text-blue-500 underline">info@edebiharitam.com.tr</a></li>
                            <li>KVKK başvuruları: <a href="mailto:kvkk@edebiharitam.com.tr" className="text-blue-500 underline">kvkk@edebiharitam.com.tr</a></li>
                        </ul>
                    </div>

                    <div className="bg-blue-500/15 p-4 rounded-3xl">
                        <p className="text-center font-semibold">
                            Bu Gizlilik Politikası, 6698 sayılı Kişisel Verilerin Korunması Kanunu ve 
                            ilgili mevzuat hükümleri uyarınca hazırlanmıştır.
                        </p>
                        <p className="text-center mt-2">
                            <strong>Son güncelleme tarihi: 28 Eylül 2025</strong>
                        </p>
                        <p className="text-center mt-1 text-sm dark:text-neutral-400 text-neutral-500">
                            Yürürlük tarihi: 28 Eylül 2025
                        </p>
                    </div>
                </div>
            </section>
        </div>
    </>
  );
}
