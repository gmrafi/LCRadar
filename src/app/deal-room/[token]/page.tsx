import { DealRoomInspector } from '@/components/DealRoomInspector';

export default async function DealRoomPage(props: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await props.params;
  return <DealRoomInspector token={token} />;
}
