import React, { useEffect } from 'react';
import { useVideoModal } from '../contexts/VideoModalContext';

const VideoModal: React.FC = () => {
  const { isOpen, videoUrl, videoTitle, closeModal } = useVideoModal();
  
  console.log('🎥 VideoModal render - isOpen:', isOpen, 'videoUrl:', videoUrl);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeModal();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, closeModal]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black/95 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={closeModal}
    >
      <div 
        className="relative w-full max-w-6xl h-[80vh] bg-dark-secondary rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={closeModal}
          className="absolute top-4 right-4 z-10 w-12 h-12 bg-black/50 hover:bg-black/70 rounded-full flex items-center justify-center text-white text-2xl transition-colors"
        >
          ×
        </button>

        {/* Video Player */}
        <div className="w-full h-full">
          {videoUrl.includes('111movies.com') ? (
            <iframe
              src={videoUrl}
              className="w-full h-full border-0"
              allowFullScreen
              allow="autoplay; fullscreen"
              title={videoTitle}
            />
          ) : (
            <iframe
              src={videoUrl}
              className="w-full h-full border-0"
              allowFullScreen
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              title={videoTitle}
            />
          )}
        </div>

        {/* Video Title */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6">
          <h3 className="text-white text-xl font-semibold">{videoTitle}</h3>
        </div>
      </div>
    </div>
  );
};

export default VideoModal;
