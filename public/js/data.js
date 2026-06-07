let cache = null;

export async function loadData() {
  if (cache) return cache;
  const res = await fetch('../data/prompts.json');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  cache = await res.json();
  return cache;
}
