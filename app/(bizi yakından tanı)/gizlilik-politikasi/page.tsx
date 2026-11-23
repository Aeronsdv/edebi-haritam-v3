import { CalendarCheck, Mail, ShieldCheck } from "lucide-react";
import { INFO_CARD, InfoNext, InfoShell } from "@/components/site/InfoPage";

const A = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} className="text-blue-600 underline-offset-2 hover:underline dark:text-blue-400">{children}</a>
);

type Item = string | [string, string];
const SECTIONS: { title: string; intro?: React.ReactNode; items?: Item[]; outro?: React.ReactNode }[] = [
  {
    title: "Veri Sorumlusu",
    intro: <>Kişisel verilerinizin işlenmesinden sorumlu olan veri sorumlusu Edebi Haritam platformudur. İletişim bilgilerimiz: <A href="mailto:info@edebiharitam.com.tr">info@edebiharitam.com.tr</A></>,
  },
  {
    title: "İşlenen Kişisel Veriler",
    intro: "Platformumuzda aşağıdaki kişisel verileriniz işlenmektedir:",
    items: [
      ["Kimlik Verileri", "Ad, soyad, e-posta adresi"],
      ["İletişim Verileri", "E-posta adresi, mesaj içerikleri"],
      ["Kullanıcı İçerik Verileri", "Paylaştığınız edebi eserler, yorumlar, değerlendirmeler"],
      ["Teknik Veriler", "Çerez bilgileri, cihaz bilgileri"],
      ["İşlem Verileri", "Platform kullanım geçmişi, etkileşim verileri"],
    ],
  },
  {
    title: "İşlenme Amaçları ve Hukuki Dayanaklar",
    intro: "Kişisel verileriniz aşağıdaki amaçlarla işlenmektedir:",
    items: [
      ["Hizmet Sunumu (KVKK m.5/2-c)", "Platform hizmetlerinin sunulması, üyelik işlemleri"],
      ["Sözleşmenin İfası (KVKK m.5/2-c)", "Kullanım koşulları ve üyelik sözleşmesinin yerine getirilmesi"],
      ["Meşru Menfaat (KVKK m.5/2-f)", "Platform güvenliği, hizmet iyileştirme, analitik"],
      ["Açık Rıza (KVKK m.5/2-a)", "Pazarlama iletişimi, kişiselleştirilmiş içerik"],
      ["Hukuki Yükümlülük (KVKK m.5/2-c)", "Yasal düzenlemelere uyum"],
    ],
  },
  {
    title: "Üçüncü Taraf Hizmet Sağlayıcıları",
    intro: "Platformumuzda kullanılan üçüncü taraf hizmetler:",
    items: [
      ["Google Analytics", "Site kullanım analizi (anonimleştirilmiş)"],
      ["Google AdSense", "Reklam hizmetleri"],
      ["Hosting Sağlayıcısı", "Veri depolama ve barındırma"],
    ],
    outro: "Bu hizmet sağlayıcıları, kendi gizlilik politikaları çerçevesinde veri işlemektedir ve uluslararası veri koruma standartlarına uygun olarak faaliyet göstermektedir.",
  },
  {
    title: "Saklanma Süresi",
    items: [
      ["Hesap verileri", "Hesap silininceye kadar"],
      ["İşlem kayıtları", "Yasal zorunluluklar doğrultusunda (genelde 10 yıl)"],
      ["Pazarlama rızası", "Rıza geri çekilene kadar"],
      ["Pasif hesaplar", "2 yıl süreyle giriş yapılmayan hesaplar silinir"],
      ["Log kayıtları", "1 yıl"],
    ],
  },
  {
    title: "KVKK Kapsamındaki Haklarınız",
    intro: "KVKK madde 11 uyarınca aşağıdaki haklara sahipsiniz:",
    items: [
      "Kişisel verilerinizin işlenip işlenmediğini öğrenme",
      "İşlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme",
      "Yurt içinde/dışında aktarıldığı üçüncü kişileri bilme",
      "Eksik/yanlış işlenen verilerin düzeltilmesini isteme",
      "Verilerin silinmesi veya yok edilmesini isteme",
      "Düzeltme/silme işlemlerinin üçüncü kişilere bildirilmesini isteme",
      "Münhasıran otomatik sistemler ile analiz edilmeme",
      "Zararın giderilmesini talep etme",
    ],
  },
  {
    title: "Veri Güvenliği",
    intro: "Kişisel verilerinizin güvenliği için teknik ve idari tedbirler almaktayız:",
    items: [
      "SSL sertifikası ile şifrelenmiş veri iletimi",
      "Güvenli veri merkezlerinde barındırma",
      "Erişim kontrolleri ve yetkilendirme sistemleri",
      "Düzenli güvenlik denetimleri",
      "Veri yedekleme ve kurtarma prosedürleri",
    ],
  },
  {
    title: "Çerez Politikası",
    intro: "Platformumuzda kullanılan çerez türleri:",
    items: [
      ["Zorunlu Çerezler", "Oturum yönetimi, güvenlik"],
      ["Analitik Çerezler", "Google Analytics (anonim)"],
      ["Reklam Çerezleri", "Google AdSense"],
      ["Fonksiyonel Çerezler", "Tercih kayıtları"],
    ],
    outro: <>Çerez tercihlerinizi tarayıcınız üzerinden yönetebilir veya <A href="https://myadcenter.google.com/">Google Reklam Ayarları</A> üzerinden kişiselleştirilmiş reklamları devre dışı bırakabilirsiniz.</>,
  },
  {
    title: "Başvuru Hakkı",
    intro: "KVKK kapsamındaki haklarınızı kullanmak için aşağıdaki yollarla başvurabilirsiniz:",
    items: [["E-posta", "kvkk@edebiharitam.com.tr"], "İletişim formu üzerinden"],
    outro: "Başvurularınız en geç 30 gün içerisinde ücretsiz olarak yanıtlanacaktır.",
  },
  {
    title: "Politika Güncellemeleri",
    intro: "Bu politika gerektiğinde güncellenebilir. Önemli değişiklikler kayıtlı kullanıcılarımıza e-posta ile bildirilecektir. Güncel politikaya web sitemizden ulaşabilirsiniz.",
  },
  {
    title: "İletişim",
    intro: "Bu politika ile ilgili sorularınız için:",
    items: [["E-posta", "info@edebiharitam.com.tr"], ["KVKK başvuruları", "kvkk@edebiharitam.com.tr"]],
  },
];

