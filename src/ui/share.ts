/**
 * Convierte un Data URL (PNG/JPEG/WebP) en un File listo para Web Share API.
 * Usa decodificación directa en memoria para evitar fallos de fetch/CSP.
 */
export function dataUrlToFile(dataUrl: string, filename: string): File | null {
  if (!dataUrl || !dataUrl.startsWith('data:')) return null;
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return null;

  const header = dataUrl.slice(5, commaIdx);
  const body = dataUrl.slice(commaIdx + 1);
  const mimeMatch = header.match(/^([^;]+)/);
  const mimeType = mimeMatch?.[1] || 'image/png';
  const isBase64 = header.includes(';base64');

  try {
    let bytes: Uint8Array;
    if (isBase64) {
      const binary = atob(body);
      bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
    } else {
      const decoded = decodeURIComponent(body);
      bytes = new TextEncoder().encode(decoded);
    }
    const buffer = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength
    ) as ArrayBuffer;
    return new File([buffer], filename, { type: mimeType });
  } catch {
    return null;
  }
}

/**
 * Copia texto plano al portapapeles con respaldo clásico para contextos no seguros.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Continuar al respaldo con textarea
    }
  }

  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Descarga un Data URL como archivo local en el navegador.
 */
export function downloadDataUrl(dataUrl: string, filename: string): boolean {
  if (typeof document === 'undefined' || !dataUrl) return false;
  try {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch {
    return false;
  }
}

/**
 * Comparte una imagen PNG mediante Web Share API (móvil) cuando está disponible,
 * o descarga el PNG automáticamente y copia el texto al portapapeles como respaldo.
 */
export async function shareImageOrDownload(
  dataUrl: string,
  filename: string,
  title: string,
  text: string
): Promise<'shared' | 'downloaded' | 'copied'> {
  const safeName = filename.endsWith('.png') ? filename : `${filename}.png`;
  const file = dataUrlToFile(dataUrl, safeName);

  if (
    file &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function'
  ) {
    try {
      const shareData: ShareData = {
        files: [file],
        title,
        text,
      };
      const canShareFiles =
        typeof navigator.canShare !== 'function' ||
        navigator.canShare({ files: [file] });

      if (canShareFiles) {
        await navigator.share(shareData);
        return 'shared';
      }
    } catch (err) {
      // Si el usuario cancela el diálogo nativo, no forzamos descarga inesperada
      if (err instanceof DOMException && err.name === 'AbortError') {
        await copyTextToClipboard(text);
        return 'copied';
      }
      // Si falla por incompatibilidad, caemos al respaldo de descarga + portapapeles
    }
  }

  const downloaded = downloadDataUrl(dataUrl, safeName);
  await copyTextToClipboard(text);
  return downloaded ? 'downloaded' : 'copied';
}
