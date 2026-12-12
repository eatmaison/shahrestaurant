"use client";

import { PageRecovery } from "./components/PageRecovery";

export default function ErrorPage({ reset, unstable_retry }: {
  error: Error & { digest?: string };
  reset: () => void;
  unstable_retry?: () => void;
}) {
  return <PageRecovery retry={unstable_retry ?? reset} />;
}
