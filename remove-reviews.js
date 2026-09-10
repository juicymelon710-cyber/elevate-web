const fs = require('fs');
const path = require('path');

const root = process.cwd();
const skipDirs = new Set(['.git', 'node_modules', 'en', 'reviews']);
const changed = [];

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) walk(full, out);
      continue;
    }
    if (entry.isFile() && ['.html', '.js', '.xml'].includes(path.extname(entry.name).toLowerCase())) {
      out.push(full);
    }
  }
  return out;
}

for (const file of walk(root)) {
  const before = fs.readFileSync(file, 'utf8');
  let after = before
    .replace(/^\s*<a href="\/reviews\/">Recenzii<\/a>\r?\n?/gm, '')
    .replace(/Portofoliu \/ recenzii \/ FAQ/g, 'FAQ și secțiuni de încredere')
    .replace(//g, '')
    .replace(//g, '')
    .replace(//g, '')
    .replace(//g, '');

  if (file.endsWith('sitemap.xml')) {
    after = after.replace(/\s*<url>\s*<loc>https:\/\/elevateweb\.md\/reviews\/<\/loc>[\s\S]*?<\/url>/g, '');
  }

  if (after !== before) {
    fs.writeFileSync(file, after, 'utf8');
    changed.push(path.relative(root, file));
  }
}

console.log(changed.join('\n'));
