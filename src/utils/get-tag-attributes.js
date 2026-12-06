const attrRe = /([\w:]+)(?:=(?:"([^"]*)"|(\S+)))?/g;

// forbidden tag attributes
const forbiddenKeys = ['__proto__', 'constructor', 'prototype'];

// allow only primitive types
function parseValue(value) {
  try {
    const parsed = JSON.parse(value);
    return (parsed !== null && typeof parsed === 'object') ? value : parsed;
  } catch(e) { // eslint-disable-line no-unused-vars
    return value;
  }
}

export default function getTagAttributes(options) {
  const attributes = {};
  if (!options) return attributes;

  // [tag=value]
  if (options.startsWith("=")) {
    attributes.DEFAULT = options.slice(1).trim();
    return attributes;
  }

  // [tag key=value foo="bar"]
  let match;
  while ((match = attrRe.exec(options))) {
    const key = match[1];
    if (forbiddenKeys.includes(key)) {
      continue;
    }
    attributes[key] = parseValue(match[2] ?? match[3] ?? "true");
  }

  return attributes;
}
