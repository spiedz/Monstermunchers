/**
 * Review Service
 * Manages movie/TV show reviews, ratings, and like/dislike functionality
 */

export interface Review {
  id: string;
  movieId: string;
  movieTitle: string;
  type: 'movie' | 'tv';
  userId: string;
  userName: string;
  userAvatar?: string;
  rating: number; // 1-5 stars
  title: string;
  content: string;
  likes: number;
  dislikes: number;
  userLiked?: 'like' | 'dislike'; // 'like' = liked, 'dislike' = disliked, undefined = neutral
  createdAt: number;
  updatedAt: number;
  isVerified: boolean;
  helpful: number; // helpful votes
  userHelpful?: boolean; // did current user mark as helpful
}

export interface MovieRating {
  movieId: string;
  totalRatings: number;
  averageRating: number;
  ratingDistribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
  totalLikes: number;
  totalDislikes: number;
  lastUpdated: number;
}

export interface ReviewFilters {
  sortBy: 'newest' | 'oldest' | 'rating' | 'helpful' | 'controversial';
  rating?: number; // filter by specific rating
  verified?: boolean; // only verified reviews
}

class ReviewService {
  private readonly STORAGE_KEY = 'monstermunchers_reviews';
  private readonly RATINGS_KEY = 'monstermunchers_ratings';
  private readonly USER_PREFERENCES_KEY = 'monstermunchers_user_prefs';
  private readonly MAX_REVIEWS_PER_MOVIE = 100;

  /**
   * Add a new review
   */
  addReview(movieId: string, movieTitle: string, type: 'movie' | 'tv', rating: number, title: string, content: string): Review {
    const userId = this.getCurrentUserId();
    const userName = this.getCurrentUserName();
    
    const review: Review = {
      id: this.generateReviewId(),
      movieId,
      movieTitle,
      type,
      userId,
      userName,
      userAvatar: this.getCurrentUserAvatar(),
      rating: Math.max(1, Math.min(5, rating)), // Clamp between 1-5
      title: title.trim(),
      content: content.trim(),
      likes: 0,
      dislikes: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      isVerified: this.isUserVerified(),
      helpful: 0
    };

    const reviews = this.getAllReviews();
    reviews.push(review);
    
    // Keep only the most recent reviews per movie
    const movieReviews = reviews.filter(r => r.movieId === movieId);
    if (movieReviews.length > this.MAX_REVIEWS_PER_MOVIE) {
      const sortedReviews = movieReviews.sort((a, b) => b.createdAt - a.createdAt);
      const reviewsToKeep = sortedReviews.slice(0, this.MAX_REVIEWS_PER_MOVIE);
      const reviewsToRemove = sortedReviews.slice(this.MAX_REVIEWS_PER_MOVIE);
      
      // Remove old reviews
      reviewsToRemove.forEach(reviewToRemove => {
        const index = reviews.findIndex(r => r.id === reviewToRemove.id);
        if (index > -1) {
          reviews.splice(index, 1);
        }
      });
    }

    this.saveReviews(reviews);
    this.updateMovieRating(movieId);
    
    if (process.env.NODE_ENV === 'development') {
      console.log('📝 Review added:', review);
    }

    return review;
  }

  /**
   * Get reviews for a specific movie
   */
  getReviews(movieId: string, filters: ReviewFilters = { sortBy: 'newest' }): Review[] {
    const allReviews = this.getAllReviews();
    let reviews = allReviews.filter(r => r.movieId === movieId);

    // Apply filters
    if (filters.rating) {
      reviews = reviews.filter(r => r.rating === filters.rating);
    }

    if (filters.verified) {
      reviews = reviews.filter(r => r.isVerified);
    }

    // Apply sorting
    switch (filters.sortBy) {
      case 'newest':
        reviews.sort((a, b) => b.createdAt - a.createdAt);
        break;
      case 'oldest':
        reviews.sort((a, b) => a.createdAt - b.createdAt);
        break;
      case 'rating':
        reviews.sort((a, b) => b.rating - a.rating);
        break;
      case 'helpful':
        reviews.sort((a, b) => b.helpful - a.helpful);
        break;
      case 'controversial':
        reviews.sort((a, b) => (b.likes + b.dislikes) - (a.likes + a.dislikes));
        break;
    }

    return reviews;
  }

