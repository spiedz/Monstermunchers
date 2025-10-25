/**
 * Comments Service
 * Handles comment-related operations for movies and TV shows
 */

export interface Comment {
  id: string;
  author: string;
  content: string;
  timestamp: Date;
  likes: number;
  movieId: string;
  replies?: Comment[];
}

export const getComments = async (movieId: string): Promise<Comment[]> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 300));

  // Return mock comments
  return [
    {
      id: '1',
      author: 'MovieFan123',
      content: 'Amazing movie! The plot twists kept me on the edge of my seat.',
      timestamp: new Date('2024-01-15'),
      likes: 12,
      movieId
    },
    {
      id: '2',
      author: 'CinemaLover',
      content: 'Great cinematography and excellent performances by the cast.',
      timestamp: new Date('2024-01-14'),
      likes: 8,
      movieId
    }
  ];
};

export const addComment = async (movieId: string, content: string, author: string): Promise<Comment> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500));

  const comment: Comment = {
    id: Date.now().toString(),
    author,
    content,
    timestamp: new Date(),
    likes: 0,
    movieId
  };

  return comment;
};

export const likeComment = async (commentId: string): Promise<void> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 200));

  // In a real app, this would update the comment in the database
  console.log(`Liked comment ${commentId}`);
};

export const deleteComment = async (commentId: string): Promise<void> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 300));

  // In a real app, this would delete the comment from the database
  console.log(`Deleted comment ${commentId}`);
};


