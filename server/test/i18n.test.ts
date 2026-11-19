// The desktop app's translations: every English text the screens show through
// t() / tn() has a French and an Arabic translation with the same {values}.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(import.meta.dirname, '..', '..', 'src');

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : /\.tsx?$/.test(name) && !path.includes('i18n') ? [path] : [];
  });

/** Keys of a dictionary file (src/i18n/fr.ts / ar.ts): the JSON-quoted English texts. */
const dictionary = (lang: string) => {
  const text = readFileSync(join(SRC, 'i18n', `${lang}.ts`), 'utf8');
  return new Map(
    [...text.matchAll(/^ {2}("(?:[^"\\]|\\.)*"): ("(?:[^"\\]|\\.)*"),$/gm)].map((m) => [JSON.parse(m[1]) as string, JSON.parse(m[2]) as string]),
  );
};

const literal = String.raw`'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"`;
const unquote = (single?: string, double?: string) =>
  single !== undefined ? single.replace(/\\'/g, "'").replace(/\\n/g, '\n') : JSON.parse(`"${double}"`);

/** Every text the code sends through t() or tn(), plus form-rule messages and error fallbacks. */
const usedTexts = () => {
  const used = new Map<string, string>(); // text → first file using it
  const note = (text: string, file: string) => used.has(text) || used.set(text, file.slice(SRC.length + 1));
  for (const file of files(SRC)) {
    const code = readFileSync(file, 'utf8');
    for (const m of code.matchAll(new RegExp(String.raw`\bt\(\s*(?:${literal})`, 'g'))) note(unquote(m[1], m[2]), file);
    for (const m of code.matchAll(new RegExp(String.raw`\btn\([^,]+,\s*(?:${literal})\s*,\s*(?:${literal})`, 'g'))) {
      note(unquote(m[1], m[2]), file);
      note(unquote(m[3], m[4]), file);
    }
    // texts translated where they are shown: validation rules, errorMessage() fallbacks, label tables
    const shownLater = [
      ...(file.endsWith('validationSchema.ts') ? [String.raw`\.(?:typeError|required|min|max|integer|email|test)\([^'"]*?(?:${literal})`] : []),
      String.raw`errorMessage\([^,]+,\s*(?:${literal})`,
      String.raw`\blabel:\s*(?:${literal})`,
      String.raw`\bplural:\s*(?:${literal})`,
      // label tables shown with t(): days, room kinds, equipment, weeks, issue categories
      ...(/managementTypes|levelSubjectType|IssuesPage/.test(file) ? [String.raw`(?:${literal})(?=,|\n|\s*\]|\s*\})`] : []),
    ];
    for (const pattern of shownLater) {
      for (const m of code.matchAll(new RegExp(pattern, 'g'))) {
        const text = unquote(m[1], m[2]);
        // skip style classes and keys ("text-red-700 bg-red-50", "manage")
        if (/[A-Za-z]{2}/.test(text) && !/^[a-z0-9:/.\-\s[\]%]+$/.test(text)) note(text, file);
      }
    }
  }
  return used;
};

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('desktop app translations', () => {
  const used = usedTexts();
  for (const lang of ['fr', 'ar']) {
    const dict = dictionary(lang);

    it(`${lang}: every text on screen is translated`, () => {
      const missing = [...used].filter(([text]) => !dict.has(text)).map(([text, file]) => `${file}: ${text}`);
      expect(missing).toEqual([]);
    });

    it(`${lang}: translations keep the same {values}`, () => {
      const wrong = [...dict].filter(([en, tr]) => placeholders(en).join() !== placeholders(tr).join()).map(([en]) => en);
      expect(wrong).toEqual([]);
    });
  }

  it('French and Arabic have the same texts', () => {
    expect([...dictionary('ar').keys()].sort()).toEqual([...dictionary('fr').keys()].sort());
  });

  it('finds the texts it checks', () => {
    expect(used.size).toBeGreaterThan(500);
    expect(used.has('Add classroom')).toBe(true);
    expect(used.has('{n} room')).toBe(true); // tn()
    expect(used.has('Teacher name is required')).toBe(true); // validation rule
  });
});
