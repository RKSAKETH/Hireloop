"use client";

import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

// The look lives in globals.css (`.hl-toast`), so it follows the paper-and-ink theme.
const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      position="bottom-right"
      visibleToasts={3}
      gap={10}
      offset={{ bottom: 24, right: 24 }}
      // Clears the tab bar that sits at the bottom of the screen on phones.
      mobileOffset={{ bottom: 84, left: 12, right: 12 }}
      icons={{
        success: <CircleCheckIcon className="size-5" />,
        info: <InfoIcon className="size-5" />,
        warning: <TriangleAlertIcon className="size-5" />,
        error: <OctagonXIcon className="size-5" />,
        loading: <Loader2Icon className="size-5 animate-spin" />,
      }}
      toastOptions={{
        closeButtonAriaLabel: "Dismiss notification",
        classNames: {
          toast: "hl-toast",
          title: "hl-toast-title",
          description: "hl-toast-description",
          closeButton: "hl-toast-close",
          actionButton: "hl-toast-action",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
