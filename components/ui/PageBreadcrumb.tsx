"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { MarqueeText } from "./MarqueeText";

export interface BreadcrumbItem {
  label: string;
  href?: string;
  isCurrent?: boolean;
  icon?: React.ReactNode;
}

export interface PageBreadcrumbProps {
  items: BreadcrumbItem[];
  backHref?: string;
  onBack?: () => void;
  showBackButton?: boolean;
  backTitle?: string;
  actions?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

export function PageBreadcrumb({
  items,
  backHref,
  onBack,
  showBackButton = true,
  backTitle = "Geri Dön",
  actions,
  className = "",
  children,
}: PageBreadcrumbProps) {
  const router = useRouter();

  const handleBackClick = () => {
    if (onBack) {
      onBack();
    } else if (backHref) {
      router.push(backHref);
    } else {
      router.back();
    }
  };

  return (
    <div className={`flex items-center justify-between gap-2 sm:gap-3 ${className}`}>
      {/* Left: Back Button & Breadcrumbs */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 overflow-hidden">
        {showBackButton && (
          backHref && !onBack ? (
            <Link
              href={backHref}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-black/5 dark:bg-white/5 text-neutral-800 dark:text-neutral-200 transition-all hover:scale-105 active:scale-95"
              title={backTitle}
              aria-label={backTitle}
            >
              <ArrowLeft size={18} />
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleBackClick}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-black/5 dark:bg-white/5 text-neutral-800 dark:text-neutral-200 transition-all hover:scale-105 active:scale-95"
              title={backTitle}
              aria-label={backTitle}
            >
              <ArrowLeft size={18} />
            </button>
          )
        )}

        {/* Breadcrumb Items */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-medium text-neutral-500 overflow-hidden min-w-0 flex-1">
          {items.map((item, index) => {
            const isLast = index === items.length - 1 || item.isCurrent;

            return (
              <React.Fragment key={`${item.label}-${index}`}>
                {index > 0 && <span className="text-neutral-400 dark:text-neutral-600 select-none shrink-0">/</span>}

                {item.href && !isLast ? (
                  <Link
                    href={item.href}
                    className="flex items-center gap-1 hover:text-neutral-900 dark:hover:text-white hover:underline transition-colors shrink-0 whitespace-nowrap"
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                ) : (
                  <div className="min-w-0 flex-1 overflow-hidden">
                    <MarqueeText className="font-bold text-neutral-900 dark:text-white text-xs">
                      <span className="flex items-center gap-1">
                        {item.icon}
                        <span>{item.label}</span>
                      </span>
                    </MarqueeText>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </nav>

        {children}
      </div>

      {/* Right: Actions / Buttons */}
      {actions && (
        <div className="flex items-center gap-2 shrink-0 ml-2">
          {actions}
        </div>
      )}
    </div>
  );
}

export default PageBreadcrumb;
