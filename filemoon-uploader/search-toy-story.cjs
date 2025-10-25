const axios = require('axios');

(async () => {
  try {
    const response = await axios.get('http://localhost:9117/api/v2.0/indexers/all/results', {
      params: {
        apikey: 'k5a010w4w79f21v5rc3dsbzwkd1k619f',
        Query: 'Toy Story 1995 1080p x265',
        Category: '2000'
      }
    });
    
    const results = response.data.Results || [];
    
    if (results.length > 0) {
      // Sort by seeders and filter for smaller files (under 2GB)
      const best = results
        .filter(r => r.Size < 2 * 1024 * 1024 * 1024)
        .sort((a, b) => (b.Seeders || 0) - (a.Seeders || 0))[0];
      
      if (best) {
        console.log(JSON.stringify({
          title: best.Title,
          size: (best.Size / 1024 / 1024 / 1024).toFixed(2) + ' GB',
          hash: best.InfoHash,
          magnet: best.MagnetUri,
          seeders: best.Seeders
        }, null, 2));
      } else {
        console.log('No small files found, trying any size...');
        const any = results.sort((a, b) => (b.Seeders || 0) - (a.Seeders || 0))[0];
        console.log(JSON.stringify({
          title: any.Title,
          size: (any.Size / 1024 / 1024 / 1024).toFixed(2) + ' GB',
          hash: any.InfoHash,
          magnet: any.MagnetUri,
          seeders: any.Seeders
        }, null, 2));
      }
    } else {
      console.log('No results found for Toy Story');
    }
  } catch (error) {
    console.error('Error:', error.message);
  }
})();



