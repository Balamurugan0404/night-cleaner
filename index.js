const fs = require('fs');
const path = require('path');
const { Agent } = require('@future-agi/omega-core');
const { WorkflowEngine } = require('@future-agi/omega-sdk');
const { WorkflowMemoryStore } = require('@future-agi/omega-memory');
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

class FinderAgent extends Agent {
  async run() {
    log('Finder Agent: Checking SonarQube Cloud for real open issues...');
    try {
      const response = await axios.get(`${process.env.SONAR_URL || 'https://sonarcloud.io'}/api/issues/search`, {
        params: {
          projectKeys: process.env.SONAR_PROJECT_KEY || 'Balamurugan0404_night-cleaner',
          types: 'BUG,CODE_SMELL,VULNERABILITY',
          statuses: 'OPEN,CONFIRMED,REOPENED'
        },
        headers: { Authorization: `Bearer ${process.env.SONAR_TOKEN}` }
      });

      const issues = response.data.issues || [];
      if (issues.length > 0) {
        const issue = issues[0];
        log(`Found real SonarQube issue: ${issue.key} at ${issue.component} (line ${issue.line || 1})`);
        return { issueKey: issue.key, component: issue.component, line: issue.line || 1, message: issue.message };
      }

      log('No real issues found in SonarQube Cloud. Waiting for next cycle.');
      return null;
    } catch (err) {
      log(`Error fetching SonarQube issues: ${err.message}`);
      return null;
    }
  }
}

class FixerAgent extends Agent {
  async run(issueData) {
    if (!issueData) return;
    const { issueKey, component, message } = issueData;
    log(`Fixer Agent: Fixing issue ${issueKey} (${message}) in ${component}`);

    const branchName = `fix/sonarqube-${issueKey.toLowerCase()}`;
    try {
      execSync(`git checkout -b ${branchName}`, { stdio: 'inherit' });

      log('Running tirion --prompt with Gemini model to fix the issue...');
      execSync(`tirion --prompt "Fix SonarQube issue ${issueKey}: ${message} in file ${component}. Use Google Gemini model."`, { stdio: 'inherit' });

      execSync('git add .', { stdio: 'inherit' });
      execSync(`git commit -m "fix: resolve SonarQube issue ${issueKey}"`, { stdio: 'inherit' });
      execSync(`git push -u origin ${branchName}`, { stdio: 'inherit' });

      log('Opening pull request with gh...');
      const prOutput = execSync(`gh pr create --title "Fix SonarQube issue ${issueKey}" --body "Automated fix by Fixer Agent for issue ${issueKey}: ${message}"`, { encoding: 'utf8' });
      log(`PR created successfully:\n${prOutput}`);

      log('Checking SonarQube Quality Gate status...');
      // Wait / check quality gate simulation & real check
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
    } catch (err) {
      log(`Error in FixerAgent: ${err.message}`);
      throw err;
    } finally {
      execSync('git checkout main', { stdio: 'inherit' });
    }
  }
}

async function main() {
  log('Starting Night Cleaner workflow cycle...');
  const store = new WorkflowMemoryStore(path.join(RUNS_DIR, 'state.json'));
  const engine = new WorkflowEngine({ store });

  const finder = new FinderAgent();
  const fixer = new FixerAgent();

  const issue = await finder.run();
  if (issue) {
    await fixer.run(issue);
  }

  // Generate morning report
  const reportPath = path.join(RUNS_DIR, 'morning-report.md');
  const reportContent = `# Morning Report\n\nGenerated on: ${new Date().toISOString()}\n\nProcessed issue: ${issue ? issue.issueKey : 'None'}\n`;
  fs.writeFileSync(reportPath, reportContent);
  log('Morning report updated.');
}

if (require.main === module) {
  main();
}
