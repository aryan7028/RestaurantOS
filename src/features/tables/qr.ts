import qrcode from "qrcode-generator";

// The address a table's QR code opens. The token says which table it is.
export function tableUrl(siteUrl: string, slug: string, token: string) {
  return `${siteUrl.replace(/\/+$/, "")}/menu/${slug}?t=${token}`;
}

// True for addresses that customers' phones cannot reach from outside your computer or Wi-Fi.
export function isLocalAddress(siteUrl: string) {
  return /\/\/(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(siteUrl);
}

// A QR picture as an SVG data address: sharp at any print size, usable in <img> and as a download.
export function qrDataUrl(text: string) {
  const qr = qrcode(0, "M"); // 0 = pick the size; M = still scans with about 15% damaged
  qr.addData(text);
  qr.make();
  const svg = qr.createSvgTag({ cellSize: 8, margin: 32, scalable: true });
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
