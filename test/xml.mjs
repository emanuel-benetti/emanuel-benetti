// Minimal XML well-formedness check (no dependencies). Enough for our generated
// SVGs: balanced tags, quoted attributes, no duplicate attributes, valid entities.

const NAME = '[A-Za-z_][\\w:.-]*';
const TAG = new RegExp(`^<(/?)(${NAME})((?:\\s+${NAME}\\s*=\\s*"[^"<]*")*)\\s*(/?)>`);
const ATTR = new RegExp(`(${NAME})\\s*=`, 'g');
const ENTITY = /&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/;

export function checkXml(src) {
  const stack = [];
  let i = 0;
  let roots = 0;
  while (i < src.length) {
    const lt = src.indexOf('<', i);
    const text = src.slice(i, lt === -1 ? src.length : lt);
    if (ENTITY.test(text)) throw new Error(`bad entity near: ${text.slice(0, 60)}`);
    if (lt === -1) break;
    if (src.startsWith('<!--', lt)) {
      const end = src.indexOf('-->', lt);
      if (end === -1) throw new Error('unterminated comment');
      i = end + 3;
      continue;
    }
    const m = TAG.exec(src.slice(lt));
    if (!m) throw new Error(`malformed tag at ${lt}: ${src.slice(lt, lt + 80)}`);
    const [whole, closing, name, attrs, selfClosing] = m;
    const seen = new Set();
    for (const a of attrs.matchAll(ATTR)) {
      if (seen.has(a[1])) throw new Error(`duplicate attribute ${a[1]} on <${name}>`);
      seen.add(a[1]);
    }
    if (ENTITY.test(attrs)) throw new Error(`bad entity in attributes of <${name}>`);
    if (closing) {
      const open = stack.pop();
      if (open !== name) throw new Error(`</${name}> closes <${open}>`);
    } else if (!selfClosing) {
      if (stack.length === 0) roots++;
      stack.push(name);
    } else if (stack.length === 0) roots++;
    i = lt + whole.length;
  }
  if (stack.length) throw new Error(`unclosed <${stack.at(-1)}>`);
  if (roots !== 1) throw new Error(`expected one root element, found ${roots}`);
  return true;
}
