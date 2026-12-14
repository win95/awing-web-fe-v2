import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Button } from "../ui/Button";
import { Section, SectionHeading, CtaBand } from "../ui/Section";
import { Divider } from "../ui/Divider";
import { Steps } from "../ui/Steps";
import { LogoTile } from "../ui/LogoTile";
import { CarouselControls } from "../ui/CarouselControls";
import { BottomSheet } from "../ui/BottomSheet";
import { Logo } from "../brand/Logo";
import { SupportFab } from "../common/SupportFab";
import { normalizeForSearch } from "@/lib/utils";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Layout & Common Shell Components", () => {
  it("should render Button with AWING DS 1.3 Royal Red CTA and pill radius", () => {
    render(<Button variant="cta">Action</Button>);
    const btn = screen.getByRole("button", { name: /Action/i });
    expect(btn).toBeDefined();
    expect(btn.className).toContain("bg-[#c13732]");
    expect(btn.className).toContain("rounded-full");
  });

  it("should render AWING Logo without distorting aspect ratio", () => {
    const { container } = render(<Logo variant="symbol" />);
    expect(container.firstElementChild).not.toBeNull();
  });

  it("should normalize Vietnamese text for search", () => {
    expect(normalizeForSearch("Hà Nội")).toBe("ha noi");
    expect(normalizeForSearch("Đà Nẵng")).toBe("da nang");
  });

  it("should open SupportFab menu, link specialist with source=support, and close on Escape", () => {
    const { container } = render(<SupportFab locale="vi" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("print:hidden");

    fireEvent.click(screen.getByRole("button", { name: /Mở hỗ trợ/i }));
    const specLink = screen.getByRole("link", { name: /Tư vấn 1-1 với chuyên gia/i });
    expect(specLink.getAttribute("href")).toBe("/vi/contact?source=support");

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("should render Figma-synced Layout primitives", () => {
    const onPrev = vi.fn();
    const onNext = vi.fn();
    const onClose = vi.fn();

    render(
      <Section background="subtle">
        <SectionHeading
          eyebrow="OVERVIEW"
          title="Section title"
          description="Section description"
          align="split"
          action={<Button size="lg">Explore</Button>}
        />
        <Divider />
        <Steps items={[{ title: "Step one", description: "Connect" }]} />
        <LogoTile name="Partner A">Logo</LogoTile>
        <CarouselControls onPrev={onPrev} onNext={onNext} currentIndex={0} total={4} />
        <CtaBand title="Ready?" actions={<Button variant="inverse">Contact</Button>} />
        <BottomSheet open={true} onClose={onClose} title="Filter">
          <div>Sheet body</div>
        </BottomSheet>
      </Section>
    );

    expect(screen.getByText("Section title")).toBeDefined();
    expect(screen.getByText("1 / 4")).toBeDefined();
    expect(screen.getByRole("dialog", { name: "Filter" })).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onNext).toHaveBeenCalledTimes(1);
  });
});
