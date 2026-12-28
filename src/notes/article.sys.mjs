// What was found in a page (vendor/extract.js of Kneko Light) becomes a note. The same rules as
// src/reader.rs there: only names of elements from the lists below, texts and web addresses get
// through, so a page can't put anything into the note that runs or poses as something else.

const LEAST_TEXT = 140;
const LINK_LIMIT = 4096;
const DEEPEST = 200;

const KEEP = {
  p: "p", h1: "h2", h2: "h2", h3: "h3", h4: "h4", h5: "h4", h6: "h4", ul: "ul", menu: "ul", ol: "ol", li: "li",
  blockquote: "blockquote", pre: "pre", table: "table", tr: "tr", th: "th", td: "td", hr: "hr", br: "br", a: "a",
  em: "em", i: "em", cite: "em", dfn: "em", strong: "strong", b: "strong", code: "code", kbd: "code", samp: "code",
  mark: "mark", sub: "sub", sup: "sup", img: "img", math: "math",
};
const KIND = new Map(Object.entries(KEEP));
// Only their content matters, on lines of its own.
const BLOCK = new Set(("div section article main header footer aside nav figure figcaption caption dl dt dd details " +
  "summary address center form fieldset hgroup thead tbody tfoot").split(" "));
const BLOCK_TAGS = new Set("p h2 h3 h4 ul ol li blockquote pre table tr th td hr".split(" "));

const node = (tag, kids = [], value = "") => ({ tag, value, kids });
const isText = n => typeof n === "string";

function isBlank(n) {
  if (isText(n)) return n.trim() === "";
  if (n.tag === "img" || n.tag === "hr") return false;
  if (n.tag === "pre" || n.tag === "math") return n.value.trim() === "";
  return n.kids.every(isBlank);
}

function letters(n) {
  if (isText(n)) return n.length;
  if (n.tag === "img") return 0;
  return n.kids.reduce((sum, k) => sum + letters(k), n.tag === "pre" || n.tag === "math" ? n.value.length : 0);
}

// A web address, or nothing. Logins in it are left out.
export function webAddress(text) {
  const url = URL.parse(text);
  if (!url || !/^https?:$/.test(url.protocol) || !url.hostname) return null;
  url.username = url.password = "";
  return url.href.length <= LINK_LIMIT ? url.href : null;
}

// [name, value, children...]
function parts(value) {
  return Array.isArray(value) && isText(value[0]) && isText(value[1]) ? [value[0], value[1], value.slice(2)] : null;
}

function tooDeep(kids, depth = 0) {
  return depth > DEEPEST || kids.some(k => Array.isArray(k) && tooDeep(k, depth + 1));
}

function hasBlocks(kids) {
  return kids.some(kid => {
    const p = parts(kid);
    return p && (BLOCK.has(p[0]) || BLOCK_TAGS.has(KIND.get(p[0])) || hasBlocks(p[2]));
  });
}

// No space at the ends of a line.
function trimLine(line) {
  const empty = n => n !== undefined && (isText(n) ? n.trim() === "" : n.tag === "br");
  while (empty(line.at(-1))) line.pop();
  while (empty(line[0])) line.shift();
  if (isText(line[0])) line[0] = line[0].trimStart();
  if (isText(line.at(-1))) line[line.length - 1] = line.at(-1).trimEnd();
  return line;
}

function endLine(line, out) {
  trimLine(line);
  if (!line.every(isBlank)) out.push(node("p", line.slice()));
  line.length = 0;
}

// Content on lines of its own: loose text becomes paragraphs.
function flow(kids, out = []) {
  const line = [];
  for (const kid of kids) {
    if (isText(kid)) {
      line.push(kid);
      continue;
    }
    const p = parts(kid);
    if (!p) continue;
    const [name, value, inner] = p;
    if (BLOCK_TAGS.has(KIND.get(name))) {
      endLine(line, out);
      block(KIND.get(name), value, inner, out);
    } else if (BLOCK.has(name) || hasBlocks(inner)) {
      endLine(line, out);
      flow(inner, out);
    } else {
      inline([kid], line);
    }
  }
  endLine(line, out);
  return out;
}

function block(tag, value, kids, out) {
  let made;
  if (tag === "hr") {
    made = node(tag);
  } else if (tag === "pre") {
    made = node(tag, [], value.replace(/^\n+/, "").trimEnd());
  } else if (tag === "ul" || tag === "ol") {
    made = node(tag, items(kids));
  } else if (tag === "table") {
    const found = rows(kids);
    // A table for the layout of the page, not for data.
    if (found.every(row => row.kids.length < 2)) {
      for (const cell of found.flatMap(row => row.kids)) {
        if (cell.kids.some(n => BLOCK_TAGS.has(n.tag))) out.push(...cell.kids);
        else out.push(node("p", cell.kids));
      }
      return;
    }
    made = node(tag, found);
  } else if (tag === "blockquote") {
    made = node(tag, flow(kids));
  } else if (/^h/.test(tag)) {
    made = node(tag, oneLine(kids));
  } else if (hasBlocks(kids)) {
    flow(kids, out);
    return;
  } else {
    made = node("p", oneLine(kids));
  }
  if (!isBlank(made)) out.push(made);
}

