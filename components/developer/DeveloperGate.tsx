import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import SignInPrompt from "./SignInPrompt";

/** Anahtar ve plan sayfalarını yalnızca oturum açmış kullanıcılara gösterir. */
export default async function DeveloperGate({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  return session?.user?.id ? <>{children}</> : <SignInPrompt />;
}
