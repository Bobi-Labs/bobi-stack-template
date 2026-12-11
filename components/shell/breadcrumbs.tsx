"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { breadcrumbFor } from "@/lib/nav";

/** Where this screen sits, from the nav list. The last step is the current page and is not a link. */
export function Breadcrumbs() {
  const trail = breadcrumbFor(usePathname());
  if (trail.length === 0) return null;
  return (
    <Breadcrumb aria-label="Breadcrumbs" className="min-w-0">
      <BreadcrumbList className="flex-nowrap">
        {trail.map((item, i) => {
          const last = i === trail.length - 1;
          return (
            <React.Fragment key={item.href}>
              {i > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem className="min-w-0">
                {last ? (
                  <BreadcrumbPage className="truncate">{item.title}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link href={item.href}>{item.title}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </React.Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
