// Item-name matching rules from docs/framing.md → "Item names".

const UNCHANGED = new Set(["molasses"]);

const EXCEPTIONS: Record<string, string> = {
  leaves: "leaf",
  loaves: "loaf",
  halves: "half",
  cookies: "cookie",
  pies: "pie",
  brownies: "brownie",
  veggies: "veggie",
  smoothies: "smoothie",
  chilies: "chili",
  quiches: "quiche",
  brioches: "brioche",
};

/** Singular form of one lowercase word. */
function singularize(word: string): string {
  if (UNCHANGED.has(word)) return word;
  const exception = EXCEPTIONS[word];
  if (exception) return exception;
  if (word.length <= 3) return word;
  if (/(ss|us|is)$/.test(word)) return word;
  if (word.endsWith("ies")) return word.slice(0, -3) + "y";
  if (word.endsWith("oes")) return word.slice(0, -2);
  if (/(ches|shes|sses|xes)$/.test(word)) return word.slice(0, -2);
  if (word.endsWith("s")) return word.slice(0, -1);
  return word;
}

/** The matching key: "  Cherry TOMATOES " → "cherry tomato". Two names are the same item when their keys are equal. */
export function nameKey(raw: string): string {
  const words = raw.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  words[words.length - 1] = singularize(words[words.length - 1]!);
  return words.join(" ");
}

/** How an item is shown: "cherry TOMATOES" → "Cherry tomato". */
export function displayName(raw: string): string {
  const key = nameKey(raw);
  return key.charAt(0).toUpperCase() + key.slice(1);
}
