import { Suspense } from 'react';
import { prisma } from '@/lib/prisma';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Link from 'next/link';
import Image from 'next/image';
import { Users, MapPin, BookOpen, Calendar, Search } from 'lucide-react';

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

  return (
    <Card className="hover:shadow-lg transition-shadow duration-200">
      <CardHeader className="flex flex-row items-center space-y-0 pb-2">
        <div className="flex items-center space-x-4 flex-1">
          <div className="relative w-12 h-12 rounded-full overflow-hidden bg-gray-200">
            {user.image ? (
              <Image
                src={user.image}
                alt={user.name || 'Kullanıcı'}
                fill
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-500">
                <Users className="w-6 h-6" />
              </div>
            )}
          </div>
          <div className="flex-1">
            <CardTitle className="text-lg">{user.name || 'İsimsiz Kullanıcı'}</CardTitle>
            <CardDescription className="text-sm text-gray-600">
              {user.bio ? (user.bio.length > 100 ? user.bio.substring(0, 100) + '...' : user.bio) : 'Henüz biyografi eklenmemiş'}
            </CardDescription>
          </div>
        </div>
        <div className="flex flex-col items-end space-y-1">
          {user.isAdmin && <Badge variant="secondary">Admin</Badge>}
          {userStats && (
            <Badge variant="outline" className="text-xs">
              {userStats.score} puan
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <MapPin className="w-4 h-4" />
            <span>{user._count.routes} rota</span>
          </div>
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <BookOpen className="w-4 h-4" />
            <span>{user._count.collections} koleksiyon</span>
          </div>
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <Users className="w-4 h-4" />
            <span>{totalContributions} katkı</span>
          </div>
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <Calendar className="w-4 h-4" />
            <span>{new Date(user.createdAt).toLocaleDateString('tr-TR')}</span>
          </div>
        </div>
        <Link href={`/kullanicilar/${user.id}`}>
          <Button className="w-full" variant="outline">
            Profili Görüntüle
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}

function UserSearch({ searchQuery }: { searchQuery?: string }) {
  return (
    <form method="GET" className="mb-6">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
        <Input
          type="text"
          name="q"
          placeholder="Kullanıcı ara..."
          defaultValue={searchQuery}
          className="pl-10"
        />
      </div>
    </form>
  );
}

async function UserList({ searchQuery }: { searchQuery?: string }) {
  const users = await getUsers(searchQuery);

  if (users.length === 0) {
    return (
      <div className="text-center py-12">
        <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          {searchQuery ? 'Kullanıcı bulunamadı' : 'Henüz kullanıcı yok'}
        </h3>
        <p className="text-gray-500">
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

export default function UsersPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const searchQuery = searchParams.q;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Kullanıcılar</h1>
        <p className="text-gray-600">
          Edebi Haritam topluluğundaki tüm kullanıcıları keşfedin
        </p>
      </div>

      <UserSearch searchQuery={searchQuery} />

      <Suspense fallback={
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-3 bg-gray-200 rounded"></div>
                  <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                  <div className="h-8 bg-gray-200 rounded mt-4"></div>
                </div>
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
