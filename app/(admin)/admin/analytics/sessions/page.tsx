import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import AnalyticsSessionList from '@/components/admin/analytics/AnalyticsSessionList';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, BarChart3 } from 'lucide-react';

export default async function SessionsListPage() {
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

  return (
    <div className="space-y-8">
      {/* Header with Back Button */}
      <div className="bg-gradient-to-br from-blue-600/20 to-purple-600/10 backdrop-blur-xl border border-white/10 rounded-3xl p-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/admin/analytics">
              <Button
                variant="outline"
                size="sm"
                className="bg-white/5 border-white/10 text-white hover:bg-white/10"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Analytics'e Dön
              </Button>
            </Link>
            
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">Session Listesi</h1>
              <p className="text-white/60 text-lg">
                Tüm kullanıcı session'larını detaylı olarak inceleyin
              </p>
            </div>
          </div>
          
          <div className="text-right">
            <div className="text-white/60 text-sm">Session Yönetimi</div>
            <div className="text-white font-semibold text-lg flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Detaylı Analiz
            </div>
          </div>
        </div>
      </div>

      {/* Session List Component */}
      <AnalyticsSessionList />
    </div>
  );
}
