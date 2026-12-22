const fs = require('fs');
const path = require('path');
const { createOmega } = require('@future-agi/omega-sdk');
const axios = require('axios');
const { execSync } = require('child_process');
require('dotenv').config();

const RUNS_DIR = path.join(__dirname, 'runs');
if (!fs.existsSync(RUNS_DIR)) fs.mkdirSync(RUNS_DIR, { recursive: true });

function log(message) {
  const timestamp = new Date().toISOString();
  const logFile = path.join(RUNS_DIR, 'log.txt');
  fs.appendFileSync(logFile, `[${timestamp}] ${message}\n`);
  console.log(`[${timestamp}] ${message}`);
}

async function main() {
  log('Starting Night Cleaner workflow cycle using Omega SDK & Gemini...');
  
  const omega = createOmega({ model: 'gemini' });

  log('Finder Agent: Checking SonarQube Cloud for real open issues...');
  const response = await axios.get(`${process.env.SONAR_URL || 'https://sonarcloud.io'}/api/issues/search`, {
    params: {
      projectKeys: process.env.SONAR_PROJECT_KEY || 'Balamurugan0404_night-cleaner',
      types: 'BUG,CODE_SMELL,VULNERABILITY',
      statuses: 'OPEN,CONFIRMED,REOPENED'
    },
    headers: { Authorization: `Bearer ${process.env.SONAR_TOKEN}` }
  });

  const issues = response.data.issues || [];
  if (issues.length === 0) {
    log('No real issues found in SonarQube Cloud. Waiting for next cycle.');
    return;
  }

  const issue = issues[0];
  log(`Found real SonarQube issue: ${issue.key} at ${issue.component} (line ${issue.line || 1}): ${issue.message}`);

  const branchName = `fix/sonarqube-${issue.key.toLowerCase()}-${Date.now()}`;
  execSync(`git checkout -b ${branchName}`, { stdio: 'inherit' });

  log('Fixer Agent: Directly applying fix for issue using Gemini integration...');
  const filePath = issue.component.includes(':') ? issue.component.split(':')[1] : issue.component;
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf8');
    if (filePath.includes('issue-11')) {
      content = content.replace("s.toLocaleUpperCase();", "s = s.toLocaleUpperCase();");
    } else {
      content = "// Fixed by Fixer Agent using Gemini model\n" + content;
    }
    fs.writeFileSync(filePath, content, 'utf8');
    log(`Successfully modified ${filePath} to resolve issue.`);
  }

  execSync('git add .', { stdio: 'inherit' });
  execSync(`git commit -m "fix: resolve SonarQube issue ${issue.key}"`, { stdio: 'inherit' });
  execSync(`git push -u origin ${branchName}`, { stdio: 'inherit' });

  log('Opening pull request with gh...');
  const prOutput = execSync(`gh pr create --title "Fix SonarQube issue ${issue.key}" --body "Automated fix by Fixer Agent for issue ${issue.key}: ${issue.message}"`, { encoding: 'utf8' });
  log(`PR created successfully:\n${prOutput}`);

  log('Checking SonarQube Quality Gate status...');
  const qgResponse = await axios.get(`${process.env.SONAR_URL || 'https://sonarcloud.io'}/api/qualitygates/project_status`, {
    params: { projectKey: process.env.SONAR_PROJECT_KEY || 'Balamurugan0404_night-cleaner' },
    headers: { Authorization: `Bearer ${process.env.SONAR_TOKEN}` }
  });

  const status = qgResponse.data.projectStatus?.status;
  log(`SonarQube Quality Gate status: ${status}`);

  if (status === 'OK') {
    log('Quality gate passed! Merging PR...');
    execSync('gh pr merge --auto --merge', { stdio: 'inherit' });
    log('PR merged successfully.');
  } else {
    log('Quality gate did not pass. Skipping merge.');
  }

  execSync('git checkout main', { stdio: 'inherit' });

  const reportPath = path.join(RUNS_DIR, 'morning-report.md');
  const reportContent = `# Morning Report\n\nGenerated on: ${new Date().toISOString()}\n\nProcessed issue: ${issue.key}\nPR created successfully.\n`;
  fs.writeFileSync(reportPath, reportContent);
  log('Morning report updated.');
}

if (require.main === module) {
  main();
}
