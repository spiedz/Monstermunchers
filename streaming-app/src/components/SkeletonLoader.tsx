/**
 * Skeleton Loader Components
 * Better loading states than spinners - shows content structure while loading
 */

import React from 'react';

interface SkeletonProps {
  className?: string;
}

// Base skeleton shimmer effect
export const Skeleton: React.FC<SkeletonProps> = ({ className = '' }) => (
  <div className={`animate-pulse bg-gray-700 rounded ${className}`} />
);

// Movie/Series Card Skeleton
export const MovieCardSkeleton: React.FC = () => (
  <div className="flex-shrink-0 w-48 animate-pulse">
    {/* Poster skeleton */}
    <div className="bg-gray-700 h-72 rounded-xl mb-3 relative overflow-hidden">
      <div className="absolute inset-0 shimmer" />
    </div>
    {/* Title skeleton */}
    <div className="bg-gray-700 h-4 rounded w-3/4 mb-2 relative overflow-hidden">
      <div className="absolute inset-0 shimmer" />
    </div>
    {/* Metadata skeleton */}
    <div className="bg-gray-700 h-3 rounded w-1/2 relative overflow-hidden">
      <div className="absolute inset-0 shimmer" />
    </div>
  </div>
);

// Movie Detail Page Skeleton
export const MovieDetailSkeleton: React.FC = () => (
  <div className="animate-pulse">
    {/* Backdrop skeleton */}
    <div className="bg-gray-700 h-96 rounded-xl mb-8 relative overflow-hidden">
      <div className="absolute inset-0 shimmer" />
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
      {/* Poster skeleton */}
      <div className="bg-gray-700 h-96 rounded-xl relative overflow-hidden">
        <div className="absolute inset-0 shimmer" />
      </div>

      {/* Details skeleton */}
      <div className="md:col-span-2 space-y-4">
        {/* Title */}
        <div className="bg-gray-700 h-8 rounded w-3/4 relative overflow-hidden">
          <div className="absolute inset-0 shimmer" />
        </div>
        {/* Metadata */}
        <div className="bg-gray-700 h-4 rounded w-1/2 relative overflow-hidden">
          <div className="absolute inset-0 shimmer" />
        </div>
        {/* Description */}
        <div className="space-y-2">
          <div className="bg-gray-700 h-3 rounded relative overflow-hidden">
            <div className="absolute inset-0 shimmer" />
          </div>
          <div className="bg-gray-700 h-3 rounded relative overflow-hidden">
            <div className="absolute inset-0 shimmer" />
          </div>
          <div className="bg-gray-700 h-3 rounded w-5/6 relative overflow-hidden">
            <div className="absolute inset-0 shimmer" />
          </div>
        </div>
        {/* Buttons */}
        <div className="flex gap-4">
          <div className="bg-gray-700 h-12 rounded-xl w-32 relative overflow-hidden">
            <div className="absolute inset-0 shimmer" />
          </div>
          <div className="bg-gray-700 h-12 rounded-xl w-32 relative overflow-hidden">
            <div className="absolute inset-0 shimmer" />
          </div>
        </div>
      </div>
    </div>
  </div>
);

// Carousel Skeleton (multiple cards)
export const CarouselSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <div className="mb-8">
    {/* Title skeleton */}
    <div className="bg-gray-700 h-6 rounded w-48 mb-4 relative overflow-hidden">
      <div className="absolute inset-0 shimmer" />
    </div>
    {/* Cards skeleton */}
    <div className="flex gap-4 overflow-x-hidden">
      {Array.from({ length: count }).map((_, i) => (
        <MovieCardSkeleton key={i} />
      ))}
    </div>
  </div>
);

// Search Results Skeleton
export const SearchResultsSkeleton: React.FC = () => (
  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
    {Array.from({ length: 12 }).map((_, i) => (
      <MovieCardSkeleton key={i} />
    ))}
  </div>
);

// Video Player Skeleton
export const VideoPlayerSkeleton: React.FC = () => (
  <div className="bg-gray-800 rounded-xl overflow-hidden animate-pulse">
    <div className="aspect-video bg-gray-700 relative overflow-hidden flex items-center justify-center">
      <div className="absolute inset-0 shimmer" />
      {/* Play button icon */}
      <div className="w-20 h-20 rounded-full bg-gray-600 flex items-center justify-center relative z-10">
        <svg className="w-10 h-10 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
          <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
        </svg>
      </div>
    </div>
    {/* Controls skeleton */}
    <div className="p-4 space-y-3">
      <div className="bg-gray-700 h-2 rounded-full relative overflow-hidden">
        <div className="absolute inset-0 shimmer" />
      </div>
      <div className="flex justify-between">
        <div className="flex gap-2">
          <div className="bg-gray-700 h-8 w-8 rounded relative overflow-hidden">
            <div className="absolute inset-0 shimmer" />
          </div>
          <div className="bg-gray-700 h-8 w-20 rounded relative overflow-hidden">
            <div className="absolute inset-0 shimmer" />
          </div>
        </div>
        <div className="bg-gray-700 h-8 w-8 rounded relative overflow-hidden">
          <div className="absolute inset-0 shimmer" />
        </div>
      </div>
    </div>
  </div>
);

// List Item Skeleton (for watchlist, etc.)
export const ListItemSkeleton: React.FC = () => (
  <div className="flex gap-4 p-4 bg-gray-800 rounded-xl animate-pulse">
    {/* Thumbnail */}
    <div className="bg-gray-700 w-24 h-36 rounded-lg flex-shrink-0 relative overflow-hidden">
      <div className="absolute inset-0 shimmer" />
    </div>
    {/* Content */}
    <div className="flex-1 space-y-3">
      <div className="bg-gray-700 h-5 rounded w-3/4 relative overflow-hidden">
        <div className="absolute inset-0 shimmer" />
      </div>
      <div className="bg-gray-700 h-4 rounded w-1/2 relative overflow-hidden">
        <div className="absolute inset-0 shimmer" />
      </div>
      <div className="bg-gray-700 h-3 rounded w-full relative overflow-hidden">
        <div className="absolute inset-0 shimmer" />
      </div>
    </div>
  </div>
);

export default {
  Skeleton,
  MovieCardSkeleton,
  MovieDetailSkeleton,
  CarouselSkeleton,
  SearchResultsSkeleton,
  VideoPlayerSkeleton,
  ListItemSkeleton
};
