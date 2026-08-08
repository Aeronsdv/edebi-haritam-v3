"use client";

import { useEffect, useRef } from "react";
import { SessionProvider, useSession } from "next-auth/react";
import posthog from "posthog-js";

function PostHogIdentity() {
  const { data: session, status } = useSession();
  const identifiedUserId = useRef<string | null>(null);

  useEffect(() => {
    if (status === "loading") return;

    const user = session?.user;
    const userId = user?.id;

    if (userId) {
      if (identifiedUserId.current === userId) return;

      if (identifiedUserId.current) {
        posthog.reset();
      }

      posthog.identify(userId, {
        email: user.email,
        name: user.name,
        role: user.isAdmin ? "admin" : "member",
      });
      identifiedUserId.current = userId;
      return;
    }

    if (identifiedUserId.current) {
      posthog.reset();
      identifiedUserId.current = null;
    }
  }, [session, status]);

  return null;
}

export default function SessionProviderWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SessionProvider>
      <PostHogIdentity />
      {children}
    </SessionProvider>
  );
}
