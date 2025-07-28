import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import AnalyticsDashboard from '@/components/admin/analytics/AnalyticsDashboard';

export default async function AdminAnalyticsPage() {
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
    <div className="container mx-auto py-8">
      <AnalyticsDashboard />
    </div>
  );
}
