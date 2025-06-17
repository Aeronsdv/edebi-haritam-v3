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

async function getUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      bio: true,
      banner: true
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

  try {
    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        name: name || null,
        bio: bio || null
      }
    });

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
      <BackButton />
      
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Save className="w-5 h-5" />
            <span>Profili Düzenle</span>
          </CardTitle>
          <CardDescription>
            Profil bilgilerinizi güncelleyin ve toplulukla paylaşın
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <form action={updateProfile} className="space-y-6">
            {/* Profil Fotoğrafı */}
            <div className="flex items-center space-x-6">
              <div className="relative w-20 h-20 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
                {user.image ? (
                  <Image
                    src={user.image}
                    alt={user.name || 'Kullanıcı'}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-500">
                    <Users className="w-10 h-10" />
                  </div>
                )}
              </div>
              <div className="flex-1">
                <Label className="text-sm font-medium text-gray-700">Profil Fotoğrafı</Label>
                <p className="text-sm text-gray-500 mb-2">
                  Profil fotoğrafınız Google hesabınızdan otomatik olarak alınır
                </p>
                <Button type="button" variant="outline" size="sm" disabled>
                  <Camera className="w-4 h-4 mr-2" />
                  Fotoğraf Değiştir (Yakında)
                </Button>
              </div>
            </div>

            {/* İsim */}
            <div className="space-y-2">
              <Label htmlFor="name">Ad Soyad</Label>
              <Input
                id="name"
                name="name"
                type="text"
                defaultValue={user.name || ''}
                placeholder="Adınızı ve soyadınızı girin"
                maxLength={100}
              />
              <p className="text-sm text-gray-500">
                Bu isim profil sayfanızda ve katkılarınızda görüntülenecek
              </p>
            </div>

            {/* Email (sadece görüntüleme) */}
            <div className="space-y-2">
              <Label htmlFor="email">E-posta Adresi</Label>
              <Input
                id="email"
                type="email"
                value={user.email || ''}
                disabled
                className="bg-gray-50"
              />
              <p className="text-sm text-gray-500">
                E-posta adresiniz Google hesabınızdan alınır ve değiştirilemez
              </p>
            </div>

            {/* Biyografi */}
            <div className="space-y-2">
              <Label htmlFor="bio">Biyografi</Label>
              <Textarea
                id="bio"
                name="bio"
                defaultValue={user.bio || ''}
                placeholder="Kendinizi tanıtın, ilgi alanlarınızı paylaşın..."
                rows={6}
                maxLength={500}
                className="resize-none"
              />
              <p className="text-sm text-gray-500">
                En fazla 500 karakter. Bu metin profil sayfanızda görüntülenecek.
              </p>
            </div>

            {/* Banner */}
            <div className="space-y-2">
              <Label>Kapak Fotoğrafı</Label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                <Camera className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-sm text-gray-600 mb-2">Kapak fotoğrafı özelliği</p>
                <Button type="button" variant="outline" size="sm" disabled>
                  Yakında Gelecek
                </Button>
              </div>
            </div>

            {/* Gizlilik Bildirimi */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2">Gizlilik</h4>
              <p className="text-sm text-blue-800">
                Profil bilgileriniz diğer kullanıcılar tarafından görülebilir. 
                Paylaştığınız bilgilerin halka açık olacağını unutmayın.
              </p>
            </div>

            {/* Butonlar */}
            <div className="flex space-x-4 pt-6">
              <Button type="submit" className="flex-1">
                <Save className="w-4 h-4 mr-2" />
                Değişiklikleri Kaydet
              </Button>
              <Link href={`/kullanicilar/${user.id}`}>
                <Button type="button" variant="outline" className="flex-1">
                  İptal
                </Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Gelişmiş Ayarlar */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Hesap Ayarları</CardTitle>
          <CardDescription>
            Hesabınızla ilgili gelişmiş ayarlar
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
            <div>
              <h4 className="font-medium">Hesap Silme</h4>
              <p className="text-sm text-gray-500">
                Hesabınızı kalıcı olarak silin
              </p>
            </div>
            <Button variant="destructive" size="sm" disabled>
              Yakında
            </Button>
          </div>
          
          <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
            <div>
              <h4 className="font-medium">Veri İndirme</h4>
              <p className="text-sm text-gray-500">
                Tüm verilerinizi indirin
              </p>
            </div>
            <Button variant="outline" size="sm" disabled>
              Yakında
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
