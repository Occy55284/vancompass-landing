import { redirect } from "next/navigation";
import { getMe, isManager } from "@/lib/data";

// After signing in, send people to the right starting screen.
export default async function Home() {
  const { me } = await getMe();
  redirect(isManager(me) ? "/manager" : "/employee");
}
