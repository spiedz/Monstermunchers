/**
 * Star Rating Component
 * Interactive star rating with like/dislike functionality
 */

import React, { useState, useEffect } from 'react';
import { reviewService } from '../services/reviewService';
import { analyticsService } from '../services/analyticsService';

interface StarRatingProps {
  movieId: string;
  movieTitle: string;
  type: 'movie' | 'tv';
  showLikeDislike?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const StarRating: React.FC<StarRatingProps> = ({ 
  movieId, 
  movieTitle, 
  type,
  showLikeDislike = true,
  size = 'md',
  className = '' 
}) => {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [movieRating, setMovieRating] = useState<any>(null);
  const [userLiked, setUserLiked] = useState<boolean | undefined>(undefined);
  const [totalLikes, setTotalLikes] = useState(0);
  const [totalDislikes, setTotalDislikes] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRatingData();
  }, [movieId]);

  const loadRatingData = async () => {
    try {
      const ratingData = reviewService.getMovieRating(movieId);
      setMovieRating(ratingData);
      setTotalLikes(ratingData.totalLikes);
      setTotalDislikes(ratingData.totalDislikes);
    } catch (error) {
      console.error('Failed to load rating data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStarClick = (starRating: number) => {
    const previousRating = rating;
    setRating(starRating);
    
    // Track rating submission
    analyticsService.trackRatingEvent(movieId, movieTitle, starRating, previousRating);
    
    if (process.env.NODE_ENV === 'development') {
      console.log('⭐ Rating set:', starRating);
    }
  };

  const handleLike = () => {
    const newLiked = userLiked === true ? undefined : true;
    const action = newLiked === true ? 'like' : 'neutral';
    setUserLiked(newLiked);
    
    if (newLiked === true) {
      setTotalLikes(prev => prev + 1);
      if (userLiked === false) setTotalDislikes(prev => prev - 1);
    } else {
      setTotalLikes(prev => prev - 1);
    }
    
    // Track like action
    analyticsService.trackLikeDislikeEvent(movieId, movieTitle, action, userLiked ? 'like' : undefined);
    
    if (process.env.NODE_ENV === 'development') {
      console.log('👍 Like toggled:', newLiked);
    }
  };

  const handleDislike = () => {
    const newDisliked = userLiked === false ? undefined : false;
    const action = newDisliked === false ? 'dislike' : 'neutral';
    setUserLiked(newDisliked);
    
    if (newDisliked === false) {
      setTotalDislikes(prev => prev + 1);
      if (userLiked === true) setTotalLikes(prev => prev - 1);
    } else {
      setTotalDislikes(prev => prev - 1);
    }
    
    // Track dislike action
    analyticsService.trackLikeDislikeEvent(movieId, movieTitle, action, userLiked === false ? 'dislike' : undefined);
    
    if (process.env.NODE_ENV === 'development') {
      console.log('👎 Dislike toggled:', newDisliked);
    }
  };

  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return 'text-lg';
      case 'md':
        return 'text-2xl';
      case 'lg':
        return 'text-3xl';
      default:
        return 'text-2xl';
    }
  };

  const getButtonSizeClasses = () => {
    switch (size) {
      case 'sm':
        return 'text-sm px-2 py-1';
      case 'md':
        return 'text-sm px-3 py-1';
      case 'lg':
        return 'text-base px-4 py-2';
      default:
        return 'text-sm px-3 py-1';
    }
  };

  if (loading) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
        <span className="text-gray-400 text-sm">Loading...</span>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-4 ${className}`}>
      {/* Star Rating */}
      <div className="flex items-center gap-1">
        <span className="text-white text-sm font-medium mr-2">Rate:</span>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            onClick={() => handleStarClick(star)}
            onMouseEnter={() => setHoverRating(star)}
            onMouseLeave={() => setHoverRating(0)}
            className={`transition-colors ${getSizeClasses()} ${
              star <= (hoverRating || rating)
                ? 'text-yellow-400 hover:text-yellow-300'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            ★
          </button>
        ))}
        {rating > 0 && (
          <span className="text-white text-sm ml-2">
            {rating}/5
          </span>
        )}
      </div>

      {/* Like/Dislike Buttons */}
      {showLikeDislike && (
        <div className="flex items-center gap-2">
          <button
            onClick={handleLike}
            className={`flex items-center gap-1 ${getButtonSizeClasses()} rounded-lg transition-colors ${
              userLiked === true
                ? 'bg-green-500/20 text-green-400'
                : 'bg-white/10 text-gray-400 hover:bg-green-500/20 hover:text-green-400'
            }`}
          >
            <span>👍</span>
            <span>{totalLikes}</span>
          </button>
          
          <button
            onClick={handleDislike}
            className={`flex items-center gap-1 ${getButtonSizeClasses()} rounded-lg transition-colors ${
              userLiked === false
                ? 'bg-red-500/20 text-red-400'
                : 'bg-white/10 text-gray-400 hover:bg-red-500/20 hover:text-red-400'
            }`}
          >
            <span>👎</span>
            <span>{totalDislikes}</span>
          </button>
        </div>
      )}

      {/* Overall Rating Display */}
      {movieRating && movieRating.totalRatings > 0 && (
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <span>Overall:</span>
          <span className="text-yellow-400">
            {'★'.repeat(Math.round(movieRating.averageRating))}
            {'☆'.repeat(5 - Math.round(movieRating.averageRating))}
          </span>
          <span className="text-white font-medium">
            {movieRating.averageRating}
          </span>
          <span className="text-gray-500">
            ({movieRating.totalRatings})
          </span>
        </div>
      )}
    </div>
  );
};

export default StarRating;
