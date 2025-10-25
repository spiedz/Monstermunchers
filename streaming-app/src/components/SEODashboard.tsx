import React, { useState, useEffect } from 'react';

interface SEOData {
  title?: string;
  description?: string;
  keywords?: string;
  h1?: string;
  h2?: string[];
  imageCount?: number;
  linkCount?: number;
  wordCount?: number;
  loadTime?: number;
  lcp?: number;
  fid?: number;
  cls?: number;
}

interface SEODashboardProps {
  url?: string;
}

/**
 * SEO Performance Dashboard
 * Real-time SEO analysis and performance metrics
 */
export const SEODashboard: React.FC<SEODashboardProps> = ({ url }) => {
  const [seoData, setSeoData] = useState<SEOData>({});
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const analyzePage = () => {
      const title = document.title;
      const descriptionMeta = document.querySelector('meta[name="description"]') as HTMLMetaElement;
      const keywordsMeta = document.querySelector('meta[name="keywords"]') as HTMLMetaElement;
      const h1Elements = document.querySelectorAll('h1');
      const h2Elements = document.querySelectorAll('h2');
      const images = document.querySelectorAll('img');
      const links = document.querySelectorAll('a');
      const text = document.body.innerText || '';

      setSeoData({
        title,
        description: descriptionMeta?.content || '',
        keywords: keywordsMeta?.content || '',
        h1: h1Elements[0]?.textContent || '',
        h2: Array.from(h2Elements).map(h2 => h2.textContent || ''),
        imageCount: images.length,
        linkCount: links.length,
        wordCount: text.split(/\s+/).length,
      });

      // Get performance metrics
      if (window.performance) {
        const navigation = window.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
        setSeoData(prev => ({
          ...prev,
          loadTime: navigation.loadEventEnd - navigation.loadEventStart
        }));
      }
    };

    // Analyze page on load
    analyzePage();

    // Re-analyze when page changes
    const observer = new MutationObserver(() => {
      setTimeout(analyzePage, 100);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    return () => observer.disconnect();
  }, [url]);

  const getSEOScore = () => {
    let score = 0;
    let maxScore = 0;

    // Title check (20 points)
    maxScore += 20;
    if (seoData.title && seoData.title.length >= 30 && seoData.title.length <= 60) {
      score += 20;
    } else if (seoData.title && seoData.title.length > 0) {
      score += 10;
    }

    // Description check (20 points)
    maxScore += 20;
    if (seoData.description && seoData.description.length >= 120 && seoData.description.length <= 160) {
      score += 20;
    } else if (seoData.description && seoData.description.length > 0) {
      score += 10;
    }

    // H1 check (15 points)
    maxScore += 15;
    if (seoData.h1 && seoData.h1.length > 0) {
      score += 15;
    }

    // Image check (15 points)
    maxScore += 15;
    if (seoData.imageCount && seoData.imageCount > 0) {
      const imagesWithAlt = document.querySelectorAll('img[alt]').length;
      const altScore = Math.round((imagesWithAlt / seoData.imageCount) * 15);
      score += altScore;
    }

    // Performance check (30 points)
    maxScore += 30;
    if (seoData.loadTime && seoData.loadTime < 2000) {
      score += 30;
    } else if (seoData.loadTime && seoData.loadTime < 3000) {
      score += 20;
    } else if (seoData.loadTime && seoData.loadTime < 5000) {
      score += 10;
    }

    return maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600 bg-green-50 border-green-200';
    if (score >= 70) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    if (score >= 50) return 'text-orange-600 bg-orange-50 border-orange-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  const seoScore = getSEOScore();

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <button
        onClick={() => setIsVisible(!isVisible)}
        className="bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg hover:bg-blue-700 transition-colors"
      >
        📊 SEO Score: {seoScore}/100
      </button>

      {isVisible && (
        <div className="absolute bottom-12 right-0 w-96 bg-white rounded-lg shadow-xl border border-gray-200 p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">SEO Analysis</h3>
            <button
              onClick={() => setIsVisible(false)}
              className="text-gray-500 hover:text-gray-700"
            >
              ✕
            </button>
          </div>

          {/* Overall Score */}
          <div className={`p-4 rounded-lg border-2 mb-4 ${getScoreColor(seoScore)}`}>
            <div className="text-2xl font-bold">{seoScore}/100</div>
            <div className="text-sm">Overall SEO Score</div>
          </div>

          {/* SEO Checks */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm">Title (30-60 chars)</span>
              <span className={`text-xs px-2 py-1 rounded ${
                seoData.title && seoData.title.length >= 30 && seoData.title.length <= 60
                  ? 'bg-green-100 text-green-800'
                  : 'bg-red-100 text-red-800'
              }`}>
                {seoData.title?.length || 0} chars
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm">Description (120-160 chars)</span>
              <span className={`text-xs px-2 py-1 rounded ${
                seoData.description && seoData.description.length >= 120 && seoData.description.length <= 160
                  ? 'bg-green-100 text-green-800'
                  : 'bg-red-100 text-red-800'
              }`}>
                {seoData.description?.length || 0} chars
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm">H1 Tag</span>
              <span className={`text-xs px-2 py-1 rounded ${
                seoData.h1 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}>
                {seoData.h1 ? '✓ Present' : '✗ Missing'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm">H2 Tags</span>
              <span className="text-xs px-2 py-1 rounded bg-gray-100 text-gray-800">
                {seoData.h2?.length || 0} found
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm">Images</span>
              <span className="text-xs px-2 py-1 rounded bg-gray-100 text-gray-800">
                {seoData.imageCount || 0} total
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm">Internal Links</span>
              <span className="text-xs px-2 py-1 rounded bg-gray-100 text-gray-800">
                {seoData.linkCount || 0} total
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm">Word Count</span>
              <span className="text-xs px-2 py-1 rounded bg-gray-100 text-gray-800">
                {seoData.wordCount || 0} words
              </span>
            </div>

            {seoData.loadTime && (
              <div className="flex items-center justify-between">
                <span className="text-sm">Load Time</span>
                <span className={`text-xs px-2 py-1 rounded ${
                  seoData.loadTime < 2000
                    ? 'bg-green-100 text-green-800'
                    : seoData.loadTime < 3000
                    ? 'bg-yellow-100 text-yellow-800'
                    : 'bg-red-100 text-red-800'
                }`}>
                  {(seoData.loadTime / 1000).toFixed(2)}s
                </span>
              </div>
            )}
          </div>

          {/* Recommendations */}
          <div className="mt-4 p-3 bg-blue-50 rounded-lg">
            <h4 className="font-medium text-blue-900 mb-2">Quick Recommendations:</h4>
            <ul className="text-xs text-blue-800 space-y-1">
              {!seoData.title || seoData.title.length < 30 || seoData.title.length > 60 ? (
                <li>• Optimize title length (30-60 characters)</li>
              ) : null}
              {!seoData.description || seoData.description.length < 120 || seoData.description.length > 160 ? (
                <li>• Optimize meta description (120-160 characters)</li>
              ) : null}
              {!seoData.h1 ? (
                <li>• Add H1 tag to your page</li>
              ) : null}
              {seoData.imageCount === 0 ? (
                <li>• Add relevant images with alt text</li>
              ) : null}
              {(seoData.wordCount && seoData.wordCount < 300) ? (
                <li>• Add more content (aim for 300+ words)</li>
              ) : null}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default SEODashboard;