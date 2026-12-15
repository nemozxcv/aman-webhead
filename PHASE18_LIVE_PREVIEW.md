# AmanWebHead Phase 18 — Live Preview & Click-to-Select

## Apply
Extract this update-only ZIP into the existing project root:
`C:\Users\n3mov\Videos\Projects\amanwebhead-portfolio-v3`

Stop the running Next.js dev server with Ctrl+C, extract the ZIP into the project root, then run `npm run dev` once.

## Use
1. Open `/admin/builder` and sign in.
2. Click **Live preview & click to edit**.
3. Wait for the preview badge to show **Connected**.
4. Click an outlined section, column or element inside the preview.
5. Its matching section/target is selected in the editor panel. Use **Edit content** or **Spacing & layout** to make changes.
6. Save the draft; the preview reloads with the saved draft. Publish using the existing global publishing controls.

## Security and behavior
- The iframe uses `/?preview=1&builder=1` and activates the selection bridge only if `/api/site-content?preview=1` confirms an authenticated admin preview session.
- Parent/iframe messages are same-origin and validated against the known builder-node ID format.
- Clicks on selectable nodes are intercepted in editor mode so links, buttons and project interactions do not activate accidentally.
- Normal public visits have no editor overlay or selection listeners.
- Homepage GSAP/Three.js code and the public visual layout are not changed by this patch.

## Notes
This is a live visual selector for the existing builder targets; it does not create new arbitrary DOM elements or enable freeform drag-and-drop layout editing. Only the existing 29 builder nodes are selectable.
