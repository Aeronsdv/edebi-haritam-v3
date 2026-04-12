'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { UserPlus, UserCheck, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface FollowButtonProps {
    userId: string;
    initialFollowerCount: number;
    onFollowerCountChange?: (count: number) => void;
}

export function FollowButton({ userId, initialFollowerCount, onFollowerCountChange }: FollowButtonProps) {
    const { data: session } = useSession();
    const [isFollowing, setIsFollowing] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isToggling, setIsToggling] = useState(false);
    const [isHovered, setIsHovered] = useState(false);
    const [followerCount, setFollowerCount] = useState(initialFollowerCount);

    // Takip durumunu kontrol et
    useEffect(() => {
        if (!session?.user?.id || session.user.id === userId) {
            setIsLoading(false);
            return;
        }

        const checkFollowStatus = async () => {
            try {
                const res = await fetch(`/api/users/${userId}/follow`);
                const data = await res.json();
                setIsFollowing(data.isFollowing);
            } catch (error) {
                console.error('Takip durumu kontrol hatası:', error);
            } finally {
                setIsLoading(false);
            }
        };

        checkFollowStatus();
    }, [session?.user?.id, userId]);

    // Giriş yapmamış veya kendi profili
    if (!session?.user?.id || session.user.id === userId) {
        return null;
    }

    const handleToggleFollow = async () => {
        if (isToggling) return;
        setIsToggling(true);

        const wasFollowing = isFollowing;
        // Optimistic update
        setIsFollowing(!wasFollowing);
        setFollowerCount((prev) => (wasFollowing ? prev - 1 : prev + 1));

        try {
            const res = await fetch(`/api/users/${userId}/follow`, {
                method: wasFollowing ? 'DELETE' : 'POST',
            });

            const data = await res.json();

            if (!res.ok) {
                // Rollback
                setIsFollowing(wasFollowing);
                setFollowerCount((prev) => (wasFollowing ? prev + 1 : prev - 1));
                return;
            }

            if (data.followerCount !== undefined) {
                setFollowerCount(data.followerCount);
                onFollowerCountChange?.(data.followerCount);
            }
        } catch (error) {
            // Rollback
            setIsFollowing(wasFollowing);
            setFollowerCount((prev) => (wasFollowing ? prev + 1 : prev - 1));
            console.error('Takip toggle hatası:', error);
        } finally {
            setIsToggling(false);
        }
    };

    return (
        <button
            onClick={handleToggleFollow}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            disabled={isToggling || isLoading}
            className={`
        inline-flex items-center justify-center min-w-[140px] gap-2 px-5 py-2.5 rounded-xl text-sm font-medium
        transition-all duration-300 ease-out backdrop-blur-sm hover:scale-105 active:scale-95 active:rounded-3xl
        ${isFollowing
                    ? isHovered && !isLoading
                        ? 'dark:bg-red-500/20 bg-red-100 dark:text-red-400 text-red-700 dark:hover:bg-red-500/30 hover:bg-red-200'
                        : 'dark:bg-white/5 bg-black/5 dark:text-white dark:hover:bg-white/10 hover:bg-black/10'
                    : 'bg-blue-600 text-white hover:bg-blue-700 hover:scale-105 hover:shadow-lg hover:shadow-blue-500/20'
                }
        disabled:opacity-50 disabled:cursor-not-allowed
      `}
        >
            <AnimatePresence mode="wait" initial={false}>
                {isLoading || isToggling ? (
                    <motion.div
                        key="loading"
                        initial={{ opacity: 0, filter: 'blur(5px)', y: 5 }}
                        animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
                        exit={{ opacity: 0, filter: 'blur(5px)', y: -5 }}
                        transition={{ duration: 0.15 }}
                        className="flex items-center gap-2"
                    >
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{isLoading ? 'Yükleniyor...' : isFollowing ? 'Takibi Bırak' : 'Takip Et'}</span>
                    </motion.div>
                ) : isFollowing ? (
                    isHovered ? (
                        <motion.div
                            key="unfollow"
                            initial={{ opacity: 0, filter: 'blur(5px)', y: 5 }}
                            animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
                            exit={{ opacity: 0, filter: 'blur(5px)', y: -5 }}
                            transition={{ duration: 0.15 }}
                            className="flex items-center gap-2"
                        >
                            <span>Takibi Bırak</span>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="following"
                            initial={{ opacity: 0, filter: 'blur(5px)', y: 5 }}
                            animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
                            exit={{ opacity: 0, filter: 'blur(5px)', y: -5 }}
                            transition={{ duration: 0.15 }}
                            className="flex items-center gap-2"
                        >
                            <span>Takip Ediliyor</span>
                        </motion.div>
                    )
                ) : (
                    <motion.div
                        key="follow"
                        initial={{ opacity: 0, filter: 'blur(5px)', y: 5 }}
                        animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
                        exit={{ opacity: 0, filter: 'blur(5px)', y: -5 }}
                        transition={{ duration: 0.15 }}
                        className="flex items-center gap-2"
                    >
                        <span>Takip Et</span>
                    </motion.div>
                )}
            </AnimatePresence>
        </button>
    );
}
