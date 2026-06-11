import { useRef, useState, type ChangeEvent } from "react";
import { Camera, Loader2, X } from "lucide-react";
import { cn } from "@/utils/cn";

interface FileUploadProps {
  value?: string;
  onChange: (url: string | undefined) => void;
  onUpload: (file: File) => Promise<string>;
  error?: string;
  /** Show a small preview of the existing value when no new file is picked. */
  resolvePreview?: (url: string) => string | undefined;
  label?: string;
  hint?: string;
}

export function FileUpload({
  value,
  onChange,
  onUpload,
  resolvePreview,
  error,
  label = "Photo",
  hint,
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const previewUrl = value ? resolvePreview?.(value) ?? value : undefined;

  const handlePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLocalError(null);
    setIsUploading(true);
    try {
      const url = await onUpload(file);
      onChange(url);
    } catch (e) {
      setLocalError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setIsUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleRemove = () => {
    onChange(undefined);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="w-full">
      {label && <p className="mb-1.5 text-sm font-medium text-slate-700">{label}</p>}

      <div
        className={cn(
          "relative overflow-hidden rounded-xl border-2 border-dashed bg-white hover:bg-slate-50 transition-colors",
          error || localError ? "border-red-300" : "border-slate-200",
          !previewUrl && "p-8"
        )}
      >
        {previewUrl ? (
          <div className="relative">
            <img
              src={previewUrl}
              alt="Selected"
              className="block h-56 w-full object-cover"
            />
            <button
              type="button"
              onClick={handleRemove}
              className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
              aria-label="Remove photo"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div 
            className="flex flex-col items-center justify-center text-center cursor-pointer"
            onClick={() => inputRef.current?.click()}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-xl text-slate-400">
              {isUploading ? (
                <Loader2 className="h-8 w-8 animate-spin" />
              ) : (
                <Camera className="h-8 w-8" />
              )}
            </span>
            <p className="mt-2 text-base font-medium text-slate-500">
              {isUploading ? "Uploading…" : "Upload Photo"}
            </p>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={handlePick}
        />
      </div>

      {previewUrl && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isUploading}
          className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:text-emerald-800"
        >
          {isUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
          Replace photo
        </button>
      )}

      {(error || localError) && <p className="mt-1.5 text-xs text-red-600">{error || localError}</p>}
      {!error && !localError && hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
