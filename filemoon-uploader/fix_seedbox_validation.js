const fs = require('fs');
const content = fs.readFileSync('/opt/filemoon-uploader/src/index.js', 'utf8');

const oldPattern = /console\.log\(chalk\.cyan\(`🌱 Using seedbox for: \$\{video\.title\}`\)\);\s+const result = await downloadViaSeedbox\(video\.id\);[\s\S]{0,500}filePath = result\.filePath;[\s\S]{0,300}if \(!filePath \|\| filePath === "UNDEFINED" \|\| filePath === "undefined"\) \{[\s\S]{0,200}\}/;

const newCode = `console.log(chalk.cyan(\`🌱 Using seedbox for: \${video.title}\`));
          const result = await downloadViaSeedbox(video.id);

          // * 🛡️ CRITICAL FIX: Validate download result before attempting upload
          if (!result) {
            throw new Error(\`Download failed - no result returned from seedbox\`);
          }

          // * Handle special return cases that shouldn't proceed to upload
          if (result.skipped || result.waiting || result.alreadyDownloaded) {
            console.log(chalk.yellow(\`⏭️  Skipping upload phase - video in special state\`));
            if (result.reason) console.log(chalk.gray(\`   Reason: \${result.reason}\`));
            return; // Exit early without uploading
          }

          // * Check for file path in result
          if (!result.filePath) {
            throw new Error(\`Download did not return a file path. Result: \${JSON.stringify(result).substring(0, 200)}\`);
          }

          filePath = result.filePath;

          // * Final validation of file path string
          if (!filePath || filePath === 'UNDEFINED' || filePath === 'undefined') {
            throw new Error(\`File path is invalid: \${filePath}\`);
          }

          console.log(chalk.green(\`✅ Download complete: \${filePath}\`))`;

const newContent = content.replace(oldPattern, newCode);

if (newContent === content) {
  console.log('ERROR: Could not find pattern to replace');
  console.log('Searching for simpler pattern...');

  // Try simpler pattern
  const simplePattern = 'const result = await downloadViaSeedbox(video.id);';
  if (content.includes(simplePattern)) {
    console.log('Found the line, but full pattern did not match. Manual edit needed.');
  } else {
    console.log('Line not found at all!');
  }
  process.exit(1);
}

fs.writeFileSync('/opt/filemoon-uploader/src/index.js', newContent);
console.log('SUCCESS: Enhanced download validation applied');
