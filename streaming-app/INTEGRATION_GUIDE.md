# Integration Guide - Phase 1 Features

This guide shows you how to integrate the new Phase 1 features into existing pages.

## Quick Reference

| Feature | Component | Usage Location |
|---------|-----------|----------------|
| Skeleton Loaders | `SkeletonLoader.tsx` | Replace all loading spinners |
| Mobile Bottom Nav | `MobileBottomNav.tsx` | Already in `App.tsx` ✅ |
| Request Content | `RequestContentButton.tsx` | Movie/Series detail pages when unavailable |
| Source Health | `SourceHealthIndicator.tsx` | Video player source selection |
| Keyboard Shortcuts | `useKeyboardShortcuts.ts` | Video players |
| Error Boundary | `ErrorBoundaryWithRetry.tsx` | Already in `App.tsx` ✅ |
| Optimized Images | `imageUtils.ts` | All TMDB image references |

---

## 1. Replace Loading Spinners with Skeletons

### HomePage.tsx

**Before**:
```tsx
if (loading) {
  return (
    <div className="text-center py-20">
      <div className="spinner"></div>
      <p>Loading amazing content...</p>
    </div>
  );
}
```

**After**:
```tsx
import { CarouselSkeleton } from '../components/SkeletonLoader';

if (loading) {
  return (
    <div className="py-8">
      <CarouselSkeleton count={8} />
      <CarouselSkeleton count={8} />
      <CarouselSkeleton count={8} />
    </div>
  );
}
```

### MovieDetailPage.tsx

**Before**:
```tsx
if (loading) {
  return <div className="spinner">Loading...</div>;
}
```

**After**:
```tsx
import { MovieDetailSkeleton } from '../components/SkeletonLoader';

if (loading) {
  return <MovieDetailSkeleton />;
}
```

### SearchResultsPage.tsx

**Before**:
```tsx
{loading && <div className="spinner">Searching...</div>}
```

**After**:
```tsx
import { SearchResultsSkeleton } from '../components/SkeletonLoader';

{loading && <SearchResultsSkeleton />}
```

---

## 2. Add Request Content Button

### MovieDetailPage.tsx

Find where sources are empty or video not available, add:

```tsx
import RequestContentButton from '../components/RequestContentButton';

// Inside your component, after checking if no sources available
{(!streamingSources || streamingSources.length === 0) && movie && (
  <div className="mb-8 text-center">
    <p className="text-gray-400 mb-4">
      This movie is not yet available on our platform.
    </p>
    <RequestContentButton
      tmdbId={movie.tmdbId || movie.id}
      title={movie.title}
      type="movie"
      year={movie.year}
    />
  </div>
)}
```

### SeriesDetailPage.tsx

Similar integration for TV shows:

```tsx
{(!episodeAvailable) && (
  <RequestContentButton
    tmdbId={series.tmdbId || series.id}
    title={`${series.title} S${season}E${episode}`}
    type="tv"
  />
)}
```

---

## 3. Add Source Health Indicators

### SimpleVideoPlayer.tsx

Update source selection buttons to include health indicators:

```tsx
import { CompactSourceHealth } from '../components/SourceHealthIndicator';

// In your source buttons render
<div className="flex gap-2 flex-wrap">
  {sources.map((source) => (
    <button
      key={source.name}
      onClick={() => switchSource(source)}
      className={`px-4 py-2 rounded-xl ${
        currentSource?.name === source.name
          ? 'bg-primary text-white'
          : 'bg-gray-700 text-gray-300'
      }`}
    >
      {source.provider}
      <CompactSourceHealth
        sourceName={source.provider}
        sourceUrl={source.url}
      />
    </button>
  ))}
</div>
```

Or use the full indicator above source selection:

```tsx
import SourceHealthIndicator from '../components/SourceHealthIndicator';

<div className="mb-4">
  <h3>Current Source:</h3>
  <SourceHealthIndicator
    sourceName={currentSource.provider}
    sourceUrl={currentSource.url}
  />
</div>
```

---

## 4. Integrate Keyboard Shortcuts

### SimpleVideoPlayer.tsx

Add keyboard shortcuts to existing player:

```tsx
import { useKeyboardShortcuts, KeyboardShortcutsHelp } from '../hooks/useKeyboardShortcuts';

const SimpleVideoPlayer = ({ sources, movieTitle }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [showHelp, setShowHelp] = useState(false);

  // Enable keyboard shortcuts
  useKeyboardShortcuts({
    videoElement: iframeRef.current,
    onFullscreen: () => {
      if (iframeRef.current) {
        iframeRef.current.requestFullscreen();
      }
    },
    enabled: true
  });

  return (
    <div>
      {/* Video player */}
      <iframe ref={iframeRef} src={currentSource.url} />

      {/* Controls */}
      <div className="flex justify-between items-center mt-4">
        <div className="flex gap-2">
          {/* Existing controls */}
        </div>

        {/* Keyboard shortcuts help button */}
        <button
          onClick={() => setShowHelp(!showHelp)}
          className="text-gray-400 hover:text-white"
          title="Keyboard Shortcuts"
        >
          ⌨️
        </button>
      </div>

      {/* Keyboard shortcuts help panel */}
      {showHelp && (
        <KeyboardShortcutsHelp className="mt-4" />
      )}
    </div>
  );
};
```

---

