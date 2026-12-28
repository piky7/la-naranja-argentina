import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const globalCss=readFileSync(new URL("../src/index.css",import.meta.url),"utf8");
const homeCss=readFileSync(new URL("../src/pages/Home.css",import.meta.url),"utf8");

test("Inter y Anton se cargan sin bloquear el render ni duplicar solicitudes",()=>{
  assert.doesNotMatch(homeCss,/@import\s+(?:url\()?["']?https:\/\/fonts\.googleapis\.com/i);
  assert.match(html,/fonts\.googleapis\.com\/css2\?family=Anton&family=Inter:wght@100\.\.900&display=swap/);
  assert.match(html,/rel="stylesheet" media="print" onload="this\.media='all'"/);
  assert.match(html,/<noscript><link href="https:\/\/fonts\.googleapis\.com\/css2\?family=Anton&family=Inter:wght@100\.\.900&display=swap" rel="stylesheet" \/><\/noscript>/);
  assert.equal((html.match(/<link[^>]+fonts\.googleapis\.com\/css2/g)||[]).length,2);
});

test("Inter es la fuente principal y Anton conserva la identidad de títulos",()=>{
  assert.match(globalCss,/font-family:\s*Inter,\s*Arial,\s*sans-serif/i);
  assert.match(homeCss,/font-family:\s*["']?Anton["']?,\s*Impact/i);
  assert.match(html,/<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin/);
});
