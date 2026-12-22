const FinderAgent = require('./src/finder');
const FixerAgent = require('./src/fixer');
const { log, generateReport } = require('./src/logger');
require('dotenv').config();

async function run() {
  try {
    log('Starting automated check...');
    const finder = new FinderAgent();
    const fixer = new FixerAgent();
    
    const { issue } = await finder.run();
    if (issue) {
      await fixer.run(issue);
      log(`Fixed ${issue}`);
    }
  } catch (error) {
    log(`Failure: ${error.message}`);
  }
}

// Every 30 mins
setInterval(run, 30 * 60 * 1000);
// Once a day for report
setInterval(generateReport, 24 * 60 * 60 * 1000);
run();