## 5. Optimize TMDB Images

### Replace all TMDB image URLs

**Find all instances like**:
```tsx
<img src={`https://image.tmdb.org/t/p/original${posterPath}`} />
```

**Replace with**:
```tsx
import { getTMDBPosterUrl } from '../utils/imageUtils';

<img src={getTMDBPosterUrl(posterPath, 'medium')} />
```

### MovieCarousel.tsx

```tsx
import { getTMDBPosterUrl } from '../utils/imageUtils';

{content.map((item) => (
  <div key={item.id}>
    <img
      src={getTMDBPosterUrl(item.poster, 'small')}  // Use 'small' for carousel cards
      alt={item.title}
      loading="lazy"
    />
  </div>
))}
```

### MovieDetailPage.tsx

```tsx
import { getTMDBPosterUrl, getTMDBBackdropUrl } from '../utils/imageUtils';

// Poster
<img src={getTMDBPosterUrl(movie.poster, 'large')} />  // Use 'large' for detail pages

// Backdrop
<div
  style={{
    backgroundImage: `url(${getTMDBBackdropUrl(movie.backdrop, 'large')})`
  }}
/>
```

### Optimal Size Guide

| Usage | Size | TMDB Width | Bandwidth Savings |
|-------|------|------------|-------------------|
| Carousel cards | `small` | w300 | 85% vs original |
| Search results | `medium` | w500 | 75% vs original |
| Detail page posters | `large` | w780 | 60% vs original |
| Thumbnails | `small` | w185 | 90% vs original |
| Hero backdrops | `large` | w1280 | 50% vs original |

---

## 6. Mobile Bottom Nav Styling

The mobile bottom nav is already integrated into `App.tsx`. To ensure content isn't hidden:

### Adjust page padding on mobile

```tsx
// Add bottom padding on mobile to prevent content hiding behind nav
<main className="container mx-auto px-4 py-8 pb-20 md:pb-8">
  {/* Content */}
</main>
```

The `MobileBottomNav` component already includes a spacer div, but additional padding ensures smooth scrolling.

---

## 7. Testing Checklist

After integrating features, test:

- [ ] **Skeleton loaders** show on initial page load
- [ ] **Mobile bottom nav** appears on mobile (< 768px width)
- [ ] **Mobile bottom nav** watchlist badge updates when items added/removed
- [ ] **Request button** stores requests in localStorage
- [ ] **Request button** shows "Submitted" after clicking
- [ ] **Source health indicators** show correct status (green/yellow/red)
- [ ] **Keyboard shortcuts** work in video player:
  - [ ] Space/K plays/pauses
  - [ ] F toggles fullscreen
  - [ ] Arrow keys seek forward/backward
- [ ] **Error boundary** catches errors and shows retry options
- [ ] **Optimized images** load faster (check network tab)
- [ ] **Images** use appropriate sizes (w300 for cards, w500 for details)

---

## 8. Performance Verification

### Check Image Optimization

Open DevTools Network tab and verify:

**Before**:
- Carousel card images: ~800KB each (original)
- Total carousel: ~6.4MB (8 cards)

**After**:
- Carousel card images: ~120KB each (w300)
- Total carousel: ~960KB (8 cards)

**Savings**: 85% bandwidth reduction ✅

### Check Loading Performance

1. Clear browser cache
2. Navigate to homepage
3. Observe skeleton loaders appear instantly
4. Content fades in smoothly when loaded

### Mobile Navigation

1. Resize browser to mobile (< 768px)
2. Verify bottom nav appears
3. Tap different sections
4. Verify active state changes
5. Add item to watchlist
6. Verify badge count updates

---

## 9. Common Integration Patterns

### Loading State Pattern

```tsx
const [data, setData] = useState(null);
const [loading, setLoading] = useState(true);

useEffect(() => {
  loadData();
}, []);

const loadData = async () => {
  setLoading(true);
  try {
    const result = await fetchData();
    setData(result);
  } catch (error) {
    // Error handling
  } finally {
    setLoading(false);
  }
};

return (
  <>
    {loading && <MovieDetailSkeleton />}
    {!loading && data && <Content data={data} />}
    {!loading && !data && <ErrorState />}
  </>
);
```

### Image Loading Pattern

```tsx
import { getTMDBPosterUrl } from '../utils/imageUtils';

<img
  src={getTMDBPosterUrl(posterPath, 'medium')}
  alt={title}
  loading="lazy"
  className="w-full h-auto rounded-xl"
  onError={(e) => {
    // Fallback image
    e.currentTarget.src = '/placeholder-poster.jpg';
  }}
/>
```

---

## 10. Next Steps

After integrating Phase 1 features:

1. **Test on real devices** (iOS, Android)
2. **Measure performance** (Lighthouse, WebPageTest)
3. **Collect user feedback** on new features
4. **Monitor error rates** via Error Boundary analytics
5. **Track image bandwidth** savings
6. **Analyze mobile navigation** usage

Then proceed to **Phase 2** for:
- Backend for content requests
- Search history with suggestions
- User accounts & profiles
- Advanced analytics dashboard

---

## Support

If you encounter issues integrating these features:

1. Check component props in TypeScript definitions
2. Review examples in this guide
3. Check browser console for errors
4. Verify imports are correct
5. Ensure all dependencies are installed

Happy integrating! 🚀