function ItemRow({ item }: { item: Item }) {
  if (typeof item === "string") return <li className="px-4 py-3">{item}</li>;
  const [k, v] = item;
  const isMail = v.includes("@");
  return (
    <li className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <span className="font-medium text-neutral-900 dark:text-white">{k}</span>
      <span className="text-neutral-500 sm:text-right">{isMail ? <A href={`mailto:${v}`}>{v}</A> : v}</span>
    </li>
  );
}

export default function Privacy() {
  return (
    <InfoShell
      active="/gizlilik-politikasi"
      eyebrow="Gizlilik"
      title="Gizlilik Politikası ve Kişisel Verilerin Korunması"
      lead={
        <>
          Edebi Haritam (&quot;biz&quot;, &quot;bizim&quot;, &quot;platform&quot;) olarak, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) ve diğer ilgili mevzuat hükümleri doğrultusunda kişisel verilerinizin güvenliği konusunda azami hassasiyeti göstermekteyiz. Bu politika, kişisel verilerinizin nasıl işlendiği, korunduğu ve haklarınız hakkında sizi bilgilendirmek amacıyla hazırlanmıştır.
        </>
      }
    >
      <div className={`mb-10 grid grid-cols-3 divide-x divide-black/[0.06] rounded-[22px] py-4 dark:divide-white/[0.07] max-sm:grid-cols-1 max-sm:divide-x-0 max-sm:divide-y ${INFO_CARD}`}>
        {[
          { icon: ShieldCheck, k: "Dayanak", v: "6698 sayılı KVKK" },
          { icon: CalendarCheck, k: "Son güncelleme", v: "28 Eylül 2025" },
          { icon: Mail, k: "Başvuru", v: "30 gün içinde yanıt" },
        ].map((x) => (
          <div key={x.k} className="flex items-center gap-3 px-5 max-sm:py-3">
            <x.icon className="size-5 shrink-0 text-neutral-400" strokeWidth={1.75} />
            <div>
              <p className="text-[12px] text-neutral-500">{x.k}</p>
              <p className="text-[15px] font-semibold">{x.v}</p>
            </div>
          </div>
        ))}
      </div>

      {/* İçindekiler */}
      <nav className={`mb-12 rounded-[22px] p-5 ${INFO_CARD}`} aria-label="İçindekiler">
        <p className="mb-3 text-[13px] font-semibold uppercase tracking-[0.06em] text-neutral-500">İçindekiler</p>
        <ol className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
          {SECTIONS.map((s, i) => (
            <li key={s.title}>
              <a href={`#bolum-${i + 1}`} className="flex gap-2 text-[15px] text-neutral-700 hover:text-blue-600 dark:text-neutral-300 dark:hover:text-blue-400">
                <span className="w-5 shrink-0 tabular-nums text-neutral-400">{i + 1}.</span>
                {s.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="flex flex-col gap-12">
        {SECTIONS.map((s, i) => (
          <section key={s.title} id={`bolum-${i + 1}`} className="scroll-mt-28">
            <h2 className="flex items-baseline gap-3 text-[24px] font-semibold tracking-[-0.025em]">
              <span className="text-[15px] tabular-nums text-neutral-400">{String(i + 1).padStart(2, "0")}</span>
              {s.title}
            </h2>
            {s.intro && <p className="mt-3 text-pretty text-[17px] leading-[1.7] text-neutral-700 dark:text-neutral-300">{s.intro}</p>}
            {s.items && (
              <ul className={`mt-4 divide-y divide-black/[0.06] overflow-hidden rounded-[20px] text-[15.5px] dark:divide-white/[0.07] ${INFO_CARD}`}>
                {s.items.map((it, j) => <ItemRow key={j} item={it} />)}
              </ul>
            )}
            {s.outro && <p className="mt-4 text-pretty text-[15.5px] leading-relaxed text-neutral-500">{s.outro}</p>}
          </section>
        ))}
      </div>

      <div className="mt-14 rounded-[22px] bg-black/[0.03] p-6 text-center dark:bg-white/[0.05]">
        <p className="text-pretty text-[15.5px] font-medium">
          Bu Gizlilik Politikası, 6698 sayılı Kişisel Verilerin Korunması Kanunu ve ilgili mevzuat hükümleri uyarınca hazırlanmıştır.
        </p>
        <p className="mt-2 text-[14px] text-neutral-500">Son güncelleme ve yürürlük tarihi: 28 Eylül 2025</p>
      </div>

      <InfoNext href="/iletisim" label="Sorunuz mu var?" title="İletişime geçin" />
    </InfoShell>
  );
}
