import type { NextApiRequest, NextApiResponse } from 'next'
import { IPost } from '@/types/schema/post'

interface PostsResponse {
  success: boolean
  data?: IPost[]
  pagination?: {
    total: number
    page: number
    limit: number
    pages: number
  }
  message?: string
}

// Generate 20 mock posts with Unsplash images
const generateMockPosts = (): IPost[] => {
  const categories = ['Technology', 'Design', 'Business', 'Lifestyle', 'Travel']
  const authors = ['John Doe', 'Jane Smith', 'Mike Johnson', 'Sarah Wilson', 'David Brown']
  
  return Array.from({ length: 20 }, (_, i) => ({
    id: (i + 1).toString(),
    title: `Sample Post Title ${i + 1}`,
    content: `This is a sample content for post ${i + 1}. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.`,
    image: `https://images.unsplash.com/photo-${1500000000000 + i * 1000000}?w=800&h=400&fit=crop&crop=entropy`,
    author: authors[i % authors.length],
    createdAt: new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString(),
    category: categories[i % categories.length]
  }))
}

const mockPosts = generateMockPosts()

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<PostsResponse>
) {
  if (req.method === 'GET') {
    const page = parseInt(req.query.page as string) || 1
    const limit = parseInt(req.query.limit as string) || 10
    const startIndex = (page - 1) * limit
    const endIndex = startIndex + limit
    
    const paginatedPosts = mockPosts.slice(startIndex, endIndex)
    
    return res.status(200).json({
      success: true,
      data: paginatedPosts,
      pagination: {
        total: mockPosts.length,
        page,
        limit,
        pages: Math.ceil(mockPosts.length / limit)
      }
    })
  }

  if (req.method === 'POST') {
    const { title, content, category, image } = req.body
    const newPost: IPost = {
      id: (mockPosts.length + 1).toString(),
      title,
      content,
      image: image || `https://images.unsplash.com/photo-${Date.now()}?w=800&h=400&fit=crop&crop=entropy`,
      author: 'Current User',
      createdAt: new Date().toISOString(),
      category: category || 'General'
    }
    
    mockPosts.unshift(newPost)
    
    return res.status(201).json({
      success: true,
      data: [newPost]
    })
  }

  return res.status(405).json({ success: false, message: 'Method not allowed' })
}
