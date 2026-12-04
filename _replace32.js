const fs = require('fs');
const path = require('path');
function walk(dir, files) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (entry.name.endsWith('.html')) files.push(full);
  }
}
const root = 'c:/idotbig';
const files = [];
walk(root, files);
for (const f of files) {
  let text = fs.readFileSync(f, 'utf8');
  if (text.includes('width="32" height="32"')) {
    text = text.split('width="32" height="32"').join('width="48" height="48"');
    fs.writeFileSync(f, text, 'utf8');
    console.log('Updated', f);
  }
}
console.log('Done');