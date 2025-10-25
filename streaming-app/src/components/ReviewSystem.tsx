/**
 * Review System Component
 * Complete review and rating system with like/dislike functionality
 */

import React, { useState, useEffect } from 'react';
import { reviewService, Review, ReviewFilters, MovieRating } from '../services/reviewService';
import { analyticsService } from '../services/analyticsService';

interface ReviewSystemProps {
  movieId: string;
  movieTitle: string;
  type: 'movie' | 'tv';
  className?: string;
}

const ReviewSystem: React.FC<ReviewSystemProps> = ({ 
  movieId, 
  movieTitle, 
  type,
  className = '' 
}) => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [movieRating, setMovieRating] = useState<MovieRating | null>(null);
  const [userReview, setUserReview] = useState<Review | null>(null);
  const [filters, setFilters] = useState<ReviewFilters>({ sortBy: 'newest' });
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [loading, setLoading] = useState(true);

  // Review form state
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewContent, setReviewContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadReviews();
    loadMovieRating();
    loadUserReview();
  }, [movieId, filters]);

  const loadReviews = async () => {
    setLoading(true);
    try {
      const reviewsData = reviewService.getReviews(movieId, filters);
      setReviews(reviewsData);
    } catch (error) {
      console.error('Failed to load reviews:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMovieRating = async () => {
    try {
      const ratingData = reviewService.getMovieRating(movieId);
      setMovieRating(ratingData);
    } catch (error) {
      console.error('Failed to load movie rating:', error);
    }
  };

  const loadUserReview = async () => {
    try {
      const userReviewData = reviewService.getUserReview(movieId);
      setUserReview(userReviewData);
      if (userReviewData) {
        setRating(userReviewData.rating);
        setReviewTitle(userReviewData.title);
        setReviewContent(userReviewData.content);
      }
    } catch (error) {
      console.error('Failed to load user review:', error);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTitle.trim() || !reviewContent.trim()) return;

    setSubmitting(true);
    try {
      if (userReview) {
        // Update existing review
        const success = reviewService.updateReview(userReview.id, rating, reviewTitle, reviewContent);
        if (success) {
          setUserReview({ ...userReview, rating, title: reviewTitle, content: reviewContent });
          // Track review edit
          analyticsService.trackReviewEvent('edit', {
            movie_id: movieId,
            movie_title: movieTitle,
            review_id: userReview.id,
            rating: rating,
            content: reviewContent,
            is_verified: userReview.isVerified
          });
        }
      } else {
        // Create new review
        const newReview = reviewService.addReview(movieId, movieTitle, type, rating, reviewTitle, reviewContent);
        setUserReview(newReview);
        setReviews(prev => [newReview, ...prev]);
        // Track review write
        analyticsService.trackReviewEvent('write', {
          movie_id: movieId,
          movie_title: movieTitle,
          review_id: newReview.id,
          rating: rating,
          content: reviewContent,
          is_verified: newReview.isVerified
        });
      }
      
      setShowReviewForm(false);
      loadMovieRating();
    } catch (error) {
      console.error('Failed to submit review:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLikeReview = (reviewId: string, action: 'like' | 'dislike' | 'neutral') => {
    const success = reviewService.likeReview(reviewId, action);
    if (success) {
      setReviews(prev => prev.map(review => {
        if (review.id === reviewId) {
          const newReview = { ...review };
          if (action === 'like') {
            newReview.likes += 1;
            if (review.userLiked === 'dislike') newReview.dislikes -= 1;
            newReview.userLiked = 'like';
          } else if (action === 'dislike') {
            newReview.dislikes += 1;
            if (review.userLiked === 'like') newReview.likes -= 1;
            newReview.userLiked = 'dislike';
          } else {
            if (review.userLiked === 'like') newReview.likes -= 1;
            if (review.userLiked === 'dislike') newReview.dislikes -= 1;
            newReview.userLiked = undefined;
          }
          
          // Track like/dislike action
          analyticsService.trackReviewEvent(action === 'neutral' ? 'like' : action, {
            movie_id: movieId,
            movie_title: movieTitle,
            review_id: reviewId,
            rating: review.rating,
            is_verified: review.isVerified
          });
          
          return newReview;
        }
        return review;
      }));
    }
  };

  const handleMarkHelpful = (reviewId: string, helpful: boolean) => {
    const success = reviewService.markHelpful(reviewId, helpful);
    if (success) {
      setReviews(prev => prev.map(review => {
        if (review.id === reviewId) {
          const newReview = { ...review };
          if (helpful) {
            if (review.userHelpful === false) newReview.helpful += 1;
            else if (review.userHelpful === undefined) newReview.helpful += 1;
            newReview.userHelpful = true;
          } else {
            if (review.userHelpful === true) newReview.helpful -= 1;
            newReview.userHelpful = false;
          }
          
          // Track helpful vote
          analyticsService.trackReviewEvent('helpful', {
            movie_id: movieId,
            movie_title: movieTitle,
            review_id: reviewId,
            rating: review.rating,
            is_verified: review.isVerified
          });
          
          return newReview;
        }
        return review;
      }));
    }
  };

  const handleDeleteReview = (reviewId: string) => {
    const success = reviewService.deleteReview(reviewId);
    if (success) {
      setReviews(prev => prev.filter(r => r.id !== reviewId));
      setUserReview(null);
      setShowReviewForm(false);
      loadMovieRating();
      
      // Track review delete
      analyticsService.trackReviewEvent('delete', {
        movie_id: movieId,
        movie_title: movieTitle,
        review_id: reviewId
      });
    }
  };

  const formatDate = (timestamp: number): string => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getRatingStars = (rating: number): string => {
    return '★'.repeat(rating) + '☆'.repeat(5 - rating);
  };

  return (
    <div className={`bg-white/5 rounded-xl p-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-white text-2xl font-bold flex items-center gap-2">
          <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
          </svg>
          Reviews & Ratings
        </h2>
        <button
          onClick={() => setShowReviewForm(!showReviewForm)}
          className="bg-primary hover:bg-primary/80 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          {userReview ? 'Edit Review' : 'Write Review'}
        </button>
      </div>

      {/* Movie Rating Summary */}
      {movieRating && movieRating.totalRatings > 0 && (
        <div className="bg-white/10 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-6">
            <div className="text-center">
              <div className="text-4xl font-bold text-white">{movieRating.averageRating}</div>
              <div className="text-yellow-400 text-lg">{getRatingStars(Math.round(movieRating.averageRating))}</div>
              <div className="text-gray-400 text-sm">{movieRating.totalRatings} review{movieRating.totalRatings !== 1 ? 's' : ''}</div>
            </div>
            
            <div className="flex-1">
              <div className="space-y-1">
                {[5, 4, 3, 2, 1].map(star => {
                  const count = movieRating.ratingDistribution[star as keyof typeof movieRating.ratingDistribution];
                  const percentage = movieRating.totalRatings > 0 ? (count / movieRating.totalRatings) * 100 : 0;
                  
                  return (
                    <div key={star} className="flex items-center gap-2">
                      <span className="text-white text-sm w-8">{star}★</span>
                      <div className="flex-1 bg-gray-700 rounded-full h-2">
                        <div 
                          className="bg-yellow-400 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="text-gray-400 text-sm w-8">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Review Form */}
      {showReviewForm && (
        <div className="bg-white/10 rounded-lg p-4 mb-6">
          <h3 className="text-white font-semibold mb-4">
            {userReview ? 'Edit Your Review' : 'Write a Review'}
          </h3>
          
          <form onSubmit={handleSubmitReview} className="space-y-4">
            {/* Rating */}
            <div>
              <label className="text-white text-sm font-medium mb-2 block">Rating</label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map(star => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className={`text-2xl transition-colors ${
                      star <= rating ? 'text-yellow-400' : 'text-gray-400'
                    }`}
                  >
                    ★
                  </button>
                ))}
                <span className="text-white ml-2">{rating}/5</span>
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="text-white text-sm font-medium mb-2 block">Review Title</label>
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Summarize your review in a few words"
                className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:border-primary"
                maxLength={100}
                required
              />
            </div>

            {/* Content */}
            <div>
              <label className="text-white text-sm font-medium mb-2 block">Review</label>
              <textarea
                value={reviewContent}
                onChange={(e) => setReviewContent(e.target.value)}
                placeholder="Share your thoughts about this movie..."
                className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:border-primary h-24 resize-none"
                maxLength={1000}
                required
              />
              <div className="text-gray-400 text-xs mt-1 text-right">
                {reviewContent.length}/1000 characters
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={submitting || !reviewTitle.trim() || !reviewContent.trim()}
                className="bg-primary hover:bg-primary/80 disabled:bg-gray-600 text-white px-6 py-2 rounded-lg font-medium transition-colors"
              >
                {submitting ? 'Submitting...' : (userReview ? 'Update Review' : 'Submit Review')}
              </button>
              
              <button
                type="button"
                onClick={() => setShowReviewForm(false)}
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
              >
                Cancel
              </button>

              {userReview && (
                <button
                  type="button"
                  onClick={() => handleDeleteReview(userReview.id)}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  Delete Review
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-4 mb-4">
        <span className="text-white text-sm font-medium">Sort by:</span>
        <select
          value={filters.sortBy}
          onChange={(e) => setFilters(prev => ({ ...prev, sortBy: e.target.value as ReviewFilters['sortBy'] }))}
          className="bg-white/10 border border-white/20 rounded-lg px-3 py-1 text-white text-sm focus:outline-none focus:border-primary"
        >
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="rating">Highest Rating</option>
          <option value="helpful">Most Helpful</option>
          <option value="controversial">Most Controversial</option>
        </select>

        <select
          value={filters.rating || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, rating: e.target.value ? parseInt(e.target.value) : undefined }))}
          className="bg-white/10 border border-white/20 rounded-lg px-3 py-1 text-white text-sm focus:outline-none focus:border-primary"
        >
          <option value="">All Ratings</option>
          <option value="5">5 Stars</option>
          <option value="4">4 Stars</option>
          <option value="3">3 Stars</option>
          <option value="2">2 Stars</option>
          <option value="1">1 Star</option>
        </select>
      </div>

      {/* Reviews List */}
      {loading ? (
        <div className="text-center py-8">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Loading reviews...</p>
        </div>
      ) : reviews.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-400">No reviews yet. Be the first to review this {type}!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div key={review.id} className="bg-white/5 rounded-lg p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold">
                    {review.userName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-white font-medium">{review.userName}</span>
                      {review.isVerified && (
                        <span className="bg-blue-500 text-white text-xs px-2 py-0.5 rounded-full">
                          Verified
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <span className="text-yellow-400">{getRatingStars(review.rating)}</span>
                      <span>•</span>
                      <span>{formatDate(review.createdAt)}</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleMarkHelpful(review.id, !review.userHelpful)}
                    className={`text-xs px-2 py-1 rounded transition-colors ${
                      review.userHelpful 
                        ? 'bg-green-500/20 text-green-400' 
                        : 'bg-white/10 text-gray-400 hover:bg-green-500/20 hover:text-green-400'
                    }`}
                  >
                    ✓ Helpful ({review.helpful})
                  </button>
                </div>
              </div>

              <h4 className="text-white font-semibold mb-2">{review.title}</h4>
              <p className="text-gray-300 text-sm leading-relaxed mb-3">{review.content}</p>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleLikeReview(review.id, review.userLiked === 'like' ? 'neutral' : 'like')}
                    className={`flex items-center gap-1 text-sm px-2 py-1 rounded transition-colors ${
                      review.userLiked === 'like'
                        ? 'bg-green-500/20 text-green-400'
                        : 'bg-white/10 text-gray-400 hover:bg-green-500/20 hover:text-green-400'
                    }`}
                  >
                    <span>👍</span>
                    <span>{review.likes}</span>
                  </button>
                  
                  <button
                    onClick={() => handleLikeReview(review.id, review.userLiked === 'dislike' ? 'neutral' : 'dislike')}
                    className={`flex items-center gap-1 text-sm px-2 py-1 rounded transition-colors ${
                      review.userLiked === 'dislike'
                        ? 'bg-red-500/20 text-red-400'
                        : 'bg-white/10 text-gray-400 hover:bg-red-500/20 hover:text-red-400'
                    }`}
                  >
                    <span>👎</span>
                    <span>{review.dislikes}</span>
                  </button>
                </div>

                {review.updatedAt !== review.createdAt && (
                  <span className="text-gray-500 text-xs">
                    Edited {formatDate(review.updatedAt)}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ReviewSystem;
