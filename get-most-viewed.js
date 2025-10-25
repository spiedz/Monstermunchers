import Database from 'better-sqlite3';
const db = new Database('/root/filemoon-uploader/server/database/videos.db');

// Get date range for past week
const today = new Date();
const oneWeekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

console.log('📊 Most Viewed Series/Movies - Past Week Analysis');
console.log('📅 Date Range:', oneWeekAgo.toISOString().split('T')[0], 'to', today.toISOString().split('T')[0]);
console.log('');

// Get all completed videos (movies and series)
const completedVideos = db.prepare(`
  SELECT 
    id,
    title,
    type,
    tmdb_id,
    season,
    episode,
    embed_url,
    completed_at,
    file_size,
    file_code
  FROM videos 
  WHERE status = 'completed' 
    AND completed_at IS NOT NULL
  ORDER BY completed_at DESC
`).all();

console.log(`📺 Total Completed Videos: ${completedVideos.length}`);
console.log('');

// Separate movies and series
const movies = completedVideos.filter(v => v.type === 'movie' || v.type === null);
const series = completedVideos.filter(v => v.type === 'tv' || v.type === 'series');

console.log(`🎬 Movies: ${movies.length}`);
console.log(`📺 Series Episodes: ${series.length}`);
console.log('');

// Get unique series (group by tmdb_id)
const uniqueSeries = {};
series.forEach(episode => {
  if (!uniqueSeries[episode.tmdb_id]) {
    uniqueSeries[episode.tmdb_id] = {
      tmdb_id: episode.tmdb_id,
      title: episode.title,
      episode_count: 0,
      total_size_mb: 0,
      latest_episode: null,
      latest_completed: null
    };
  }
  
  uniqueSeries[episode.tmdb_id].episode_count++;
  uniqueSeries[episode.tmdb_id].total_size_mb += (episode.file_size || 0) / (1024 * 1024); // Convert bytes to MB
  
  if (!uniqueSeries[episode.tmdb_id].latest_completed || 
      episode.completed_at > uniqueSeries[episode.tmdb_id].latest_completed) {
    uniqueSeries[episode.tmdb_id].latest_completed = episode.completed_at;
    uniqueSeries[episode.tmdb_id].latest_episode = episode;
  }
});

const seriesList = Object.values(uniqueSeries);

console.log(`📺 Unique Series: ${seriesList.length}`);
console.log('');

// Sort by completion date (most recent first)
const recentMovies = movies
  .sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at))
  .slice(0, 10);

const recentSeries = seriesList
  .sort((a, b) => new Date(b.latest_completed) - new Date(a.latest_completed))
  .slice(0, 10);

console.log('🎬 TOP 10 MOST RECENT MOVIES:');
console.log('================================');
recentMovies.forEach((movie, index) => {
  const size = movie.file_size ? `${(movie.file_size / (1024 * 1024)).toFixed(1)} MB` : 'Unknown size';
  const quality = movie.file_code ? 'HD' : 'Unknown';
  const completed = new Date(movie.completed_at).toLocaleDateString();
  
  console.log(`${index + 1}. ${movie.title}`);
  console.log(`   TMDB ID: ${movie.tmdb_id}`);
  console.log(`   Size: ${size} | Quality: ${quality}`);
  console.log(`   Completed: ${completed}`);
  console.log(`   Embed URL: ${movie.embed_url ? 'Available' : 'Not available'}`);
  console.log('');
});

console.log('📺 TOP 10 MOST RECENT SERIES:');
console.log('================================');
recentSeries.forEach((series, index) => {
  const totalSize = series.total_size_mb ? `${(series.total_size_mb / 1024).toFixed(1)} GB` : 'Unknown size';
  const completed = new Date(series.latest_completed).toLocaleDateString();
  
  console.log(`${index + 1}. ${series.title}`);
  console.log(`   TMDB ID: ${series.tmdb_id}`);
  console.log(`   Episodes: ${series.episode_count} | Total Size: ${totalSize}`);
  console.log(`   Latest Episode: S${series.latest_episode.season}E${series.latest_episode.episode}`);
  console.log(`   Completed: ${completed}`);
  console.log(`   Embed URL: ${series.latest_episode.embed_url ? 'Available' : 'Not available'}`);
  console.log('');
});

// Get stats from the past week
console.log('📊 PAST WEEK STATISTICS:');
console.log('========================');

// Count videos completed in past week
const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
const recentMoviesCount = movies.filter(m => new Date(m.completed_at) >= weekAgo).length;
const recentSeriesCount = series.filter(s => new Date(s.completed_at) >= weekAgo).length;
const recentUniqueSeriesCount = seriesList.filter(s => new Date(s.latest_completed) >= weekAgo).length;

console.log(`🎬 Movies completed this week: ${recentMoviesCount}`);
console.log(`📺 Series episodes completed this week: ${recentSeriesCount}`);
console.log(`📺 New/updated series this week: ${recentUniqueSeriesCount}`);
console.log('');

// Show file sizes
const totalMovieSize = movies.reduce((sum, m) => sum + ((m.file_size || 0) / (1024 * 1024)), 0);
const totalSeriesSize = series.reduce((sum, s) => sum + ((s.file_size || 0) / (1024 * 1024)), 0);

console.log(`💾 Total movie storage: ${(totalMovieSize / 1024).toFixed(1)} GB`);
console.log(`💾 Total series storage: ${(totalSeriesSize / 1024).toFixed(1)} GB`);
console.log(`💾 Total storage: ${((totalMovieSize + totalSeriesSize) / 1024).toFixed(1)} GB`);
console.log('');

console.log('✅ Analysis complete!');
console.log('💡 Note: This shows the most recently completed uploads.');
console.log('   For actual viewing statistics, check your Nginx access logs or analytics dashboard.');

db.close();

