import { getServerSession } from 'next-auth';
import { redirect, notFound } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import SessionDetailView from '@/components/admin/analytics/SessionDetailView';

interface SessionDetailPageProps {
  params: {
    id: string;
  };
}

export default async function SessionDetailPage({ params }: SessionDetailPageProps) {
  const session = await getServerSession(authOptions);
  
  if (!session?.user) {
    redirect('/api/auth/signin');
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id }
  });

  if (!user?.isAdmin) {
    redirect('/');
  }

  // Session verisini getir
  const sessionData = await prisma.analyticsSession.findUnique({
    where: { id: params.id },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          createdAt: true
        }
      },
      pageViews: {
        orderBy: { timestamp: 'asc' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      },
      events: {
        orderBy: { timestamp: 'asc' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      }
    }
  });

  if (!sessionData) {
    notFound();
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-br from-blue-600/20 to-purple-600/10 backdrop-blur-xl border border-white/10 rounded-3xl p-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Session Detayı</h1>
            <p className="text-white/60 text-lg">
              {sessionData.user?.name || 'Anonim Kullanıcı'} - {sessionData.sessionId}
            </p>
          </div>
          <div className="text-right">
            <div className="text-white/60 text-sm">Session ID</div>
            <div className="text-white font-semibold text-lg font-mono">
              {sessionData.sessionId.slice(0, 8)}...
            </div>
          </div>
        </div>
      </div>

      {/* Session Detail View */}
      <SessionDetailView sessionData={sessionData} />
    </div>
  );
}
