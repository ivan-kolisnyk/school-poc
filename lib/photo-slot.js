import { escapeHtml, placeholder } from "./shortcodes.js";

/**
 * A photo slot (DESIGN.md 9): the photo an editor uploaded in Pages CMS, or the labeled
 * placeholder until there is one. Every slot follows the rule the hero, news and staff photos
 * follow: the photo shows only with a description (alt text) and an existing file.
 */

/** Why the slot's photo cannot be shown, or null when it can (or when no photo is set). */
export function photoSlotIssue(src, alt, exists = () => true) {
  const image = String(src ?? "").trim();
  if (!image) return null;
  if (!String(alt ?? "").trim()) return `has a photo (${image}) but no photo description`;
  if (!exists(image)) return `photo file not found: ${image}`;
  return null;
}

/**
 * The slot's HTML: the photo cropped to `ratio`, else the placeholder labeled `label`, else ""
 * (no photo and no label: the slot is left out, never an empty box). `sizes` is required by the
 * image plugin, which turns the <img> into a responsive <picture>.
 */
export function photoSlot({ src, alt, label, ratio = "3 / 2", sizes = "100vw" }, exists = () => true) {
  const image = String(src ?? "").trim();
  if (image && photoSlotIssue(image, alt, exists) === null) {
    return `<img class="photo-slot" src="${escapeHtml(image)}" alt="${escapeHtml(String(alt).trim())}" ` +
      `style="aspect-ratio:${escapeHtml(ratio)}" sizes="${escapeHtml(sizes)}">`;
  }
  const text = String(label ?? "").trim();
  return text ? placeholder(text, ratio) : "";
}
