import React, { useEffect, useState } from 'react';
import { indexNowService, IndexNowResponse } from '../services/indexNowService';

interface IndexNowProps {
  url?: string;
  lastModified?: string;
  autoSubmit?: boolean;
  batchUrls?: string[];
  onSubmissionComplete?: (response: IndexNowResponse) => void;
  children?: React.ReactNode;
}

/**
 * IndexNow Component
 *
 * Automatically submits URLs to IndexNow for immediate search engine indexing.
 * Can be used for single URL submission or batch submissions.
 */
export const IndexNow: React.FC<IndexNowProps> = ({
  url,
  lastModified,
  autoSubmit = true,
  batchUrls,
  onSubmissionComplete,
  children
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionStatus, setSubmissionStatus] = useState<IndexNowResponse | null>(null);

  const submitToIndexNow = async (targetUrl?: string) => {
    if (isSubmitting) return;

    setIsSubmitting(true);

    try {
      let response: IndexNowResponse;

      if (batchUrls && batchUrls.length > 0) {
        // Batch submission
        response = await indexNowService.submitUrls(batchUrls);
      } else if (targetUrl || url) {
        // Single URL submission with retry
        response = await indexNowService.submitUrlWithRetry(targetUrl || url!, 3, 1000);
      } else {
        response = {
          success: false,
          message: 'No URL provided for submission'
        };
      }

      setSubmissionStatus(response);
      onSubmissionComplete?.(response);

      // Log submission result for debugging
      if (response.success) {
        console.log('✅ IndexNow submission successful:', response.message);
      } else {
        console.warn('⚠️ IndexNow submission failed:', response.message, response.error);
      }

    } catch (error) {
      const errorResponse: IndexNowResponse = {
        success: false,
        message: 'Unexpected error during IndexNow submission',
        error: error instanceof Error ? error.message : 'Unknown error'
      };

      setSubmissionStatus(errorResponse);
      onSubmissionComplete?.(errorResponse);
      console.error('❌ IndexNow submission error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (autoSubmit && (url || batchUrls)) {
      // Only submit non-localhost URLs in production
      const targetUrl = url || window.location.href;
      if (targetUrl && !targetUrl.includes('localhost') && !targetUrl.includes('127.0.0.1')) {
        // Delay submission to avoid blocking initial render
        const timer = setTimeout(() => {
          submitToIndexNow();
        }, 2000);

        return () => clearTimeout(timer);
      }
    }
  }, [url, batchUrls, autoSubmit]);

  // Manual submit function exposed via ref
  const manualSubmit = () => submitToIndexNow();

  // If children are provided, render them (useful for manual submission buttons)
  if (children && React.isValidElement(children)) {
    const childProps = {
      onClick: manualSubmit,
      disabled: isSubmitting
    } as any;

    return (
      <>
        {React.cloneElement(children, childProps)}
        {submissionStatus && (
          <div
            className={`text-xs mt-1 ${
              submissionStatus.success ? 'text-green-600' : 'text-red-600'
            }`}
            style={{ opacity: 0.7 }}
          >
            {submissionStatus.success ? '✓' : '✗'} {submissionStatus.message}
          </div>
        )}
      </>
    );
  }

  // Default: invisible component that just handles auto-submission
  return null;
};

/**
 * Hook for manual IndexNow submission
 */
export const useIndexNow = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastSubmission, setLastSubmission] = useState<IndexNowResponse | null>(null);

  const submitUrl = async (url: string, lastModified?: string): Promise<IndexNowResponse> => {
    if (isSubmitting) {
      return lastSubmission || { success: false, message: 'Submission already in progress' };
    }

    setIsSubmitting(true);

    try {
      const response = await indexNowService.submitUrlWithRetry(url, 3, 1000);
      setLastSubmission(response);

      if (response.success) {
        console.log('✅ IndexNow submission successful:', response.message);
      } else {
        console.warn('⚠️ IndexNow submission failed:', response.message, response.error);
      }

      return response;
    } catch (error) {
      const errorResponse: IndexNowResponse = {
        success: false,
        message: 'Unexpected error during IndexNow submission',
        error: error instanceof Error ? error.message : 'Unknown error'
      };

      setLastSubmission(errorResponse);
      console.error('❌ IndexNow submission error:', error);
      return errorResponse;
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitBatch = async (urls: string[]): Promise<IndexNowResponse> => {
    if (isSubmitting) {
      return lastSubmission || { success: false, message: 'Submission already in progress' };
    }

    setIsSubmitting(true);

    try {
      const response = await indexNowService.submitUrls(urls);
      setLastSubmission(response);

      if (response.success) {
        console.log('✅ IndexNow batch submission successful:', response.message);
      } else {
        console.warn('⚠️ IndexNow batch submission failed:', response.message, response.error);
      }

      return response;
    } catch (error) {
      const errorResponse: IndexNowResponse = {
        success: false,
        message: 'Unexpected error during IndexNow batch submission',
        error: error instanceof Error ? error.message : 'Unknown error'
      };

      setLastSubmission(errorResponse);
      console.error('❌ IndexNow batch submission error:', error);
      return errorResponse;
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    submitUrl,
    submitBatch,
    isSubmitting,
    lastSubmission
  };
};

/**
 * IndexNow Status Component - displays submission status
 */
export const IndexNowStatus: React.FC<{ response: IndexNowResponse | null }> = ({ response }) => {
  if (!response) return null;

  return (
    <div
      className={`text-xs p-2 rounded ${
        response.success
          ? 'bg-green-50 text-green-700 border border-green-200'
          : 'bg-red-50 text-red-700 border border-red-200'
      }`}
    >
      <div className="flex items-center">
        <span className="mr-2">
          {response.success ? '✅' : '❌'}
        </span>
        <span>
          {response.success ? 'Submitted to IndexNow' : 'IndexNow submission failed'}
        </span>
      </div>
      <div className="text-xs opacity-75 mt-1">
        {response.message}
      </div>
      {response.error && (
        <div className="text-xs opacity-60 mt-1">
          Error: {response.error}
        </div>
      )}
    </div>
  );
};

export default IndexNow;