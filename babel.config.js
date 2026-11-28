/**
 * Babel: Expo's preset, plus one rewrite that keeps the web bundle small.
 *
 * `import { Trash2, X } from 'lucide-react-native'` pulls the library's barrel, and with it every one of
 * its 1,600 icons (1.9 MB of the web app's start-up JavaScript, which Metro does not tree-shake). The
 * rewrite turns each named icon into an import of that icon's own file, which the package exports as
 * `lucide-react-native/icons/<name>`, so a bundle holds only the icons the app draws (about 130).
 * Nothing else changes: same components, same props. Type-only names (`LucideIcon`) are dropped, as
 * TypeScript would drop them; a name that is not an icon stays on the barrel import.
 * After editing this file, export with `--clear` (Metro caches transformed files).
 */
const fs = require('fs');
const path = require('path');

/** Every name the barrel exports for an icon, mapped to the icon's file ("Trash2" -> "trash"). */
function lucideIconFiles() {
  // The package exports no package.json; its CommonJS entry sits in dist/cjs, beside dist/esm.
  const barrel = path.join(path.dirname(require.resolve('lucide-react-native')), '../esm/lucide-react-native.mjs');
  const map = new Map();
  const line = /^export \{([^}]*)\} from '\.\/icons\/([a-z0-9-]+)\.mjs';$/gm;
  const source = fs.readFileSync(barrel, 'utf8');
  for (let m = line.exec(source); m; m = line.exec(source)) {
    for (const part of m[1].split(',')) {
      const name = part.trim().replace(/^default as /, '');
      if (name) map.set(name, m[2]);
    }
  }
  // A new layout of the package would silently bring the whole barrel back: fail the build instead.
  if (map.size < 1000) throw new Error(`babel.config.js: read only ${map.size} icon names from ${barrel}; update lucideIconFiles()`);
  return map;
}

function lucidePerIcon({ types: t }) {
  const icons = lucideIconFiles();
  return {
    name: 'healthcal-lucide-per-icon',
    visitor: {
      ImportDeclaration(p) {
        const node = p.node;
        if (node.source.value !== 'lucide-react-native' || node.importKind === 'type') return;
        const keep = [];
        const add = [];
        for (const s of node.specifiers) {
          const imported = s.type === 'ImportSpecifier' ? s.imported.name ?? s.imported.value : null;
          const file = imported && s.importKind !== 'type' ? icons.get(imported) : undefined;
          if (file) add.push(t.importDeclaration([t.importDefaultSpecifier(t.identifier(s.local.name))], t.stringLiteral(`lucide-react-native/icons/${file}`)));
          else keep.push(s);
        }
        if (!add.length) return;
        // Only type names left: drop them (an import with no names would load the whole barrel for its side effects).
        const values = keep.filter((s) => s.importKind !== 'type');
        if (values.length) {
          node.specifiers = values;
          p.insertAfter(add);
        } else p.replaceWithMultiple(add);
      },
    },
  };
}

module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [lucidePerIcon],
  };
};
