#!/usr/bin/env node
/**
 * i18n 健全性检查 —— 把「界面上出现原始 key」这类缺陷挡在提交之前。
 *
 * 检查三件事：
 *  1. 重复键：JSON.parse 会静默保留最后一个，前面的定义变成死词条，
 *     而「键数相等」的检查方式发现不了。这里用原始文本按缩进层级扫描。
 *  2. en / zh 叶子键对齐：任何一侧多出或缺少键都算失败。
 *  3. 未解析的 t() 字面量：`t('a.b')` 指向不存在的键时，i18next 会把
 *     原始 key 字符串直接渲染到界面上。
 *
 * 用法：node scripts/check-i18n.mjs   （退出码 0 = 通过，1 = 有问题）
 */

import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

// 仓库根目录必须用 fileURLToPath 解析：URL.pathname 在 Windows 上会返回
// "/D:/a/repo"，被判成盘符根下的相对路径，readFileSync 直接 ENOENT。
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
// 语言集与 readernew 对齐（11 种）：en / zh / zh-Hant / ja / ko / ru / fr / pt / th / bo / ug
const LOCALES = {
  en: join(ROOT, 'src/pc/i18n/locales/en.json'),
  zh: join(ROOT, 'src/pc/i18n/locales/zh.json'),
  'zh-Hant': join(ROOT, 'src/pc/i18n/locales/zh-Hant.json'),
  ja: join(ROOT, 'src/pc/i18n/locales/ja.json'),
  ko: join(ROOT, 'src/pc/i18n/locales/ko.json'),
  ru: join(ROOT, 'src/pc/i18n/locales/ru.json'),
  fr: join(ROOT, 'src/pc/i18n/locales/fr.json'),
  pt: join(ROOT, 'src/pc/i18n/locales/pt.json'),
  th: join(ROOT, 'src/pc/i18n/locales/th.json'),
  bo: join(ROOT, 'src/pc/i18n/locales/bo.json'),
  ug: join(ROOT, 'src/pc/i18n/locales/ug.json'),
}
const SRC = join(ROOT, 'src')

const problems = []
const note = (msg) => problems.push(msg)

/** 统一按 LF 读取，保证行号与断言在 CRLF 检出的工作区里也一致。 */
const read = (file) => readFileSync(file, 'utf8').replace(/\r\n/g, '\n')

// ───────────────────────────── 1. 重复键（原始文本扫描） ─────────────────────────────
// 依据：这些文件由工具格式化，每个键独占一行且值为单行；JSON 字符串不能含裸换行。
// 注意：重复检测只能靠原始文本——JSON.parse 会静默保留最后一个，事后无从发现。
function findDuplicateKeys(file) {
  const text = read(file)
  const lines = text.split('\n')
  const stack = [] // { indent, key }
  const seen = new Set()
  const dups = []

  for (let i = 0; i < lines.length; i++) {
    const m = /^(\s*)"((?:[^"\\]|\\.)*)"\s*:/.exec(lines[i])
    if (!m) continue
    const indent = m[1].length
    const key = m[2]
    while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop()
    const path = [...stack.map((s) => s.key), key].join('.')
    if (seen.has(path)) dups.push({ path, line: i + 1 })
    else seen.add(path)
    stack.push({ indent, key })
  }
  return dups
}

// 叶子键集合以后者为准：JSON.parse 是「实际生效」的定义，
// 原始文本扫描只用来发现前面那些被忽略掉的重复定义。
function flatten(obj, prefix = '', out = new Set()) {
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, path, out)
    else out.add(path)
  }
  return out
}

const leafSets = {}
for (const [lang, file] of Object.entries(LOCALES)) {
  leafSets[lang] = flatten(JSON.parse(read(file)))
  for (const d of findDuplicateKeys(file)) {
    note(`重复键  ${relative(ROOT, file)}:${d.line}  ${d.path}  （JSON.parse 只保留最后一个，前面的定义是死词条）`)
  }
}

// ───────────────────────────── 2. 各语言 vs en 对齐 ─────────────────────────────
// 所有语言包都必须与 en 有完全相同的叶子键集合（缺 key 会回落英文，但多 / 少 key 说明翻译漏了）
const en = leafSets.en
for (const [lang, leaves] of Object.entries(leafSets)) {
  if (lang === 'en') continue
  for (const k of en) if (!leaves.has(k)) note(`缺少词条  ${lang}.json 缺少 ${k}`)
  for (const k of leaves) if (!en.has(k)) note(`多余词条  ${lang}.json 多出 ${k}`)
}

// 2b. 占位符一致：翻译里的 {{var}} 必须和 en 的一致（否则 {{var}} 丢了会渲染成字面量）
const rawValues = {}
for (const [lang, file] of Object.entries(LOCALES)) {
  const out = new Map()
  const walkVals = (obj, prefix = '') => {
    for (const [k, v] of Object.entries(obj)) {
      const path = prefix ? `${prefix}.${k}` : k
      if (v && typeof v === 'object' && !Array.isArray(v)) walkVals(v, path)
      else out.set(path, String(v))
    }
  }
  walkVals(JSON.parse(read(file)))
  rawValues[lang] = out
}
const placeholderRe = /\{\{[^}]+\}\}/g
for (const [lang, values] of Object.entries(rawValues)) {
  if (lang === 'en') continue
  for (const [k, v] of values) {
    const enV = rawValues.en.get(k)
    if (enV === undefined) continue
    const a = (enV.match(placeholderRe) || []).sort().join(',')
    const b = (v.match(placeholderRe) || []).sort().join(',')
    if (a !== b) note(`占位符不一致  ${lang}.json ${k}  en:[${a}]  ${lang}:[${b}]`)
  }
}

// ───────────────────────────── 3. 未解析的 t() 字面量 ─────────────────────────────
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (/\.(ts|tsx)$/.test(p)) out.push(p)
  }
  return out
}

// t('a.b') / t("a.b") / <Trans i18nKey="a.b">；跳过模板字符串与变量（无法静态判定）
const RE_T = /\bt\(\s*['"]([A-Za-z0-9_.-]+)['"]/g
const RE_TRANS = /i18nKey=\{?['"]([A-Za-z0-9_.-]+)['"]/g

let checked = 0
for (const file of walk(SRC)) {
  const text = read(file)
  for (const re of [RE_T, RE_TRANS]) {
    re.lastIndex = 0
    let m
    while ((m = re.exec(text)) !== null) {
      checked++
      const key = m[1]
      if (!en.has(key)) {
        const line = text.slice(0, m.index).split('\n').length
        note(`未解析键  ${relative(ROOT, file)}:${line}  t('${key}') 指向不存在的词条`)
      }
    }
  }
}

// ───────────────────────────── 结果 ─────────────────────────────
const total = en.size
if (problems.length) {
  console.error(`\n✗ i18n 检查未通过（en ${total} / zh ${zh.size} 个叶子键，扫描 ${checked} 处引用）\n`)
  for (const p of problems) console.error('  ' + p)
  console.error(`\n共 ${problems.length} 个问题。\n`)
  process.exit(1)
}

console.log(`✓ i18n 检查通过：${Object.keys(LOCALES).length} 种语言 × ${total} 个叶子键对齐（en = zh = …），无重复键，${checked} 处引用全部可解析。`)
