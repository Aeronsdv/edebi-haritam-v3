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
import { Calendar, Edit, MapPin, BookOpen, Users, Award, Code, Palette, Bug, GraduationCap } from 'lucide-react';
import BackButton from '@/components/BackButton';

// Badge icon mapping
const BadgeIcons: { [key: string]: any } = {
  Code,
  Palette,
  Edit,
  MapPin,
  Users,
  BookOpen,
  Bug,
  GraduationCap,
  Award
};

function UserBadge({ userBadge }: { userBadge: any }) {
  const { badge } = userBadge;
  const IconComponent = BadgeIcons[badge.icon] || Award;
  
  return (
    <div 
      className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-sm font-medium ${badge.color} ${badge.textColor}`}
      title={badge.description}
    >
      <IconComponent className="w-3 h-3" />
      <span>{badge.name}</span>
    </div>
  );
}

async function getUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      userStats: true,
      userBadges: {
        include: {
          badge: true
        },
        orderBy: { grantedAt: 'desc' }
      },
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
    <Card className="mb-6 overflow-hidden">
      {/* Banner Section */}
      <div className="relative h-48 bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600">
        {/* Banner Background Pattern */}
        <div className="absolute inset-0 opacity-20">
          <div className="w-full h-full" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.4'%3E%3Ccircle cx='30' cy='30' r='4'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
          }}></div>
        </div>
          {/* Profile Picture Overlay - Centered */}
        <div className="absolute -bottom-12 left-1/2 transform -translate-x-1/2">
          <div className="relative w-24 h-24 rounded-full overflow-hidden bg-white border-4 border-white shadow-lg">
            {user.image ? (
              <Image
                src={user.image}
                alt={user.name || 'Kullanıcı'}
                fill
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-500 bg-gray-100">
                <Users className="w-12 h-12" />
              </div>
            )}
          </div>
        </div>

        {/* User Level Badge and Edit Button */}
        <div className="absolute top-4 right-4 flex items-center space-x-2">
          {userStats && (
            <Badge variant="secondary" className="bg-white/90 text-gray-800 flex items-center space-x-1">
              <Award className="w-3 h-3" />
              <span>Seviye {Math.floor((userStats.score || 0) / 100) + 1}</span>
            </Badge>
          )}
          {isOwnProfile && (
            <Link href={`/kullanicilar/${user.id}/duzenle`}>
              <Button size="sm" variant="outline" className="bg-white/90 hover:bg-white">
                <Edit className="w-4 h-4 mr-2" />
                Profili Düzenle
              </Button>
            </Link>
          )}
        </div>

        {/* Admin Badge */}
        {user.isAdmin && (
          <div className="absolute top-4 left-4">
            <Badge className="bg-red-500 text-white">Admin</Badge>
          </div>
        )}
      </div>        <CardContent className="pt-16 pb-6">
        {/* Centered User Info */}
        <div className="text-center space-y-4">          {/* User Name and Join Date */}
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{user.name || 'İsimsiz Kullanıcı'}</h1>
            <div className="flex items-center justify-center space-x-2 mt-2">
              <Calendar className="w-4 h-4 text-gray-500" />
              <span className="text-sm text-gray-600">
                {new Date(user.createdAt).toLocaleDateString('tr-TR')} tarihinde katıldı
              </span>
            </div>
          </div>          {/* User Badges */}
          {user.userBadges && user.userBadges.length > 0 && (
            <div className="flex flex-wrap justify-center gap-2">
              {user.userBadges.map((userBadge: any) => (
                <UserBadge key={userBadge.id} userBadge={userBadge} />
              ))}
            </div>
          )}
          
          {/* Bio */}
          {user.bio && (
            <div className="bg-gray-50 rounded-lg p-4 max-w-2xl mx-auto">
              <p className="text-gray-700 whitespace-pre-wrap">{user.bio}</p>
            </div>
          )}
          
          {/* Statistics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-6 max-w-lg mx-auto">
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
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  const session = await getServerSession(authOptions);
  const user = await getUser(resolvedParams.id);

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
