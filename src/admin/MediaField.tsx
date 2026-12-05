import { useId, useRef, useState } from "react";
import { LuCircleCheck, LuInfo, LuTrash2, LuTriangleAlert, LuUpload } from "react-icons/lu";
import type { Video } from "../schema/portfolio";
import { parseVideoLink, VIDEO_KIND_LABEL } from "../lib/video";
import { MAX_BYTES, WARN_BYTES, formatBytes, useMediaResolver } from "../lib/media";
import { useAdmin } from "./context";
import { FieldShell, Segmented } from "./forms";

/*
 * Media inputs. Uploaded files are kept in this browser until you publish, then committed
 * to public/media/. Over 25 MB we warn and recommend a link; over 100 MB GitHub would
 * reject the file, so we refuse it.
 */

type UploadCheck = { kind: "ok" } | { kind: "warn"; file: File } | { kind: "reject"; message: string };

function checkSize(file: File): UploadCheck {
  if (file.size > MAX_BYTES) {
    return {
      kind: "reject",
      message: `${file.name} is ${formatBytes(file.size)}. GitHub rejects files over 100 MB, so upload it to YouTube, Vimeo or Google Drive and paste the link instead.`,
    };
  }
  if (file.size > WARN_BYTES) return { kind: "warn", file };
  return { kind: "ok" };
}

function SizeWarning({ file, onUseLink, onUpload }: { file: File; onUseLink?: () => void; onUpload: () => void }) {
  return (
    <div role="alert" className="mt-3 rounded-2xl border border-warning/40 bg-warning/10 p-4 text-sm">
      <p className="flex gap-2 font-medium">
        <LuTriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
        {file.name} is {formatBytes(file.size)}.
      </p>
      <p className="mt-1.5 text-muted">
        Files over 25 MB make your repository heavy and slow to deploy. A YouTube, Vimeo or Google Drive link is recommended
        instead. (GitHub rejects anything over 100 MB.)
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {onUseLink && (
          <button type="button" onClick={onUseLink} className="btn btn-primary btn-sm">
            Use a link instead
          </button>
        )}
        <button type="button" onClick={onUpload} className="btn btn-glass btn-sm">
          Upload anyway
        </button>
      </div>
    </div>
  );
}

function fileName(path: string) {
  return path.split("/").pop() ?? path;
}

