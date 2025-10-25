// Test utility for watch progress functionality
import { getWatchProgress } from './watchProgress';
import { createDemoWatchProgress, clearDemoData } from './demoData';

export const testWatchProgress = () => {
  console.log('🧪 Testing watch progress functionality...');
  
  // Clear any existing data
  clearDemoData();
  
  // Create demo data
  createDemoWatchProgress();
  
  // Test reading the data
  const vidLinkData = getWatchProgress('vidlink');
  const vidZeeData = getWatchProgress('vidzee');
  
  console.log('🧪 VidLink test data:', vidLinkData);
  console.log('🧪 VidZee test data:', vidZeeData);
  
  // Verify data structure
  const vidLinkKeys = Object.keys(vidLinkData);
  const vidZeeKeys = Object.keys(vidZeeData);
  
  console.log('🧪 VidLink keys:', vidLinkKeys);
  console.log('🧪 VidZee keys:', vidZeeKeys);
  
  if (vidLinkKeys.length > 0) {
    const firstVidLink = vidLinkData[vidLinkKeys[0]];
    console.log('🧪 First VidLink item structure:', firstVidLink);
    console.log('🧪 Has progress?', !!firstVidLink.progress);
    console.log('🧪 Progress structure:', firstVidLink.progress);
  }
  
  if (vidZeeKeys.length > 0) {
    const firstVidZee = vidZeeData[vidZeeKeys[0]];
    console.log('🧪 First VidZee item structure:', firstVidZee);
    console.log('🧪 Has progress?', !!firstVidZee.progress);
    console.log('🧪 Progress structure:', firstVidZee.progress);
  }
  
  return {
    vidLinkData,
    vidZeeData,
    success: vidLinkKeys.length > 0 || vidZeeKeys.length > 0
  };
};

// Make it available globally for testing
if (typeof window !== 'undefined') {
  (window as any).testWatchProgress = testWatchProgress;
}
