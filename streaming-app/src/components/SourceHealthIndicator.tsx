/**
 * Source Health Indicator
 * Shows real-time status of video sources (Fast, Slow, Offline)
 */

import React, { useState, useEffect } from 'react';
import { Wifi, WifiOff, Zap, Clock } from 'lucide-react';

interface SourceHealthProps {
  sourceName: string;
  sourceUrl: string;
  className?: string;
}

type HealthStatus = 'fast' | 'slow' | 'offline' | 'checking';

const SourceHealthIndicator: React.FC<SourceHealthProps> = ({
  sourceName,
  sourceUrl,
  className = ''
}) => {
  const [status, setStatus] = useState<HealthStatus>('checking');
  const [responseTime, setResponseTime] = useState<number | null>(null);

  useEffect(() => {
    checkSourceHealth();
  }, [sourceUrl]);

  const checkSourceHealth = async () => {
    setStatus('checking');

    const startTime = performance.now();
    const timeout = 5000; // 5 second timeout

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      const response = await fetch(sourceUrl, {
        method: 'HEAD',
        signal: controller.signal,
        mode: 'no-cors' // Avoid CORS issues for quick health check
      });

      clearTimeout(timeoutId);

      const endTime = performance.now();
      const responseTimeMs = endTime - startTime;
      setResponseTime(responseTimeMs);

      // Determine status based on response time
      if (responseTimeMs < 1000) {
        setStatus('fast');
      } else if (responseTimeMs < 3000) {
        setStatus('slow');
      } else {
        setStatus('offline');
      }
    } catch (error) {
      // If fetch fails or times out
      setStatus('offline');
      setResponseTime(null);
    }
  };

  const getStatusConfig = () => {
    switch (status) {
      case 'fast':
        return {
          icon: Zap,
          color: 'text-green-400',
          bgColor: 'bg-green-600/20',
          borderColor: 'border-green-600/50',
          label: 'Fast',
          emoji: '🟢'
        };
      case 'slow':
        return {
          icon: Clock,
          color: 'text-yellow-400',
          bgColor: 'bg-yellow-600/20',
          borderColor: 'border-yellow-600/50',
          label: 'Slow',
          emoji: '🟡'
        };
      case 'offline':
        return {
          icon: WifiOff,
          color: 'text-red-400',
          bgColor: 'bg-red-600/20',
          borderColor: 'border-red-600/50',
          label: 'Offline',
          emoji: '🔴'
        };
      default:
        return {
          icon: Wifi,
          color: 'text-gray-400',
          bgColor: 'bg-gray-600/20',
          borderColor: 'border-gray-600/50',
          label: 'Checking',
          emoji: '⚪'
        };
    }
  };

  const config = getStatusConfig();
  const Icon = config.icon;

  return (
    <div
      className={`
        inline-flex items-center gap-2 px-3 py-1.5 rounded-lg
        ${config.bgColor} ${config.borderColor} border
        ${config.color}
        ${className}
      `}
      title={responseTime ? `Response time: ${responseTime.toFixed(0)}ms` : 'Checking...'}
    >
      <span className="text-base">{config.emoji}</span>
      <Icon size={14} className={status === 'checking' ? 'animate-pulse' : ''} />
      <span className="text-xs font-medium">{config.label}</span>
      {responseTime && status !== 'offline' && (
        <span className="text-xs opacity-75">
          {responseTime.toFixed(0)}ms
        </span>
      )}
    </div>
  );
};

// Compact version for source selection buttons
export const CompactSourceHealth: React.FC<SourceHealthProps> = ({
  sourceName,
  sourceUrl
}) => {
  const [status, setStatus] = useState<HealthStatus>('checking');

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);

        const startTime = performance.now();
        await fetch(sourceUrl, {
          method: 'HEAD',
          signal: controller.signal,
          mode: 'no-cors'
        });
        clearTimeout(timeoutId);

        const responseTime = performance.now() - startTime;
        setStatus(responseTime < 1000 ? 'fast' : responseTime < 3000 ? 'slow' : 'offline');
      } catch {
        setStatus('offline');
      }
    };

    checkHealth();
  }, [sourceUrl]);

  const emoji = status === 'fast' ? '🟢' : status === 'slow' ? '🟡' : status === 'offline' ? '🔴' : '⚪';

  return (
    <span className="inline-block ml-1" title={`Source status: ${status}`}>
      {emoji}
    </span>
  );
};

export default SourceHealthIndicator;
