/**
 * Add 10 Popular TV Series
 * Uses the complete series functionality to add all seasons
 */

const series = [
  {
    title: "Breaking Bad",
    tmdb_id: 1396,
    seasons: 5,
    description: "A high school chemistry teacher diagnosed with inoperable lung cancer turns to manufacturing and selling methamphetamine in order to secure his family's future."
  },
  {
    title: "The Office (US)",
    tmdb_id: 2316,
    seasons: 9,
    description: "A mockumentary on a group of typical office workers, where the workday consists of ego clashes, inappropriate behavior, and tedium."
  },
  {
    title: "Stranger Things",
    tmdb_id: 66732,
    seasons: 5,
    description: "When a young boy vanishes, a small town uncovers a mystery involving secret experiments, terrifying supernatural forces, and one strange little girl."
  },
  {
    title: "Game of Thrones",
    tmdb_id: 1399,
    seasons: 8,
    description: "Nine noble families fight for control over the lands of Westeros, while an ancient enemy returns after being dormant for millennia."
  },
  {
    title: "The Walking Dead",
    tmdb_id: 1402,
    seasons: 11,
    description: "Sheriff Deputy Rick Grimes wakes up from a coma to learn the world is in ruins and must lead a group of survivors to stay alive."
  },
  {
    title: "Friends",
    tmdb_id: 1668,
    seasons: 10,
    description: "Follows the personal and professional lives of six twenty to thirty-something-year-old friends living in Manhattan."
  },
  {
    title: "The Mandalorian",
    tmdb_id: 82856,
    seasons: 3,
    description: "The travels of a lone bounty hunter in the outer reaches of the galaxy, far from the authority of the New Republic."
  },
  {
    title: "House of the Dragon",
    tmdb_id: 94997,
    seasons: 2,
    description: "The story of House Targaryen set 200 years before the events of Game of Thrones."
  },
  {
    title: "The Last of Us",
    tmdb_id: 100088,
    seasons: 1,
    description: "After a global pandemic destroys civilization, a hardened survivor takes charge of a 14-year-old girl who may be humanity's last hope."
  },
  {
    title: "Wednesday",
    tmdb_id: 119051,
    seasons: 1,
    description: "Follows Wednesday Addams' years as a student, when she attempts to master her emerging psychic ability, thwart a monstrous killing spree that has terrorized the local town, and solve the murder mystery that embroiled her parents."
  }
];

async function addSeries() {
  console.log('🎬 Adding 10 Popular TV Series...');
  console.log('=====================================');
  
  for (let i = 0; i < series.length; i++) {
    const show = series[i];
    console.log(`\n${i + 1}. Adding: ${show.title}`);
    console.log(`   TMDB ID: ${show.tmdb_id}`);
    console.log(`   Seasons: ${show.seasons}`);
    console.log(`   Description: ${show.description.substring(0, 100)}...`);
    
    try {
      // * Create seasons array for the API
      const seasons = Array.from({ length: show.seasons }, (_, index) => index + 1);
      
      // * Call the complete series API
      const response = await fetch('http://localhost:3001/api/complete-series', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer your-api-key' // * Replace with actual API key
        },
        body: JSON.stringify({
          title: show.title,
          tmdb_id: show.tmdb_id,
          seasons: seasons
        })
      });
      
      if (response.ok) {
        const result = await response.json();
        console.log(`   ✅ Success: ${result.message}`);
        
        if (result.seasonTorrents && result.seasonTorrents.length > 0) {
          console.log(`   📋 Season Pack Summary:`);
          result.seasonTorrents.forEach(seasonData => {
            console.log(`      Season ${seasonData.season}: ${seasonData.torrent.title.substring(0, 50)}... (${seasonData.torrent.seeders} seeders)`);
          });
        }
        
        console.log(`   📺 Created ${result.created} episode entries across ${result.totalSeasons} seasons`);
        if (result.skipped > 0) {
          console.log(`   ⏭️ Skipped ${result.skipped} (already exist)`);
        }
      } else {
        const error = await response.json();
        console.log(`   ❌ Error: ${error.error || 'Unknown error'}`);
      }
      
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
    }
    
    // * Wait 2 seconds between requests to avoid rate limiting
    if (i < series.length - 1) {
      console.log('   ⏳ Waiting 2 seconds...');
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
  
  console.log('\n🎉 Finished adding all series!');
  console.log('\n📊 Summary:');
  console.log('   - 10 series processed');
  console.log('   - All seasons will be searched for individual season packs');
  console.log('   - Best torrents will be selected for each season');
  console.log('   - Episodes will be created for all seasons');
  console.log('\n🛡️ The failback system will handle any issues automatically!');
}

// * Run the script
addSeries().catch(console.error);



