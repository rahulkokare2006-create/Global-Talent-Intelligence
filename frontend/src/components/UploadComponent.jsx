import { FileText, Image as ImageIcon, Upload } from "lucide-react";

/**
 * Reusable file upload component supporting PDF, JPG, and PNG with local preview metadata.
 */
export default function UploadComponent({
  label = "Upload supporting file (PDF, JPG, PNG)",
  accept = ".pdf,.jpg,.jpeg,.png",
  fileInfo,
  onFileSelect,
}) {
  function handleChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const isImage = file.type.startsWith("image/");
    const previewUrl = isImage ? URL.createObjectURL(file) : null;
    onFileSelect({
      name: file.name,
      type: file.type || "application/octet-stream",
      sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      isImage,
      previewUrl,
      rawFile: file,
    });
  }

  return (
    <div>
      <label className="block text-xs font-medium text-[#191919]">{label}</label>
      <label className="mt-1 flex cursor-pointer items-center justify-between gap-3 rounded border border-dashed border-[#D9DDE3] bg-[#F8F9FA] px-3.5 py-2.5 text-xs text-[#666666] hover:border-[#0A66C2] hover:bg-[#E8F3FF]/40">
        <span className="flex items-center gap-2">
          <Upload className="h-4 w-4 text-[#0A66C2]" />
          <span>{fileInfo ? fileInfo.name : "Choose PDF, JPG, or PNG file..."}</span>
        </span>
        {fileInfo && <span className="text-[11px] text-[#191919]">{fileInfo.sizeLabel}</span>}
        <input type="file" accept={accept} onChange={handleChange} className="hidden" />
      </label>

      {fileInfo && (
        <div className="mt-2 flex items-center gap-2.5 rounded border border-[#D9DDE3] bg-white p-2 text-xs">
          {fileInfo.isImage && fileInfo.previewUrl ? (
            <img
              src={fileInfo.previewUrl}
              alt={fileInfo.name}
              className="h-10 w-10 rounded border border-[#D9DDE3] object-cover"
            />
          ) : fileInfo.isImage ? (
            <ImageIcon className="h-5 w-5 text-[#0A66C2]" />
          ) : (
            <FileText className="h-5 w-5 text-[#0A66C2]" />
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate font-medium text-[#191919]">{fileInfo.name}</div>
            <div className="text-[11px] text-[#666666]">
              Local preview ready ({fileInfo.sizeLabel})
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
