const LATIN_RUN = /([A-Za-z][A-Za-z0-9'’".,!?;:()\-/+&%]*(?: [A-Za-z0-9'’".,!?;:()\-/+&%]+)*)/g;

/**
 * Arabic prose that quotes English. Left alone, an Arabic paragraph drags the
 * English punctuation to the wrong end of the line, so each English run is
 * isolated and pinned left to right while the paragraph stays right to left.
 */
export function MixedDirectionText({ text, className }: { text: string; className?: string }) {
  const parts = text.split(LATIN_RUN);
  return (
    // The Cairo webfont draws a standalone Arabic waw as a "g" in this browser (the
    // copied text is clean, so it is the glyph, not the string), so this block asks
    // for the system Arabic faces first and keeps Cairo only as a last resort.
    <div className={className} dir="rtl" style={{ fontFamily: '"Segoe UI", "Noto Naskh Arabic", Tahoma, system-ui, sans-serif' }}>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <span key={index} dir="ltr" style={{ unicodeBidi: 'isolate' }}>
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </div>
  );
}
