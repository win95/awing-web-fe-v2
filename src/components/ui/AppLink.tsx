import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ExternalLink } from "lucide-react";

export interface AppLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  isExternal?: boolean;
  showExternalIcon?: boolean;
}

export function AppLink({
  href,
  isExternal,
  showExternalIcon = false,
  className,
  children,
  ...props
}: AppLinkProps) {
  const isExt = isExternal ?? (href.startsWith("http://") || href.startsWith("https://"));

  if (isExt) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={cn("inline-flex items-center gap-1 text-neutral-900 hover:underline", className)}
        {...props}
      >
        {children}
        {showExternalIcon && <ExternalLink className="h-3.5 w-3.5 opacity-70" />}
      </a>
    );
  }

  return (
    <Link href={href} className={cn("text-neutral-900 hover:underline", className)} {...props}>
      {children}
    </Link>
  );
}
