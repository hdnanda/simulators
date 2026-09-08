"use client";

import { usePathname } from "next/navigation";
import Navigation from "./Navigation";

export default function ConditionalNav() {
  const pathname = usePathname();
  // If we are on the root physics simulator page, do not render the train nav header
  if (pathname === "/") {
    return null;
  }
  return <Navigation />;
}
