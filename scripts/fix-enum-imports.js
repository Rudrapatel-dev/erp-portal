const fs = require('fs');
const path = require('path');

function replaceInDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      if (file !== 'node_modules' && file !== '.next') {
        replaceInDir(fullPath);
      }
    } else if (file.endsWith('.ts') || file.endsWith('.tsx')) {
      if (file === 'prisma.ts') continue;
      let content = fs.readFileSync(fullPath, 'utf8');

      // Check if it imports enums from @prisma/client
      const enumImportRegex = /import\s+\{([^}]+)\}\s+from\s+["']@prisma\/client["'];/g;
      const newContent = content.replace(enumImportRegex, (match, imports) => {
        // If it only imports PrismaClient, leave it
        if (imports.trim() === 'PrismaClient') return match;

        // If it includes PrismaClient and enums
        if (imports.includes('PrismaClient')) {
          const names = imports.split(',').map(s => s.trim()).filter(Boolean);
          const prismaNames = names.filter(n => n === 'PrismaClient');
          const enumNames = names.filter(n => n !== 'PrismaClient');
          return `import { ${prismaNames.join(', ')} } from "@prisma/client";\nimport { ${enumNames.join(', ')} } from "@/types/prisma-enums";`;
        }

        // Relative path if inside tests or prisma
        if (fullPath.includes(path.sep + 'tests' + path.sep)) {
          return `import { ${imports.trim()} } from "../src/types/prisma-enums";`;
        }
        if (fullPath.includes(path.sep + 'prisma' + path.sep)) {
          return `import { ${imports.trim()} } from "../src/types/prisma-enums";`;
        }

        return `import { ${imports.trim()} } from "@/types/prisma-enums";`;
      });

      if (newContent !== content) {
        fs.writeFileSync(fullPath, newContent, 'utf8');
        console.log(`Updated: ${fullPath}`);
      }
    }
  }
}

replaceInDir(path.resolve('./src'));
replaceInDir(path.resolve('./tests'));
replaceInDir(path.resolve('./prisma'));
console.log('All enum imports successfully routed to @/types/prisma-enums!');
