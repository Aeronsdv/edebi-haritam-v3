import { Suspense } from 'react';
import { prisma } from '@/lib/prisma';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Link from 'next/link';
import Image from 'next/image';
import { Users, MapPin, BookOpen, Calendar, Search } from 'lucide-react';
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
    <Card className="bg-white/5 backdrop-blur-sm border-2 border-white/5 transition-all hover:scale-105">
      <CardHeader className="pb-4">
        <div className="flex items-center space-x-4">
          <div className="relative w-14 h-14 rounded-full overflow-hidden flex-shrink-0">
            {user.image ? (
              <Image
                src={user.image}
                alt={user.name || 'Kullanıcı'}
                fill
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white/60">
                <Users className="w-8 h-8" />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <div>                <CardTitle className="text-xl font-semibold text-white truncate">
                  {user.name || 'İsimsiz Kullanıcı'}
                </CardTitle>
                <div className="text-sm text-neutral-300 mt-1 flex items-center gap-2">
                  <span>
                    {new Date(user.createdAt).toLocaleDateString('tr-TR', { 
                      year: 'numeric', 
                      month: 'short', 
                      day: 'numeric' 
                    })}
                  </span>
                  {user.isAdmin && (
                    <Badge className="text-xs text-red-400 font-medium">
                      Admin
                    </Badge>
                  )}
                </div>
              </div>
              
            </div>
          </div>
        </div>          
        <div className="text-sm text-neutral-300 mt-4 leading-relaxed">
          {user.bio && typeof user.bio === 'string' && user.bio.trim() ? (
            <div className="markdown-content">
              <ReactMarkdown
                components={{
                  p: ({ children }) => <p className="mb-2">{children}</p>,
                  strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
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
          <div className="flex items-center space-x-2 text-sm text-neutral-300">
            <span className="font-medium text-white">{user._count.routes}</span>
            <span>rota</span>
          </div>
          <div className="flex items-center space-x-2 text-sm text-neutral-300">
            <span className="font-medium text-white">{user._count.collections}</span>
            <span>koleksiyon</span>
          </div>
          <div className="flex items-center space-x-2 text-sm text-neutral-300">
            <span className="font-medium text-white">{totalContributions}</span>
            <span>katkı</span>
          </div>
          <div className="flex items-center space-x-2 text-sm text-neutral-300">                  
            <span className="font-medium text-white">{userLevel}</span>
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
      <div className='bg-white/5 p-3 rounded-3xl'>
        <input
          type="text"
          name="q"
          placeholder="Kullanıcı ara..."
          defaultValue={searchQuery}
          className="w-full p-3 bg-transparent rounded-xl text-white placeholder:text-neutral-400 border-none outline-none"
        />
      </div>
    </form>
  );
}

async function UserList({ searchQuery }: { searchQuery?: string }) {
  const users = await getUsers(searchQuery);
  if (users.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="bg-white/5 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6">
          <Users className="w-12 h-12 text-neutral-400" />
        </div>
        <h3 className="text-xl font-medium text-white mb-3">
          {searchQuery ? 'Kullanıcı bulunamadı' : 'Henüz kullanıcı yok'}
        </h3>
        <p className="text-neutral-300">
          {searchQuery ? 'Arama kriterlerinizi değiştirip tekrar deneyin.' : 'İlk kullanıcı olun!'}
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
        <h1 className="text-4xl font-bold text-white">
          Kullanıcılar
        </h1>
      </div>

      <UserSearch searchQuery={searchQuery} />
      <Suspense fallback={
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse bg-white/5 border border-white/10">
              <CardHeader className="pb-4">
                <div className="flex items-start space-x-4">
                  <div className="w-16 h-16 bg-white/10 rounded-full flex-shrink-0"></div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="h-5 bg-white/10 rounded w-32 mb-2"></div>
                        <div className="h-4 bg-white/10 rounded w-24"></div>
                      </div>
                      <div className="space-y-2">
                        <div className="h-6 bg-white/10 rounded w-16"></div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-4">
                  <div className="h-4 bg-white/10 rounded w-full mb-2"></div>
                  <div className="h-4 bg-white/10 rounded w-3/4"></div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-2 gap-3 mb-6">
                  {[...Array(4)].map((_, j) => (
                    <div key={j} className="h-12 bg-white/5 border border-white/10 rounded-lg"></div>
                  ))}
                </div>
                <div className="h-10 bg-white/10 rounded-full"></div>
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
