
export default async function About() {

  return (
    <>
        <div className="pb-24">
            <section id="hero" className="flex flex-col mx-auto justify-between max-w-[98.6rem] pr-10 pl-10 max-sm:pl-2.5 max-sm:pr-2.5">
                <h4 className="text-4xl font-semibold text-white text-center mb-6">Gizlilik Politikası</h4>
                İstanbul Edebiyatçılar Haritası olarak, kullanıcılarımızın gizliliğine büyük önem veriyoruz. Bu gizlilik politikası, hangi bilgileri topladığımızı, bu bilgileri nasıl kullandığımızı ve koruduğumuzu açıklamaktadır.
                <br/><br/>
                <strong>1. Topladığımız Bilgiler</strong><br/>
                - Kullanıcılarımızdan yalnızca gerekli bilgileri topluyoruz: e-posta adresiniz ve adınız.<br/>
                - Ayrıca, Google Analytics kullanarak anonimleştirilmiş veriler toplanmaktadır (örneğin, siteyi kullanım şekliniz ve ziyaretçi trafiği verileri).
                <br/><br/>
                <strong>2. Bilgilerin Kullanımı</strong><br/>
                - Topladığımız bilgileri, sistemimizin güvenliği ve aktivitelerin izlenmesi amacıyla kullanıyoruz.<br/>
                - Google AdSense, sitemizdeki reklamların yönetimi ve özelleştirilmesi için çerezler aracılığıyla veri toplayabilir.
                <br/><br/>
                <strong>3. Bilgilerin Paylaşımı</strong><br/>
                - Topladığımız bilgileri hiçbir üçüncü taraf kurum veya kuruluş ile paylaşmıyoruz.<br/>
                - Google AdSense ve Google Analytics gibi üçüncü taraf hizmetler, kendi çerez politikaları doğrultusunda veri toplayabilir. Ancak, bu veriler kişisel olarak tanımlanabilir bilgiler içermez.
                <br/><br/>
                <strong>4. Bilgilerin Saklanma Süresi</strong><br/>
                - Hesabınıza 30 gün boyunca giriş yapmadığınız takdirde, bilgileriniz otomatik olarak sistemimizden silinecektir.
                <br/><br/>
                <strong>5. Kullanıcı Hakları</strong><br/>
                - Kullanıcılarımız, herkese açık profillerinde sergilenen herhangi bir bilgiyi gizleme talebinde bulunabilirler.<br/>
                - Ayrıca, Google Analytics&#39;in veri toplamasını engellemek için <span className="text-blue-500">Google Analytics Opt-out Browser Add-on</span> kullanabilirsiniz.    
                <br/><br/>
                <strong>6. Veri Güvenliği</strong><br/>
                - Verileriniz, erişimi sınırlı, yüksek güvenlikli bir veri merkezinde korunmaktadır.<br/>
                - Google AdSense ve Google Analytics tarafından toplanan veriler, Google&#39;ın veri güvenliği politikalarına tabidir.
                <br/><br/>
                <strong>7. Çerez Politikası</strong><br/>
                - Çerezler, yalnızca kullanıcı girişlerinin ve yetkilendirme uygulamalarının doğrulanması amacıyla kullanılmaktadır.<br/>
                - Google AdSense çerezleri, sitemizdeki reklamların kişiselleştirilmesi amacıyla kullanılır. Kişiselleştirilmiş reklamları devre dışı bırakmak için <a href="https://myadcenter.google.com/kids?sasb=true&ref=ad-settings" className="text-blue-500">Google&#39;ın Reklam Ayarları</a> sayfasını ziyaret edebilirsiniz.
                <br/><br/>
                <strong>8. Gizlilik Politikası Değişiklikleri</strong><br/>
                - Gizlilik politikamızda değişiklik yapılması durumunda, giriş yapmış kullanıcılarımıza e-posta yoluyla bildirimde bulunacağız. Giriş yapmayan kullanıcılarımızın bu sayfayı düzenli olarak kontrol etmelerini öneririz.    <br/><br/>
                <strong>9. İletişim Bilgileri</strong><br/>
                - Gizlilik politikası hakkında sorular veya endişeleriniz için bizler ile <a href="mailto:info@edebiharitam.com.tr" className="text-blue-500">info@edebiharitam.com.tr</a> adresinden iletişime geçebilirsiniz.
                <br/><br/>

                Bu politikayı düzenli olarak güncelleyebiliriz. Politika ile ilgili değişiklikler bu sayfada yayınlanacaktır.

                <br/><br/>
                Son güncelleme tarihi: <strong>01.{String(new Date().getMonth() + 1).padStart(2, '0')}.{new Date().getFullYear()}</strong>

            </section>
        </div>
    </>
  );
}
