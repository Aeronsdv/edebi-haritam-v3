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
  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      
      
      <Card className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 dark:text-white text-neutral-900">
            <span>Profili Düzenle</span>
          </CardTitle>
          <CardDescription className="dark:text-neutral-300 text-neutral-600">
            Profil bilgilerinizi güncelleyin ve toplulukla paylaşın
          </CardDescription>
        </CardHeader>
  
        <CardContent>
          <form action={updateProfile} className="space-y-6">
            {/* Profil Fotoğrafı */}
            <div className="flex items-center space-x-6">
              <div className="relative w-20 h-20 rounded-full overflow-hidden dark:bg-white/10 bg-black/10 flex-shrink-0">
                {user.image ? (
                  <Image
                    src={user.image}
                    alt={user.name || 'Kullanıcı'}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center dark:text-white/60 text-neutral-400">
                    <Users className="w-10 h-10" />
                  </div>
                )}
              </div>
              <div className="flex-1">
                <Label className="text-sm font-medium dark:text-white text-neutral-900">Profil Fotoğrafı</Label>
                <p className="text-sm dark:text-neutral-400 text-neutral-500 mb-2">
                  Profil fotoğrafınız Google hesabınızdan otomatik olarak alınır
                </p>
                <Button type="button" variant="outline" size="sm" disabled className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-neutral-400 text-neutral-500">
                  <Camera className="w-4 h-4 mr-2" />
                  Fotoğraf Değiştir (Yakında)
                </Button>
              </div>
            </div>

            {/* İsim */}
            <div className="space-y-2">
              <Label htmlFor="name" className="dark:text-white text-neutral-900">Ad Soyad</Label>
              <Input
                id="name"
                name="name"
                type="text"
                defaultValue={user.name || ''}
                placeholder="Adınızı ve soyadınızı girin"
                maxLength={100}
                className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 dark:placeholder:text-neutral-400 placeholder:text-neutral-500 focus:border-blue-500/50"
              />
              <p className="text-sm dark:text-neutral-400 text-neutral-500">
                Bu isim profil sayfanızda ve katkılarınızda görüntülenecek
              </p>
            </div>

            {/* Email (sadece görüntüleme) */}
            <div className="space-y-2">
              <Label htmlFor="email" className="dark:text-white text-neutral-900">E-posta Adresi</Label>
              <Input
                id="email"
                type="email"
                value={user.email || ''}
                disabled
                className="dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-neutral-400 text-neutral-500"
              />
              <p className="text-sm dark:text-neutral-400 text-neutral-500">
                E-posta adresiniz Google hesabınızdan alınır ve değiştirilemez
              </p>
            </div>

            {/* Biyografi */}
            <div className="space-y-2">
              <Label htmlFor="bio" className="dark:text-white text-neutral-900">Biyografi</Label>
              <Textarea
                id="bio"
                name="bio"
                defaultValue={user.bio || ''}
                placeholder="Kendinizi tanıtın, ilgi alanlarınızı paylaşın..."
                rows={6}
                maxLength={500}
                className="resize-none dark:bg-white/5 bg-black/5 dark:border-white/10 border-black/10 dark:text-white text-neutral-900 dark:placeholder:text-neutral-400 placeholder:text-neutral-500 focus:border-blue-500/50"
              />
              <p className="text-sm dark:text-neutral-400 text-neutral-500">
                En fazla 500 karakter. Bu metin profil sayfanızda görüntülenecek.
              </p>
            </div>

            {/* Banner */}
            <div className="space-y-2">
              <Label className="dark:text-white text-neutral-900">Kapak Fotoğrafı</Label>
              <p className="text-sm dark:text-neutral-400 text-neutral-500">
                Profil sayfanızın üstünde görünen kapak görseli. En iyi görünüm için <strong className="dark:text-white text-neutral-700">16:9</strong> oran önerilir.
              </p>
              <BannerUploadSection
                userId={user.id}
                currentBanner={user.banner}
                currentBannerPosition={user.bannerPosition ? Number(user.bannerPosition) : 50}
              />
            </div>

            {/* Profil Özelleştirme */}
            <div className="space-y-6">
              <div>
                <h4 className="font-medium dark:text-white text-neutral-900 mb-1">Profil Renkleri <span className="text-xs bg-blue-500 text-white px-2 py-0.5 rounded-full ml-2">Yeni</span></h4>
                <p className="text-sm dark:text-neutral-400 text-neutral-500">
                  Profilinizdeki kartların ve butonların nasıl görüneceğini seçin.
                </p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <div className="">
                  <Label className="dark:text-white text-neutral-900 !mb-2">Kart Arkaplan Rengi</Label>
                  <ColorPicker name="themeColor" defaultValue={user.themeColor} />
                </div>

                <div className="">
                  <Label className="dark:text-white text-neutral-900 mb-2">Buton Rengi</Label>
                  <ColorPicker name="buttonColor" defaultValue={user.buttonColor} />
                </div>
              </div>
            </div>

            {/* Gizlilik Bildirimi */}
            <div className="bg-blue-500/10 rounded-xl p-4">
              <h4 className="font-medium dark:text-blue-300 text-blue-600 mb-2">Gizlilik</h4>
              <p className="text-sm dark:text-blue-200 text-blue-700">
                Profil bilgileriniz diğer kullanıcılar tarafından görülebilir. 
                Paylaştığınız bilgilerin halka açık olacağını unutmayın.
              </p>
            </div>

            {/* Butonlar */}
            <div className="flex space-x-4 pt-6">
              <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white border-0 rounded-xl font-medium hover:scale-105 active:scale-95 active:rounded-3xl transition-all" >
                <Save className="w-4 h-4 mr-2" />
                Değişiklikleri Kaydet
              </Button>
              <Link href={`/kullanicilar/${user.id}`}>
                <Button type="button" className="flex-1 dark:bg-white/5 bg-black/5 dark:text-white text-neutral-900 dark:hover:bg-white/10 hover:bg-black/10 rounded-xl hover:scale-105 active:scale-95 active:rounded-3xl transition-all">
                  İptal
                </Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Gelişmiş Ayarlar */}
      <Card className="mt-6 dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5">
        <CardHeader>
          <CardTitle className="dark:text-white text-neutral-900">Hesap Ayarları</CardTitle>
          <CardDescription className="dark:text-neutral-300 text-neutral-600">
            Hesabınyzla ilgili gelişmiş ayarlar
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-xl dark:bg-white/5 bg-black/5">
            <div>
              <h4 className="font-medium dark:text-white text-neutral-900">Hesap Silme</h4>
              <p className="text-sm dark:text-neutral-400 text-neutral-500">
                Hesabınızı kalıcı olarak silin
              </p>
            </div>
            <Button variant="destructive" size="sm" disabled className="opacity-50">
              Yakında
            </Button>
          </div>
          
          <div className="flex items-center justify-between p-4 rounded-xl dark:bg-white/5 bg-black/5">
            <div>
              <h4 className="font-medium dark:text-white text-neutral-900">Veri İndirme</h4>
              <p className="text-sm dark:text-neutral-400 text-neutral-500">
                Tüm verilerinizi indirin
              </p>
            </div>
            <Button variant="outline" size="sm" disabled className="bg-transparent dark:border-white/5 border-black/5 border-2 dark:text-neutral-400 text-neutral-500 opacity-50">
              Yakında
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
