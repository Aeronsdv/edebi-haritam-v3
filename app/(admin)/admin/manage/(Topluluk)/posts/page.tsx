import { prisma } from "@/lib/prisma";
import PostsListClient from "./PostsListClient";

export type AdminPostUser = {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  isAdmin: boolean;
  verified: boolean;
  isBanned?: boolean;
};

export type AdminPostLike = {
  id: string;
  userId: string;
  createdAt: string;
  user: AdminPostUser;
};

export type AdminPostComment = {
  id: string;
  content: string;
  image: string | null;
  images?: string[];
  createdAt: string;
  author: AdminPostUser;
  _count?: {
    likes: number;
    replies: number;
  };
};

export type AdminPostRepost = {
  id: string;
  createdAt: string;
  author: AdminPostUser;
};

export type AdminPostBookmark = {
  id: string;
  userId: string;
  createdAt: string;
  user: AdminPostUser;
};

export type AdminPostInteraction = {
  id: string;
  type: string;
  createdAt: string;
  user: AdminPostUser;
};

export type AdminPostItem = {
  id: string;
  content: string;
  category: string;
  authorId: string;
  attachedWorkId: string | null;
  attachedEntryId: string | null;
  clubId: string | null;
  image: string | null;
  images?: string[];
  repostOfId: string | null;
  views: number;
  createdAt: string;
  updatedAt: string;
  author: AdminPostUser;
  attachedWork: {
    id: string;
    title: string;
    category: string;
    description: string | null;
    reviewedSubject: string | null;
  } | null;
  attachedEntry: {
    id: string;
    title: string;
    content: string;
    season: number | null;
    episode: number | null;
    pageNumber: number | null;
  } | null;
  club: {
    id: string;
    name: string;
    slug: string;
    logo: string | null;
  } | null;
  tags: {
    postId: string;
    tagId: string;
    tag: {
      id: string;
      name: string;
      useCount: number;
    };
  }[];
  poll: {
    id: string;
    postId: string;
    question: string;
    expiresAt: string | null;
    options: {
      id: string;
      pollId: string;
      text: string;
      votes?: {
        id: string;
        userId: string;
        user: AdminPostUser;
      }[];
      _count: {
        votes: number;
      };
    }[];
  } | null;
  likes: AdminPostLike[];
  comments: AdminPostComment[];
  reposts: AdminPostRepost[];
  bookmarks: AdminPostBookmark[];
  communityInteractions: AdminPostInteraction[];
  repostOf: {
    id: string;
    content: string;
    author: {
      id: string;
      name: string | null;
      email: string | null;
      image: string | null;
    };
  } | null;
  _count: {
    likes: number;
    comments: number;
    bookmarks: number;
    reposts: number;
  };
};

export default async function AdminPostsPage() {
  const posts = await (prisma as any).communityPost.findMany({
    include: {
      author: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          isAdmin: true,
          verified: true,
          isBanned: true,
        },
      },
      attachedWork: {
        select: {
          id: true,
          title: true,
          category: true,
          description: true,
          reviewedSubject: true,
        },
      },
      attachedEntry: {
        select: {
          id: true,
          title: true,
          content: true,
          season: true,
          episode: true,
          pageNumber: true,
        },
      },
      club: {
        select: {
          id: true,
          name: true,
          slug: true,
          logo: true,
        },
      },
      tags: {
        include: {
          tag: true,
        },
      },
      poll: {
        include: {
          options: {
            include: {
              votes: {
                include: {
                  user: {
                    select: {
                      id: true,
                      name: true,
                      email: true,
                      image: true,
                      isAdmin: true,
                      verified: true,
                    },
                  },
                },
              },
              _count: {
                select: { votes: true },
              },
            },
          },
        },
      },
      likes: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
              isAdmin: true,
              verified: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      comments: {
        include: {
          author: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
              isAdmin: true,
              verified: true,
            },
          },
          _count: {
            select: {
              likes: true,
              replies: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      reposts: {
        include: {
          author: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
              isAdmin: true,
              verified: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      bookmarks: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
              isAdmin: true,
              verified: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      communityInteractions: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
              isAdmin: true,
              verified: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      repostOf: {
        include: {
          author: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
            },
          },
        },
      },
      _count: {
        select: {
          likes: true,
          comments: true,
          bookmarks: true,
          reposts: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const parseImages = (raw: string | null): string[] => {
    if (!raw) return [];
    if (raw.startsWith('[') && raw.endsWith(']')) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.filter(Boolean);
      } catch {
        return [raw];
      }
    }
    return [raw];
  };

  const serializedPosts: AdminPostItem[] = posts.map((post: any) => ({
    id: post.id,
    content: post.content,
    category: post.category,
    authorId: post.authorId,
    attachedWorkId: post.attachedWorkId,
    attachedEntryId: post.attachedEntryId,
    clubId: post.clubId,
    image: post.image,
    images: parseImages(post.image),
    repostOfId: post.repostOfId,
    views: post.views || 0,
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
    author: post.author,
    attachedWork: post.attachedWork,
    attachedEntry: post.attachedEntry,
    club: post.club,
    tags: post.tags || [],
    poll: post.poll
      ? {
          id: post.poll.id,
          postId: post.poll.postId,
          question: post.poll.question,
          expiresAt: post.poll.expiresAt ? post.poll.expiresAt.toISOString() : null,
          options: (post.poll.options || []).map((o: any) => ({
            id: o.id,
            pollId: o.pollId,
            text: o.text,
            _count: o._count,
            votes: (o.votes || []).map((v: any) => ({
              id: v.id,
              userId: v.userId,
              user: v.user,
            })),
          })),
        }
      : null,
    likes: (post.likes || []).map((l: any) => ({
      id: l.id,
      userId: l.userId,
      createdAt: l.createdAt.toISOString(),
      user: l.user,
    })),
    comments: (post.comments || []).map((c: any) => ({
      id: c.id,
      content: c.content,
      image: c.image,
      images: parseImages(c.image),
      createdAt: c.createdAt.toISOString(),
      author: c.author,
      _count: c._count,
    })),
    reposts: (post.reposts || []).map((r: any) => ({
      id: r.id,
      createdAt: r.createdAt.toISOString(),
      author: r.author,
    })),
    bookmarks: (post.bookmarks || []).map((b: any) => ({
      id: b.id,
      userId: b.userId,
      createdAt: b.createdAt.toISOString(),
      user: b.user,
    })),
    communityInteractions: (post.communityInteractions || []).map((i: any) => ({
      id: i.id,
      type: i.type,
      createdAt: i.createdAt.toISOString(),
      user: i.user,
    })),
    repostOf: post.repostOf,
    _count: post._count,
  }));

  return <PostsListClient initialPosts={serializedPosts} />;
}
