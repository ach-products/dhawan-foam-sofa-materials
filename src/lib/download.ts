export function downloadFile(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // Android starts the download a moment later, so keep the file available until then.
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
