import { redirect } from 'next/navigation';
import { LandingHomeClient } from '@/components/LandingHomeClient';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'string') query.set(key, value);
  }
  if (query.has('cc') || query.has('preset') || query.has('fx')) {
    redirect(`/simulator?${query.toString()}`);
  }
  return <LandingHomeClient />;
}
