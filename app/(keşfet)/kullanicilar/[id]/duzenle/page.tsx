import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import Link from 'next/link';
import Image from 'next/image';
import { Camera, Save, Users } from 'lucide-react';
import BackButton from '@/components/BackButton';
import { BannerUploadSection } from '@/components/BannerUploadSection';
import { ColorPicker } from '@/components/ui/color-picker';

async function getUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      bio: true,
      banner: true,
      bannerPosition: true,
      themeColor: true,
      buttonColor: true,
    }
  });

  return user;
}

async function updateProfile(formData: FormData) {
  'use server';
  
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect('/api/auth/signin');
  }

  const name = formData.get('name') as string;
  const bio = formData.get('bio') as string;
  const bannerRaw = formData.get('banner') as string | null;
  const banner = bannerRaw === '' ? null : (bannerRaw || undefined);
  const bannerPositionRaw = formData.get('bannerPosition') as string | null;
  const bannerPosition = bannerPositionRaw !== null ? bannerPositionRaw : undefined;
  
  const themeColorRaw = formData.get('themeColor') as string | null;
  const themeColor = themeColorRaw === '' ? null : (themeColorRaw || undefined);
  const buttonColorRaw = formData.get('buttonColor') as string | null;
  const buttonColor = buttonColorRaw === '' ? null : (buttonColorRaw || undefined);

  try {
    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        name: name || null,
        bio: bio || null,
        ...(banner !== undefined && { banner }),
        ...(bannerPosition !== undefined && { bannerPosition }),
        ...(themeColor !== undefined && { themeColor }),
        ...(buttonColor !== undefined && { buttonColor }),
      }
    });

    try {
      const { AchievementManager } = await import('@/lib/achievements/manager');
      await AchievementManager.trackEvent(session.user.id, 'PROFILE_COMPLETE');
    } catch (achErr) {
      console.error('PROFILE_COMPLETE achievement tracking error:', achErr);
    }

    revalidatePath(`/kullanicilar/${session.user.id}`);
    revalidatePath(`/kullanicilar/${session.user.id}/duzenle`);
  } catch (error) {
    console.error('Profil güncellenirken hata oluştu:', error);
    throw new Error('Profil güncellenirken bir hata oluştu');
  }

  // Redirect'i try-catch dışında yapıyoruz çünkü redirect bir exception fırlatır
  redirect(`/kullanicilar/${session.user.id}`);
}

