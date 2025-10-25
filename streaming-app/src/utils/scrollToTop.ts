// React import for the hook
import React from 'react';

// Utility function to scroll to top of page
export const scrollToTop = (smooth: boolean = true) => {
  window.scrollTo({
    top: 0,
    left: 0,
    behavior: smooth ? 'smooth' : 'auto'
  });
};

// Utility function to scroll to top without animation (instant)
export const scrollToTopInstant = () => {
  window.scrollTo(0, 0);
};

// Hook to scroll to top on component mount
export const useScrollToTop = (dependencies: any[] = []) => {
  React.useEffect(() => {
    scrollToTop();
  }, dependencies);
};




