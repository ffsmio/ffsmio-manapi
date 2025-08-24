import type { NextApiRequest, NextApiResponse } from 'next'
import { IUser } from '@/types/schema/user'

interface LoginRequest {
  email: string
  password: string
}

interface LoginResponse {
  success: boolean
  user?: IUser
  token?: string
  message?: string
}

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<LoginResponse>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' })
  }

  const { email, password }: LoginRequest = req.body

  // Mock authentication
  if (email === 'demo@example.com' && password === 'password123') {
    return res.status(200).json({
      success: true,
      user: {
        id: 1,
        email: 'demo@example.com',
        name: 'Demo User',
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face'
      },
      token: 'mock-jwt-token-123'
    })
  }

  return res.status(401).json({
    success: false,
    message: 'Invalid credentials'
  })
}