export default async function EditProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    redirect('/api/auth/signin');
  }

  if (session.user.id !== resolvedParams.id) {
    redirect('/kullanicilar');
  }

  const user = await getUser(resolvedParams.id);

  if (!user) {
    redirect('/kullanicilar');
  }
  const field =
    'w-full rounded-xl border border-black/[0.08] bg-white px-3.5 text-[15px] outline-none ring-blue-500/30 placeholder:text-neutral-400 focus:border-blue-500/50 focus:ring-4 disabled:text-neutral-500 dark:border-white/10 dark:bg-white/[0.04]';
  const group = 'overflow-hidden rounded-[22px] border border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]';
  const groupTitle = 'mb-2 px-4 text-[13px] font-semibold uppercase tracking-[0.06em] text-neutral-500';

  return (
    <div className="mx-auto max-w-2xl px-5 pb-24">
      <header className="flex flex-col items-center pb-8 pt-8 text-center">
        <div className="relative size-24 overflow-hidden rounded-full bg-neutral-200 dark:bg-white/[0.08]">
          {user.image ? (
            <Image src={user.image} alt={user.name || ''} fill sizes="96px" className="object-cover" />
          ) : (
            <span className="flex size-full items-center justify-center text-[34px] font-semibold text-neutral-500">{(user.name || '?').charAt(0).toUpperCase()}</span>
          )}
        </div>
        <h1 className="mt-4 text-3xl font-semibold tracking-[-0.035em]">Profili düzenle</h1>
        <p className="mt-1 text-[14px] text-neutral-500">Profil fotoğrafınız Google hesabınızdan gelir.</p>
      </header>

      <form action={updateProfile} className="space-y-8">
        <section>
          <h2 className={groupTitle}>Profil</h2>
          <div className={`${group} space-y-5 p-5`}>
            <div className="space-y-1.5">
              <label htmlFor="name" className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Ad soyad</label>
              <input id="name" name="name" type="text" defaultValue={user.name || ''} placeholder="Adınız ve soyadınız" maxLength={100} className={`${field} h-11`} />
              <p className="text-[12.5px] text-neutral-500">Profilinizde ve katkılarınızda görünür.</p>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">E-posta</label>
              <input id="email" type="email" value={user.email || ''} disabled className={`${field} h-11 bg-black/[0.03] dark:bg-white/[0.02]`} />
              <p className="text-[12.5px] text-neutral-500">Google hesabınızdan alınır, değiştirilemez.</p>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="bio" className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Hakkında</label>
              <textarea id="bio" name="bio" defaultValue={user.bio || ''} placeholder="Kendinizi tanıtın, sevdiğiniz yazarları paylaşın…" rows={5} maxLength={500} className={`${field} resize-none py-3 leading-relaxed`} />
              <p className="text-[12.5px] text-neutral-500">En fazla 500 karakter.</p>
            </div>
          </div>
        </section>

        <section>
          <h2 className={groupTitle}>Görünüm</h2>
          <div className={`${group} space-y-6 p-5`}>
            <div className="space-y-2">
              <p className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Kapak fotoğrafı</p>
              <p className="text-[12.5px] text-neutral-500">Profilinizin üstünde görünür; 16:9 oran önerilir.</p>
              <BannerUploadSection userId={user.id} currentBanner={user.banner} currentBannerPosition={user.bannerPosition ? Number(user.bannerPosition) : 50} />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <p className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Kart rengi</p>
                <ColorPicker name="themeColor" defaultValue={user.themeColor} />
              </div>
              <div className="space-y-2">
                <p className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">Düğme rengi</p>
                <ColorPicker name="buttonColor" defaultValue={user.buttonColor} />
              </div>
            </div>
            <p className="text-[12.5px] text-neutral-500">Renkler profilinizdeki kartlarda, sekmelerde ve okurlar listesindeki kartınızda kullanılır.</p>
          </div>
        </section>

        <p className="px-4 text-[13px] leading-relaxed text-neutral-500">
          Profil bilgileriniz diğer okurlar tarafından görülebilir; paylaştığınız bilgilerin herkese açık olacağını unutmayın.
        </p>

        <div className="sticky bottom-[8.75rem] z-20 flex justify-end gap-2 rounded-full border border-black/[0.06] bg-white/80 p-2 shadow-lg backdrop-blur-xl dark:border-white/[0.08] dark:bg-neutral-900/80 lg:bottom-6">
          <Link href={`/kullanicilar/${user.id}`} className="press inline-flex h-10 items-center rounded-full px-5 text-[14px] font-medium hover:bg-black/[0.05] dark:hover:bg-white/[0.08]">
            Vazgeç
          </Link>
          <button type="submit" className="press inline-flex h-10 items-center gap-2 rounded-full bg-blue-600 px-6 text-[14px] font-medium text-white hover:bg-blue-500">
            <Save className="size-4" /> Kaydet
          </button>
        </div>
      </form>

      <section className="mt-10">
        <h2 className={groupTitle}>Hesap</h2>
        <div className={`${group} divide-y divide-black/[0.05] dark:divide-white/[0.06]`}>
          {[
            { t: 'Verilerimi indir', d: 'Tüm verilerinizin bir kopyası.' },
            { t: 'Hesabı sil', d: 'Hesabınızı kalıcı olarak siler.' },
          ].map((r) => (
            <div key={r.t} className="flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <p className="text-[15px] font-medium">{r.t}</p>
                <p className="text-[13px] text-neutral-500">{r.d}</p>
              </div>
              <span className="rounded-full bg-black/[0.05] px-3 py-1 text-[12.5px] font-medium text-neutral-500 dark:bg-white/[0.08]">Yakında</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
