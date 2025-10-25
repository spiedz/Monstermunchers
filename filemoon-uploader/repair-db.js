// * Repair corrupted database JSON file
const fs = require('fs');
const path = require('path');

const DB_PATH = process.argv[2] || '/root/filemoon-uploader/server/database/videos.json';
const BACKUP_PATH = DB_PATH.replace('.json', '-corrupted-backup.json');

try {
  console.log('📂 Reading corrupted file:', DB_PATH);
  const data = fs.readFileSync(DB_PATH, 'utf8');
  
  console.log('💾 Creating backup:', BACKUP_PATH);
  fs.writeFileSync(BACKUP_PATH, data);
  
  // Find last complete video entry (ends with "}," or "}")
  console.log('🔧 Attempting repair...');
  
  // Strategy: Find the last occurrence of a complete object ending
  const lines = data.split('\n');
  let validLines = [];
  let braceCount = 0;
  let inArray = false;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    if (line === '[') {
      inArray = true;
      validLines.push(lines[i]);
      continue;
    }
    
    if (!inArray) {
      validLines.push(lines[i]);
      continue;
    }
    
    // Count braces to track object completeness
    for (const char of line) {
      if (char === '{') braceCount++;
      if (char === '}') braceCount--;
    }
    
    validLines.push(lines[i]);
    
    // If we have a complete object and next line starts a new one or closes array
    if (braceCount === 0 && (line.endsWith(',') || line === '}')) {
      // This is a complete entry
      continue;
    }
    
    // If braceCount is broken, we've hit corruption
    if (braceCount < 0) {
      console.log('⚠️  Corruption detected at line', i);
      break;
    }
  }
  
  // Remove incomplete last entry and close array properly
  while (validLines.length > 0) {
    const lastLine = validLines[validLines.length - 1].trim();
    if (lastLine === ']') {
      validLines.pop();
      continue;
    }
    if (lastLine === '}' || lastLine.endsWith('},')) {
      // Valid ending found
      break;
    }
    validLines.pop();
  }
  
  // Ensure last object doesn't have trailing comma
  for (let i = validLines.length - 1; i >= 0; i--) {
    if (validLines[i].trim() === '},' ) {
      validLines[i] = validLines[i].replace('},', '}');
      break;
    }
  }
  
  // Close array
  validLines.push(']');
  
  const repaired = validLines.join('\n');
  
  // Validate
  console.log('✅ Validating repaired JSON...');
  const parsed = JSON.parse(repaired);
  console.log('✅ Success! Videos recovered:', parsed.length);
  
  // Write repaired file
  fs.writeFileSync(DB_PATH, repaired);
  console.log('💾 Repaired file saved to:', DB_PATH);
  console.log('📦 Backup saved to:', BACKUP_PATH);
  
} catch (error) {
  console.error('❌ Repair failed:', error.message);
  process.exit(1);
}



