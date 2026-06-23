import { auth } from "@/auth";

export async function getServerSession() {
  try {
    const session = await auth();
    return session;
  } catch {
    return null;
  }
}
