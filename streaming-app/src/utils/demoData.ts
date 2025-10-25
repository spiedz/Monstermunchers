// Demo data for testing Continue Watching feature
export const createDemoWatchProgress = () => {
  // Sample VidLink progress data (matching the actual structure from players)
  const vidLinkDemoData = {
    id: 1234821,
    type: 'movie',
    title: 'Jurassic World: Rebirth',
    poster_path: '/zuEC2i3I2P7QIcLoUJNBwqRYO4S.jpg',
    backdrop_path: '/zNriRTr0kWwyaXPzdg1EIxf0BWk.jpg',
    release_date: '2025-01-01',
    progress: {
      watched: 1800, // 30 minutes
      duration: 7200, // 2 hours
      lastUpdated: Date.now() - 1000 * 60 * 30 // 30 minutes ago
    },
    lastUpdated: Date.now() - 1000 * 60 * 30
  };

  // Sample VidZee progress data (matching the actual structure from players)
  const vidZeeDemoData = {
    id: 550,
    type: 'movie',
    title: 'Fight Club',
    poster_path: '/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg',
    backdrop_path: '/87hTDiay2N2qWyX4Dx7dL0fQsYh.jpg',
    release_date: '1999-10-15',
    progress: {
      watched: 3600, // 1 hour
      duration: 8400, // 2.3 hours
      lastUpdated: Date.now() - 1000 * 60 * 60 * 2 // 2 hours ago
    },
    lastUpdated: Date.now() - 1000 * 60 * 60 * 2
  };

  // Save demo data directly to localStorage (matching player structure)
  try {
    const existingVidLink = JSON.parse(localStorage.getItem('vidLinkProgress') || '{}');
    existingVidLink['1234821'] = vidLinkDemoData;
    localStorage.setItem('vidLinkProgress', JSON.stringify(existingVidLink));

    const existingVidZee = JSON.parse(localStorage.getItem('vidZeeProgress') || '{}');
    existingVidZee['550'] = vidZeeDemoData;
    localStorage.setItem('vidZeeProgress', JSON.stringify(existingVidZee));

    console.log('🎬 Demo watch progress data created!');
  } catch (error) {
    console.error('Failed to create demo data:', error);
  }
};

export const clearDemoData = () => {
  localStorage.removeItem('vidLinkProgress');
  localStorage.removeItem('vidZeeProgress');
  console.log('🎬 Demo watch progress data cleared!');
};
