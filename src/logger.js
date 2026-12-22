const fs = require('fs');
const path = require('path');

function log(message) {
  const timestamp = new Date().toISOString();
  const runsDir = path.join(__dirname, '..', 'runs');
  if (!fs.existsSync(runsDir)) {
    fs.mkdirSync(runsDir, { recursive: true });
  }
  const logFile = path.join(runsDir, 'log.txt');
  fs.appendFileSync(logFile, `[${timestamp}] ${message}\n`);
}

function generateReport() {
  const runsDir = path.join(__dirname, '..', 'runs');
  if (!fs.existsSync(runsDir)) {
    fs.mkdirSync(runsDir, { recursive: true });
  }
  const reportFile = path.join(runsDir, 'morning-report.md');
  const content = `# Morning Report\n\nGenerated on: ${new Date().toISOString()}\n\nSummary of actions and failures.\n`;
  fs.writeFileSync(reportFile, content);
}

module.exports = { log, generateReport };
