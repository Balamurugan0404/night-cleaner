const fs = require('fs');
const path = require('path');

function log(message) {
  const timestamp = new Date().toISOString();
  const logFile = path.join(__dirname, 'runs', 'log.txt');
  fs.appendFileSync(logFile, `[${timestamp}] ${message}\n`);
}

function generateReport() {
  const reportFile = path.join(__dirname, 'morning-report.md');
  const content = `# Morning Report\n\nGenerated on: ${new Date().toISOString()}\n\nSummary of actions and failures.\n`;
  fs.writeFileSync(reportFile, content);
}

module.exports = { log, generateReport };
