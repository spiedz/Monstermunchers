/**
 * Comments Section Component
 * Displays user comments and allows new comment submission
 */

import React, { useState, useEffect } from 'react';

interface Comment {
  id: string;
  author: string;
  content: string;
  timestamp: Date;
  likes: number;
  replies?: Comment[];
}

interface CommentsSectionProps {
  movieId: string;
  movieTitle: string;
}

const CommentsSection: React.FC<CommentsSectionProps> = ({ movieId, movieTitle }) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadComments();
  }, [movieId]);

  const loadComments = async () => {
    try {
      setLoading(true);
      // In a real app, this would fetch from an API
      // For now, we'll use mock data
      setComments([
        {
          id: '1',
          author: 'MovieFan123',
          content: 'Amazing movie! The plot twists kept me on the edge of my seat.',
          timestamp: new Date('2024-01-15'),
          likes: 12
        },
        {
          id: '2',
          author: 'CinemaLover',
          content: 'Great cinematography and excellent performances by the cast.',
          timestamp: new Date('2024-01-14'),
          likes: 8
        }
      ]);
    } catch (error) {
      console.error('Failed to load comments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitComment = async () => {
    if (!newComment.trim()) return;

    try {
      setSubmitting(true);
      const comment: Comment = {
        id: Date.now().toString(),
        author: 'Anonymous', // In a real app, this would be the logged-in user
        content: newComment,
        timestamp: new Date(),
        likes: 0
      };

      setComments(prev => [comment, ...prev]);
      setNewComment('');
    } catch (error) {
      console.error('Failed to submit comment:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimestamp = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(date);
  };

  if (loading) {
    return (
      <div className="mb-8">
        <h3 className="text-xl font-semibold text-white mb-4">Comments</h3>
        <div className="animate-pulse space-y-4">
          <div className="h-20 bg-gray-800 rounded"></div>
          <div className="h-20 bg-gray-800 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-8">
      <h3 className="text-xl font-semibold text-white mb-4">Comments</h3>

      {/* Comment Form */}
      <div className="mb-6">
        <textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Share your thoughts about this movie..."
          className="w-full p-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 resize-none focus:outline-none focus:border-primary"
          rows={3}
          maxLength={500}
        />
        <div className="flex justify-between items-center mt-2">
          <span className="text-sm text-gray-400">
            {newComment.length}/500 characters
          </span>
          <button
            onClick={handleSubmitComment}
            disabled={!newComment.trim() || submitting}
            className="px-4 py-2 bg-primary hover:bg-primary/90 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
          >
            {submitting ? 'Posting...' : 'Post Comment'}
          </button>
        </div>
      </div>

      {/* Comments List */}
      <div className="space-y-4">
        {comments.length === 0 ? (
          <p className="text-gray-400 text-center py-8">
            No comments yet. Be the first to share your thoughts!
          </p>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="bg-gray-800 rounded-lg p-4">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white">{comment.author}</span>
                  <span className="text-sm text-gray-400">
                    {formatTimestamp(comment.timestamp)}
                  </span>
                </div>
                <button className="text-gray-400 hover:text-red-400 transition-colors">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
              <p className="text-gray-300 mb-3">{comment.content}</p>
              <div className="flex items-center gap-4">
                <button className="flex items-center gap-1 text-gray-400 hover:text-primary transition-colors">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                  <span>{comment.likes}</span>
                </button>
                <button className="text-gray-400 hover:text-primary transition-colors">
                  Reply
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default CommentsSection;


