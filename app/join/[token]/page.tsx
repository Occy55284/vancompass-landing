import JoinForm from "@/components/JoinForm";

export const metadata = { title: "Set up your login · Holiday Planner" };

export default async function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <JoinForm token={token} />;
}
