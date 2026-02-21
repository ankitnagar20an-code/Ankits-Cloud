import type { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { getDataAdapter } from '@/lib/data'

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null

        const adapter = getDataAdapter()
        const client = await adapter.getClientByEmail(credentials.email)
        if (!client) return null

        const passwordMatch = await bcrypt.compare(credentials.password, client.hashedPassword)
        if (!passwordMatch) return null

        return {
          id: client.id,
          name: client.name,
          email: client.email,
          plan: client.plan,
        }
      },
    }),
  ],
  session: { strategy: 'jwt' },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.plan = (user as { plan?: string }).plan
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string; plan?: string }).id = token.id as string
        ;(session.user as { id?: string; plan?: string }).plan = token.plan as string
      }
      return session
    },
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  secret: process.env.NEXTAUTH_SECRET,
}
