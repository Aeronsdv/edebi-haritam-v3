import { notFound } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { UserProfileTabs } from '@/components/UserProfileTabs';
import Link from 'next/link';
import Image from 'next/image';
import { UserAchievementsSection } from '@/components/achievements/UserAchievementsSection';
import { UserReviewsSection } from '@/components/UserReviewsSection';
import { FollowButton } from '@/components/FollowButton';
import { getLevelInfo } from '@/lib/level';
import { Calendar, Edit, MapPin, BookOpen, Users, Award, Code, Palette, Bug, GraduationCap, BadgeCheck, Trophy, UserPlus, MessageSquare, User, Crown, Heart, MessageCircle, Repeat2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

// Helper function to convert hex color to rgba for glassmorphism
function hexToRgba(hex: string, alpha: number) {
  const r = parseInt(hex.slice(1, 3), 16) || 0;
  const g = parseInt(hex.slice(3, 5), 16) || 0;
  const b = parseInt(hex.slice(5, 7), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Helper to determine text contrast (black/white) based on background hex color
function getContrastTextColor(hex: string) {
  if (!hex || hex === 'transparent') return '#ffffff';
  let r = 0, g = 0, b = 0;
  if (hex.length === 4) {
    r = parseInt(hex[1] + hex[1], 16);
    g = parseInt(hex[2] + hex[2], 16);
    b = parseInt(hex[3] + hex[3], 16);
  } else if (hex.length === 7) {
    r = parseInt(hex.slice(1, 3), 16);
    g = parseInt(hex.slice(3, 5), 16);
    b = parseInt(hex.slice(5, 7), 16);
  }
  const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
  return yiq >= 128 ? '#000000' : '#ffffff';
}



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
      communityPosts: {
        include: {
          author: true,
          attachedWork: true,
          attachedEntry: true,
          club: true,
          likes: true,
          comments: true,
          poll: {
            include: {
              options: {
                include: {
                  votes: true
                }
              }
            }
          },
          bookmarks: true,
          reposts: true,
          repostOf: {
            include: {
              author: true,
              attachedWork: true,
              attachedEntry: true,
              club: true,
              likes: true,
              comments: true,
              poll: {
                include: {
                  options: {
                    include: {
                      votes: true
                    }
                  }
                }
              },
              reposts: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      },
      _count: {
        select: {
          routes: true,
          collections: true,
          communityPosts: true,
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
  const userStats = user.userStats?.[0];
  const totalContributions = user._count.routes + user._count.collections + (user._count.communityPosts || 0);
  const totalPoints = (userStats?.score || 0) + (userStats?.achievementScore || 0);
  const userLevel = getLevelInfo(totalPoints).level;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 mb-8">
      {/* LEFT COLUMN: Profile Info Card */}
      <div className="lg:col-span-5 flex flex-col">
        <Card 
          className="overflow-hidden dark:bg-white/5 bg-black/5 backdrop-blur-md border-2 dark:border-white/5 border-black/5 rounded-3xl relative h-full"
          style={user.themeColor ? { backgroundColor: 'var(--user-theme-bg)', borderColor: 'var(--user-theme-border)' } : undefined}
        >

          {/* Banner Section */}
          <div className="relative h-40 sm:h-48 w-full bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-500">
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
                <div className="absolute inset-0 opacity-20">
                  <div className="w-full h-full" style={{
                    backgroundImage: `url("data:image/svg+xml,%3Csvg width='80' height='80' viewBox='0 0 80 80' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M0 0h40v40H0V0zm40 40h40v40H40V40z' fill-opacity='0.15'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
                  }}></div>
                </div>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <h2 className="text-4xl md:text-5xl font-black text-white/20 tracking-widest uppercase">
                    EDEBİ HARİTAM
                  </h2>
                </div>
              </>
            )}

            {/* Profile Picture Overlay - Centered exactly on the bottom edge */}
            <div className="absolute -bottom-16 md:-bottom-20 left-1/2 transform -translate-x-1/2 z-30">
              <div className="relative group">
                <div className="relative w-32 h-32 md:w-36 md:h-36 rounded-full overflow-hidden dark:bg-white/5 bg-black/5 border-4 dark:border-white/5 border-black/5 shadow-2xl backdrop-blur-md">
                  {user.image ? (
                    <Image
                      src={user.image}
                      alt={user.name || 'Kullanıcı'}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/90 bg-gradient-to-br from-blue-500/80 to-purple-500/80">
                      <Users className="w-16 h-16 md:w-20 md:h-20" />
                    </div>
                  )}
                </div>

                {/* Crown Badge */}
                {user.isAdmin && (
                  <div className="absolute -top-1 -right-0 w-4 h-4 rotate-30 w-8 h-8 md:w-10 md:h-10 z-40 drop-shadow-lg">
                    <Crown className="w-full h-full text-yellow-500 fill-yellow-500" />
                  </div>
                )}
              </div>
            </div>
          </div>

          <CardContent className="px-6 md:px-8 pb-8 relative z-10 pt-20 md:pt-24 flex flex-col items-center text-center">

            {/* User Name & Verification */}
            <div className="flex items-center flex-wrap justify-center gap-2 mb-1 w-full">
              <h1 className="text-2xl md:text-3xl font-bold dark:text-white text-neutral-900 tracking-tight">{user.name || 'İsimsiz Kullanıcı'}</h1>
              {user.verified && (
                <BadgeCheck size={28} className="text-white fill-blue-500 flex-shrink-0" />
              )}
            </div>

            {/* Join Date */}
            <div className="flex items-center text-sm dark:text-neutral-400 text-neutral-500 mb-4 font-medium justify-center w-full">
              <Calendar className="w-4 h-4 mr-1 opacity-70" />
              <span>
                {new Date(user.createdAt).toLocaleDateString('tr-TR', {
                  month: 'long',
                  year: 'numeric'
                })} tarihinde katıldı
              </span>
            </div>

            {/* Badges / Level */}
            <div className="flex flex-wrap items-center justify-center gap-2 mb-4 w-full">
              {userStats && (
                <Badge className="dark:bg-white bg-neutral-800 dark:text-black text-white hover:bg-neutral-700 dark:hover:bg-neutral-200 px-3 py-1">
                  <Award className="w-4 h-4 mr-1" />
                  <span className="font-medium text-sm">Seviye {userLevel}</span>
                </Badge>
              )}
              {user.userBadges?.map((userBadge: any) => (
                <UserBadge key={userBadge.id} userBadge={userBadge} />
              ))}
            </div>

            {/* Follow / Edit Button */}
            <div className="w-full mb-8 flex justify-center">
              {isOwnProfile ? (
                <Link href={`/kullanicilar/${user.id}/duzenle`} className="w-full sm:w-auto">
                  <Button 
                    className="w-full sm:w-auto dark:bg-white/5 bg-black/5 hover:bg-black/10 dark:hover:bg-white/10 text-neutral-900 dark:text-white rounded-xl font-semibold px-6 transition-all hover:scale-105 active:scale-95 active:rounded-3xl"
                    style={user.buttonColor ? { backgroundColor: 'var(--user-button-bg)', color: 'var(--user-button-text)', borderColor: 'transparent' } : undefined}
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    Profili Düzenle
                  </Button>
                </Link>
              ) : (
                <div className="w-full sm:w-auto">
                  <FollowButton userId={user.id} initialFollowerCount={followerCount} buttonColor={user.buttonColor} />
                </div>
              )}
            </div>

            {/* Bio */}
            <div className="w-full text-center lg:text-left mt-auto">
              <h3 className="text-sm font-bold tracking-widest uppercase dark:text-white mb-2">Hakkımda</h3>
              {user.bio ? (
                <div className="dark:text-neutral-400 text-neutral-500 leading-relaxed text-sm format-md">
                  <ReactMarkdown
                    components={{
                      p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
                      strong: ({ children }) => <strong className="font-semibold dark:text-white text-neutral-900">{children}</strong>,
                      em: ({ children }) => <em className="italic">{children}</em>,
                      a: ({ children, href }) => <a href={href} className="text-blue-500 hover:text-blue-400 underline transition-colors">{children}</a>,
                      ul: ({ children }) => <ul className="list-disc list-inside mb-3 space-y-1">{children}</ul>,
                      ol: ({ children }) => <ol className="list-decimal list-inside mb-3 space-y-1">{children}</ol>,
                      li: ({ children }) => <li>{children}</li>,
                    }}
                  >
                    {user.bio}
                  </ReactMarkdown>
                </div>
              ) : (
                <p className="dark:text-neutral-500 text-neutral-400 text-sm italic">Bu kullanıcı henüz bir biyografi eklememiş.</p>
              )}
            </div>

          </CardContent>
        </Card>
      </div>

      {/* RIGHT COLUMN: Stats & Comments */}
      <div className="lg:col-span-7 flex flex-col space-y-4 lg:space-y-6">

        {/* Modern Stats Grid (Individual Mini Cards) */}
        <div className="grid grid-cols-3 gap-4">
          <Card 
            className="dark:bg-white/5 bg-black/5 rounded-3xl p-4 md:p-6 text-center border-2 dark:border-white/5 border-black/5 backdrop-blur-sm hover:scale-105 transition-transform duration-300"
            style={user.themeColor ? { backgroundColor: 'var(--user-theme-bg)', borderColor: 'var(--user-theme-border)' } : undefined}
          >
            <div className="text-2xl md:text-3xl font-bold dark:text-white text-neutral-900 mb-1">{totalContributions}</div>
            <div className="text-xs font-semibold uppercase tracking-wider dark:text-neutral-400 text-neutral-500">Katkı</div>
          </Card>
          <Card 
            className="dark:bg-white/5 bg-black/5 rounded-3xl p-4 md:p-6 text-center border-2 dark:border-white/5 border-black/5 backdrop-blur-sm hover:scale-105 transition-transform duration-300"
            style={user.themeColor ? { backgroundColor: 'var(--user-theme-bg)', borderColor: 'var(--user-theme-border)' } : undefined}
          >
            <div className="text-2xl md:text-3xl font-bold dark:text-white text-neutral-900 mb-1">{followerCount}</div>
            <div className="text-xs font-semibold uppercase tracking-wider dark:text-neutral-400 text-neutral-500">Takipçi</div>
          </Card>
          <Card 
            className="dark:bg-white/5 bg-black/5 rounded-3xl p-4 md:p-6 text-center border-2 dark:border-white/5 border-black/5 backdrop-blur-sm hover:scale-105 transition-transform duration-300"
            style={user.themeColor ? { backgroundColor: 'var(--user-theme-bg)', borderColor: 'var(--user-theme-border)' } : undefined}
          >
            <div className="text-2xl md:text-3xl font-bold dark:text-white text-neutral-900 mb-1">{followingCount}</div>
            <div className="text-xs font-semibold uppercase tracking-wider dark:text-neutral-400 text-neutral-500">Takip</div>
          </Card>
        </div>

        <UserReviewsSection userId={user.id} themeColor={user.themeColor} buttonColor={user.buttonColor} />
      </div>
    </div>
  );
}

function RoutesTab({ routes, themeColor }: { routes: any[], themeColor?: string | null }) {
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
          <div 
            className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl overflow-hidden hover:scale-105 transition-all cursor-pointer h-full"
            style={themeColor ? { backgroundColor: 'var(--user-theme-bg)', borderColor: 'var(--user-theme-border)' } : undefined}
          >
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

function CollectionsTab({ collections, themeColor, buttonColor }: { collections: any[], themeColor?: string | null, buttonColor?: string | null }) {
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
          <div 
            className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl p-6 h-full transition-all duration-300 hover:scale-105 flex flex-col"
            style={themeColor ? { backgroundColor: 'var(--user-theme-bg)', borderColor: 'var(--user-theme-border)' } : undefined}
          >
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
            <div 
              className="w-full text-center px-4 py-2 bg-blue-600 text-white rounded-xl font-medium group-hover:opacity-90 transition-opacity"
              style={buttonColor ? { backgroundColor: 'var(--user-button-bg)', color: 'var(--user-button-text)' } : undefined}
            >
              Görüntüle
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}

function PostsTab({ posts, themeColor }: { posts: any[], themeColor?: string | null }) {
  if (posts.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="dark:bg-white/5 bg-black/5 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6">
          <MessageSquare className="w-12 h-12 text-neutral-400" />
        </div>
        <h3 className="text-xl font-medium dark:text-white text-neutral-900 mb-3">Henüz gönderi yok</h3>
        <p className="dark:text-neutral-300 text-neutral-600">Bu kullanıcı henüz hiç gönderi paylaşmamış.</p>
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

  const renderPostContent = (text: string) => {
    if (!text) return null;
    const parts = text.split(/(#[a-zA-Z0-9ığüşöçİĞÜŞÖÇ_]+)/g);
    return parts.map((part, i) => {
      if (part.startsWith("#")) {
        return (
          <span key={i} className="text-blue-500 font-bold hover:underline">
            {part}
          </span>
        );
      }
      return part;
    });
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {posts.map((post) => {
        const displayPost = post.repostOf || post;
        
        return (
          <Link key={post.id} href={`/topluluk/${displayPost.id}`}>
            <div 
              className="rounded-3xl dark:bg-white/5 bg-black/5 border-2 dark:border-white/5 border-black/5 backdrop-blur-3xl p-6 transition-all hover:scale-[1.02] cursor-pointer flex flex-col gap-4 mb-4"
              style={themeColor ? { backgroundColor: 'var(--user-theme-bg)', borderColor: 'var(--user-theme-border)' } : undefined}
            >
              {/* Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-semibold text-sm shrink-0">
                    {displayPost.author.image ? (
                      <img src={displayPost.author.image} alt={displayPost.author.name} className="w-full h-full object-cover" />
                    ) : (
                      displayPost.author.name.substring(0, 2).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-semibold text-sm dark:text-white text-neutral-900 truncate">
                      {displayPost.author.name}
                    </h4>
                    <p className="text-xs dark:text-neutral-400 text-neutral-500 truncate">
                      @{displayPost.author.email ? displayPost.author.email.split('@')[0] : 'edebi_uye'}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-blue-600 dark:text-blue-400 bg-blue-200 dark:bg-blue-500/20 px-2.5 py-0.5 rounded-md">
                    {displayPost.category === 'KESFET' ? 'Keşfet' : displayPost.category === 'PROJE' ? 'Proje' : 'Duyuru'}
                  </span>
                  <span className="text-xs text-neutral-500">
                    {formatDate(post.createdAt)}
                  </span>
                </div>
              </div>

              {/* Repost Header info */}
              {post.repostOf && (
                <div className="flex items-center gap-1 text-xs text-emerald-500 font-medium -mt-2">
                  <Repeat2 size={12} />
                  <span>Yeniden Paylaşıldı</span>
                </div>
              )}

              {/* Content */}
              {displayPost.content && (
                <p className="text-base leading-relaxed dark:text-neutral-200 text-neutral-800 break-words whitespace-pre-wrap">
                  {renderPostContent(displayPost.content)}
                </p>
              )}

              {/* Image attachment */}
              {displayPost.image && (
                <div className="rounded-2xl overflow-hidden max-h-[300px] w-full bg-black/5 dark:bg-white/5 flex items-center justify-center self-start">
                  <img src={displayPost.image} alt="Gönderi Görseli" className="max-h-[300px] object-cover w-full" />
                </div>
              )}

              {/* Attached Library Work */}
              {(displayPost.attachedWork || displayPost.attachedEntry) && (
                <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 p-4 flex flex-col gap-1">
                  <div className="flex items-center gap-1.5 text-xs text-blue-500 font-bold uppercase tracking-wider">
                    <BookOpen size={12} />
                    <span>Önerilen Eser</span>
                  </div>
                  <h5 className="font-bold text-sm text-neutral-800 dark:text-white">
                    {displayPost.attachedEntry ? displayPost.attachedEntry.title : displayPost.attachedWork?.title}
                  </h5>
                  {displayPost.attachedWork?.description && (
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-1">
                      {displayPost.attachedWork.description}
                    </p>
                  )}
                </div>
              )}

              {/* Poll preview */}
              {displayPost.poll && (
                <div className="rounded-2xl border border-black/10 dark:border-white/10 p-4 bg-black/5 dark:bg-white/5 space-y-2">
                  <p className="text-sm font-semibold dark:text-white text-neutral-800">{displayPost.poll.question}</p>
                  <div className="space-y-1 text-xs text-neutral-500 dark:text-neutral-400">
                    {displayPost.poll.options.map((opt: any) => {
                      const totalVotes = displayPost.poll.options.reduce((sum: number, o: any) => sum + (o.votes?.length || 0), 0);
                      const optVotes = opt.votes?.length || 0;
                      const percentage = totalVotes > 0 ? Math.round((optVotes / totalVotes) * 100) : 0;
                      return (
                        <div key={opt.id} className="flex justify-between py-1 border-b border-black/5 dark:border-white/5 last:border-0">
                          <span>{opt.label}</span>
                          <span className="font-bold">%{percentage}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Stats Footer */}
              <div className="flex items-center gap-6 pt-4 border-t dark:border-white/10 border-black/10 text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                <div className="flex items-center gap-1">
                  <Heart className="w-4 h-4" />
                  <span>{displayPost.likes?.length || 0} beğeni</span>
                </div>
                <div className="flex items-center gap-1">
                  <MessageCircle className="w-4 h-4" />
                  <span>{displayPost.comments?.length || 0} yorum</span>
                </div>
                <div className="flex items-center gap-1">
                  <Repeat2 className="w-4 h-4" />
                  <span>{displayPost.reposts?.length || 0} repost</span>
                </div>
              </div>
            </div>
          </Link>
        );
      })}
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

  const isOwnProfile = session?.user?.id === user.id; 
  
  const customStyles = {
    ...(user.themeColor && { 
       '--user-theme-bg': hexToRgba(user.themeColor, 0.1), 
       '--user-theme-border': hexToRgba(user.themeColor, 0.2), 
    }),
    ...(user.buttonColor && { 
       '--user-button-bg': user.buttonColor,
       '--user-button-text': getContrastTextColor(user.buttonColor)
    }),
  } as React.CSSProperties;
  
  return (
    <TooltipProvider delayDuration={100}>
      <div className="container mx-auto px-5 py-8" style={customStyles}>
        <UserHeader user={user} isOwnProfile={isOwnProfile} />
        <UserProfileTabs
          themeColor={user.themeColor}
          buttonColor={user.buttonColor}
          postsCount={user._count.communityPosts || 0}
          routesCount={user._count.routes}
          collectionsCount={user._count.collections}
          achievementsTab={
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
          }
          postsTab={<PostsTab posts={user.communityPosts} themeColor={user.themeColor} />}
          routesTab={<RoutesTab routes={user.routes} themeColor={user.themeColor} />}
          collectionsTab={<CollectionsTab collections={user.collections} themeColor={user.themeColor} buttonColor={user.buttonColor} />}
        />
      </div>
    </TooltipProvider>
  );
}