function items(kids) {
  const found = [];
  for (const kid of kids) {
    const p = parts(kid);
    if (!p) continue;
    const tag = KIND.get(p[0]);
    if (tag !== "li" && tag !== "ul" && tag !== "ol") {
      found.push(...items(p[2]));
      continue;
    }
    const item = node("li", tag === "li" ? cell(p[2]) : flow([kid]));
    if (!isBlank(item)) found.push(item);
  }
  return found;
}

function rows(kids, out = []) {
  for (const [name, , inner] of kids.map(parts).filter(Boolean)) {
    if (name === "tr") {
      const cells = inner.map(parts).filter(p => p && /^t[hd]$/.test(p[0])).map(p => node(p[0], cell(p[2])));
      if (!cells.every(isBlank)) out.push(node("tr", cells));
    } else if (/^t(head|body|foot)$/.test(name)) {
      rows(inner, out);
    }
  }
  return out;
}

// Content of a list item or a table cell: one line when it is one.
function cell(kids) {
  if (!hasBlocks(kids)) return oneLine(kids);
  const out = flow(kids);
  return out.length === 1 && out[0].tag === "p" ? out[0].kids : out;
}

function oneLine(kids) {
  return trimLine(inline(kids, []));
}

function inline(kids, line) {
  for (const kid of kids) {
    if (isText(kid)) {
      line.push(kid);
      continue;
    }
    const p = parts(kid);
    if (!p) continue;
    const [name, value, inner] = p;
    const tag = KIND.get(name);
    if (tag === "br") {
      line.push(node("br"));
    } else if (tag === "img") {
      const address = webAddress(value);
      if (address) line.push(node("img", [isText(inner[0]) ? inner[0].trim() : ""], address));
    } else if (tag === "math") {
      line.push(node("math", [], value.trim()));
    } else if (tag === "pre") {
      line.push(node("code", [value]));
    } else if (BLOCK.has(name) || BLOCK_TAGS.has(tag)) {
      line.push(" ");
      inline(inner, line);
      line.push(" ");
    } else {
      const inside = inline(inner, []);
      const address = tag === "a" ? webAddress(value) : "";
      if (!tag || address === null) line.push(...inside);
      else if (!inside.every(isBlank)) line.push(node(tag, inside, address));
      else if (tag === "a") line.push(...inside);
    }
  }
  return line;
}

// The answer of extract.js, or null when there is no article. `url` is the address that the tab
// shows, never one that the page told.
export function readArticle(answer, url, pageTitle) {
  let list;
  try {
    list = JSON.parse(answer);
  } catch (e) {
    return null;
  }
  if (!Array.isArray(list) || !Array.isArray(list[6]) || tooDeep(list[6])) return null;
  const text = i => [...(isText(list[i]) ? list[i] : "").split(/[\s\p{Cc}]+/u).filter(Boolean).join(" ")].slice(0, 300).join("");
  const body = flow(list[6]);
  if (body.reduce((sum, n) => sum + letters(n), 0) < LEAST_TEXT) return null;
  const host = URL.parse(url)?.hostname ?? "";
  const title = text(1) || pageTitle.trim() || host;
  // Many articles begin with their own title.
  const first = body[0];
  if (first.tag === "h2" && first.kids.length === 1 && isText(first.kids[0]) && first.kids[0].trim() === title) body.shift();
  const day = text(5).slice(0, 10);
  return { url, title, byline: text(2), published: /^\d{4}-\d\d-\d\d$/.test(day) ? day : "", cut: list[7] === true, body };
}

// ---- Markdown -------------------------------------------------------------------------------

const LETTER = /[\p{Alphabetic}\p{N}]/u;

