"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html>
      <body className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <p className="font-display text-3xl font-semibold">Something went wrong</p>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          An unexpected error occurred. You can try again, and if it keeps happening, let us know.
        </p>
        <Button className="mt-6" onClick={reset}>
          Try again
        </Button>
      </body>
    </html>
  );
}
