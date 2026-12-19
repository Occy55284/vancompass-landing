import LoginForm from "@/components/LoginForm";

// Screen 1: sign-in. "reason=inactive" means the account was suspended or archived.
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const { reason } = await searchParams;
  return <LoginForm inactive={reason === "inactive"} />;
}
