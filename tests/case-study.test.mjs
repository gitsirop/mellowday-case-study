import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = await readFile(path.join(root, 'index.html'), 'utf8');
const css = await readFile(path.join(root, 'static/css/styles.css'), 'utf8');
const js = await readFile(path.join(root, 'static/js/app.js'), 'utf8');

async function exists(relativePath) {
  await access(path.join(root, relativePath), constants.F_OK);
  return true;
}

test('main entry point contains Russian language and responsive viewport', () => {
  assert.match(html, /<html lang="ru">/);
  assert.match(html, /name="viewport"[^>]+width=device-width/);
});

test('entry point links the local stylesheet and module script', () => {
  assert.match(html, /href="static\/css\/styles\.css"/);
  assert.match(html, /src="static\/js\/app\.js"/);
});

test('all case-study sections have unique IDs', () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(ids.length, new Set(ids).size);
});

test('every local image reference resolves', async () => {
  const references = [...html.matchAll(/(?:src|href|data-full|content)="(assets\/[^"#]+)"/g)]
    .map((match) => match[1])
    .filter((value) => !value.startsWith('http'));
  for (const reference of references) await exists(reference);
  assert.ok(references.length >= 15);
});

test('video has a local MP4 source and poster', async () => {
  assert.match(html, /<video[^>]+controls/);
  assert.match(html, /<source src="assets\/video\/mellowday-demo\.mp4" type="video\/mp4">/);
  await exists('assets/video/mellowday-demo.mp4');
  await exists('assets/video/demo-poster.jpg');
});

test('desktop and mobile Lighthouse evidence is included', async () => {
  await exists('assets/images/lighthouse-desktop.png');
  await exists('assets/images/lighthouse-mobile.png');
  assert.match(html, /Performance 98/);
  assert.match(html, /Performance 99/);
});

test('all primary gallery image controls have accessible labels or alt text', () => {
  const buttons = [...html.matchAll(/<button class="image-open"[\s\S]*?<\/button>/g)].map((match) => match[0]);
  assert.ok(buttons.length >= 8);
  for (const button of buttons) assert.match(button, /<img[^>]+alt="[^"]+"/);
});

test('lightbox interaction uses native dialog controls', () => {
  assert.match(html, /<dialog class="lightbox"/);
  assert.match(html, /aria-label="Закрыть просмотр"/);
  assert.match(js, /showModal\(\)/);
  assert.match(js, /Escape/);
});

test('page honors reduced motion preferences', () => {
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(js, /prefers-reduced-motion/);
});

test('responsive breakpoints cover small phones and tablets', () => {
  assert.match(css, /max-width:\s*900px/);
  assert.match(css, /max-width:\s*640px/);
  assert.match(css, /max-width:\s*360px/);
});

test('no external font or JavaScript CDN is loaded by the case study', () => {
  assert.doesNotMatch(html, /fonts\.googleapis|fonts\.gstatic|cdnjs|jsdelivr|unpkg/);
  assert.doesNotMatch(html, /<script[^>]+src="https?:/);
});

test('404 page, README and license are present', async () => {
  await exists('404.html');
  await exists('README.md');
  await exists('LICENSE');
  await exists('ASSET-LICENSE.md');
});

test('project page links to the original live demo and source repository', () => {
  assert.match(html, /https:\/\/gitsirop\.github\.io\/mellowday\//);
  assert.match(html, /https:\/\/github\.com\/gitsirop\/mellowday/);
});

test('all images include alternative text and internal links resolve', async () => {
  const imageTags = [...html.matchAll(/<img\b[^>]*>/g)].map((match) => match[0]);
  assert.ok(imageTags.length >= 12);
  for (const tag of imageTags) assert.match(tag, /\balt="[^"]*"/);
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
  const anchors = [...html.matchAll(/<a\b[^>]*href="#([^"]+)"[^>]*>/g)].map((match) => match[1]);
  for (const id of anchors) assert.ok(ids.has(id), `Missing in-page target: #${id}`);
});

test('external links opened in a new tab use safe rel attributes', () => {
  const externalTabs = [...html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)].map((match) => match[0]);
  assert.ok(externalTabs.length >= 4);
  for (const tag of externalTabs) assert.match(tag, /rel="noopener noreferrer"/);
});

test('GitHub Pages workflow and static-hosting marker are included', async () => {
  await exists('.github/workflows/pages.yml');
  await exists('.nojekyll');
  await exists('robots.txt');
  const workflow = await readFile(path.join(root, '.github/workflows/pages.yml'), 'utf8');
  assert.match(workflow, /actions\/deploy-pages@v4/);
  assert.match(workflow, /npm test/);
});
