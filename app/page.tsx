'use client';

import dynamic from 'next/dynamic';

const CalyxCommand = dynamic(() => import('@/components/CalyxCommand'), {
  ssr: false,
});

export default function Page() {
  return <CalyxCommand />;
}
