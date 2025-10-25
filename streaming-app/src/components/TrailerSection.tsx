import React, { useState, useEffect } from 'react';

interface TrailerSectionProps {
  tmdbId: string;
  title: string;
  type?: 'movie' | 'tv';
}

interface Trailer {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string;
}

const TrailerSection: React.FC<TrailerSectionProps> = ({ tmdbId, title, type = 'movie' }) => {
  const [trailers, setTrailers] = useState<Trailer[]>([]);
  const [selectedTrailer, setSelectedTrailer] = useState<Trailer | null>(null);
  const [loading, setLoading] = useState(true);
  const [iframeLoading, setIframeLoading] = useState(true);

  useEffect(() => {
    const fetchTrailers = async () => {
      try {
        const apiKey = '87c9faf23ab25ddb9721b7f23f0c2579';
        const response = await fetch(
          `https://api.themoviedb.org/3/${type}/${tmdbId}/videos?api_key=${apiKey}`
        );
        const data = await response.json();
        
        // * Filter for YouTube trailers only
        const youtubeTrailers = data.results?.filter(
          (video: Trailer) => video.site === 'YouTube' && (video.type === 'Trailer' || video.type === 'Teaser')
        ) || [];
        
        setTrailers(youtubeTrailers);
        if (youtubeTrailers.length > 0) {
          setSelectedTrailer(youtubeTrailers[0]);
          setIframeLoading(true);
        }
      } catch (error) {
        console.error('Failed to fetch trailers:', error);
      } finally {
        setLoading(false);
      }
    };

    if (tmdbId) {
      fetchTrailers();
    }
  }, [tmdbId, type]);

  // Reset iframe loading when selected trailer changes
  useEffect(() => {
    setIframeLoading(true);
  }, [selectedTrailer?.id]);

  if (loading || trailers.length === 0) {
    return null; // Don't show anything if no trailers
  }

  return (
    <div className="mb-6">
      <h2 className="text-xl font-bold text-white mb-3 flex items-center gap-2">
        <span>🎬</span>
        Trailers & Clips
      </h2>

      <div className="bg-dark-secondary rounded-lg overflow-hidden border border-white/10">
        {/* Main Trailer - Optimized Size */}
        {selectedTrailer && (
          <div className="relative group">
            {/* Loading overlay */}
            {iframeLoading && (
              <div className="absolute inset-0 bg-dark-secondary/80 flex items-center justify-center z-10 rounded-t-lg">
                <div className="flex flex-col items-center gap-2">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-gray-400 text-sm">Loading trailer...</p>
                </div>
              </div>
            )}

            {/* Desktop: 16:9 aspect ratio but constrained height */}
            <div className="hidden md:block">
              <div className="aspect-video max-h-80 relative">
                <iframe
                  src={`https://www.youtube.com/embed/${selectedTrailer.key}?rel=0&modestbranding=1&autohide=1&showinfo=0`}
                  title={selectedTrailer.name}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full rounded-t-lg"
                  loading="lazy"
                  onLoad={() => setIframeLoading(false)}
                  onError={() => setIframeLoading(false)}
                />
              </div>
            </div>

            {/* Mobile: 16:9 but smaller height */}
            <div className="md:hidden">
              <div className="aspect-video max-h-48 relative">
                <iframe
                  src={`https://www.youtube.com/embed/${selectedTrailer.key}?rel=0&modestbranding=1&autohide=1&showinfo=0`}
                  title={selectedTrailer.name}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full rounded-t-lg"
                  loading="lazy"
                  onLoad={() => setIframeLoading(false)}
                  onError={() => setIframeLoading(false)}
                />
              </div>
            </div>
          </div>
        )}

        {/* Watch on YouTube button */}
        <div className="flex justify-center p-3 bg-dark/50 border-t border-white/10">
          <a
            href={`https://www.youtube.com/watch?v=${selectedTrailer?.key}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
            </svg>
            Watch on YouTube
          </a>
        </div>

        {/* Trailer Selector - Compact */}
        {trailers.length > 1 && (
          <div className="p-3 bg-dark/50">
            <div className="flex gap-2 overflow-x-auto scrollbar-thin scrollbar-thumb-primary scrollbar-track-dark">
              {trailers.map((trailer) => (
                <button
                  key={trailer.id}
                  onClick={() => {
                  setSelectedTrailer(trailer);
                  setIframeLoading(true);
                }}
                  className={`flex-shrink-0 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-300 whitespace-nowrap ${
                    selectedTrailer?.id === trailer.id
                      ? 'bg-primary text-white shadow-lg shadow-primary/30'
                      : 'bg-white/10 text-gray-400 hover:bg-white/20 hover:text-white'
                  }`}
                >
                  {trailer.name.length > 25 ? `${trailer.name.substring(0, 25)}...` : trailer.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TrailerSection;






















