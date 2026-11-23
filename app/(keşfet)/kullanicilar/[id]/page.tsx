import { notFound } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import type { Metadata } from 'next';
import { cleanDescription } from '@/lib/seo';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { UserProfileTabs } from '@/components/UserProfileTabs';
import { ProfilePostsList } from '@/components/ProfilePostsList';
import { PersonalizedRecommendationsTab } from '@/components/PersonalizedRecommendationsTab';
import { LiteraryIdentityCard } from '@/components/LiteraryIdentityCard';
import Link from 'next/link';
import { RouteCard } from '@/components/site/RouteCard';
import { CollectionCard } from '@/components/site/CollectionCard';
import { UserAchievementsSection } from '@/components/achievements/UserAchievementsSection';
import { UserHeaderClient } from '@/components/UserHeaderClient';
import { Calendar, Edit, MapPin, BookOpen, Users, Award, Code, Palette, Bug, GraduationCap, BadgeCheck, Trophy, UserPlus, MessageSquare, User, Crown, Heart, MessageCircle, Repeat2 } from 'lucide-react';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const decodedParam = decodeURIComponent(id).trim();

  let targetUser = await prisma.user.findUnique({
    where: { id: decodedParam },
    select: { name: true, bio: true, image: true },
  });

  if (!targetUser) {
    targetUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: { startsWith: `${decodedParam}@` } },
          { name: decodedParam.replace(/_/g, ' ') },
          { name: decodedParam },
        ],
      },
      select: { name: true, bio: true, image: true },
    });
  }

  if (!targetUser) {
    return {
      title: 'Kullanıcı Bulunamadı',
      description: 'Aradığınız kullanıcı profili bulunamadı.',
    };
  }

  const displayName = targetUser.name || 'Edebiyatsever';
  const description = cleanDescription(
    targetUser.bio,
    `${displayName} adlı edebiyatseverin profili, oluşturduğu rotalar ve koleksiyonlar.`
  );

  const title = `${displayName} - Kullanıcı Profili`;

  return {
    title,
    description,
    openGraph: {
      title: `${displayName} | Edebî Haritam`,
      description,
      type: 'profile',
      images: targetUser.image
        ? [
            {
              url: targetUser.image,
              width: 400,
              height: 400,
              alt: displayName,
            },
          ]
        : undefined,
    },
    twitter: {
      card: 'summary',
      title,
      description,
      images: targetUser.image ? [targetUser.image] : undefined,
    },
  };
}