export function VideoField({ value, onChange }: { value: Video | null; onChange: (value: Video | null) => void }) {
  const api = useAdmin();
  const inputId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"link" | "upload">(value?.kind === "file" ? "upload" : "link");
  const [link, setLink] = useState(value && value.kind !== "file" ? value.src : "");
  const [warn, setWarn] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const detected = parseVideoLink(link);
  const pending = value?.kind === "file" ? api.pendingMedia.get(value.src) : undefined;

  const commitFile = async (file: File) => {
    setBusy(true);
    setWarn(null);
    try {
      if (value?.kind === "file" && api.pendingMedia.has(value.src)) api.removeMedia(value.src);
      const path = await api.addMedia(file);
      onChange({ kind: "file", src: path });
    } catch {
      setError("Couldn't keep that file in this browser. Try a smaller file or a link.");
    } finally {
      setBusy(false);
    }
  };

  const onPick = (file: File | undefined) => {
    setError("");
    if (!file) return;
    const check = checkSize(file);
    if (check.kind === "reject") setError(check.message);
    else if (check.kind === "warn") setWarn(check.file);
    else void commitFile(file);
    if (fileRef.current) fileRef.current.value = "";
  };

  const remove = () => {
    if (value?.kind === "file" && api.pendingMedia.has(value.src)) api.removeMedia(value.src);
    onChange(null);
    setLink("");
  };

  return (
    <fieldset className="space-y-3">
      <legend className="mb-1.5 text-sm font-medium">Video preview</legend>
      <Segmented
        label="Video source"
        value={mode}
        onChange={setMode}
        options={[
          { value: "link", label: "Paste a link" },
          { value: "upload", label: "Upload a file" },
        ]}
      />

      {mode === "link" ? (
        <div>
          <label htmlFor={inputId} className="sr-only">
            Video link
          </label>
          <input
            id={inputId}
            type="url"
            value={link}
            placeholder="https://youtu.be/… · vimeo.com/… · drive.google.com/…"
            onChange={(e) => {
              const v = e.target.value;
              setLink(v);
              const parsed = parseVideoLink(v);
              if (parsed) onChange(parsed);
              else if (!v.trim() && value?.kind !== "file") onChange(null);
            }}
            aria-describedby={`${inputId}-msg`}
            aria-invalid={link.trim() && !detected ? true : undefined}
            className="field"
          />
          <p id={`${inputId}-msg`} className="mt-1.5 flex gap-1.5 text-xs text-muted">
            {!link.trim() ? (
              "YouTube, Vimeo or Google Drive."
            ) : detected ? (
              <>
                <LuCircleCheck className="mt-px size-3.5 shrink-0 text-success" aria-hidden="true" />
                {detected.kind === "drive"
                  ? "Google Drive link: plays when clicked (Drive doesn't allow muted hover previews). Set sharing to “Anyone with the link”."
                  : `${VIDEO_KIND_LABEL[detected.kind]} link: the first 5 seconds preview muted on hover; click plays the full video with sound.`}
              </>
            ) : (
              <span className="text-danger">That doesn't look like a YouTube, Vimeo or Google Drive video link.</span>
            )}
          </p>
        </div>
      ) : (
        <div>
          <input
            ref={fileRef}
            id={inputId}
            type="file"
            accept="video/mp4,video/webm"
            className="sr-only"
            onChange={(e) => onPick(e.target.files?.[0])}
          />
          <label htmlFor={inputId} className="btn btn-glass btn-sm">
            <LuUpload className="size-4" aria-hidden="true" />
            {busy ? "Saving…" : value?.kind === "file" ? "Replace video file" : "Choose an MP4 or WebM"}
          </label>
          <p className="mt-1.5 flex gap-1.5 text-xs text-muted">
            <LuInfo className="mt-px size-3.5 shrink-0" aria-hidden="true" />
            Keep it under 25 MB. The first 5 seconds loop as the preview. It's uploaded to public/media/ when you publish.
          </p>
          {warn && <SizeWarning file={warn} onUseLink={() => { setWarn(null); setMode("link"); }} onUpload={() => void commitFile(warn)} />}
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      {value && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-subtle px-3 py-2 text-sm">
          <span className="min-w-0 truncate">
            <span className="font-medium">{VIDEO_KIND_LABEL[value.kind]}</span>
            <span className="text-muted">
              {" · "}
              {value.kind === "file" ? fileName(value.src) : value.src}
              {pending ? ` · ${formatBytes(pending.size)} · not published yet` : ""}
            </span>
          </span>
          <button type="button" onClick={remove} className="btn btn-ghost btn-sm shrink-0 text-danger" aria-label="Remove video">
            <LuTrash2 className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </fieldset>
  );
}

/** Image or document: paste a URL or upload a file. Used for posters, photos, gallery images, résumé PDFs. */
export function FileOrUrlField({
  label,
  value,
  onChange,
  accept,
  help,
  preview = true,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  accept: string;
  help?: string;
  preview?: boolean;
}) {
  const api = useAdmin();
  const resolve = useMediaResolver();
  const id = useId();
  const fileId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [warn, setWarn] = useState<File | null>(null);
  const [error, setError] = useState("");
  const isUpload = value && !/^https?:\/\//i.test(value);
  const pending = isUpload ? api.pendingMedia.get(value) : undefined;

  const commit = async (file: File) => {
    setWarn(null);
    try {
      if (value && api.pendingMedia.has(value)) api.removeMedia(value);
      onChange(await api.addMedia(file));
    } catch {
      setError("Couldn't keep that file in this browser.");
    }
  };

  const onPick = (file: File | undefined) => {
    setError("");
    if (!file) return;
    const check = checkSize(file);
    if (check.kind === "reject") setError(check.message);
    else if (check.kind === "warn") setWarn(check.file);
    else void commit(file);
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <FieldShell id={id} label={label} help={help} error={error || undefined}>
      <div className="flex gap-3">
        {preview && value && (
          <img src={resolve(value)} alt="" className="size-16 shrink-0 rounded-xl border border-line object-cover" />
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <input
            id={id}
            type="text"
            value={isUpload ? `Uploaded: ${fileName(value)}${pending ? " (not published yet)" : ""}` : value}
            readOnly={Boolean(isUpload)}
            placeholder="https://… or upload a file"
            onChange={(e) => onChange(e.target.value)}
            aria-describedby={help || error ? `${id}-msg` : undefined}
            className="field"
          />
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileRef}
              id={fileId}
              type="file"
              accept={accept}
              className="sr-only"
              onChange={(e) => onPick(e.target.files?.[0])}
            />
            <label htmlFor={fileId} className="btn btn-glass btn-sm">
              <LuUpload className="size-4" aria-hidden="true" />
              Upload
            </label>
            {value && (
              <button
                type="button"
                onClick={() => {
                  if (api.pendingMedia.has(value)) api.removeMedia(value);
                  onChange("");
                }}
                className="btn btn-ghost btn-sm text-danger"
              >
                <LuTrash2 className="size-4" aria-hidden="true" />
                Remove
              </button>
            )}
          </div>
        </div>
      </div>
      {warn && <SizeWarning file={warn} onUpload={() => void commit(warn)} />}
    </FieldShell>
  );
}
