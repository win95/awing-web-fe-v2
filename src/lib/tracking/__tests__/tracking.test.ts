import { describe, it, expect, beforeEach } from "vitest";
import { scrubPii } from "../pii";
import { trackCtaClick, trackLeadFormSubmit, trackSearch, trackResourceDownload } from "../gtm";

describe("Tracking Plan & PII Redaction", () => {
  beforeEach(() => {
    window.dataLayer = [];
  });

  it("should scrub email, phone and names from objects", () => {
    const payloadWithPii = {
      event: "test_event",
      userId: 123,
      email: "customer@example.com",
      phoneNumber: "0912345678",
      fullName: "Nguyen Van A",
      metadata: {
        note: "Contact customer@company.vn via phone 0987654321",
      },
    };

    const scrubbed = scrubPii(payloadWithPii);

    expect(scrubbed.email).toBe("[REDACTED_PII]");
    expect(scrubbed.phoneNumber).toBe("[REDACTED_PII]");
    expect(scrubbed.fullName).toBe("[REDACTED_PII]");
    expect(scrubbed.metadata.note).toBe("[REDACTED_PII]");
    expect(scrubbed.userId).toBe(123);
  });

  it("should push cta_click event to dataLayer", () => {
    trackCtaClick({
      cta_name: "explore_products",
      cta_location: "hero_section",
      product_id: "prod-1",
    });

    expect(window.dataLayer?.length).toBe(1);
    const lastEvent = window.dataLayer?.[0];
    expect(lastEvent?.event).toBe("cta_click");
    expect(lastEvent?.cta_name).toBe("explore_products");
    expect(lastEvent?.product_id).toBe("prod-1");
  });

  it("should push lead_form_submit without personal info", () => {
    trackLeadFormSubmit({
      form_id: "form-01",
      form_name: "Lead Unlock Form",
      product_interest: "prod-3",
    });

    const lastEvent = window.dataLayer?.[0];
    expect(lastEvent?.event).toBe("lead_form_submit");
    expect(lastEvent?.email).toBeUndefined();
    expect(lastEvent?.phone).toBeUndefined();
  });

  it("should push search and resource download events", () => {
    trackSearch({ search_term: "macro analysis", result_count: 14 });
    trackResourceDownload({
      resource_id: "rep-2026",
      resource_name: "Annual Market Report",
      resource_type: "report",
      file_extension: "PDF",
    });

    expect(window.dataLayer?.length).toBe(2);
    expect(window.dataLayer?.[0].event).toBe("search");
    expect(window.dataLayer?.[1].event).toBe("resource_download");
  });
});
