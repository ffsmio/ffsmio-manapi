import type { NextApiRequest, NextApiResponse } from 'next'
import { IPost } from '@/types/schema/post'

interface PostResponse {
  success: boolean
  data?: IPost
  message?: string
}

// Same mock data generator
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
  res: NextApiResponse<PostResponse>
) {
  const { id } = req.query

  if (req.method === 'GET') {
    const post = mockPosts.find(p => p.id === id)
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      })
    }

    return res.status(200).json({
      success: true,
      data: post
    })
  }

  if (req.method === 'PUT') {
    const postIndex = mockPosts.findIndex(p => p.id === id)
    
    if (postIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      })
    }

    const { title, content, category, image } = req.body
    mockPosts[postIndex] = {
      ...mockPosts[postIndex],
      title: title || mockPosts[postIndex].title,
      content: content || mockPosts[postIndex].content,
      category: category || mockPosts[postIndex].category,
      image: image || mockPosts[postIndex].image
    }

    return res.status(200).json({
      success: true,
      data: mockPosts[postIndex]
    })
  }

  if (req.method === 'DELETE') {
    const postIndex = mockPosts.findIndex(p => p.id === id)
    
    if (postIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      })
    }

    mockPosts.splice(postIndex, 1)

    return res.status(200).json({
      success: true,
      message: 'Post deleted successfully'
    })
  }

  return res.status(405).json({ success: false, message: 'Method not allowed' })
}
