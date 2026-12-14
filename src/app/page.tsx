import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { resolveMarketFromHost, DEFAULT_LOCALE } from "@/lib/i18n/config";

export default async function RootPage() {
  const headersList = await headers();
  const host = headersList.get("host") || "";
  const market = resolveMarketFromHost(host);
  redirect(`/${market.defaultLocale || DEFAULT_LOCALE}`);
}
