import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/",
  },
  providers: [
    CredentialsProvider({
      name: "Support Console",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials.password) {
          return null;
        }

        const allowedPassword =
          process.env.SUPPORT_CONSOLE_PASSWORD ?? "support-console-password";

        if (credentials.password !== allowedPassword) {
          return null;
        }

        return {
          id: credentials.email.toLowerCase(),
          email: credentials.email.toLowerCase(),
          name: credentials.email.toLowerCase(),
        };
      },
    }),
  ],
  callbacks: {
    async session({ session, token }) {
      if (session.user && token.email) {
        session.user.email = token.email;
      }
      return session;
    },
  },
};