  /**
   * Like or dislike a review
   */
  likeReview(reviewId: string, action: 'like' | 'dislike' | 'neutral'): boolean {
    const reviews = this.getAllReviews();
    const review = reviews.find(r => r.id === reviewId);
    
    if (!review) return false;

    const userId = this.getCurrentUserId();
    const currentAction = review.userLiked;
    
    // Update counts
    if (currentAction === 'like') {
      review.likes = Math.max(0, review.likes - 1);
    } else if (currentAction === 'dislike') {
      review.dislikes = Math.max(0, review.dislikes - 1);
    }

    if (action === 'like') {
      review.likes += 1;
      review.userLiked = 'like';
    } else if (action === 'dislike') {
      review.dislikes += 1;
      review.userLiked = 'dislike';
    } else {
      review.userLiked = undefined;
    }

    this.saveReviews(reviews);
    
    if (process.env.NODE_ENV === 'development') {
      console.log('👍 Review liked/disliked:', { reviewId, action, likes: review.likes, dislikes: review.dislikes });
    }

    return true;
  }

  /**
   * Mark a review as helpful
   */
  markHelpful(reviewId: string, helpful: boolean): boolean {
    const reviews = this.getAllReviews();
    const review = reviews.find(r => r.id === reviewId);
    
    if (!review) return false;

    const currentHelpful = review.userHelpful;
    
    if (currentHelpful === helpful) {
      // Toggle off
      review.helpful = Math.max(0, review.helpful - 1);
      review.userHelpful = undefined;
    } else {
      // Update count
      if (currentHelpful === true) {
        review.helpful = Math.max(0, review.helpful - 1);
      } else if (currentHelpful === false) {
        review.helpful += 1;
      } else {
        review.helpful += helpful ? 1 : 0;
      }
      
      review.userHelpful = helpful;
    }

    this.saveReviews(reviews);
    
    if (process.env.NODE_ENV === 'development') {
      console.log('✅ Review marked helpful:', { reviewId, helpful, helpfulCount: review.helpful });
    }

    return true;
  }

  /**
   * Get movie rating statistics
   */
  getMovieRating(movieId: string): MovieRating {
    const ratings = this.getAllRatings();
    return ratings[movieId] || {
      movieId,
      totalRatings: 0,
      averageRating: 0,
      ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      totalLikes: 0,
      totalDislikes: 0,
      lastUpdated: Date.now()
    };
  }

  /**
   * Get user's review for a movie
   */
  getUserReview(movieId: string): Review | null {
    const userId = this.getCurrentUserId();
    const reviews = this.getAllReviews();
    return reviews.find(r => r.movieId === movieId && r.userId === userId) || null;
  }

  /**
   * Update an existing review
   */
  updateReview(reviewId: string, rating: number, title: string, content: string): boolean {
    const reviews = this.getAllReviews();
    const review = reviews.find(r => r.id === reviewId);
    
    if (!review || review.userId !== this.getCurrentUserId()) return false;

    review.rating = Math.max(1, Math.min(5, rating));
    review.title = title.trim();
    review.content = content.trim();
    review.updatedAt = Date.now();

    this.saveReviews(reviews);
    this.updateMovieRating(review.movieId);
    
    if (process.env.NODE_ENV === 'development') {
      console.log('📝 Review updated:', review);
    }

    return true;
  }

