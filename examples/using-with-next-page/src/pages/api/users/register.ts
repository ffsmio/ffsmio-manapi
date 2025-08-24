import type { NextApiRequest, NextApiResponse } from 'next';
import { IUser } from '@/types/schema/user';

interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

interface RegisterResponse {
  success: boolean;
  data?: {
    user: IUser;
    accessToken: string;
    refreshToken: string;
  };
  error?: string;
  status: number;
}

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<RegisterResponse>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      error: 'Method not allowed',
      status: 405
    });
  }

  const { name, email, password }: RegisterRequest = req.body;

  // Validation
  if (!name || !email || !password) {
    return res.status(400).json({
      success: false,
      error: 'Name, email and password are required',
      status: 400
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      error: 'Password must be at least 6 characters long',
      status: 400
    });
  }

  // Check if email is valid
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid email format',
      status: 400
    });
  }

  // Mock user creation
  const user: IUser = {
    id: Date.now(),
    name: name,
    email: email,
    avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}`
  };

  const accessToken = `access_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const refreshToken = `refresh_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  res.status(201).json({
    success: true,
    data: {
      user,
      accessToken,
      refreshToken
    },
    status: 201
  });
}
