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
                  <div className="absolute -top-1 -right-0 w-8 h-8 md:w-10 md:h-10 z-40 drop-shadow-lg">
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

            {/* Club Badges */}
            {user.clubMemberships && user.clubMemberships.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2 mb-4 w-full">
                {user.clubMemberships.slice(0, 3).map((membership: any) => {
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
                    <Tooltip key={membership.id}>
                      <TooltipTrigger asChild>
                        <Link
                          href={`/topluluk/kuluplerim/yonet/${membership.club.id}`}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold dark:bg-white/5 bg-black/5 transition-all duration-200 hover:scale-105 ${personalRank.borderColor} bg-gradient-to-r ${personalRank.bgGradient} ${personalRank.textColor}`}
                        >
                          {membership.club.logo ? (
                            <img src={membership.club.logo} alt="" className="w-3.5 h-3.5 rounded-full object-cover" />
                          ) : (
                            <Shield className="w-3 h-3" />
                          )}
                          <span className="font-semibold text-neutral-800 dark:text-neutral-200">{membership.club.name}</span>
                          <span className="opacity-40">•</span>
                          <span>{personalRank.name}</span>
                        </Link>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs text-center space-y-1">
                        <div className="font-bold">{membership.club.name}</div>
                        <div className="text-xs text-neutral-400">
                          Kulüp Seviyesi: <span className="text-white font-bold">{clubLevel.clubLevelName}</span> ({membership.club.points} Puan)
                        </div>
                        <div className="text-xs text-neutral-400">
                          Kişisel Rütbe: <span className="text-amber-400 font-bold">{personalRank.name}</span> ({membership.points} Katkı Puanı)
                        </div>
                        <div className="text-[11px] text-neutral-400">Rol: {roleLabel}</div>
                      </TooltipContent>
                    </Tooltip>
                  );
                })}

                {user.clubMemberships.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setShowAllClubsModal(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-black/5 hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10 text-neutral-600 dark:text-neutral-400 transition-colors"
                  >
                    <span>+{user.clubMemberships.length - 3} Kulüp</span>
                  </button>
                )}
              </div>
            )}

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
                  <FollowButton 
                    userId={user.id} 
                    initialFollowerCount={followerCount} 
                    buttonColor={user.buttonColor} 
                    onFollowerCountChange={(count) => setFollowerCount(count)}
                  />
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
        <div className="relative grid grid-cols-3 gap-4">
          <div 
            className="dark:bg-white/5 bg-black/5 rounded-3xl p-4 md:p-6 text-center border-2 dark:border-white/5 border-black/5 backdrop-blur-sm transition-all duration-300"
            style={user.themeColor ? { backgroundColor: 'var(--user-theme-bg)', borderColor: 'var(--user-theme-border)' } : undefined}
          >
            <div className="text-2xl md:text-3xl font-bold dark:text-white text-neutral-900 mb-1">{totalContributions}</div>
            <div className="text-xs font-semibold uppercase tracking-wider dark:text-neutral-400 text-neutral-500">Katkı</div>
          </div>
          
          <button 
            onClick={() => handleToggleDropdown('followers')}
            className="group/btn relative dark:bg-white/5 bg-black/5 rounded-3xl p-4 md:p-6 text-center border-2 dark:border-white/5 border-black/5 backdrop-blur-sm transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer flex flex-col items-center justify-center hover:border-neutral-300 dark:hover:border-neutral-700"
            style={user.themeColor ? { backgroundColor: 'var(--user-theme-bg)', borderColor: 'var(--user-theme-border)' } : undefined}
          >
            <div className="text-2xl md:text-3xl font-bold dark:text-white text-neutral-900 mb-1">{followerCount}</div>
            <div className="text-xs font-semibold uppercase tracking-wider dark:text-neutral-400 text-neutral-500">Takipçi</div>
          </button>
          
          <button 
            onClick={() => handleToggleDropdown('following')}
            className="group/btn relative dark:bg-white/5 bg-black/5 rounded-3xl p-4 md:p-6 text-center border-2 dark:border-white/5 border-black/5 backdrop-blur-sm transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer flex flex-col items-center justify-center hover:border-neutral-300 dark:hover:border-neutral-700"
            style={user.themeColor ? { backgroundColor: 'var(--user-theme-bg)', borderColor: 'var(--user-theme-border)' } : undefined}
          >
            <div className="text-2xl md:text-3xl font-bold dark:text-white text-neutral-900 mb-1">{followingCount}</div>
            <div className="text-xs font-semibold uppercase tracking-wider dark:text-neutral-400 text-neutral-500">Takip</div>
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
                  className="dark:bg-neutral-950/95 bg-white/95 rounded-3xl border-2 dark:border-white/10 border-black/10 shadow-2xl backdrop-blur-xl"
                  style={user.themeColor ? { 
                    backgroundColor: hexToRgba(user.themeColor, 0.15),
                    borderColor: 'var(--user-theme-border)' 
                  } : undefined}
                >
                  <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b dark:border-white/5 border-black/5">
                    <div>
                      <h3 className="text-lg font-bold dark:text-white text-neutral-900">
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
                              <div className="relative w-11 h-11 rounded-full overflow-hidden flex-shrink-0 dark:bg-white/5 bg-black/5 border dark:border-white/5 border-black/5 shadow-sm">
                                {item.image ? (
                                  <Image
                                    src={item.image}
                                    alt={item.name || 'Kullanıcı'}
                                    fill
                                    sizes="44px"
                                    className="object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-white/90 bg-gradient-to-br from-blue-500/80 to-purple-500/80">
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

        <UserReviewsSection userId={user.id} themeColor={user.themeColor} buttonColor={user.buttonColor} />
      </div>
    </div>
  );
}
