'use client';

import { useParams } from 'next/navigation';
import GoogleBookDetail from '@/components/GoogleBookDetail';

export default function GoogleBookPage() {
  const params = useParams();
  const googleBookId = params.id as string;

  return <GoogleBookDetail googleBookId={googleBookId} />;
}