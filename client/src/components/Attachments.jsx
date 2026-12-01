import { Paperclip, FileText, X } from 'lucide-react';

const MAX_FILES = 3;
const MAX_MB = 4;

// Show saved attachments (links to Cloudinary)
export function AttachmentList({ items }) {
  if (!items?.length) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {items.map((a, i) => (
        <a key={i} href={a.url} target="_blank" rel="noreferrer"
          className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:border-brand hover:text-brand">
          {a.mimeType?.startsWith('image/') ? <img src={a.url} alt="" className="h-8 w-8 rounded object-cover" /> : <FileText size={16} />}
          <span className="max-w-[140px] truncate">{a.name}</span>
        </a>
      ))}
    </div>
  );
}

// File picker: removable list of chosen files, button is disabled once the limit is reached
export function FilePicker({ files, setFiles }) {
  const full = files.length >= MAX_FILES;

  const add = (e) => {
    const picked = [...e.target.files];
    e.target.value = '';
    if (files.length + picked.length > MAX_FILES) alert(`You can attach up to ${MAX_FILES} files. Extra files were ignored.`);
    const next = [...files, ...picked].slice(0, MAX_FILES);
    if (next.some((f) => f.size > MAX_MB * 1024 * 1024)) return alert(`Each file must be ${MAX_MB} MB or smaller`);
    setFiles(next);
  };

  return (
    <div>
      <label className={`btn-ghost !px-3 !py-1.5 text-xs ${full ? 'pointer-events-none cursor-not-allowed opacity-50' : 'cursor-pointer'}`} aria-disabled={full}>
        <Paperclip size={14} /> {full ? `Maximum ${MAX_FILES} files attached` : `Attach files (JPG, PNG, PDF, max ${MAX_FILES})`}
        <input type="file" hidden multiple disabled={full} accept="image/jpeg,image/png,image/webp,application/pdf" onChange={add} />
      </label>
      {files.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {files.map((f, i) => (
            <span key={i} className="flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1 text-xs">
              <span className="max-w-[140px] truncate">{f.name}</span>
              <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label="Remove file"><X size={12} /></button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
