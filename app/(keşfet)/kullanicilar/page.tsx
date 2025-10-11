import { Suspense } from 'react';
import { prisma } from '@/lib/prisma';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Link from 'next/link';
import Image from 'next/image';
import { Users, MapPin, BookOpen, Calendar, Search, Crown, BadgeCheck } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

async function getUsers(searchQuery?: string) {
  const users = await prisma.user.findMany({
    where: searchQuery ? {
      OR: [
        { name: { contains: searchQuery } },
        { bio: { contains: searchQuery } }
      ]
    } : {},
    include: {
      _count: {
        select: {
          routes: true,
          collections: true,
          artistEdits: true,
          bookEdits: true
        }
      },
      userStats: true
    },
    orderBy: {
      createdAt: 'desc'
    }
  });

  return users;
}

function UserCard({ user }: { user: any }) {
  const userStats = user.userStats[0];
  const totalContributions = user._count.routes + user._count.collections + user._count.artistEdits + user._count.bookEdits;
  const userLevel = userStats?.score ? Math.floor(userStats.score / 100) + 1 : 1;

  return (
    <Card className="dark:bg-white/5 bg-black/5 backdrop-blur-sm border-2 dark:border-white/5 border-black/5 transition-all hover:scale-105">
      <CardHeader className="pb-4">
        <div className="flex items-center space-x-4">
          <div className="relative w-14 h-14 rounded-full flex-shrink-0">
            {user.image ? (
              <Image
                src={user.image}
                alt={user.name || 'Kullanıcı'}
                fill
                className="object-cover rounded-full"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center dark:text-white/60 text-neutral-400 rounded-full dark:bg-white/10 bg-black/10">
                <Users className="w-8 h-8" />
              </div>
            )}
            {user.isAdmin && (
              <div className="absolute -bottom-0 -right-0 p-1 bg-red-500 rounded-full shadow-lg">
                <Crown size={14} className="text-white" />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <div>                
                <div className="flex items-center gap-1">
                  <CardTitle className="text-xl font-semibold dark:text-white text-neutral-900 truncate">
                    {user.name || 'İsimsiz Kullanıcı'}
                  </CardTitle>
                  {user.emailVerified && (
                    <BadgeCheck size={24} className="text-white fill-blue-500 flex-shrink-0" />
                  )}
                </div>
                <div className="text-sm dark:text-neutral-300 text-neutral-600 mt-1 flex items-center gap-2">
                  <span>
                    {new Date(user.createdAt).toLocaleDateString('tr-TR', { 
                      year: 'numeric', 
                      month: 'short', 
                      day: 'numeric' 
                    })}
                  </span>
                </div>
              </div>
              
            </div>
          </div>
        </div>          
        <div className="text-sm dark:text-neutral-300 text-neutral-600 mt-4 leading-relaxed">
          {user.bio && typeof user.bio === 'string' && user.bio.trim() ? (
            <div className="markdown-content">
              <ReactMarkdown
                components={{
                  p: ({ children }) => <p className="mb-2">{children}</p>,
                  strong: ({ children }) => <strong className="font-semibold dark:text-white text-neutral-900">{children}</strong>,
                  em: ({ children }) => <em className="italic">{children}</em>,
                  a: ({ children, href }) => <a href={href} className="text-blue-400 hover:text-blue-300 underline">{children}</a>,
                  ul: ({ children }) => <ul className="list-disc list-inside mb-2">{children}</ul>,
                  ol: ({ children }) => <ol className="list-decimal list-inside mb-2">{children}</ol>,
                  li: ({ children }) => <li className="mb-1">{children}</li>,
                }}
              >
                {user.bio.length > 100 ? `${user.bio.substring(0, 100)}...` : user.bio}
              </ReactMarkdown>
            </div>
          ) : (
            'Bu kullanıcı hakkında bilgi yok.'
          )}
        </div>
      </CardHeader>
      
      <CardContent className="pt-0">
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="flex items-center space-x-2 text-sm dark:text-neutral-300 text-neutral-600">
            <span className="font-medium dark:text-white text-neutral-900">{user._count.routes}</span>
            <span>rota</span>
          </div>
          <div className="flex items-center space-x-2 text-sm dark:text-neutral-300 text-neutral-600">
            <span className="font-medium dark:text-white text-neutral-900">{user._count.collections}</span>
            <span>koleksiyon</span>
          </div>
          <div className="flex items-center space-x-2 text-sm dark:text-neutral-300 text-neutral-600">
            <span className="font-medium dark:text-white text-neutral-900">{totalContributions}</span>
            <span>katkı</span>
          </div>
          <div className="flex items-center space-x-2 text-sm dark:text-neutral-300 text-neutral-600">                  
            <span className="font-medium dark:text-white text-neutral-900">{userLevel}</span>
            <span>Seviye</span>
          </div>
        </div>
        
        <Link href={`/kullanicilar/${user.id}`}>
          <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white border-0 rounded-xl font-medium transition-all duration-200">
            Profili Görüntüle
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}

function UserSearch({ searchQuery }: { searchQuery?: string }) {
  return (
    <form method="GET" className="mb-8">
      <div className='dark:bg-white/5 bg-black/5 p-3 border-2 dark:border-white/5 border-black/5 rounded-3xl'>
        <input
          type="text"
          name="q"
          placeholder="Kullanıcı ara..."
          defaultValue={searchQuery}
          className="w-full p-3 bg-transparent rounded-xl dark:text-white text-neutral-900 placeholder:text-neutral-400 border-none outline-none"
        />
      </div>
    </form>
  );
}

async function UserList({ searchQuery }: { searchQuery?: string }) {
  const users = await getUsers(searchQuery);
  if (users.length === 0) {
    return (
      <div className="text-center py-10">
        <Users className="w-12 h-12 mx-auto mb-4 text-blue-500" />
        <h3 className="text-xl font-semibold dark:text-white text-neutral-900 mb-2">
          {searchQuery ? 'Arama kriterlerinize uygun kullanıcı bulunamadı' : 'Henüz kullanıcı oluşturulmamış'}
        </h3>
        <p className="dark:text-neutral-400 text-neutral-500">
          {searchQuery
            ? 'Farklı arama terimleri deneyebilirsiniz.'
            : 'İlk kullanıcı olmak için üye olun.'
          }
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {users.map((user) => (
        <UserCard key={user.id} user={user} />
      ))}
    </div>
  );
}

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const searchQuery = q;
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold dark:text-white text-neutral-900">
          Kullanıcılar
        </h1>
      </div>

      <UserSearch searchQuery={searchQuery} />
      <Suspense fallback={
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse dark:bg-white/5 bg-black/5 border dark:border-white/10 border-black/10">
              <CardHeader className="pb-4">
                <div className="flex items-start space-x-4">
                  <div className="w-16 h-16 dark:bg-white/10 bg-black/10 rounded-full flex-shrink-0"></div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="h-5 dark:bg-white/10 bg-black/10 rounded w-32 mb-2"></div>
                        <div className="h-4 dark:bg-white/10 bg-black/10 rounded w-24"></div>
                      </div>
                      <div className="space-y-2">
                        <div className="h-6 dark:bg-white/10 bg-black/10 rounded w-16"></div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-4">
                  <div className="h-4 dark:bg-white/10 bg-black/10 rounded w-full mb-2"></div>
                  <div className="h-4 dark:bg-white/10 bg-black/10 rounded w-3/4"></div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-2 gap-3 mb-6">
                  {[...Array(4)].map((_, j) => (
                    <div key={j} className="h-12 dark:bg-white/5 bg-black/5 border dark:border-white/10 border-black/10 rounded-lg"></div>
                  ))}
                </div>
                <div className="h-10 dark:bg-white/10 bg-black/10 rounded-full"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      }>
        <UserList searchQuery={searchQuery} />
      </Suspense>
    </div>
  );
}
