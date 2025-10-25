/**
 * Request Content Button
 * Allows users to request movies/series they want to see on MonsterMunchers
 */

import React, { useState } from 'react';
import { Film, Tv, CheckCircle2, Loader2 } from 'lucide-react';

interface RequestContentButtonProps {
  tmdbId: number | string;
  title: string;
  type: 'movie' | 'tv';
  year?: number;
  className?: string;
}

const RequestContentButton: React.FC<RequestContentButtonProps> = ({
  tmdbId,
  title,
  type,
  year,
  className = ''
}) => {
  const [isRequesting, setIsRequesting] = useState(false);
  const [isRequested, setIsRequested] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check if already requested
  React.useEffect(() => {
    try {
      const requests = JSON.parse(localStorage.getItem('contentRequests') || '[]');
      const alreadyRequested = requests.some(
        (req: any) => req.tmdbId === String(tmdbId) && req.type === type
      );
      setIsRequested(alreadyRequested);
    } catch (err) {
      console.error('Failed to check request status:', err);
    }
  }, [tmdbId, type]);

  const handleRequest = async () => {
    if (isRequested || isRequesting) return;

    setIsRequesting(true);
    setError(null);

    try {
      // Save to localStorage
      const requests = JSON.parse(localStorage.getItem('contentRequests') || '[]');
      const newRequest = {
        tmdbId: String(tmdbId),
        title,
        type,
        year,
        requestedAt: new Date().toISOString()
      };

      requests.push(newRequest);
      localStorage.setItem('contentRequests', JSON.stringify(requests));

      // Try to send to API (if available)
      try {
        await fetch('https://monstermunchers.xyz/api/requests', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(newRequest)
        });
      } catch (apiError) {
        // API might not be available yet, that's okay - we saved locally
        console.log('Request saved locally, API not available:', apiError);
      }

      setIsRequested(true);

      // Show success notification
      if ((window as any).showToast) {
        (window as any).showToast(
          `✅ Request submitted! We'll notify you when "${title}" is available.`,
          'success'
        );
      }
    } catch (err) {
      console.error('Failed to submit request:', err);
      setError('Failed to submit request. Please try again.');

      if ((window as any).showToast) {
        (window as any).showToast(
          '❌ Failed to submit request. Please try again.',
          'error'
        );
      }
    } finally {
      setIsRequesting(false);
    }
  };

  if (isRequested) {
    return (
      <button
        disabled
        className={`
          flex items-center gap-2 px-4 py-2 rounded-xl
          bg-green-600/20 border border-green-600/50
          text-green-400 font-medium
          cursor-not-allowed
          ${className}
        `}
      >
        <CheckCircle2 size={20} />
        <span>Request Submitted</span>
      </button>
    );
  }

  return (
    <button
      onClick={handleRequest}
      disabled={isRequesting}
      className={`
        group flex items-center gap-2 px-4 py-2 rounded-xl
        bg-gradient-to-r from-purple-600/20 to-pink-600/20
        border border-purple-500/50
        text-purple-300 font-medium
        hover:from-purple-600/30 hover:to-pink-600/30
        hover:border-purple-400
        hover:text-white
        transition-all duration-200
        disabled:opacity-50 disabled:cursor-not-allowed
        ${className}
      `}
    >
      {isRequesting ? (
        <>
          <Loader2 size={20} className="animate-spin" />
          <span>Submitting...</span>
        </>
      ) : (
        <>
          {type === 'movie' ? <Film size={20} /> : <Tv size={20} />}
          <span>Request This {type === 'movie' ? 'Movie' : 'Show'}</span>
        </>
      )}
    </button>
  );
};

export default RequestContentButton;
