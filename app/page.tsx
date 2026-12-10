import { fetchGroups } from "@/lib/groups";
import Directory from "./Directory";

export const revalidate = 600;

export default async function Page() {
  const groups = await fetchGroups();
  return <Directory groups={groups} generatedAt={Date.now()} />;
}
