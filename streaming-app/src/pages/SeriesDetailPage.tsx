import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { TVSeries, Season } from '../types/Series';
import { fetchSeriesDetails } from '../services/seriesService';
import { getSeriesWatchProgress, getNextEpisode, updateSeriesTotalEpisodes } from '../services/watchProgressService';
import SimpleVideoPlayer from '../components/SimpleVideoPlayer';
import SupportBanner from '../components/SupportBanner';
import EnhancedSEO from '../components/EnhancedSEO';
import StarRating from '../components/StarRating';
import ReviewSystem from '../components/ReviewSystem';
import RecommendationsSection from '../components/RecommendationsSection';
import VpnAffiliateBanner from '../components/VpnAffiliateBanner';
import TrailerSection from '../components/TrailerSection';
import ShareButton from '../components/ShareButton';
import Breadcrumb from '../components/Breadcrumb';
import { analyticsService } from '../services/analyticsService';
import { enhancedWatchProgressService } from '../services/enhancedWatchProgressService';
import { watchlistService } from '../services/watchlistService';
import { videoSourceService } from '../services/videoSourceService';

const SeriesDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [series, setSeries] = useState<TVSeries | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSeason, setSelectedSeason] = useState<number>(1);
  const [selectedEpisode, setSelectedEpisode] = useState<number | null>(null);
  const [showPlayer, setShowPlayer] = useState(false);
  const [watchProgress, setWatchProgress] = useState<any>(null);
  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const [episodeSources, setEpisodeSources] = useState<any[]>([]);
  
  // * Extract numeric TMDB ID from URL parameter (e.g., "255859-wayward" -> "255859")
  const tmdbId = id ? id.split('-')[0] : '';

  useEffect(() => {
    if (id) {
      loadSeriesDetails(id);
    }
  }, [id]);

  useEffect(() => {
    if (series) {
      // Get watch progress for this series
      const progress = getSeriesWatchProgress(series.id);
      setWatchProgress(progress);
      
      // Update total episodes in progress tracking
      updateSeriesTotalEpisodes(series.id, series.numberOfEpisodes);
      
      // Set default season based on watch progress or start from season 1
      if (progress && progress.lastWatchedSeason) {
        setSelectedSeason(progress.lastWatchedSeason);
      } else {
        setSelectedSeason(1);
      }
    }
  }, [series]);

  // * Load episode sources when season/episode changes
  useEffect(() => {
    if (series && selectedSeason && selectedEpisode && id) {
      loadEpisodeSources();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [series, selectedSeason, selectedEpisode, id]);

  // * Generate streaming sources for current episode (with FileMoon priority)
  const loadEpisodeSources = async () => {
    if (!series || !selectedSeason || !selectedEpisode || !id) return;
    
    const sources = [];
    
    // * 1. TRY MonsterMunchers FileMoon FIRST (self-hosted, Premium HD)
    console.log(`🔍 Loading sources for ${series.title} S${selectedSeason}E${selectedEpisode} (TMDB: ${tmdbId})`);
    
    try {
      const mmSource = await videoSourceService.getMonsterMunchersSeriesSource(
        tmdbId,
        selectedSeason,
        selectedEpisode
      );
      if (mmSource) {
        sources.push(mmSource);
        console.log(`✅ MonsterMunchers source found for S${selectedSeason}E${selectedEpisode}:`, mmSource.url);
      } else {
        console.log(`⚠️ No MonsterMunchers source available for S${selectedSeason}E${selectedEpisode}`);
      }
    } catch (error) {
      console.log('⚠️ MonsterMunchers source check failed:', error);
    }
    
    // * 2-6. Add external sources as fallback
    sources.push(
      {
        name: 'vidking',
        url: `https://www.vidking.net/embed/tv/${tmdbId}/${selectedSeason}/${selectedEpisode}`,
        provider: sources.length > 0 ? 'Vidking (HD) - Backup' : 'Vidking (HD) - Primary'
      },
      {
        name: 'vidzee',
        url: `https://player.vidzee.wtf/embed/tv/${tmdbId}/${selectedSeason}/${selectedEpisode}`,
        provider: 'VidZee (HD) - Secondary'
      },
      {
        name: 'movies111',
        url: `https://111movies.com/tv/${tmdbId}/season/${selectedSeason}/episode/${selectedEpisode}`,
        provider: '111Movies - Tertiary'
      },
      {
        name: 'vidlink',
        url: `https://vidlink.pro/tv/${series.imdbId ? series.imdbId.replace('tt', '') : tmdbId}/${selectedSeason}/${selectedEpisode}`,
        provider: 'VidLink - Quaternary'
      },
      {
        name: 'mapple',
        url: `https://mappletv.uk/watch/tv/${tmdbId}-${selectedSeason}-${selectedEpisode}?autoPlay=true`,
        provider: 'Mapple (4K) - Quinary'
      }
    );
    
    setEpisodeSources(sources);
    
    console.log(`📺 Generated ${sources.length} sources for S${selectedSeason}E${selectedEpisode}:`, sources.map(s => ({
      name: s.name,
      provider: s.provider,
      hasUrl: !!s.url
    })));
    
    // * Check if MonsterMunchers is first (should be default)
    if (sources.length > 0) {
      const firstSource = sources[0];
      if (firstSource.name === 'monstermunchers-filemoon') {
        console.log('👑 MonsterMunchers is FIRST source (default) ✅');
      } else {
        console.log(`⚠️ MonsterMunchers is NOT first source. First is: ${firstSource.name}`);
      }
      
      // * Additional debugging: Check if MonsterMunchers is anywhere in the sources
      const mmSource = sources.find(s => s.name === 'monstermunchers-filemoon');
      if (mmSource) {
        console.log('🔍 MonsterMunchers found in sources at position:', sources.indexOf(mmSource));
        console.log('🔍 MonsterMunchers URL:', mmSource.url);
      } else {
        console.log('❌ MonsterMunchers NOT found in sources array');
      }
    }
  };

  const loadSeriesDetails = async (seriesId: string) => {
    try {
      setLoading(true);
      setError(null);
      console.log('📺 Loading series details for:', seriesId);
      
      const seriesData = await fetchSeriesDetails(seriesId);
      if (seriesData) {
        console.log('📺 Received series data:', seriesData);
        console.log('📺 Series ID from URL:', seriesId);
        console.log('📺 Series tmdbId from data:', seriesData.tmdbId);
        setSeries(seriesData);
        // Check if in watchlist
        setIsInWatchlist(watchlistService.isInWatchlist(parseInt(seriesId), 'tv'));
      } else {
        setError('Series not found');
      }
    } catch (err) {
      setError('Failed to load series details. Please try again.');
      console.error('Error loading series details:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleEpisodeSelect = (seasonNumber: number, episodeNumber: number) => {
    setSelectedSeason(seasonNumber);
    setSelectedEpisode(episodeNumber);
    setShowPlayer(true);
    
    // Scroll to player after a short delay to ensure it's rendered
    setTimeout(() => {
      const playerElement = document.getElementById('episode-player');
      if (playerElement) {
        playerElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  const handleContinueWatching = () => {
    if (series && watchProgress) {
      const nextEpisode = getNextEpisode(series.id, series.seasons);
      if (nextEpisode) {
        handleEpisodeSelect(nextEpisode.season, nextEpisode.episode);
      }
    }
  };

  // Toggle watchlist
  const handleWatchlistToggle = () => {
    if (!series || !id) return;
    
    const seriesId = parseInt(tmdbId);
    
    if (isInWatchlist) {
      watchlistService.removeFromWatchlist(seriesId, 'tv');
      setIsInWatchlist(false);
    } else {
      watchlistService.addToWatchlist({
        id: seriesId,
        title: series.title,
        type: 'tv',
        posterPath: String(series.poster),
        rating: typeof series.rating === 'number' ? series.rating : undefined,
        releaseDate: String(series.year),
        overview: series.plot,
      });
      setIsInWatchlist(true);
    }
  };

  const renderStars = (rating: number) => {
    const safeRating = typeof rating === 'number' ? rating : 0;
    const stars = Math.floor(safeRating / 2);
    return '★'.repeat(stars);
  };

  const getCurrentSeason = (): Season | null => {
    if (!series) return null;
    return series.seasons.find(s => s.seasonNumber === selectedSeason) || null;
  };

  const getEpisodeProgress = (seasonNumber: number, episodeNumber: number) => {
    if (!watchProgress) return null;
    return watchProgress.episodes?.find(
      (ep: any) => ep.seasonNumber === seasonNumber && ep.episodeNumber === episodeNumber
    );
  };

  // Track page view - Must be before early returns
  useEffect(() => {
    if (series) {
      analyticsService.trackPageView(
        `TV Series: ${series.title}`,
        `/series/${id}`,
        series.tmdbId || tmdbId || '',
        series.title
      );
    }
  }, [series, id]);

  if (loading) {
    return (
      <div className="text-center py-20">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        <p className="mt-4 text-xl text-gray-300">Loading series details...</p>
      </div>
    );
  }

  if (error || !series) {
    return (
      <div className="text-center py-20">
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-8 max-w-md mx-auto">
          <h3 className="text-2xl font-bold text-red-400 mb-4">Error</h3>
          <p className="text-gray-300 mb-6">{error || 'Series not found'}</p>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-3 bg-primary text-white font-semibold rounded-xl hover:bg-primary/80 transition-colors"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const currentSeason = getCurrentSeason();

  return (
    <>
      {/* Enhanced SEO */}
      {series && (
        <EnhancedSEO
          series={{
            id: series.id,
            title: series.title,
            year: series.year,
            plot: series.plot || '',
            genre: series.genre || '',
            rating: series.rating || 0,
            poster: series.poster || '',
            backdrop: series.backdrop || '',
            tmdbId: series.tmdbId || id || '',
            imdbId: series.imdbId,
            country: series.country,
            language: series.language,
            director: series.director,
            cast: series.cast || [],
            duration: series.duration,
            numberOfSeasons: series.numberOfSeasons || 0,
            numberOfEpisodes: series.numberOfEpisodes || 0,
            status: series.status,
            firstAirDate: series.firstAirDate,
            lastAirDate: series.lastAirDate,
            networks: series.networks,
            // Additional fields for compatibility
            overview: series.plot,
            genres: series.genre ? [{ name: series.genre }] : [],
            crew: series.director ? [{ name: series.director, job: 'Director' }] : [],
            createdBy: []
          }}
          season={selectedSeason}
          episode={selectedEpisode || undefined}
        />
      )}

      {/* Hidden H1 for SEO */}
      {series && (
        <div style={{ display: 'none' }}>
          <h1>Watch FREE {series.title} Full Episodes HD Online on MonsterMunchers</h1>
        </div>
      )}

      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900" style={{marginTop: '80px'}}>
        <div className="container mx-auto px-4 py-8 max-w-full">
          {/* Breadcrumb Navigation */}
          {series && (
            <Breadcrumb
              items={[
                { label: 'Home', path: '/' },
                { label: 'TV Series', path: '/series' },
                { label: series.title }
              ]}
            />
          )}
          
          {/* Back Button */}
          <div className="mb-6">
            <button
              onClick={() => navigate('/series')}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white hover:bg-white/20 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span>Back to Series</span>
            </button>
          </div>

          {/* Series Hero Section */}
          <div 
            className="relative min-h-[60vh] rounded-2xl overflow-hidden mb-8"
            style={{
              backgroundImage: `linear-gradient(rgba(0,0,0,0.7), rgba(0,0,0,0.7)), url('${series.backdrop || series.poster}')`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat'
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
            
            <div className="relative z-10 p-8 h-full flex items-center">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 w-full">
                {/* Series Poster */}
                <div className="lg:col-span-1 flex justify-center lg:justify-start">
                  <img
                    src={series.poster}
                    alt={series.title}
                    className="w-full max-w-sm rounded-xl shadow-2xl"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjgwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDI4MCA0MDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyODAiIGhlaWdodD0iNDAwIiBmaWxsPSIjMzM0MTU1Ii8+Cjx0ZXh0IHg9IjE0MCIgeT0iMjAwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOTRBM0I4IiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiPk5vIEltYWdlPC90ZXh0Pgo8L3N2Zz4K';
                    }}
                  />
                </div>

                {/* Series Info */}
                <div className="lg:col-span-2 text-white">
                  <div className="flex items-start gap-4 mb-4">
                    <h1 className="text-4xl md:text-6xl font-bold flex-1">{series.title}</h1>
                    
                    {/* Watchlist Button */}
                    <button
                      onClick={handleWatchlistToggle}
                      className="flex-shrink-0 bg-white/10 hover:bg-white/20 backdrop-blur-sm px-6 py-3 rounded-xl font-semibold transition-all duration-300 hover:scale-105 flex items-center gap-2 group border border-white/20"
                      aria-label={isInWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
                    >
                      {isInWatchlist ? (
                        <>
                          <svg className="w-6 h-6 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                          </svg>
                          <span className="hidden md:inline">In Watchlist</span>
                        </>
                      ) : (
                        <>
                          <svg className="w-6 h-6 text-white group-hover:text-red-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                          </svg>
                          <span className="hidden md:inline">Add to Watchlist</span>
                        </>
                      )}
                    </button>
                  </div>
                  
                  <div className="flex items-center gap-4 mb-6 flex-wrap">
                    <span className="bg-white/20 px-4 py-2 rounded-lg font-semibold">
                      {series.year}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-yellow-400 text-xl">{renderStars(series.rating)}</span>
                      <span className="text-xl font-semibold">{typeof series.rating === 'number' ? series.rating : 0}/10</span>
                    </div>
                    <span className="bg-white/20 px-4 py-2 rounded-lg font-semibold">
                      {series.status}
                    </span>
                    <span className="bg-white/20 px-4 py-2 rounded-lg font-semibold">
                      {series.numberOfSeasons} Season{series.numberOfSeasons > 1 ? 's' : ''}
                    </span>
                  </div>

                  {/* Series Description */}
                  <div className="mb-8 max-w-3xl">
                    <h3 className="text-xl font-semibold text-white mb-4">About {series.title}</h3>
                    <p className="text-lg text-gray-200 leading-relaxed mb-4">
                      {series.plot}
                    </p>
                  </div>

                  {/* Series Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                    {series.director && (
                      <div className="bg-white/10 p-4 rounded-lg">
                        <strong className="text-primary block mb-2">Creator/Director</strong>
                        <span className="text-gray-200">{series.director}</span>
                      </div>
                    )}
                    
                    {series.cast && series.cast.length > 0 && (
                      <div className="bg-white/10 p-4 rounded-lg">
                        <strong className="text-primary block mb-2">Cast</strong>
                        <span className="text-gray-200">{series.cast.slice(0, 4).join(', ')}</span>
                      </div>
                    )}
                    
                    <div className="bg-white/10 p-4 rounded-lg">
                      <strong className="text-primary block mb-2">Genre</strong>
                      <span className="text-gray-200">{series.genre}</span>
                    </div>
                    
                    {series.networks && series.networks.length > 0 && (
                      <div className="bg-white/10 p-4 rounded-lg">
                        <strong className="text-primary block mb-2">Network</strong>
                        <span className="text-gray-200">{series.networks.join(', ')}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Watch Progress */}
          {watchProgress && (
            <div className="mb-8">
              <h3 className="text-xl font-semibold text-white mb-3">Your Progress</h3>
              <div className="bg-white/10 rounded-xl p-6 border border-white/20">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-primary font-semibold">Overall Progress</span>
                  <span className="text-white font-semibold">{watchProgress.totalWatchedEpisodes}/{series.numberOfEpisodes} episodes</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-3 mb-2">
                  <div 
                    className="bg-gradient-to-r from-primary to-secondary h-3 rounded-full transition-all duration-500"
                    style={{ width: `${watchProgress.completionPercentage}%` }}
                  ></div>
                </div>
                <span className="text-gray-400 text-sm">{watchProgress.completionPercentage.toFixed(0)}% Complete</span>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-4 mb-8 flex-wrap">
            {watchProgress && getNextEpisode(series.id, series.seasons) ? (
              <button
                onClick={handleContinueWatching}
                className="px-6 py-3 bg-gradient-to-r from-primary to-secondary text-white font-semibold rounded-xl hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-primary/50"
              >
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  <span>Continue Watching</span>
                </div>
              </button>
            ) : (
              <button
                onClick={() => handleEpisodeSelect(1, 1)}
                className="px-6 py-3 bg-gradient-to-r from-primary to-secondary text-white font-semibold rounded-xl hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-primary/50"
              >
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  <span>Start Watching</span>
                </div>
              </button>
            )}
          </div>

          {/* Episode Player */}
          {showPlayer && selectedEpisode && currentSeason && (
            <div id="episode-player" className="mb-8">
              <h3 className="text-2xl font-bold text-white mb-4">
                Now Playing: S{selectedSeason}E{selectedEpisode} - {currentSeason.episodes.find(ep => ep.episodeNumber === selectedEpisode)?.title || `Episode ${selectedEpisode}`}
              </h3>
              <SimpleVideoPlayer 
            key={`${tmdbId}-s${selectedSeason}-e${selectedEpisode}`}
            sources={episodeSources.length > 0 ? episodeSources : [
              // * Fallback sources - will be replaced when loadEpisodeSources() completes
              {
                name: 'vidking',
                url: `https://www.vidking.net/embed/tv/${tmdbId}/${selectedSeason}/${selectedEpisode}`,
                provider: 'Vidking (HD) - Loading...'
              },
              {
                name: 'vidzee',
                url: `https://player.vidzee.wtf/embed/tv/${tmdbId}/${selectedSeason}/${selectedEpisode}`,
                provider: 'VidZee (HD) - Loading...'
              },
              {
                name: 'movies111',
                url: `https://111movies.com/tv/${tmdbId}/season/${selectedSeason}/episode/${selectedEpisode}`,
                provider: '111Movies - Loading...'
              },
              {
                name: 'vidlink',
                url: `https://vidlink.pro/tv/${series.imdbId ? series.imdbId.replace('tt', '') : tmdbId}/${selectedSeason}/${selectedEpisode}`,
                provider: 'VidLink - Loading...'
              },
              {
                name: 'mapple',
                url: `https://mappletv.uk/watch/tv/${tmdbId}-${selectedSeason}-${selectedEpisode}?autoPlay=true`,
                provider: 'Mapple (4K) - Loading...'
              }
            ]}
            movieTitle={`${series.title} - S${selectedSeason}E${selectedEpisode}`}
            tmdbId={tmdbId}
            type="tv"
            season={selectedSeason}
            episode={selectedEpisode}
            onPlayStart={() => {
              const episodeData = currentSeason.episodes.find(
                ep => ep.seasonNumber === selectedSeason && ep.episodeNumber === selectedEpisode
              );
              enhancedWatchProgressService.startTracking(
                tmdbId || '',
                series.title,
                'tv',
                'vidking', // Default source, will be updated by player
                selectedSeason,
                selectedEpisode,
                episodeData?.title || `Episode ${selectedEpisode}`,
                series.poster, // Poster URL
                series.backdrop // Backdrop URL
              );
            }}
              />
            </div>
          )}

          {/* Support Banner - Inline variant */}
          {showPlayer && selectedEpisode && (
            <SupportBanner 
              variant="inline" 
              message="💖 Enjoying this show? Support MonsterMunchers so we can keep improving!"
            />
          )}

          {/* Season Selection */}
          <div className="mb-8">
            <h3 className="text-2xl font-bold text-white mb-4">Select Season</h3>
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              {series.seasons.map((season) => (
                <button
                  key={season.seasonNumber}
                  onClick={() => {
                    setSelectedSeason(season.seasonNumber);
                    setSelectedEpisode(null);
                    setShowPlayer(false);
                  }}
                  className={`px-4 py-3 sm:px-6 sm:py-4 rounded-xl font-semibold transition-all duration-300 flex items-center justify-center ${
                    selectedSeason === season.seasonNumber
                      ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-lg scale-105'
                      : 'bg-white/10 text-gray-300 hover:bg-white/20 border border-white/20'
                  }`}
                >
                  {/* Show "S1" on mobile, "Season 1" on desktop */}
                  <span className="hidden sm:inline">Season {season.seasonNumber}</span>
                  <span className="sm:hidden">S{season.seasonNumber}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Episodes Grid */}
          {currentSeason && (
            <div className="mb-8">
              <h3 className="text-2xl font-bold text-white mb-4">
                Season {currentSeason.seasonNumber} Episodes ({currentSeason.episodeCount} episodes)
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {currentSeason.episodes.map((episode) => {
              const episodeProgress = getEpisodeProgress(episode.seasonNumber, episode.episodeNumber);
              const isWatched = episodeProgress && episodeProgress.progress >= 80;
              const isInProgress = episodeProgress && episodeProgress.progress > 0 && episodeProgress.progress < 80;
              const isCurrentlyPlaying = showPlayer && selectedSeason === episode.seasonNumber && selectedEpisode === episode.episodeNumber;
              
              return (
                <div
                  key={episode.id}
                  className={`bg-white/5 border rounded-lg overflow-hidden hover:bg-white/10 transition-all duration-300 cursor-pointer group relative ${
                    isCurrentlyPlaying 
                      ? 'border-primary shadow-lg shadow-primary/50 ring-2 ring-primary/50' 
                      : 'border-white/10'
                  }`}
                  onClick={() => handleEpisodeSelect(episode.seasonNumber, episode.episodeNumber)}
                >
                  {/* NOW PLAYING Banner - Absolute positioned over thumbnail */}
                  {isCurrentlyPlaying && (
                    <div className="absolute top-0 left-0 right-0 z-20 bg-gradient-to-r from-primary via-secondary to-primary bg-[length:200%_100%] animate-gradient px-3 py-1.5 flex items-center gap-2 shadow-lg">
                      <div className="flex items-center gap-1.5">
                        <div className="relative flex items-center justify-center">
                          <div className="absolute w-3 h-3 bg-red-500 rounded-full animate-ping"></div>
                          <div className="relative w-2 h-2 bg-red-500 rounded-full"></div>
                        </div>
                        <span className="text-white font-bold text-xs tracking-wider">NOW PLAYING</span>
                      </div>
                    </div>
                  )}
                  
                  {/* Episode Thumbnail */}
                  {episode.stillPath ? (
                    <div className="relative w-full aspect-video bg-dark-secondary max-h-32">
                      <img
                        src={episode.stillPath}
                        alt={episode.title}
                        className={`w-full h-full object-cover transition-all duration-300 ${
                          isCurrentlyPlaying ? 'brightness-110' : ''
                        }`}
                        loading="lazy"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                        }}
                      />
                      {/* Episode Number Overlay */}
                      <div className={`absolute top-2 left-2 w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-lg ${
                        isCurrentlyPlaying 
                          ? 'bg-red-500 animate-pulse' 
                          : 'bg-gradient-to-r from-primary to-secondary'
                      }`}>
                        {episode.episodeNumber}
                      </div>
                      {/* Play Button Overlay */}
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <div className="bg-primary/80 rounded-full p-3">
                          <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  ) : (
                    // Fallback if no thumbnail
                    <div className="relative w-full aspect-video bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center max-h-32">
                      <div className={`w-16 h-16 rounded-lg flex items-center justify-center text-white font-bold text-2xl shadow-lg ${
                        isCurrentlyPlaying 
                          ? 'bg-red-500 animate-pulse' 
                          : 'bg-gradient-to-r from-primary to-secondary'
                      }`}>
                        {episode.episodeNumber}
                      </div>
                      {/* Play Button Overlay */}
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <div className="bg-primary/80 rounded-full p-3">
                          <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {/* Episode Info */}
                  <div className="p-3">
                    <h4 className="text-white font-medium text-sm group-hover:text-primary transition-colors line-clamp-2 mb-2">
                      {episode.title}
                    </h4>
                    
                    <div className="flex items-center gap-2">
                      {isWatched && (
                        <span className="bg-green-500 text-white px-1.5 py-0.5 rounded text-xs font-medium">
                          ✓ Watched
                        </span>
                      )}
                      {isInProgress && (
                        <span className="bg-yellow-500 text-white px-1.5 py-0.5 rounded text-xs font-medium">
                          ● In Progress
                        </span>
                      )}
                      {episode.runtime && episode.runtime > 0 && (
                        <span className="text-gray-400 text-xs">
                          {episode.runtime}m
                        </span>
                      )}
                    </div>

                    {/* Progress Bar */}
                    {episodeProgress && episodeProgress.progress > 0 && (
                      <div className="mt-2">
                        <div className="w-full bg-gray-700 rounded-full h-1">
                          <div 
                            className="bg-gradient-to-r from-primary to-secondary h-1 rounded-full transition-all duration-500"
                            style={{ width: `${episodeProgress.progress}%` }}
                          ></div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
              })}
              </div>
            </div>
          )}

          {/* VPN Affiliate Banner */}
          <div className="mb-8">
            <VpnAffiliateBanner context="player" />
          </div>

          {/* Trailer Section */}
          <div className="mb-8">
            <TrailerSection 
              tmdbId={series.tmdbId || tmdbId || series.id}
              type="tv"
              title={series.title}
            />
          </div>

          {/* Share Button */}
          <div className="mb-8 flex justify-center">
            <ShareButton 
              title={series.title}
              url={`/series/${series.id}`}
              type="series"
            />
          </div>

          {/* Star Rating Section */}
          <div className="mb-8">
            <StarRating
              movieId={series.tmdbId || tmdbId || series.id}
              movieTitle={series.title}
              type="tv"
              size="lg"
            />
          </div>

          {/* Review System */}
          <div className="mb-8">
            <ReviewSystem
              movieId={series.tmdbId || tmdbId || series.id}
              movieTitle={series.title}
              type="tv"
            />
          </div>

          {/* Recommendations Section */}
          <div className="mb-8">
            <RecommendationsSection
              movieId={tmdbId || series.id}
              type="tv"
              title={series.title}
            />
          </div>

          {/* Donate Page Reference - Bottom of page */}
          <div className="mb-8">
            <div className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-2xl p-8 border border-purple-500/30 text-center">
              <h3 className="text-2xl font-bold text-white mb-3">💖 Love MonsterMunchers?</h3>
              <p className="text-gray-300 mb-6 max-w-2xl mx-auto">
                MonsterMunchers is completely free and ad-free. If you enjoy watching {series.title} and want to help us keep the lights on, consider supporting us!
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                <a
                  href="/donate"
                  className="px-8 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold rounded-xl hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-purple-500/50"
                >
                  ❤️ Support Us
                </a>
                <div className="text-sm text-gray-400">
                  <span className="block">Only <span className="text-primary font-semibold">£10/month</span> keeps us running</span>
                  <span className="block text-xs">Every donation helps! 🙏</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default SeriesDetailPage;
