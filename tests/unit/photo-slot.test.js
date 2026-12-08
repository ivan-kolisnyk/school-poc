import { test } from "node:test";
import assert from "node:assert/strict";
import { photoSlot, photoSlotIssue } from "../../lib/photo-slot.js";
import { placeholder } from "../../lib/shortcodes.js";

const missing = () => false;

test("a photo with a description and a file shows, cropped to the slot's shape", () => {
  assert.equal(
    photoSlot({ src: "/images/principal.jpg", alt: "Principal Mendez at the door", label: "Principal Mendez", ratio: "1 / 1", sizes: "240px" }),
    '<img class="photo-slot" src="/images/principal.jpg" alt="Principal Mendez at the door" style="aspect-ratio:1 / 1" sizes="240px">'
  );
});

test("no photo: the labeled placeholder in the same shape", () => {
  assert.equal(photoSlot({ label: "Kids at recess", ratio: "3 / 2" }), placeholder("Kids at recess", "3 / 2"));
  assert.equal(photoSlot({ src: "  ", label: "Kids at recess" }), placeholder("Kids at recess", "3 / 2"), "3:2 by default");
});

test("a photo without a description, or whose file is gone, falls back to the placeholder", () => {
  assert.equal(photoSlot({ src: "/images/a.jpg", alt: " ", label: "Kids" }), placeholder("Kids", "3 / 2"));
  assert.equal(photoSlot({ src: "/images/a.jpg", alt: "Kids", label: "Kids" }, missing), placeholder("Kids", "3 / 2"));
});

test("no photo and no label: nothing, never an empty box", () => {
  assert.equal(photoSlot({}), "");
  assert.equal(photoSlot({ src: "/images/a.jpg", label: "" }), "");
});

test("the issue names what is wrong, or null", () => {
  assert.equal(photoSlotIssue("", ""), null);
  assert.equal(photoSlotIssue("/images/a.jpg", "Kids"), null);
  assert.match(photoSlotIssue("/images/a.jpg", ""), /no photo description/);
  assert.match(photoSlotIssue("/images/a.jpg", "Kids", missing), /photo file not found: \/images\/a\.jpg/);
});

test("values are escaped", () => {
  const html = photoSlot({ src: '/images/"x".jpg', alt: "<b>", label: "x" });
  assert.match(html, /src="\/images\/&quot;x&quot;\.jpg" alt="&lt;b&gt;"/);
});
