import type { NextApiRequest, NextApiResponse } from 'next';
import { IUser } from '@/types/schema/user';

interface GetMeResponse {
  success: boolean;
  data?: IUser;
  error?: string;
  status: number;
}

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<GetMeResponse>
) {
  if (req.method !== 'GET') {
    return res.status(405).json({
      success: false,
      error: 'Method not allowed',
      status: 405
    });
  }

  // Check for authorization header
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized - No valid token provided',
      status: 401
    });
  }

  const token = authHeader.substring(7);
  
  // Mock token validation
  if (!token.startsWith('access_')) {
    return res.status(401).json({
      success: false,
      error: 'Invalid token',
      status: 401
    });
  }

  // Mock user data
  const user: IUser = {
    id: 123,
    name: 'John Doe',
    email: 'john.doe@example.com',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=john.doe@example.com'
  };

  res.status(200).json({
    success: true,
    data: user,
    status: 200
  });
}
