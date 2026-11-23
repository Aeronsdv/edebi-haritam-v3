import { Feather, MapPinned, Users } from "lucide-react";
import { InfoNext, InfoShell, PillarCard, Prose } from "@/components/site/InfoPage";

export default function Mission() {
  return (
    <InfoShell
      active="/misyonumuz"
      eyebrow="Misyonumuz"
      title="İstanbul'u edebiyatın gözüyle aydınlatmak."
      lead="Şehrin dört bir yanında yetişen yazarları bir araya getiriyor, kültürel çeşitliliği ve tarihi edebiyatla harmanlıyoruz."
    >
      <div className="grid grid-cols-3 gap-3 max-sm:grid-cols-1">
        <PillarCard icon={MapPinned} title="Şehri keşfetmek">Sokaklar, meydanlar ve gizemli köşeler.</PillarCard>
        <PillarCard icon={Feather} title="Yeni sesler">Genç yazarlara bir platform.</PillarCard>
        <PillarCard icon={Users} title="Bir topluluk">Edebiyatla buluşan herkes.</PillarCard>
      </div>

      <Prose className="mt-12">
        <p>
          Sitemiz, İstanbul&apos;un dört bir yanında yetişen yazarları bir araya getirerek, şehrin kültürel çeşitliliğini ve tarihini edebiyatla harmanlamayı amaçlamaktadır. Yerel yazarları destekleyerek, onların kaleminden doğan hikayeleri okurlarımızla buluşturuyoruz. Misyonumuz, İstanbul&apos;un sokaklarını, meydanlarını ve gizemli köşelerini edebiyatın gözüyle aydınlatarak, bu eşsiz şehrin edebi zenginliklerini keşfetmeye davet etmektir. Edebiyatseverleri, İstanbul&apos;un tarihini ve kültürünü daha derinlemesine anlamaya çağırıyoruz.
        </p>
        <p>
          Sitemiz aynı zamanda genç yazarları destekleyerek, yeni sesleri keşfetmeye ve onlara bir platform sağlamaya odaklanmaktadır. Yaratıcılığa saygı duyarak, İstanbul&apos;un edebiyat sahnesine katkıda bulunmayı amaçlıyoruz. Bu doğrultuda, şehri sokak sokak gezerek edebiyata ve sanatçılarına ait izler bulup, her anlamda onların ruhunu hisseder onlara ulaşmayı onları anlamayı hedefliyoruz.
        </p>
      </Prose>

      <blockquote className="my-12 border-l-2 border-neutral-900 pl-6 text-pretty text-[24px] font-medium leading-snug tracking-[-0.02em] dark:border-white sm:text-[28px]">
        İstanbul&apos;u sadece fiziksel bir mekan olarak değil, zengin kültürel bağlamı ve hikayeleriyle bir bütün olarak sunmak.
      </blockquote>

      <Prose>
        <p>
          Birinci elden tanıklık ettiğimiz İstanbul&apos;un çeşitli yönlerini, yazarların duyarlı kaleminden okurlarımıza sunarak, şehrin farklı renklerini ve dokularını hissettirmeyi amaçlıyoruz. Misyonumuz, İstanbul&apos;u sadece fiziksel bir mekan olarak değil, aynı zamanda zengin kültürel bağlamı ve hikayeleriyle bir bütün olarak sunup, okurlarımızı bu büyülü şehrin derinliklerine davet etmektir.
        </p>
        <p>
          Bu çerçevede, sitemizde edebiyatla buluşan herkesi bir topluluk olarak görmek ve bu topluluğun bir parçası olarak İstanbul&apos;un zengin edebi mirasını keşfetmek için bir araya gelmek istiyoruz. İstanbul&apos;un edebiyat yolculuğuna katılmaya hazır olan herkesi, kelimelerle örülü bu büyülü serüvene davet ediyoruz.
        </p>
      </Prose>

      <InfoNext href="/vizyonumuz" label="Sıradaki" title="Vizyonumuz" />
    </InfoShell>
  );
}
