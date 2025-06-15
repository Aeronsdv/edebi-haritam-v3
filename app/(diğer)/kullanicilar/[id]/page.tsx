import { notFound } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import Link from 'next/link';
import Image from 'next/image';
import { Calendar, Edit, MapPin, BookOpen, Users, Award, Mail, Settings } from 'lucide-react';
import BackButton from '@/components/BackButton';

async function getUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      userStats: true,
      routes: {
        include: {
          markers: true,
          _count: {
            select: { routeViews: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      },
      collections: {
        include: {
          routes: true,
          artists: true,
          books: true,
          _count: {
            select: { collectionViews: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      },
      artistEdits: {
        include: {
          artist: true
        },
        orderBy: { createdAt: 'desc' }
      },
      bookEdits: {
        include: {
          book: true
        },
        orderBy: { createdAt: 'desc' }
      },
      _count: {
        select: {
          routes: true,
          collections: true,
          artistEdits: true,
          bookEdits: true
        }
      }
    }
  });

  return user;
}

function UserHeader({ user, isOwnProfile }: { user: any; isOwnProfile: boolean }) {
  const userStats = user.userStats[0];
  const totalContributions = user._count.routes + user._count.collections + user._count.artistEdits + user._count.bookEdits;

  return (
    <Card className="mb-6">
      <CardContent className="pt-6">
        <div className="flex flex-col md:flex-row items-start md:items-center space-y-4 md:space-y-0 md:space-x-6">
          <div className="relative w-24 h-24 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
            {user.image ? (
              <Image
                src={user.image}
                alt={user.name || 'Kullanıcı'}
                fill
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-500">
                <Users className="w-12 h-12" />
              </div>
            )}
          </div>
          
          <div className="flex-1 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{user.name || 'İsimsiz Kullanıcı'}</h1>
                <div className="flex items-center space-x-2 mt-1">
                  <Calendar className="w-4 h-4 text-gray-500" />
                  <span className="text-sm text-gray-600">
                    {new Date(user.createdAt).toLocaleDateString('tr-TR')} tarihinde katıldı
                  </span>
                </div>
              </div>
              
              <div className="flex items-center space-x-2 mt-2 sm:mt-0">
                {user.isAdmin && <Badge variant="secondary">Admin</Badge>}
                {userStats && (
                  <Badge variant="outline" className="flex items-center space-x-1">
                    <Award className="w-3 h-3" />
                    <span>{userStats.score} puan</span>
                  </Badge>
                )}
                {isOwnProfile && (
                  <Link href={`/kullanicilar/${user.id}/duzenle`}>
                    <Button size="sm" variant="outline">
                      <Edit className="w-4 h-4 mr-2" />
                      Profili Düzenle
                    </Button>
                  </Link>
                )}
              </div>
            </div>
            
            {user.bio && (
              <div className="bg-gray-50 rounded-lg p-4 mt-4">
                <p className="text-gray-700 whitespace-pre-wrap">{user.bio}</p>
              </div>
            )}
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{user._count.routes}</div>
                <div className="text-sm text-gray-600">Rota</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{user._count.collections}</div>
                <div className="text-sm text-gray-600">Koleksiyon</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{totalContributions}</div>
                <div className="text-sm text-gray-600">Toplam Katkı</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{userStats?.score || 0}</div>
                <div className="text-sm text-gray-600">Puan</div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function RoutesTab({ routes }: { routes: any[] }) {
  if (routes.length === 0) {
    return (
      <div className="text-center py-12">
        <MapPin className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Henüz rota yok</h3>
        <p className="text-gray-500">Bu kullanıcı henüz hiç rota oluşturmamış.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {routes.map((route) => (
        <Card key={route.id} className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="text-lg">{route.title}</CardTitle>
            <CardDescription>{route.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between text-sm text-gray-600 mb-4">
              <span>{route.markers.length} lokasyon</span>
              <span>{route._count.routeViews} görüntülenme</span>
            </div>
            <Link href={`/harita?route=${route.id}`}>
              <Button className="w-full" variant="outline">
                Rotayı Görüntüle
              </Button>
            </Link>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function CollectionsTab({ collections }: { collections: any[] }) {
  if (collections.length === 0) {
    return (
      <div className="text-center py-12">
        <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Henüz koleksiyon yok</h3>
        <p className="text-gray-500">Bu kullanıcı henüz hiç koleksiyon oluşturmamış.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {collections.map((collection) => (
        <Card key={collection.id} className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="text-lg">{collection.title}</CardTitle>
            <CardDescription>{collection.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between text-sm text-gray-600 mb-4">
              <span>
                {collection.routes.length + collection.artists.length + collection.books.length} öğe
              </span>
              <span>{collection._count.collectionViews} görüntülenme</span>
            </div>
            <Link href={`/koleksiyonlar/${collection.id}`}>
              <Button className="w-full" variant="outline">
                Koleksiyonu Görüntüle
              </Button>
            </Link>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function EditsTab({ artistEdits, bookEdits }: { artistEdits: any[]; bookEdits: any[] }) {
  const allEdits = [
    ...artistEdits.map(edit => ({ ...edit, type: 'artist' })),
    ...bookEdits.map(edit => ({ ...edit, type: 'book' }))
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  if (allEdits.length === 0) {
    return (
      <div className="text-center py-12">
        <Edit className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Henüz düzenleme yok</h3>
        <p className="text-gray-500">Bu kullanıcı henüz hiç içerik düzenlemesi yapmamış.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {allEdits.map((edit) => (
        <Card key={`${edit.type}-${edit.id}`}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">
                {edit.type === 'artist' ? edit.artist.name : edit.book.name}
              </CardTitle>
              <Badge variant={
                edit.status === 'APPROVED' ? 'default' :
                edit.status === 'REJECTED' ? 'destructive' : 'secondary'
              }>
                {edit.status === 'APPROVED' ? 'Onaylandı' :
                 edit.status === 'REJECTED' ? 'Reddedildi' : 'Beklemede'}
              </Badge>
            </div>
            <CardDescription>
              {edit.type === 'artist' ? 'Sanatçı' : 'Eser'} düzenlemesi • {' '}
              {new Date(edit.createdAt).toLocaleDateString('tr-TR')}
            </CardDescription>
          </CardHeader>
          {edit.userNotes && (
            <CardContent>
              <p className="text-sm text-gray-600">{edit.userNotes}</p>
            </CardContent>
          )}
        </Card>
      ))}
    </div>
  );
}

export default async function UserProfilePage({
  params,
}: {
  params: { id: string };
}) {
  const session = await getServerSession(authOptions);
  const user = await getUser(params.id);

  if (!user) {
    notFound();
  }

  const isOwnProfile = session?.user?.id === user.id;

  return (
    <div className="container mx-auto px-4 py-8">
      <BackButton />
      
      <UserHeader user={user} isOwnProfile={isOwnProfile} />

      <Tabs defaultValue="routes" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="routes">Rotalar ({user._count.routes})</TabsTrigger>
          <TabsTrigger value="collections">Koleksiyonlar ({user._count.collections})</TabsTrigger>
          <TabsTrigger value="edits">
            Düzenlemeler ({user._count.artistEdits + user._count.bookEdits})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="routes">
          <RoutesTab routes={user.routes} />
        </TabsContent>

        <TabsContent value="collections">
          <CollectionsTab collections={user.collections} />
        </TabsContent>

        <TabsContent value="edits">
          <EditsTab artistEdits={user.artistEdits} bookEdits={user.bookEdits} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
