/** Builds the link a table's QR code opens. Uses the address the dashboard is opened on. */
export const tableUrl = (token: string) => `${window.location.origin}/menu/${token}`;

export async function qrDataUrl(text: string, width = 600) {
  const QR = await import("qrcode");
  return QR.toDataURL(text, { margin: 2, width, errorCorrectionLevel: "M" });
}
