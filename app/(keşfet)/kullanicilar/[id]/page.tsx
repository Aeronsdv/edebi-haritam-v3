import { notFound } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { SlidingTabs, SlidingTabsList, SlidingTabsTrigger, SlidingTabsContent } from '@/components/ui/sliding-tabs';
import Link from 'next/link';
import Image from 'next/image';
import { UserAchievementsSection } from '@/components/achievements/UserAchievementsSection';
import { FollowButton } from '@/components/FollowButton';
import { getLevelInfo } from '@/lib/level';
import { Calendar, Edit, MapPin, BookOpen, Users, Award, Code, Palette, Bug, GraduationCap, BadgeCheck, Trophy, UserPlus } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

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
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-sm font-medium ${badge.color} ${badge.textColor} cursor-help transition-all duration-200 hover:scale-105 hover:shadow-lg`}
        >
          <IconComponent className="w-3 h-3 mr-1" />
          <span>{badge.name}</span>
        </div>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-xs">
        <p className="text-center">{badge.description}</p>
      </TooltipContent>
    </Tooltip>
  );
}

async function getUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      userStats: true,
      userAchievements: true,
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
          bookEdits: true,
          followers: true,
          following: true
        }
      }
    }
  });

  const allAchievements = await prisma.achievement.findMany({
    where: { isHidden: false }
  });

  return { user, allAchievements };
}

function UserHeader({ user, isOwnProfile }: { user: any; isOwnProfile: boolean }) {
  const followerCount = user._count?.followers || 0;
  const followingCount = user._count?.following || 0;
  const userStats = user.userStats[0];
  const totalContributions = user._count.routes + user._count.collections + user._count.artistEdits + user._count.bookEdits;
  const totalPoints = (userStats?.score || 0) + (userStats?.achievementScore || 0);
  const userLevel = getLevelInfo(totalPoints).level;

  return (
    <Card className="mb-8 overflow-hidden dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 ">
      {/* Banner Section */}
      <div className="relative h-74 bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-500">
        {user.banner ? (
          <Image
            src={user.banner}
            alt="Kapak fotoğrafı"
            fill
            className="object-cover"
            style={{ objectPosition: `center ${user.bannerPosition ?? 50}%` }}
            priority
          />
        ) : (
          <>
            {/* Banner Background Pattern */}
            <div className="absolute inset-0 opacity-20">
              <div className="w-full h-full" style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg width='80' height='80' viewBox='0 0 80 80' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M0 0h40v40H0V0zm40 40h40v40H40V40z' fill-opacity='0.15'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
              }}></div>
            </div>
            {/* Edebi Haritam Text */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <h2 className="text-6xl font-bold text-white/10 tracking-wider">
                Edebi Haritam
              </h2>
            </div>
          </>
        )}

        {/* Profile Picture Overlay - Centered */}
        <div className="absolute -bottom-16 left-1/2 transform -translate-x-1/2">
          <div className="relative w-32 h-32 rounded-full overflow-hidden dark:bg-white/10 bg-black/10 border-2 dark:border-white/5 border-black/5 shadow-2xl backdrop-blur-sm">
            {user.image ? (
              <Image
                src={user.image}
                alt={user.name || 'Kullanıcı'}
                fill
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white/80 bg-gradient-to-br from-blue-500/20 to-purple-500/20">
                <Users className="w-16 h-16" />
              </div>
            )}
          </div>
        </div>

        {/* User Level Badge and Edit Button */}
        <div className="absolute top-4 right-4 flex items-center space-x-3">
          {userStats && (
            <Badge className="bg-white/5 text-white !border-white/5 !border-2 backdrop-blur-sm flex items-center space-x-1">
              <Award className="w-3 h-3" />
              <span>Seviye {userLevel}</span>
            </Badge>
          )}
          {isOwnProfile && (
            <Link href={`/kullanicilar/${user.id}/duzenle`}>
              <Button size="sm" className="bg-white/20 hover:bg-white/30 text-white border-white/30 backdrop-blur-sm rounded-full text-[12px]">
                <Edit className="w-3 h-3 mr-2" />
                Profili Düzenle
              </Button>
            </Link>
          )}
        </div>

        {/* Admin Badge */}
        {user.isAdmin && (
          <div className="absolute top-4 left-4">
            <Badge className="dark:bg-white/5 bg-black/5 text-white border-2 dark:border-white/5 border-black/5 backdrop-blur-sm">Admin</Badge>
          </div>
        )}
      </div>

      <CardContent className="pt-20 pb-8">
        {/* Centered User Info */}
        <div className="text-center space-y-6">
          {/* User Name and Join Date */}
          <div>
            <div className="flex items-center justify-center gap-2 mb-2">
              <h1 className="text-3xl font-bold dark:text-white text-neutral-900">{user.name || 'İsimsiz Kullanıcı'}</h1>
              {user.verified && (
                <BadgeCheck size={28} className="text-white fill-blue-500 flex-shrink-0" />
              )}
            </div>
            <div className="flex items-center justify-center space-x-2">
              <span className="text-sm dark:text-neutral-300 text-neutral-600">
                {new Date(user.createdAt).toLocaleDateString('tr-TR', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })} tarihinde katıldı
              </span>
            </div>
            {!isOwnProfile && (
              <div className="flex justify-center mt-4">
                <FollowButton userId={user.id} initialFollowerCount={followerCount} />
              </div>
            )}
          </div>

          {/* User Badges */}
          {user.userBadges && user.userBadges.length > 0 && (
            <div className="flex flex-wrap justify-center gap-3">
              {user.userBadges.map((userBadge: any) => (
                <UserBadge key={userBadge.id} userBadge={userBadge} />
              ))}
            </div>
          )}

          {/* Bio with Markdown Support */}
          {user.bio ? (
            <div className=" max-w-2xl mx-auto">
              <div className="dark:text-neutral-300 text-neutral-600 leading-relaxed">
                <ReactMarkdown
                  components={{
                    p: ({ children }) => <p className="mb-3">{children}</p>,
                    strong: ({ children }) => <strong className="font-semibold dark:text-white text-neutral-900">{children}</strong>,
                    em: ({ children }) => <em className="italic">{children}</em>,
                    a: ({ children, href }) => <a href={href} className="text-blue-400 hover:text-blue-300 underline transition-colors">{children}</a>,
                    ul: ({ children }) => <ul className="list-disc list-inside mb-3 space-y-1">{children}</ul>,
                    ol: ({ children }) => <ol className="list-decimal list-inside mb-3 space-y-1">{children}</ol>,
                    li: ({ children }) => <li>{children}</li>,
                  }}
                >
                  {user.bio}
                </ReactMarkdown>
              </div>
            </div>
          ) : (
            <div className="max-w-2xl mx-auto">
              <p className="dark:text-neutral-400 text-neutral-500 italic">Bu kullanıcı henüz bir biyografi eklememiş.</p>
            </div>
          )}

          {/* Statistics Grid */}
          <div className="grid grid-cols-3 gap-6 mt-8 max-w-lg mx-auto">
            <div className="text-center">
              <div className="text-3xl font-bold dark:text-white text-neutral-900 mb-1">{totalContributions}</div>
              <div className="text-sm dark:text-neutral-300 text-neutral-600">Toplam Katkı</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold dark:text-white text-neutral-900 mb-1">{followerCount}</div>
              <div className="text-sm dark:text-neutral-300 text-neutral-600">Takipçi</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold dark:text-white text-neutral-900 mb-1">{followingCount}</div>
              <div className="text-sm dark:text-neutral-300 text-neutral-600">Takip</div>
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
      <div className="text-center py-16">
        <div className="dark:bg-white/5 bg-black/5 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6">
          <MapPin className="w-12 h-12 text-neutral-400" />
        </div>
        <h3 className="text-xl font-medium dark:text-white text-neutral-900 mb-3">Henüz rota yok</h3>
        <p className="dark:text-neutral-300 text-neutral-600">Bu kullanıcı henüz hiç rota oluşturmamış.</p>
      </div>
    );
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getCategoryName = (category: string) => {
    const categories: { [key: string]: string } = {
      LIVING_PLACE: 'Yaşadığı Yer',
      BURIAL_PLACE: 'Defnedildiği Yer',
      WORKING_PLACE: 'Çalıştığı Yer',
      EDUCATION_RECEIVED: 'Eğitim Aldığı Yer',
      EDUCATION_GIVEN: 'Eğitim Verdiği Yer'
    };
    return categories[category] || category;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {routes.map((route) => (
        <Link key={route.id} href={`/harita/rotalar/${route.id}`}>
          <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl overflow-hidden hover:scale-105 transition-all cursor-pointer">
            <div className="p-6">
              <h2 className="text-xl font-semibold mb-2 line-clamp-2 dark:text-white text-neutral-900">
                {route.title}
              </h2>
              {route.description && (
                <p className="dark:text-neutral-400 text-neutral-500 mb-4 text-base line-clamp-3">
                  {route.description}
                </p>
              )}

              {/* Route Stats */}
              <div className="flex items-center gap-4 text-sm dark:text-neutral-400 text-neutral-500 mb-4">
                <div className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  <span>{route.markers?.length || 0} durak</span>
                </div>
                <div className="flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  <span>{route._count?.routeViews || 0}</span>
                </div>
              </div>

              {/* Markers Preview */}
              {route.markers && route.markers.length > 0 && (
                <div className="space-y-2 mb-4">
                  <h4 className="text-sm font-medium dark:text-neutral-300 text-neutral-600">Duraklar:</h4>
                  <div className="space-y-1">
                    {route.markers.slice(0, 3).map((marker: any, index: number) => (
                      <div key={marker.id} className="flex items-center gap-2 text-sm">
                        <span className="text-blue-400 font-mono">
                          {index + 1}.
                        </span>
                        <span className="dark:text-neutral-300 text-neutral-600 truncate">
                          {marker.title}
                        </span>
                        <span className="text-xs dark:text-neutral-500 text-neutral-600 px-2 py-1 dark:bg-white/10 bg-black/10 rounded-md">
                          {getCategoryName(marker.category)}
                        </span>
                      </div>
                    ))}
                    {route.markers.length > 3 && (
                      <div className="text-xs dark:text-neutral-500 text-neutral-600 pl-6">
                        +{route.markers.length - 3} durak daha...
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Date */}
              <div className="pt-4 border-t dark:border-white/10 border-black/10 flex items-center justify-center">
                <div className="flex items-center gap-1 text-xs dark:text-neutral-500 text-neutral-600">
                  <Calendar className="w-3 h-3" />
                  <span>{formatDate(route.createdAt)}</span>
                </div>
              </div>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}

function CollectionsTab({ collections }: { collections: any[] }) {
  if (collections.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="dark:bg-white/5 bg-black/5 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6">
          <BookOpen className="w-12 h-12 text-neutral-400" />
        </div>
        <h3 className="text-xl font-medium dark:text-white text-neutral-900 mb-3">Henüz koleksiyon yok</h3>
        <p className="dark:text-neutral-300 text-neutral-600">Bu kullanıcı henüz hiç koleksiyon oluşturmamış.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {collections.map((collection) => (
        <Link href={`/koleksiyonlar/${collection.id}`} key={collection.id} className="group">
          <div className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl p-6 h-full transition-all duration-300 hover:scale-105 flex flex-col">
            {/* Header */}
            <div className="mb-4 flex-1">
              <h2 className="text-xl font-semibold dark:text-white text-neutral-900 mb-2 line-clamp-2">
                {collection.title}
              </h2>
              {collection.description && (
                <p className="text-sm dark:text-neutral-400 text-neutral-500 line-clamp-2">
                  {collection.description}
                </p>
              )}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3 text-center">
                <p className="text-lg font-bold dark:text-white text-neutral-900">{collection.routes?.length || 0}</p>
                <p className="text-xs dark:text-neutral-400 text-neutral-500">Rota</p>
              </div>
              <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3 text-center">
                <p className="text-lg font-bold dark:text-white text-neutral-900">{collection.artists?.length || 0}</p>
                <p className="text-xs dark:text-neutral-400 text-neutral-500">Sanatçı</p>
              </div>
              <div className="dark:bg-white/5 bg-black/5 rounded-xl p-3 text-center">
                <p className="text-lg font-bold dark:text-white text-neutral-900">{collection.books?.length || 0}</p>
                <p className="text-xs dark:text-neutral-400 text-neutral-500">Eser</p>
              </div>
            </div>

            {/* View Button */}
            <div className="w-full text-center px-4 py-2 bg-blue-600 text-white rounded-xl font-medium group-hover:bg-blue-700 transition-colors">
              Görüntüle
            </div>
          </div>
        </Link>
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
      <div className="text-center py-16">
        <div className="dark:bg-white/5 bg-black/5 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6">
          <Edit className="w-12 h-12 text-neutral-400" />
        </div>
        <h3 className="text-xl font-medium dark:text-white text-neutral-900 mb-3">Henüz düzenleme yok</h3>
        <p className="dark:text-neutral-300 text-neutral-600">Bu kullanıcı henüz hiç içerik düzenlemesi yapmamış.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {allEdits.map((edit) => (
        <Card key={`${edit.type}-${edit.id}`} className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg dark:text-white text-neutral-900">
                {edit.type === 'artist' ? edit.artist.name : edit.book.name}
              </CardTitle>
              <Badge className={
                edit.status === 'APPROVED' ? 'dark:bg-green-500/20 bg-green-100 dark:text-green-400 text-green-700' :
                  edit.status === 'REJECTED' ? 'dark:bg-red-500/20 bg-red-100 dark:text-red-400 text-red-700' :
                    'dark:bg-yellow-500/20 bg-yellow-100 dark:text-yellow-400 text-yellow-700'
              }>
                {edit.status === 'APPROVED' ? 'Onaylandı' :
                  edit.status === 'REJECTED' ? 'Reddedildi' : 'Beklemede'}
              </Badge>
            </div>
            <CardDescription className="dark:text-neutral-300 text-neutral-600">
              {edit.type === 'artist' ? 'Sanatçı' : 'Eser'} düzenlemesi • {' '}
              {new Date(edit.createdAt).toLocaleDateString('tr-TR', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </CardDescription>
          </CardHeader>
          {edit.userNotes && (
            <CardContent>
              <p className="text-sm dark:text-neutral-300 text-neutral-600">{edit.userNotes}</p>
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
  const { user, allAchievements } = await getUser(resolvedParams.id);

  if (!user) {
    notFound();
  }

  const isOwnProfile = session?.user?.id === user.id; return (
    <TooltipProvider delayDuration={100}>
      <div className="container mx-auto px-5 py-8">
        <UserHeader user={user} isOwnProfile={isOwnProfile} />
        <SlidingTabs defaultValue="achievements" className="space-y-8">
          <SlidingTabsList className="grid w-full grid-cols-4 dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 rounded-3xl p-2 gap-2 overflow-hidden">
            <SlidingTabsTrigger
              value="achievements"
              className="dark:text-neutral-300 text-neutral-600 dark:data-[state=active]:text-white data-[state=active]:text-white transition-all duration-300 ease-out rounded-xl font-medium dark:hover:text-white hover:text-neutral-900 dark:hover:bg-white/5 hover:bg-black/5"
            >
              <Trophy className="w-4 h-4 mr-2 transition-transform duration-300 data-[state=active]:scale-110" />
              <span className="transition-all duration-300">Başarımlar</span>
            </SlidingTabsTrigger>
            <SlidingTabsTrigger
              value="routes"
              className="dark:text-neutral-300 text-neutral-600 dark:data-[state=active]:text-white data-[state=active]:text-white transition-all duration-300 ease-out rounded-xl font-medium dark:hover:text-white hover:text-neutral-900 dark:hover:bg-white/5 hover:bg-black/5"
            >
              <MapPin className="w-4 h-4 mr-2 transition-transform duration-300 data-[state=active]:scale-110" />
              <span className="transition-all duration-300">Rotalar ({user._count.routes})</span>
            </SlidingTabsTrigger>
            <SlidingTabsTrigger
              value="collections"
              className="dark:text-neutral-300 text-neutral-600 dark:data-[state=active]:text-white data-[state=active]:text-white transition-all duration-300 ease-out rounded-xl font-medium dark:hover:text-white hover:text-neutral-900 dark:hover:bg-white/5 hover:bg-black/5"
            >
              <BookOpen className="w-4 h-4 mr-2 transition-transform duration-300 data-[state=active]:scale-110" />
              <span className="transition-all duration-300">Koleksiyonlar ({user._count.collections})</span>
            </SlidingTabsTrigger>
            <SlidingTabsTrigger
              value="edits"
              className="dark:text-neutral-300 text-neutral-600 dark:data-[state=active]:text-white data-[state=active]:text-white transition-all duration-300 ease-out rounded-xl font-medium dark:hover:text-white hover:text-neutral-900 dark:hover:bg-white/5 hover:bg-black/5"
            >
              <Edit className="w-4 h-4 mr-2 transition-transform duration-300 data-[state=active]:scale-110" />
              <span className="transition-all duration-300">Düzenlemeler ({user._count.artistEdits + user._count.bookEdits})</span>
            </SlidingTabsTrigger>
          </SlidingTabsList>

          <SlidingTabsContent value="achievements">
            <UserAchievementsSection
              achievements={allAchievements}
              userAchievements={user.userAchievements}
              userStats={user.userStats[0] || {
                id: user.id,
                score: 0,
                achievementScore: 0,
                viewedArtists: 0,
                viewedBooks: 0,
                viewedRoutes: 0,
                viewedCollections: 0,
                createdRoutes: 0,
                createdCollections: 0,
                loginStreak: 0,
                lastLoginDate: new Date(),
                createdAt: new Date(),
                updatedAt: new Date()
              }}
            />
          </SlidingTabsContent>

          <SlidingTabsContent value="routes">
            <RoutesTab routes={user.routes} />
          </SlidingTabsContent>

          <SlidingTabsContent value="collections">
            <CollectionsTab collections={user.collections} />
          </SlidingTabsContent>

          <SlidingTabsContent value="edits">
            <EditsTab artistEdits={user.artistEdits} bookEdits={user.bookEdits} />
          </SlidingTabsContent>
        </SlidingTabs>
      </div>
    </TooltipProvider>
  );
}
