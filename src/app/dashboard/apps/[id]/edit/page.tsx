import { redirect } from "next/navigation";

// Every app is edited in the one DraftEditor at /submit/[id].
export default async function EditClaimedAppPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/submit/${id}`);
}
