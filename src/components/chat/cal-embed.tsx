"use client";

import Cal from "@calcom/embed-react";
import { useTheme } from "next-themes";

export default function CalEmbed({
  path,
  name,
  email,
}: {
  path: string;
  name: string;
  email: string;
}) {
  const { resolvedTheme } = useTheme();
  return (
    <Cal
      calLink={path}
      config={{ name, email, theme: resolvedTheme === "dark" ? "dark" : "light" }}
      style={{ width: "100%", height: "100%", overflow: "auto" }}
    />
  );
}
