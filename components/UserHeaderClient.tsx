'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ScrollArea } from '@/components/ui/scroll-area';
import Link from 'next/link';
import Image from 'next/image';
import { FollowButton } from '@/components/FollowButton';
import { UserReviewsSection } from '@/components/UserReviewsSection';
import { getLevelInfo } from '@/lib/level';
import { Calendar, Edit, MapPin, BookOpen, Users, Award, Code, Palette, Bug, GraduationCap, BadgeCheck, Crown, X, Loader2, ChevronRight, User, Shield, Gem, Sparkles } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'framer-motion';
import { getClubLevel, getPersonalRank } from '@/lib/club-ranks';
import { objectY } from '@/lib/tw';

// Helper function to convert hex color to rgba for glassmorphism
function hexToRgba(hex: string, alpha: number) {
  if (!hex) return 'rgba(0,0,0,0.05)';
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
          className={`inline-flex h-7 cursor-help items-center gap-1 rounded-full px-2.5 text-[12.5px] font-medium ${badge.color} ${badge.textColor}`}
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

export function UserHeaderClient({ user, isOwnProfile }: { user: any; isOwnProfile: boolean }) {
  const [followerCount, setFollowerCount] = useState(user._count?.followers || 0);
  const followingCount = user._count?.following || 0;
  const userStats = user.userStats?.[0];
  const totalContributions = user._count.routes + user._count.collections + (user._count.communityPosts || 0);
  const totalPoints = (userStats?.score || 0) + (userStats?.achievementScore || 0);
  const userLevel = getLevelInfo(totalPoints).level;
  const [showAllClubsModal, setShowAllClubsModal] = useState(false);

  // Dropdown list states
  const [activeDropdown, setActiveDropdown] = useState<'followers' | 'following' | null>(null);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch users when activeDropdown changes or page increments
  const fetchUsers = async (type: 'followers' | 'following', pageNum: number, append: boolean = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/users/${user.id}/${type}?page=${pageNum}&limit=10`);
      if (!res.ok) {
        throw new Error('Kullanıcı listesi yüklenemedi.');
      }
      const result = await res.json();
      if (result.success && result.data) {
        setUsersList(prev => append ? [...prev, ...result.data.users] : result.data.users);
        setPage(result.data.pagination.page);
        setTotalPages(result.data.pagination.totalPages);
      } else {
        throw new Error(result.error || 'Bir hata oluştu.');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Kullanıcılar yüklenirken bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleDropdown = (type: 'followers' | 'following') => {
    if (activeDropdown === type) {
      setActiveDropdown(null);
      setUsersList([]);
    } else {
      setActiveDropdown(type);
      setUsersList([]);
      setPage(1);
      setTotalPages(1);
      fetchUsers(type, 1, false);
    }
  };

  const handleLoadMore = () => {
    if (activeDropdown && page < totalPages && !loading) {
      fetchUsers(activeDropdown, page + 1, true);
    }
  };

  // Sync followerCount when user prop changes
  useEffect(() => {
    setFollowerCount(user._count?.followers || 0);
  }, [user._count?.followers]);

  const statBtn = 'press flex flex-col items-center justify-center rounded-[20px] border border-black/[0.06] bg-white px-3 py-4 text-center transition-colors hover:border-black/[0.12] dark:border-white/[0.07] dark:bg-white/[0.03] dark:hover:border-white/[0.14]';

  return (
    <div className="mb-10">
      {/* Kapak */}
      <div className="relative h-40 overflow-hidden rounded-[28px] bg-gradient-to-br from-neutral-200 to-neutral-300 dark:from-white/[0.08] dark:to-white/[0.02] sm:h-56">
        {user.banner && (
          <Image src={user.banner} alt="" fill priority sizes="(max-width: 1280px) 100vw, 1280px" className={`object-cover ${objectY(user.bannerPosition)}`} />
        )}
      </div>

      {/* Kimlik */}
      <div className="flex flex-col gap-5 px-2 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-end sm:text-left">
          <div className="relative -mt-14 shrink-0 sm:-mt-16">
            <div className="relative size-28 overflow-hidden rounded-full bg-neutral-200 ring-[5px] ring-white dark:bg-neutral-800 dark:ring-neutral-950 sm:size-32">
              {user.image ? (
                <Image src={user.image} alt={user.name || 'Kullanıcı'} fill sizes="128px" className="object-cover" />
              ) : (
                <span className="flex size-full items-center justify-center text-[44px] font-semibold text-neutral-500">{(user.name || '?').charAt(0).toUpperCase()}</span>
              )}
            </div>
            <span className="absolute -bottom-1 right-1 flex h-8 min-w-8 items-center justify-center rounded-full border-[3px] border-white bg-neutral-900 px-1.5 text-[13px] font-semibold tabular-nums text-white dark:border-neutral-950 dark:bg-white dark:text-neutral-900" title="Seviye">
              {userLevel}
            </span>
          </div>
          <div className="min-w-0 pb-1">
            <h1 className="flex flex-wrap items-center justify-center gap-1.5 text-3xl font-semibold tracking-[-0.035em] sm:justify-start sm:text-[34px]">
              {user.name || 'İsimsiz okur'}
              {user.verified && <BadgeCheck className="size-7 shrink-0 fill-blue-600 text-white dark:fill-blue-400 dark:text-neutral-950" />}
              {user.isAdmin && (
                <span className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-2.5 py-0.5 text-[12px] font-medium tracking-normal text-neutral-600 dark:bg-white/[0.08] dark:text-neutral-300">
                  <Crown className="size-3.5" /> Yönetici
                </span>
              )}
            </h1>
            <p className="mt-1 flex items-center justify-center gap-1.5 text-[14px] text-neutral-500 sm:justify-start">
              <Calendar className="size-4" />
              {new Date(user.createdAt).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}&apos;den beri üye · Seviye {userLevel}
            </p>
            {(user.userBadges?.length > 0 || user.clubMemberships?.length > 0) && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
                {user.userBadges?.map((userBadge: any) => <UserBadge key={userBadge.id} userBadge={userBadge} />)}
                {user.clubMemberships?.slice(0, 3).map((membership: any) => {
                  const personalRank = getPersonalRank(membership.points);
                  return (
                    <Link
                      key={membership.id}
                      href={`/topluluk/kuluplerim/yonet/${membership.club.id}`}
                      title={`${membership.club.name} · ${personalRank.name}`}
                      className="inline-flex h-7 items-center gap-1.5 rounded-full bg-black/[0.05] pl-1 pr-2.5 text-[12.5px] font-medium text-neutral-700 hover:bg-black/[0.08] dark:bg-white/[0.08] dark:text-neutral-300"
                    >
                      {membership.club.logo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={membership.club.logo} alt="" className="size-5 rounded-full object-cover" />
                      ) : (
                        <Shield className="ml-1 size-3.5" />
                      )}
                      {membership.club.name}
                      <span className="text-neutral-400">· {personalRank.name}</span>
                    </Link>
                  );
                })}
                {user.clubMemberships?.length > 3 && (
                  <button type="button" onClick={() => setShowAllClubsModal(true)} className="inline-flex h-7 items-center rounded-full bg-black/[0.05] px-2.5 text-[12.5px] font-medium text-neutral-600 hover:bg-black/[0.08] dark:bg-white/[0.08] dark:text-neutral-300">
                    +{user.clubMemberships.length - 3} kulüp
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 justify-center pb-1">
          {isOwnProfile ? (
            <Link
              href={`/kullanicilar/${user.id}/duzenle`}
              className="press inline-flex h-10 items-center gap-2 rounded-full bg-black/[0.05] px-5 text-[14px] font-medium hover:bg-black/[0.08] dark:bg-white/[0.08]"
              style={user.buttonColor ? { backgroundColor: 'var(--user-button-bg)', color: 'var(--user-button-text)' } : undefined}
            >
              <Edit className="size-4" /> Profili düzenle
            </Link>
          ) : (
            <FollowButton userId={user.id} initialFollowerCount={followerCount} buttonColor={user.buttonColor} onFollowerCountChange={(count) => setFollowerCount(count)} />
          )}
        </div>
      </div>

      {/* İstatistikler */}
      <div className="relative mt-8 grid grid-cols-3 gap-3 sm:max-w-lg">
        <div className={statBtn} style={user.themeColor ? { backgroundColor: 'var(--user-theme-bg)', borderColor: 'var(--user-theme-border)' } : undefined}>
          <span className="text-[24px] font-semibold tabular-nums tracking-[-0.02em]">{totalContributions}</span>
          <span className="text-[12.5px] text-neutral-500">Katkı</span>
        </div>
        <button onClick={() => handleToggleDropdown('followers')} className={statBtn} style={user.themeColor ? { backgroundColor: 'var(--user-theme-bg)', borderColor: 'var(--user-theme-border)' } : undefined}>
          <span className="text-[24px] font-semibold tabular-nums tracking-[-0.02em]">{followerCount}</span>
          <span className="text-[12.5px] text-neutral-500">Takipçi</span>
        </button>
        <button onClick={() => handleToggleDropdown('following')} className={statBtn} style={user.themeColor ? { backgroundColor: 'var(--user-theme-bg)', borderColor: 'var(--user-theme-border)' } : undefined}>
          <span className="text-[24px] font-semibold tabular-nums tracking-[-0.02em]">{followingCount}</span>
          <span className="text-[12.5px] text-neutral-500">Takip</span>
        </button>

          {/* Dynamic Dropdown List - Absolute */}
          <AnimatePresence mode="wait">
            {activeDropdown && (
              <motion.div
                key={activeDropdown}
                initial={{ opacity: 0, y: -8, scaleY: 0.95 }}
                animate={{ opacity: 1, y: 0, scaleY: 1 }}
                exit={{ opacity: 0, y: -8, scaleY: 0.95 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="absolute top-full left-0 right-0 mt-3 z-50 origin-top"
              >
                <Card 
                  className="rounded-[24px] border border-black/[0.08] bg-white/95 shadow-2xl backdrop-blur-xl dark:border-white/[0.1] dark:bg-neutral-950/95"
                  style={user.themeColor ? { 
                    backgroundColor: hexToRgba(user.themeColor, 0.15),
                    borderColor: 'var(--user-theme-border)' 
                  } : undefined}
                >
                  <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b dark:border-white/5 border-black/5">
                    <div>
                      <h3 className="text-[19px] font-semibold tracking-[-0.02em]">
                        {activeDropdown === 'followers' ? 'Takipçiler' : 'Takip Edilenler'}
                      </h3>
                      <p className="text-xs dark:text-neutral-400 text-neutral-500 mt-0.5">
                        {activeDropdown === 'followers' 
                          ? `${followerCount} kullanıcı bu profili takip ediyor` 
                          : `${followingCount} kullanıcı bu profil tarafından takip ediliyor`}
                      </p>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => {
                        setActiveDropdown(null);
                        setUsersList([]);
                      }} 
                      className="rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                    >
                      <X className="w-5 h-5" />
                    </Button>
                  </div>
                  
                  <ScrollArea 
                    className="h-[380px] p-4"
                    onScrollCapture={(e: React.UIEvent<HTMLDivElement>) => {
                      const target = e.target as HTMLDivElement;
                      const nearBottom = target.scrollHeight - target.scrollTop - target.clientHeight < 80;
                      if (nearBottom && !loading && page < totalPages && activeDropdown) {
                        fetchUsers(activeDropdown, page + 1, true);
                      }
                    }}
                  >
                    {loading && usersList.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-12 space-y-3">
                        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                        <span className="text-sm dark:text-neutral-400 text-neutral-500 font-medium">Yükleniyor...</span>
                      </div>
                    ) : error ? (
                      <div className="text-center py-10 dark:text-red-400 text-red-600 text-sm font-medium">
                        {error}
                      </div>
                    ) : usersList.length === 0 ? (
                      <div className="text-center py-12 dark:text-neutral-500 text-neutral-400 text-sm italic">
                        {activeDropdown === 'followers' ? 'Henüz takipçi yok.' : 'Henüz takip edilen kimse yok.'}
                      </div>
                    ) : (
                      <div className="space-y-1">
                        {usersList.map((item) => (
                          <Link 
                            key={item.id} 
                            href={`/kullanicilar/${item.id}`}
                            className="flex items-center justify-between p-3 rounded-2xl dark:hover:bg-white/5 hover:bg-black/5 transition-all duration-200 group"
                          >
                            <div className="flex items-center space-x-3 truncate">
                              <div className="relative w-11 h-11 rounded-full overflow-hidden flex-shrink-0 bg-black/[0.04] dark:bg-white/[0.06]">
                                {item.image ? (
                                  <Image
                                    src={item.image}
                                    alt={item.name || 'Kullanıcı'}
                                    fill
                                    sizes="44px"
                                    className="object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center bg-neutral-300 text-white dark:bg-neutral-700">
                                    <User className="w-5 h-5" />
                                  </div>
                                )}
                              </div>
                              <div className="truncate text-left">
                                <div className="flex items-center space-x-1.5">
                                  <span className="font-semibold text-sm dark:text-white text-neutral-900 truncate">
                                    {item.name || 'İsimsiz Kullanıcı'}
                                  </span>
                                  {item.verified && (
                                    <BadgeCheck size={16} className="text-white fill-blue-500 flex-shrink-0" />
                                  )}
                                </div>
                                {item.bio ? (
                                  <p className="text-xs dark:text-neutral-400 text-neutral-500 truncate max-w-[200px] sm:max-w-xs md:max-w-md mt-0.5">
                                    {item.bio}
                                  </p>
                                ) : (
                                  <p className="text-xs dark:text-neutral-500 text-neutral-400 italic truncate mt-0.5">
                                    Biyografi yok
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center space-x-2 flex-shrink-0">
                              <span className="text-xs text-neutral-400 opacity-0 group-hover:opacity-100 transition-opacity font-medium">Profili Gör</span>
                              <ChevronRight className="w-4 h-4 text-neutral-400 group-hover:translate-x-1 group-hover:text-blue-500 transition-all" />
                            </div>
                          </Link>
                        ))}
                        
                        {/* Infinite scroll loading indicator */}
                        {loading && usersList.length > 0 && (
                          <div className="flex items-center justify-center py-4">
                            <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
                          </div>
                        )}
                      </div>
                    )}
                  </ScrollArea>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
      </div>

      {/* Hakkında ve değerlendirmeler */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <section className="rounded-[24px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-white/[0.03] lg:col-span-5" style={user.themeColor ? { backgroundColor: 'var(--user-theme-bg)', borderColor: 'var(--user-theme-border)' } : undefined}>
          <h2 className="mb-3 text-[17px] font-semibold tracking-[-0.015em]">Hakkında</h2>
          {user.bio ? (
            <div className="text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-300">
              <ReactMarkdown
                components={{
                  p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
                  strong: ({ children }) => <strong className="font-semibold text-neutral-900 dark:text-white">{children}</strong>,
                  em: ({ children }) => <em className="italic">{children}</em>,
                  a: ({ children, href }) => <a href={href} className="font-medium text-blue-600 underline underline-offset-4 dark:text-blue-400">{children}</a>,
                  ul: ({ children }) => <ul className="mb-3 list-disc space-y-1 pl-5">{children}</ul>,
                  ol: ({ children }) => <ol className="mb-3 list-decimal space-y-1 pl-5">{children}</ol>,
                  li: ({ children }) => <li>{children}</li>,
                }}
              >
                {user.bio}
              </ReactMarkdown>
            </div>
          ) : (
            <p className="text-[14.5px] text-neutral-500">Henüz bir şey yazmamış.</p>
          )}
        </section>
        <div className="lg:col-span-7">
          <UserReviewsSection userId={user.id} themeColor={user.themeColor} buttonColor={user.buttonColor} />
        </div>
      </div>

        {/* All Clubs Modal */}
        {showAllClubsModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onClick={() => setShowAllClubsModal(false)}
          >
            <div
              className="w-full max-w-lg rounded-3xl border border-black/10 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-neutral-900 space-y-4 max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-black/5 pb-4 dark:border-white/5">
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-amber-500" />
                  <h3 className="text-base font-black text-neutral-900 dark:text-white">
                    Tüm Kulüp Rozetleri ({user.clubMemberships?.length || 0})
                  </h3>
                </div>
                <button
                  onClick={() => setShowAllClubsModal(false)}
                  className="rounded-xl p-1 text-neutral-400 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="divide-y divide-black/5 dark:divide-white/5">
                {user.clubMemberships?.map((membership: any) => {
                  const clubLevel = getClubLevel(membership.club.points);
                  const personalRank = getPersonalRank(membership.points);
                  const roleLabel =
                    membership.role === "PRESIDENT"
                      ? "Başkan"
                      : membership.role === "VICE_PRESIDENT"
                      ? "Başkan Yrd."
                      : membership.role === "MODERATOR"
                      ? "Moderatör"
                      : "Üye";

                  return (
                    <Link
                      key={membership.id}
                      href={`/topluluk/kuluplerim/yonet/${membership.club.id}`}
                      className="flex items-center justify-between gap-3 py-3.5 px-2 rounded-2xl hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {membership.club.logo ? (
                          <img
                            src={membership.club.logo}
                            alt=""
                            className="w-10 h-10 rounded-2xl object-cover shrink-0 border border-black/5 dark:border-white/5"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-600 font-bold flex items-center justify-center shrink-0">
                            {membership.club.name[0]}
                          </div>
                        )}
                        <div className="min-w-0 truncate">
                          <h4 className="text-xs font-black text-neutral-900 dark:text-white truncate">
                            {membership.club.name}
                          </h4>
                          <div className="flex items-center gap-2 text-[11px] text-neutral-400 mt-0.5">
                            <span>{clubLevel.clubLevelName}</span>
                            <span>•</span>
                            <span>{roleLabel}</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`inline-block rounded-xl border px-2.5 py-1 text-[10px] font-black ${personalRank.borderColor} bg-gradient-to-r ${personalRank.bgGradient} ${personalRank.textColor}`}
                        >
                          {personalRank.name}
                        </span>
                        <div className="text-[10px] font-bold text-neutral-500 mt-0.5">
                          {membership.points} Katkı Puanı
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        )}

    </div>
  );
}
