import { useEffect } from 'react';

const INDEXNOW_API_KEY = '439526c0c5cf4f589430c61f4854a4b5'; // Your generated IndexNow API key
const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
const HOST_DOMAIN = 'monstermunchers.club'; // Your domain

export interface IndexNowRequest {
  host: string;
  key: string;
  urlList: string[];
  lastModified?: string;
}

export interface IndexNowResponse {
  success: boolean;
  message: string;
  error?: string;
}

export const indexNowService = {
  /**
   * Submit URL to IndexNow for immediate indexing
   */
  async submitUrl(url: string, lastModified?: string): Promise<IndexNowResponse> {
    try {
      const request: IndexNowRequest = {
        host: HOST_DOMAIN,
        key: INDEXNOW_API_KEY,
        urlList: [url],
        ...(lastModified && { lastModified })
      };

      const response = await fetch(INDEXNOW_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request)
      });

      if (response.ok) {
        return {
          success: true,
          message: 'URL successfully submitted to IndexNow'
        };
      } else {
        const errorText = await response.text();
        return {
          success: false,
          message: 'Failed to submit URL to IndexNow',
          error: errorText
        };
      }
    } catch (error) {
      return {
        success: false,
        message: 'Network error occurred while submitting to IndexNow',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  },

  /**
   * Submit multiple URLs to IndexNow (batch submission)
   */
  async submitUrls(urls: string[]): Promise<IndexNowResponse> {
    if (urls.length === 0) {
      return {
        success: false,
        message: 'No URLs provided for submission'
      };
    }

    try {
      const request: IndexNowRequest = {
        host: HOST_DOMAIN,
        key: INDEXNOW_API_KEY,
        urlList: urls
      };

      const response = await fetch(INDEXNOW_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request)
      });

      if (response.ok) {
        return {
          success: true,
          message: `Successfully submitted ${urls.length} URLs to IndexNow`
        };
      } else {
        const errorText = await response.text();
        return {
          success: false,
          message: 'Failed to submit URLs to IndexNow',
          error: errorText
        };
      }
    } catch (error) {
      return {
        success: false,
        message: 'Network error occurred while submitting to IndexNow',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  },

  /**
   * Submit URL with automatic retry logic
   */
  async submitUrlWithRetry(url: string, maxRetries = 3, delay = 1000): Promise<IndexNowResponse> {
    let lastError: IndexNowResponse | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      const result = await this.submitUrl(url);

      if (result.success) {
        return result;
      }

      lastError = result;

      // Wait before retry (exponential backoff)
      if (attempt < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, delay * attempt));
      }
    }

    return lastError || {
      success: false,
      message: 'All retry attempts failed'
    };
  },

  /**
   * Generate verification file content for IndexNow
   */
  generateVerificationFile(): string {
    return INDEXNOW_API_KEY;
  },

  /**
   * Get the verification file path
   */
  getVerificationFilePath(): string {
    return `/${INDEXNOW_API_KEY}.txt`;
  },

  /**
   * Get IndexNow API key for validation
   */
  getApiKey(): string {
    return INDEXNOW_API_KEY;
  }
};

// Auto-submit current page URL when component mounts
export const useIndexNow = (url?: string) => {
  useEffect(() => {
    const submitToIndexNow = async () => {
      const pageUrl = url || window.location.href;
      if (pageUrl && !pageUrl.includes('localhost')) {
        // Only submit non-localhost URLs
        await indexNowService.submitUrl(pageUrl);
      }
    };

    // Submit after a short delay to avoid blocking initial render
    const timer = setTimeout(submitToIndexNow, 2000);

    return () => clearTimeout(timer);
  }, [url]);
};