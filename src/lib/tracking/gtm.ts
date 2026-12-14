import { scrubPii } from "./pii";

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

/**
 * Universal GTM dataLayer Dispatcher
 */
export function pushToDataLayer(eventData: Record<string, unknown>): void {
  if (typeof window === "undefined") return;

  // Clean data through strict PII scrubber
  const safeData = scrubPii(eventData);

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(safeData);

  if (process.env.NODE_ENV !== "production") {
    console.log("[GTM dataLayer]", safeData);
  }
}

// 1. CTA Click
export function trackCtaClick(params: {
  cta_name: string;
  cta_location: string;
  cta_url?: string;
  product_id?: string;
}) {
  pushToDataLayer({
    event: "cta_click",
    ...params,
    timestamp: Date.now(),
  });
}

// 2. Lead Form Open
export function trackLeadFormOpen(params: { form_id: string; form_name: string; source?: string }) {
  pushToDataLayer({
    event: "lead_form_open",
    ...params,
    timestamp: Date.now(),
  });
}

// 3. Lead Form Submit (NO PII SENT)
export function trackLeadFormSubmit(params: {
  form_id: string;
  form_name: string;
  form_type?: string;
  product_interest?: string;
}) {
  pushToDataLayer({
    event: "lead_form_submit",
    ...params,
    status: "submitted",
    timestamp: Date.now(),
  });
}

// 4. Lead Verified
export function trackLeadVerified(params: {
  lead_id: string;
  verification_method: "otp" | "email_magic_link" | "manual";
}) {
  pushToDataLayer({
    event: "lead_verified",
    ...params,
    timestamp: Date.now(),
  });
}

// 5. Search
export function trackSearch(params: { search_term: string; result_count: number }) {
  pushToDataLayer({
    event: "search",
    ...params,
    timestamp: Date.now(),
  });
}

// 6. Resource Download
export function trackResourceDownload(params: {
  resource_id: string;
  resource_name: string;
  resource_type: "whitepaper" | "report" | "datasheet" | "guide";
  file_extension: string;
}) {
  pushToDataLayer({
    event: "resource_download",
    ...params,
    timestamp: Date.now(),
  });
}

// 7. Event Register
export function trackEventRegister(params: {
  event_id: string;
  event_title: string;
  event_date: string;
}) {
  pushToDataLayer({
    event: "event_register",
    ...params,
    timestamp: Date.now(),
  });
}

// 8. Job Apply
export function trackJobApply(params: { job_id: string; job_title: string; department: string }) {
  pushToDataLayer({
    event: "job_apply",
    ...params,
    timestamp: Date.now(),
  });
}
