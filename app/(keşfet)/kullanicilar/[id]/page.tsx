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
import { Calendar, Edit, MapPin, BookOpen, Users, Award, Code, Palette, Bug, GraduationCap } from 'lucide-react';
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
  const userLevel = userStats?.score ? Math.floor(userStats.score / 100) + 1 : 1;

  return (
    <Card className="mb-8 overflow-hidden bg-white/5 backdrop-blur-sm border-2 border-white/5">
      {/* Banner Section */}
      <div className="relative h-56 bg-gradient-to-br from-blue-600/80 via-purple-600/80 to-indigo-600/80">
        {/* Banner Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="w-full h-full" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.6'%3E%3Ccircle cx='30' cy='30' r='4'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
          }}></div>
        </div>
        
        {/* Profile Picture Overlay - Centered */}
        <div className="absolute -bottom-16 left-1/2 transform -translate-x-1/2">
          <div className="relative w-32 h-32 rounded-full overflow-hidden bg-white/10 border-2 border-white/5 shadow-2xl backdrop-blur-sm">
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
              <span>Seviye {Math.floor((userStats.score || 0) / 100) + 1}</span>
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
            <Badge className="bg-white/5 text-white border-2 border-white/5 backdrop-blur-sm">Admin</Badge>
          </div>
        )}
      </div>
      
      <CardContent className="pt-20 pb-8">
        {/* Centered User Info */}
        <div className="text-center space-y-6">
          {/* User Name and Join Date */}
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">{user.name || 'İsimsiz Kullanıcı'}</h1>
            <div className="flex items-center justify-center space-x-2">
              <span className="text-sm text-neutral-300">
                {new Date(user.createdAt).toLocaleDateString('tr-TR', { 
                  year: 'numeric', 
                  month: 'long',
                  day: 'numeric'
                })} tarihinde katıldı
              </span>
            </div>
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
              <div className="text-neutral-300 leading-relaxed">
                <ReactMarkdown
                  components={{
                    p: ({ children }) => <p className="mb-3">{children}</p>,
                    strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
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
              <p className="text-neutral-400 italic">Bu kullanıcı henüz bir biyografi eklememiş.</p>
            </div>
          )}
          
          {/* Statistics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mt-8 max-w-lg mx-auto">
            <div className="text-center">
              <div className="text-3xl font-bold text-white mb-1">{user._count.routes}</div>
              <div className="text-sm text-neutral-300">Rota</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-white mb-1">{user._count.collections}</div>
              <div className="text-sm text-neutral-300">Koleksiyon</div>
            </div>
            <div className="text-center md:col-span-1 col-span-2">
              <div className="text-3xl font-bold text-white mb-1">{totalContributions}</div>
              <div className="text-sm text-neutral-300">Toplam Katkı</div>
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
        <div className="bg-white/5 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6">
          <MapPin className="w-12 h-12 text-neutral-400" />
        </div>
        <h3 className="text-xl font-medium text-white mb-3">Henüz rota yok</h3>
        <p className="text-neutral-300">Bu kullanıcı henüz hiç rota oluşturmamış.</p>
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
          <div className="rounded-3xl bg-white/5 border-2 border-white/5 backdrop-blur-3xl overflow-hidden hover:scale-105 transition-all cursor-pointer">
            <div className="p-6">
              <h2 className="text-xl font-semibold mb-2 line-clamp-2 text-white">
                {route.title}
              </h2>
              {route.description && (
                <p className="text-neutral-400 mb-4 text-base line-clamp-3">
                  {route.description}
                </p>
              )}
              
              {/* Route Stats */}
              <div className="flex items-center gap-4 text-sm text-neutral-400 mb-4">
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
                  <h4 className="text-sm font-medium text-neutral-300">Duraklar:</h4>
                  <div className="space-y-1">
                    {route.markers.slice(0, 3).map((marker: any, index: number) => (
                      <div key={marker.id} className="flex items-center gap-2 text-sm">
                        <span className="text-blue-400 font-mono">
                          {index + 1}.
                        </span>
                        <span className="text-neutral-300 truncate">
                          {marker.title}
                        </span>
                        <span className="text-xs text-neutral-500 px-2 py-1 bg-white/10 rounded-md">
                          {getCategoryName(marker.category)}
                        </span>
                      </div>
                    ))}
                    {route.markers.length > 3 && (
                      <div className="text-xs text-neutral-500 pl-6">
                        +{route.markers.length - 3} durak daha...
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Date */}
              <div className="pt-4 border-t border-white/10 flex items-center justify-center">
                <div className="flex items-center gap-1 text-xs text-neutral-500">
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
        <div className="bg-white/5 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6">
          <BookOpen className="w-12 h-12 text-neutral-400" />
        </div>
        <h3 className="text-xl font-medium text-white mb-3">Henüz koleksiyon yok</h3>
        <p className="text-neutral-300">Bu kullanıcı henüz hiç koleksiyon oluşturmamış.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {collections.map((collection) => (
        <Card key={collection.id} className="bg-white/5 border-white/5 hover:scale-105 transition-all">
          <CardHeader>
            <CardTitle className="text-white">{collection.title}</CardTitle>
            <CardDescription className="text-neutral-400">{collection.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4 text-sm text-neutral-400 mb-4">
              <span>{collection.routes?.length || 0} Rota</span>
              <span>{collection.artists?.length || 0} Sanatçı</span>
              <span>{collection.books?.length || 0} Eser</span>
            </div>
          </CardContent>
          <CardFooter>
            <Button asChild variant="outline" className="w-full font-medium bg-blue-500/15 text-blue-500 border-0 hover:bg-white/5 hover:text-white">
              <Link href={`/koleksiyonlar/${collection.id}`}>Görüntüle</Link>
            </Button>
          </CardFooter>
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
      <div className="text-center py-16">
        <div className="bg-white/5 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6">
          <Edit className="w-12 h-12 text-neutral-400" />
        </div>
        <h3 className="text-xl font-medium text-white mb-3">Henüz düzenleme yok</h3>
        <p className="text-neutral-300">Bu kullanıcı henüz hiç içerik düzenlemesi yapmamış.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {allEdits.map((edit) => (
        <Card key={`${edit.type}-${edit.id}`} className="bg-white/5 backdrop-blur-sm border-2 border-white/5">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg text-white">
                {edit.type === 'artist' ? edit.artist.name : edit.book.name}
              </CardTitle>
              <Badge className={
                edit.status === 'APPROVED' ? 'bg-green-500/15 text-green-500' :
                edit.status === 'REJECTED' ? 'bg-red-500/15 text-red-500' : 
                'bg-yellow-500/20 text-yellow-300 border-yellow-400/30'
              }>
                {edit.status === 'APPROVED' ? 'Onaylandı' :
                 edit.status === 'REJECTED' ? 'Reddedildi' : 'Beklemede'}
              </Badge>
            </div>
            <CardDescription className="text-neutral-300">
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
              <p className="text-sm text-neutral-300">{edit.userNotes}</p>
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

  const isOwnProfile = session?.user?.id === user.id;  return (
    <TooltipProvider delayDuration={100}>
      <div className="container mx-auto px-4 py-8">
        <UserHeader user={user} isOwnProfile={isOwnProfile} />      
        <SlidingTabs defaultValue="routes" className="space-y-8">
          <SlidingTabsList className="grid w-full grid-cols-3 bg-white/5 backdrop-blur-sm border-2 border-white/5 rounded-3xl p-2 gap-2 overflow-hidden">
            <SlidingTabsTrigger 
              value="routes" 
              className="text-neutral-300 data-[state=active]:text-white transition-all duration-300 ease-out rounded-xl font-medium hover:text-white hover:bg-white/5"
            >
              <MapPin className="w-4 h-4 mr-2 transition-transform duration-300 data-[state=active]:scale-110" />
              <span className="transition-all duration-300">Rotalar ({user._count.routes})</span>
            </SlidingTabsTrigger>
            <SlidingTabsTrigger 
              value="collections" 
              className="text-neutral-300 data-[state=active]:text-white transition-all duration-300 ease-out rounded-xl font-medium hover:text-white hover:bg-white/5"
            >
              <BookOpen className="w-4 h-4 mr-2 transition-transform duration-300 data-[state=active]:scale-110" />
              <span className="transition-all duration-300">Koleksiyonlar ({user._count.collections})</span>
            </SlidingTabsTrigger>
            <SlidingTabsTrigger 
              value="edits" 
              className="text-neutral-300 data-[state=active]:text-white transition-all duration-300 ease-out rounded-xl font-medium hover:text-white hover:bg-white/5"
            >
              <Edit className="w-4 h-4 mr-2 transition-transform duration-300 data-[state=active]:scale-110" />
              <span className="transition-all duration-300">Düzenlemeler ({user._count.artistEdits + user._count.bookEdits})</span>
            </SlidingTabsTrigger>
          </SlidingTabsList>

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
