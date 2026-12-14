import React from "react";
import type { Metadata } from "next";
import { Section, SectionHeading, CtaBand } from "@/components/ui/Section";
import { Divider } from "@/components/ui/Divider";

export const metadata: Metadata = {
  title: "AWING — Layout",
};

/**
 * Layout-only page structure skeleton (Header + Main Sections + Footer).
 */
export default function HomePage() {
  return (
    <main id="main-content" className="aw-page flex flex-1 flex-col">
      <Section background="default">
        <SectionHeading title="Section" align="left" as="h1" />
      </Section>
      <Divider />
      <Section background="subtle">
        <SectionHeading title="Section" align="split" />
      </Section>
      <CtaBand title="CTA Band" actions={null} layout="row" />
    </main>
  );
}
