#!/usr/bin/env node
/**
 * YDS Master — Çift Kayıt (Duplicate) Korumalı Kelime İçe Aktarma Aracı
 *
 * Kullanım:
 *   node scripts/import-vocab.mjs <dosya.json> <basic|intermediate|advanced>
 *
 * Mevcut tüm seviye JSON dosyalarını (basic, intermediate, advanced) tarar,
 * aynı İngilizce kelimeyi (büyük/küçük harf duyarsız) ASLA tekrar eklemez.
 */
import fs from 'node:fs';
import path from 'node:path';

const [, , inputFile, targetLevel] = process.argv;
const VALID_LEVELS = ['basic', 'intermediate', 'advanced'];

if (!inputFile || !VALID_LEVELS.includes(targetLevel)) {
  console.error(
    'Kullanım: node scripts/import-vocab.mjs <girdi.json> <basic|intermediate|advanced>'
  );
  process.exit(1);
}

const dataDir = path.resolve(process.cwd(), 'src/data');
const levelFiles = {
  basic: path.join(dataDir, 'vocab_basic.json'),
  intermediate: path.join(dataDir, 'vocab_intermediate.json'),
  advanced: path.join(dataDir, 'vocab_advanced.json'),
};

const existingWords = new Set();
const loadedByLevel = {};

for (const lvl of VALID_LEVELS) {
  const arr = JSON.parse(fs.readFileSync(levelFiles[lvl], 'utf-8'));
  loadedByLevel[lvl] = arr;
  for (const item of arr) {
    existingWords.add(String(item.word).toUpperCase().trim());
  }
}

const incoming = JSON.parse(fs.readFileSync(path.resolve(inputFile), 'utf-8'));
if (!Array.isArray(incoming)) {
  console.error('Girdi dosyası JSON dizisi ([...]) olmalıdır.');
  process.exit(1);
}

const targetList = loadedByLevel[targetLevel];
const prefix = targetLevel === 'basic' ? 'bas' : targetLevel === 'intermediate' ? 'int' : 'adv';
let nextNum = targetList.length + 1;
let added = 0;
let skipped = 0;

for (const raw of incoming) {
  const word = String(raw.word ?? '').toUpperCase().replace(/[^A-Z]/g, '');
  if (word.length < 3 || word.length > 12 || existingWords.has(word)) {
    skipped++;
    continue;
  }

  const rawAnswer = String(raw.answer_tr ?? raw.meaning_tr ?? '')
    .split(/[,;/]/)[0]
    .trim()
    .split(/\s+/)[0]
    .toLocaleUpperCase('tr-TR')
    .replace(/[^A-ZÇĞİÖŞÜ]/g, '');

  if (rawAnswer.length < 3 || rawAnswer.length > 12) {
    skipped++;
    continue;
  }

  existingWords.add(word);
  targetList.push({
    id: `${prefix}_${String(nextNum++).padStart(3, '0')}`,
    word,
    level: targetLevel,
    pos: String(raw.pos ?? 'noun').toLowerCase(),
    meaning_tr: String(raw.meaning_tr ?? rawAnswer.toLowerCase()),
    answer_tr: rawAnswer,
    synonyms: Array.isArray(raw.synonyms) ? raw.synonyms : [],
    example_sentence: String(
      raw.example_sentence ?? `This academic term is _____.`
    ),
  });
  added++;
}

fs.writeFileSync(
  levelFiles[targetLevel],
  JSON.stringify(targetList, null, 2) + '\n',
  'utf-8'
);

console.log(
  `Tamamlandı! ${added} yeni kelime eklendi, ${skipped} tekrar/geçersiz kayıt atlandı.`
);
