'use client';

import { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import posthog from 'posthog-js';
import { PostHogProvider as CSPostHogProvider } from 'posthog-js/react';

export default function PostHogProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();

  useEffect(() => {
    const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    const posthogHost = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com';

    if (typeof window !== 'undefined') {
      if (!posthogKey) {
        console.warn('[PostHog] NEXT_PUBLIC_POSTHOG_KEY is not defined. Make sure to restart `npm run dev` after updating .env.local!');
        return;
      }

      if (!posthog.__loaded) {
        console.log('[PostHog] Initializing PostHog with host:', posthogHost);
        posthog.init(posthogKey, {
          api_host: posthogHost,
          person_profiles: 'identified_only',
          capture_pageview: false, // SPA pageviews handled manually in PostHogPageView
          capture_pageleave: true,
          disable_session_recording: false,
          enable_recording_console_log: true, // Replay izlerken browser konsol loglarını da kaydeder
          session_recording: {
            maskAllInputs: false, // Form girdi gizleme ayarı
            maskInputOptions: {
              password: true, // Şifre alanlarını otomatik maskele
            },
          },
          loaded: (ph) => {
            console.log('[PostHog] Successfully initialized!');
            if (process.env.NODE_ENV === 'development') {
              ph.debug();
            }
          },
        });
      }
    }
  }, []);

  // Sync NextAuth session user with PostHog identity & session recording
  useEffect(() => {
    if (status === 'loading') return;

    if (session?.user) {
      const user = session.user as { id?: string; email?: string | null; name?: string | null };
      if (user.id || user.email) {
        posthog.identify(user.id || user.email!, {
          email: user.email ?? undefined,
          name: user.name ?? undefined,
        });
      }
    } else if (status === 'unauthenticated') {
      posthog.reset();
    }
  }, [session, status]);

  return <CSPostHogProvider client={posthog}>{children}</CSPostHogProvider>;
}
