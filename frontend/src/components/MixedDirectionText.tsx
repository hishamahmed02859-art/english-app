const LATIN_RUN = /([A-Za-z][A-Za-z0-9'’".,!?;:()\-/+&%]*(?: [A-Za-z0-9'’".,!?;:()\-/+&%]+)*)/g;

/**
 * Arabic prose that quotes English. Left alone, an Arabic paragraph drags the
 * English punctuation to the wrong end of the line, so each English run is
 * isolated and pinned left to right while the paragraph stays right to left.
 */
export function MixedDirectionText({ text, className }: { text: string; className?: string }) {
  const parts = text.split(LATIN_RUN);
  return (
    <div className={className} dir="rtl">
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
