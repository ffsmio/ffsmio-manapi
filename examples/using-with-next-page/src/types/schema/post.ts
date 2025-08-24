export interface IPost {
  id: string;
  title: string;
  content: string;
  image: string;
  author: string;
  createdAt: string;
  category: string;
}

export interface PostsResponse {
  items: IPost[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}