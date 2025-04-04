import NextAuth from "next-auth";
import { authOptions } from "@/lib/auth"; // authOptions'u içe aktar

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
