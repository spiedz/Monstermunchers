const axios = require('axios');

async function testJackett() {
  try {
    console.log('Testing Jackett API...');
    
    const response = await axios.get('http://localhost:9117/api/v2.0/indexers/all/results', {
      params: {
        apikey: '9qfjrf26vvbv3mhjttoqutnqmp4x0vf7',
        Query: 'Avengers Endgame',
        Category: '2000'
      }
    });
    
    console.log('Status:', response.status);
    console.log('Results found:', response.data.Results?.length || 0);
    
    if (response.data.Results && response.data.Results.length > 0) {
      console.log('\nFirst 3 results:');
      response.data.Results.slice(0, 3).forEach((result, i) => {
        console.log(`\n${i + 1}. ${result.Title}`);
        console.log(`   Size: ${(result.Size / 1024 / 1024 / 1024).toFixed(2)} GB`);
        console.log(`   Seeders: ${result.Seeders}`);
        console.log(`   Tracker: ${result.Tracker}`);
      });
    } else {
      console.log('\n❌ NO RESULTS FOUND');
      console.log('Response data:', JSON.stringify(response.data, null, 2));
    }
  } catch (error) {
    console.error('Error:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

testJackett();

