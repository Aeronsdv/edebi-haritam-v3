import { Landmark, MessagesSquare, Sparkles, Users } from "lucide-react";
import { InfoNext, InfoShell, PillarCard, Prose } from "@/components/site/InfoPage";

export default function Vision() {
  return (
    <InfoShell
      active="/vizyonumuz"
      eyebrow="Vizyonumuz"
      title="İstanbul'un edebiyatla buluştuğu yer."
      lead="Bu büyülü şehrin sokaklarını, tarihini ve kültürünü edebiyatın derinlikli perspektifiyle keşfetmek ve bu deneyimi okurlarımıza aktarmak."
    >
      <Prose>
        <p>
          İstanbul Edebiyatçılar Haritası, zengin kültürel mirasıyla dikkat çeken İstanbul&apos;un edebiyatla buluştuğu bir buluşma noktası olarak öne çıkmayı amaçlamaktadır. Vizyonumuz, bu büyülü şehrin sokaklarını, tarihini ve kültürünü edebiyatın derinlikli perspektifiyle keşfetmek ve bu deneyimi okurlarımıza aktarmaktır.
        </p>
      </Prose>

      <div className="mt-12 grid grid-cols-2 gap-3 max-sm:grid-cols-1">
        <PillarCard icon={Landmark} title="İstanbul'un derinliklerine yolculuk">
          İstanbul&apos;un tarihini, mimarisini ve gizemini kucaklayarak, edebiyatın sihirli dünyasında bu şehrin geçmişine ve şimdiki anına ışık tutmayı hedefliyoruz. Yazılar aracılığıyla İstanbul&apos;un derinliklerine bir yolculuk sunarak, okurlarımızı bu benzersiz şehrin büyüsüne kapılmaya davet ediyoruz.
        </PillarCard>
        <PillarCard icon={Users} title="Edebiyatın birleştirici gücü">
          Edebiyatın insanları bir araya getiren güçlü bir araç olduğuna inanıyoruz. İstanbul Edebiyatçılar Haritası olarak, farklı kültürlerden gelen yazarları bir araya getirerek, ortak bir dilde buluşturmayı amaçlıyoruz.
        </PillarCard>
        <PillarCard icon={Sparkles} title="Yaratıcılığın desteklenmesi">
          Edebiyatımıza damga vuran edebiyatçılarımızın yapay zekayı da kullanarak İstanbul&apos;un değişik mekanlarına sinmiş kokusunu koklamayı hedefliyoruz. Yaratıcılığı teşvik eden bir ortam yaratarak, sanatçıları tekrar konuşturup yeni edebiyat dünyasına katkıda bulunmaya odaklanıyoruz. Bu doğrultuda, İstanbul&apos;un gelecekteki edebi mirasına sahip çıkmayı amaçlıyoruz.
        </PillarCard>
        <PillarCard icon={MessagesSquare} title="Edebiyatseverlerle etkileşim">
          Edebiyatseverleri sitemize çekerek, İstanbul edebiyatının zenginliklerini keşfetmeye ve paylaşmaya teşvik ediyoruz. Okurlarımızla etkileşim halinde olmayı, onların geri bildirimlerini değerlendirmeyi ve İstanbul&apos;un edebi hazinelerini birlikte keşfetmeyi önemsiyoruz.
        </PillarCard>
      </div>

      <InfoNext href="/gizlilik-politikasi" label="Sıradaki" title="Gizlilik Politikası" />
    </InfoShell>
  );
}
