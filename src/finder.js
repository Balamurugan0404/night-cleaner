const axios = require('axios');
require('dotenv').config();

class FinderAgent {
  async run() {
    console.log('Finder Agent: Checking SonarQube Cloud project issues...');
    const response = await axios.get(`${process.env.SONAR_URL}/api/issues/search`, {
      params: { componentKeys: 'night-cleaner', ps: 1 },
      headers: { Authorization: `Bearer ${process.env.SONAR_TOKEN}` }
    });
    const issues = response.data.issues || [];
    if (issues.length > 0) {
      console.log(`Found issue: ${issues[0].key}`);
      return { issue: issues[0].key };
    }
    console.log('No issues found from SonarQube, picking demo issue.');
    return { issue: 'demo-app/bug-1.js' };
  }
}

module.exports = FinderAgent;
