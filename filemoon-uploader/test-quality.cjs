async function testQuality() {
  try {
    const { detectQuality } = await import('./src/jackettService.js');
    
    console.log('Testing quality detection:');
    console.log('BrRip test:', detectQuality('Home Alone (1990) 1080p BrRip x264 -YIFY'));
    console.log('BluRay test:', detectQuality('Home Alone 1990 REMASTERED BluRay 1080p'));
    console.log('Unknown test:', detectQuality('Home Alone (1990) Some Random Title'));
  } catch (error) {
    console.error('Error:', error.message);
  }
}

testQuality();