// Text that Markdown and the note programs show as it is.
function escape(text) {
  let out = "";
  let before = " ";
  const all = [...text];
  all.forEach((c, i) => {
    const next = all[i + 1] ?? " ";
    const special = "\\*`[]<$|".includes(c) ||
      (c === "_" && !(LETTER.test(before) && LETTER.test(next))) ||
      (c === "#" && !LETTER.test(before)) ||
      ("~=%".includes(c) && next === c) ||
      (c === "&" && /[#a-z0-9]/i.test(next));
    out += (special ? "\\" : "") + (/\p{Cc}/u.test(c) ? " " : c);
    before = c;
  });
  return out;
}

// A paragraph must not begin like a list, a quote or a line.
function guardStart(line) {
  return line.replace(/^(\d+)(?=[.)])/, "$1\\").replace(/^(?=[-+>=])/, "\\");
}

function target(address) {
  return address.replace(/[()<> ]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
}

// Marks go close to the words: `** a**` would show the stars.
function wrap(mark, end, inner) {
  const core = inner.trim();
  if (!core) return inner;
  const start = inner.length - inner.trimStart().length;
  return inner.slice(0, start) + mark + core + end + inner.slice(start + core.length);
}

function plain(nodes) {
  return nodes.map(n => (isText(n) ? n : n.tag === "math" ? n.value : plain(n.kids))).join("");
}

function fenceFor(text, fence) {
  while (text.includes(fence)) fence += "`";
  return fence;
}

function code(text) {
  text = text.replace(/[\r\n]/g, " ");
  const fence = fenceFor(text, "`");
  const space = text.startsWith("`") || text.endsWith("`") ? " " : "";
  return fence + space + text + space + fence;
}

function spans(nodes) {
  return nodes.map(n => {
    if (isText(n)) return escape(n);
    switch (n.tag) {
      case "br": return "  \n";
      case "a": return `[${spans(n.kids).replaceAll("\n", " ")}](${target(n.value)})`;
      case "img": return `![${escape(plain(n.kids))}](${target(n.value)})`;
      case "math": return "$" + n.value.replaceAll("$", "\\$").split(/\s+/).filter(Boolean).join(" ") + "$";
      case "code": return code(plain(n.kids));
      case "em": return wrap("*", "*", spans(n.kids));
      case "strong": return wrap("**", "**", spans(n.kids));
      case "mark": return wrap("==", "==", spans(n.kids));
      case "sub": return wrap("<sub>", "</sub>", spans(n.kids));
      case "sup": return wrap("<sup>", "</sup>", spans(n.kids));
      default: return spans(n.kids);
    }
  }).join("");
}

const holdsBlocks = nodes => nodes.some(n => BLOCK_TAGS.has(n.tag));

function blocks(nodes) {
  return nodes.filter(n => !isText(n)).map(n => {
    switch (n.tag) {
      case "h2": return "## " + spans(n.kids).replaceAll("\n", " ");
      case "h3": return "### " + spans(n.kids).replaceAll("\n", " ");
      case "h4": return "#### " + spans(n.kids).replaceAll("\n", " ");
      case "hr": return "---";
      case "pre": {
        const fence = fenceFor(n.value, "```");
        return `${fence}\n${n.value}\n${fence}`;
      }
      case "blockquote":
        return blocks(n.kids).join("\n\n").split("\n").map(l => (l ? "> " + l : ">")).join("\n");
      case "ul":
      case "ol":
        return n.kids.map((item, i) => {
          const mark = n.tag === "ol" ? `${i + 1}. ` : "- ";
          const inner = holdsBlocks(item.kids) ? blocks(item.kids).join("\n\n") : guardStart(spans(item.kids));
          return mark + inner.replace(/\n(?=[^\n])/g, "\n" + " ".repeat(mark.length));
        }).join("\n");
      case "table": return table(n.kids);
      default: return guardStart(spans(n.kids));
    }
  });
}

function table(found) {
  const cells = found.map(row => row.kids.map(c =>
    (holdsBlocks(c.kids) ? blocks(c.kids).join(" ") : spans(c.kids)).split(/\s+/).filter(Boolean).join(" ")));
  const width = Math.max(0, ...cells.map(row => row.length));
  const lines = cells.map(row => `| ${Array.from({ length: width }, (_, i) => row[i] ?? "").join(" | ")} |`);
  lines.splice(1, 0, "|" + " --- |".repeat(width));
  return lines.join("\n");
}

// The note: a Markdown file with the address and the date at its top.
export function markdown(article, day) {
  const quoted = text => JSON.stringify(text);
  return `---\ntitle: ${quoted(article.title)}\nsource: ${quoted(article.url)}\n` +
    (article.byline ? `author: ${quoted(article.byline)}\n` : "") +
    (article.published ? `published: ${article.published}\n` : "") +
    `saved: ${day}\n---\n\n# ${escape(article.title)}\n\n` + blocks(article.body).join("\n\n") + "\n";
}

// Name of the file, without its end. Characters that end a link in note programs are left out.
export function noteName(title) {
  const name = title.replace(/[/\\#^[\]|:<>"?*\p{Cc}\p{Cf}]/gu, " ").split(/\s+/).filter(Boolean).join(" ");
  const short = [...name].slice(0, 100).join("").replace(/^[. ]+|[. ]+$/g, "");
  if (!short) return "note";
  return /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(short) ? "_" + short : short;
}
