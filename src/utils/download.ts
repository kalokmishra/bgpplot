export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  window.setTimeout(() => {
    if (a.parentNode) {
      a.parentNode.removeChild(a);
    }
  }, 100);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 15_000);
}

export function downloadTextOrJson(content: string, filename: string, mime: string): void {
  triggerBlobDownload(new Blob([content], { type: mime }), filename);
}

export async function downloadDataUrlAsBlob(dataUrl: string, filename: string): Promise<void> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  triggerBlobDownload(blob, filename);
}

export async function downloadStaticPdf(filename: string): Promise<void> {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '');
  const res = await fetch(`/outputs/${encodeURIComponent(safeName)}`, {
    credentials: 'same-origin',
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Unable to fetch ${safeName} (HTTP ${res.status}).`);
  }
  const buf = await res.arrayBuffer();
  if (buf.byteLength < 32) {
    throw new Error(`${safeName} returned an empty response.`);
  }
  const header = new TextDecoder('ascii').decode(buf.slice(0, 5));
  if (header !== '%PDF-') {
    throw new Error(`${safeName} is not a valid PDF document.`);
  }
  const blob = new Blob([buf], { type: 'application/pdf' });
  triggerBlobDownload(blob, safeName);
}
