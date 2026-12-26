// A glob loader with a missing or empty base warns and builds an empty collection,
// which would publish pages without their text. Every page that takes a plugin file goes through here.
export function requireDoc<T extends { id: string }>(entries: readonly T[], id: string): T {
  const found = entries.find((e) => e.id === id);
  if (!found) {
    throw new Error(`plugin document «${id}» is missing: PLUGIN_DIR is wrong or the file is gone (${entries.length} entries loaded)`);
  }
  return found;
}
