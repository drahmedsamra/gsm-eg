/**
 * Unified conversion tracking helper.
 * Fires both Meta Pixel (if loaded) and Google Tag Manager dataLayer events
 * so GA4 and Meta tags configured inside GTM always receive lead conversions.
 */
export function trackLeadConversion(params: {
  contentName?: string;
  value?: number;
  currency?: string;
  source?: string;
}) {
  if (typeof window === "undefined") return;

  const win = window as unknown as {
    fbq?: (...args: unknown[]) => void;
    dataLayer?: Array<Record<string, unknown>>;
  };

  if (typeof win.fbq === "function") {
    win.fbq("track", "Lead", {
      content_name: params.contentName || "GSM Academy Lead",
      ...(params.value ? { value: params.value } : {}),
      currency: params.currency || "EGP",
    });
  }

  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({
    event: "generate_lead",
    lead_source: params.source || "website",
    content_name: params.contentName || "GSM Academy Lead",
    value: params.value || 0,
    currency: params.currency || "EGP",
  });
}