  /**
   * Delete a review
   */
  deleteReview(reviewId: string): boolean {
    const reviews = this.getAllReviews();
    const reviewIndex = reviews.findIndex(r => r.id === reviewId);
    
    if (reviewIndex === -1 || reviews[reviewIndex].userId !== this.getCurrentUserId()) return false;

    const review = reviews[reviewIndex];
    reviews.splice(reviewIndex, 1);
    
    this.saveReviews(reviews);
    this.updateMovieRating(review.movieId);
    
    if (process.env.NODE_ENV === 'development') {
      console.log('🗑️ Review deleted:', reviewId);
    }

    return true;
  }

  /**
   * Get review statistics
   */
  getReviewStats(): {
    totalReviews: number;
    totalMovies: number;
    averageRating: number;
    mostReviewedMovie: string;
    mostLikedReview: string;
  } {
    const reviews = this.getAllReviews();
    
    const totalReviews = reviews.length;
    const totalMovies = new Set(reviews.map(r => r.movieId)).size;
    const averageRating = reviews.length > 0 
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length 
      : 0;
    
    const movieReviewCounts = reviews.reduce((counts, r) => {
      counts[r.movieId] = (counts[r.movieId] || 0) + 1;
      return counts;
    }, {} as Record<string, number>);
    
    const mostReviewedMovie = Object.entries(movieReviewCounts)
      .sort(([,a], [,b]) => b - a)[0]?.[0] || '';
    
    const mostLikedReview = reviews
      .sort((a, b) => b.likes - a.likes)[0]?.id || '';

    return {
      totalReviews,
      totalMovies,
      averageRating: Math.round(averageRating * 10) / 10,
      mostReviewedMovie,
      mostLikedReview
    };
  }

  // Private helper methods
  private getAllReviews(): Review[] {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Failed to load reviews:', error);
      return [];
    }
  }

  private saveReviews(reviews: Review[]): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(reviews));
    } catch (error) {
      console.error('Failed to save reviews:', error);
    }
  }

  private getAllRatings(): Record<string, MovieRating> {
    try {
      const stored = localStorage.getItem(this.RATINGS_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch (error) {
      console.error('Failed to load ratings:', error);
      return {};
    }
  }

  private saveRatings(ratings: Record<string, MovieRating>): void {
    try {
      localStorage.setItem(this.RATINGS_KEY, JSON.stringify(ratings));
    } catch (error) {
      console.error('Failed to save ratings:', error);
    }
  }

  private updateMovieRating(movieId: string): void {
    const reviews = this.getAllReviews();
    const movieReviews = reviews.filter(r => r.movieId === movieId);
    
    if (movieReviews.length === 0) return;

    const totalRatings = movieReviews.length;
    const averageRating = movieReviews.reduce((sum, r) => sum + r.rating, 0) / totalRatings;
    
    const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    movieReviews.forEach(r => {
      ratingDistribution[r.rating as keyof typeof ratingDistribution]++;
    });

    const totalLikes = movieReviews.reduce((sum, r) => sum + r.likes, 0);
    const totalDislikes = movieReviews.reduce((sum, r) => sum + r.dislikes, 0);

    const ratings = this.getAllRatings();
    ratings[movieId] = {
      movieId,
      totalRatings,
      averageRating: Math.round(averageRating * 10) / 10,
      ratingDistribution,
      totalLikes,
      totalDislikes,
      lastUpdated: Date.now()
    };

    this.saveRatings(ratings);
  }

  private generateReviewId(): string {
    return `review_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private getCurrentUserId(): string {
    // In a real app, this would come from authentication
    return localStorage.getItem('monstermunchers_user_id') || `user_${Date.now()}`;
  }

  private getCurrentUserName(): string {
    // In a real app, this would come from user profile
    return localStorage.getItem('monstermunchers_user_name') || 'Anonymous User';
  }

  private getCurrentUserAvatar(): string {
    // In a real app, this would come from user profile
    return localStorage.getItem('monstermunchers_user_avatar') || '/default-avatar.png';
  }

  private isUserVerified(): boolean {
    // In a real app, this would be based on user verification status
    return false; // For now, no verified users
  }
}

// Export singleton instance
export const reviewService = new ReviewService();
export default reviewService;
