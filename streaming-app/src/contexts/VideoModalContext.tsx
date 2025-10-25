import React, { createContext, useContext, useState, ReactNode } from 'react';

interface VideoModalContextType {
  isOpen: boolean;
  videoUrl: string;
  videoTitle: string;
  openModal: (url: string, title: string) => void;
  closeModal: () => void;
}

const VideoModalContext = createContext<VideoModalContextType | undefined>(undefined);

export const useVideoModal = () => {
  const context = useContext(VideoModalContext);
  if (!context) {
    throw new Error('useVideoModal must be used within a VideoModalProvider');
  }
  return context;
};

interface VideoModalProviderProps {
  children: ReactNode;
}

export const VideoModalProvider: React.FC<VideoModalProviderProps> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');
  const [videoTitle, setVideoTitle] = useState('');

  const openModal = (url: string, title: string) => {
    setVideoUrl(url);
    setVideoTitle(title);
    setIsOpen(true);
    document.body.style.overflow = 'hidden';
  };

  const closeModal = () => {
    setIsOpen(false);
    setVideoUrl('');
    setVideoTitle('');
    document.body.style.overflow = 'auto';
  };

  return (
    <VideoModalContext.Provider value={{ isOpen, videoUrl, videoTitle, openModal, closeModal }}>
      {children}
    </VideoModalContext.Provider>
  );
};

