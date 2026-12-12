/**
 * Open parameters for the browser's PDF viewer, read from the URL fragment
 * (also on a `blob:` URL): side panel closed and the page fitted to the width,
 * so it fills the preview without a cut-off edge or a sideways scroll.
 * `navpanes` / `view` are Chrome and Edge's; `pagemode` / `zoom=page-width`
 * are Firefox's. Each browser ignores the others'. The toolbar stays.
 * Used by every in-portal PDF preview (report documents, request attachments).
 */
export const PDF_PREVIEW_OPEN_PARAMS = '#toolbar=1&navpanes=0&view=FitH&pagemode=none&zoom=page-width'