// Helper to check if a color is white or near white (YIQ threshold >= 240)
function isWhiteOrNearWhite(hex: string | null | undefined) {
  if (!hex) return false;
  const cleanHex = hex.trim().toLowerCase();
  if (cleanHex === '#ffffff' || cleanHex === '#fff' || cleanHex === '#f8fafc' || cleanHex === '#f1f5f9' || cleanHex === '#f3f4f6') {
    return true;
  }
  let r = 0, g = 0, b = 0;
  if (cleanHex.length === 4) {
    r = parseInt(cleanHex[1] + cleanHex[1], 16);
    g = parseInt(cleanHex[2] + cleanHex[2], 16);
    b = parseInt(cleanHex[3] + cleanHex[3], 16);
  } else if (cleanHex.length === 7) {
    r = parseInt(cleanHex.slice(1, 3), 16);
    g = parseInt(cleanHex.slice(3, 5), 16);
    b = parseInt(cleanHex.slice(5, 7), 16);
  }
  const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
  return yiq >= 240;
}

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
          className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-sm font-medium ${badge.color} ${badge.textColor} cursor-help transition-all duration-200 hover:scale-[1.02] hover:shadow-lg`}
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
  const decodedParam = decodeURIComponent(userId).trim();
  
  let targetUser = await prisma.user.findUnique({
    where: { id: decodedParam },
    select: { id: true }
  });

  if (!targetUser) {
    targetUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: { startsWith: `${decodedParam}@` } },
          { name: decodedParam.replace(/_/g, " ") },
          { name: decodedParam }
        ]
      },
      select: { id: true }
    });
  }

  if (!targetUser) {
    return { user: null, allAchievements: [] };
  }

  const actualUserId = targetUser.id;
  const [user, allAchievements] = await Promise.all([
    prisma.user.findUnique({
      where: { id: actualUserId },
      include: {
        userStats: true,
        userAchievements: true,
        userBadges: {
          include: {
            badge: true
          },
          orderBy: { grantedAt: 'desc' }
        },
        clubMemberships: {
          where: { club: { isActive: true } },
          include: {
            club: {
              select: {
                id: true,
                name: true,
                slug: true,
                logo: true,
                points: true
              }
            }
          },
          orderBy: { points: 'desc' }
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
    }),
    prisma.achievement.findMany({
      orderBy: { points: 'asc' }
    })
  ]);

  return { user, allAchievements };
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


const themedCard = (themeColor?: string | null) =>
  themeColor
    ? {
        backgroundColor: isWhiteOrNearWhite(themeColor) ? 'rgba(0, 0, 0, 0.02)' : 'var(--user-theme-bg)',
        borderColor: isWhiteOrNearWhite(themeColor) ? 'rgba(0, 0, 0, 0.08)' : 'var(--user-theme-border)',
      }
    : undefined;

function TabEmpty({ icon: Icon, title, text }: { icon: any; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center rounded-[28px] border border-dashed border-black/[0.08] px-6 py-16 text-center dark:border-white/[0.08]">
      <Icon className="size-8 text-neutral-400" strokeWidth={1.5} />
      <p className="mt-3 text-[17px] font-semibold">{title}</p>
      <p className="mt-1 text-[14px] text-neutral-500">{text}</p>
    </div>
  );
}

function RoutesTab({ routes, themeColor, author }: { routes: any[]; themeColor?: string | null; author?: { name: string | null; image: string | null } }) {
  if (routes.length === 0) return <TabEmpty icon={MapPin} title="Henüz rota yok" text="Bu okur henüz rota oluşturmamış." />;
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {routes.map((route, i) => (
        <RouteCard key={route.id} index={i} accentStyle={themedCard(themeColor)} route={{ ...route, views: route._count?.routeViews ?? route.views, user: author }} />
      ))}
    </div>
  );
}

function CollectionsTab({ collections, themeColor, author }: { collections: any[]; themeColor?: string | null; buttonColor?: string | null; author?: { name: string | null; image: string | null } }) {
  if (collections.length === 0) return <TabEmpty icon={BookOpen} title="Henüz koleksiyon yok" text="Bu okur henüz koleksiyon oluşturmamış." />;
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {collections.map((c, i) => (
        <CollectionCard
          key={c.id}
          index={i}
          href={`/koleksiyonlar/${c.id}`}
          accentStyle={themedCard(themeColor)}
          c={{ ...c, views: c._count?.collectionViews ?? c.views, user: author, _count: { routes: c.routes?.length || 0, artists: c.artists?.length || 0, books: c.books?.length || 0 } }}
        />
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
  const [session, { user, allAchievements }] = await Promise.all([
    getServerSession(authOptions),
    getUser(resolvedParams.id)
  ]);

  if (!user) {
    notFound();
  }

  const isOwnProfile = session?.user?.id === user.id;

  if (isOwnProfile && user.bio && user.banner) {
    try {
      const { AchievementManager } = await import('@/lib/achievements/manager');
      await AchievementManager.trackEvent(user.id, 'PROFILE_COMPLETE');
    } catch (e) {
      // ignore
    }
  }

  const customStyles = {
    ...(user.themeColor && {
      '--user-theme-bg': isWhiteOrNearWhite(user.themeColor) ? 'rgba(0, 0, 0, 0.02)' : hexToRgba(user.themeColor, 0.1),
      '--user-theme-border': isWhiteOrNearWhite(user.themeColor) ? 'rgba(0, 0, 0, 0.08)' : hexToRgba(user.themeColor, 0.2),
    }),
    ...(user.buttonColor && {
      '--user-button-bg': user.buttonColor,
      '--user-button-text': getContrastTextColor(user.buttonColor)
    }),
  } as React.CSSProperties;

  return (
    <TooltipProvider delayDuration={100}>
      <div className="mx-auto max-w-[83rem] px-3 pb-24 pt-2 lg:px-6" style={customStyles}>
        <UserHeaderClient user={user} isOwnProfile={isOwnProfile} />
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
              themeColor={user.themeColor}
              buttonColor={user.buttonColor}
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
                lastLoginDate: new Date(0),
                createdAt: new Date(0),
                updatedAt: new Date(0)
              }}
            />
          }
          postsTab={<ProfilePostsList initialPosts={user.communityPosts} themeColor={user.themeColor} buttonColor={user.buttonColor} />}
          literaryIdentityTab={
            <LiteraryIdentityCard
              userId={user.id}
              isOwnProfile={isOwnProfile}
              userName={user.name}
              themeColor={user.themeColor}
              buttonColor={user.buttonColor}
            />
          }
          routesTab={<RoutesTab routes={user.routes} themeColor={user.themeColor} author={{ name: user.name, image: user.image }} />}
          collectionsTab={<CollectionsTab collections={user.collections} themeColor={user.themeColor} buttonColor={user.buttonColor} author={{ name: user.name, image: user.image }} />}
          recommendationsTab={
            isOwnProfile ? (
              <PersonalizedRecommendationsTab
                themeColor={user.themeColor}
                buttonColor={user.buttonColor}
              />
            ) : null
          }
        />
      </div>
    </TooltipProvider>
  );
}
