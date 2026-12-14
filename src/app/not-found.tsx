import { ButtonLink } from "@/components/ui/Button";

export default function NotFound(): React.ReactElement {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 px-safe text-center">
      <h1 className="text-title text-label">Page not found</h1>
      <p className="max-w-sm text-subheadline text-label-secondary">
        This page does not exist or was deleted. Head back to the overview to keep going.
      </p>
      <ButtonLink href="/" variant="tinted" className="mt-2">
        Go to overview
      </ButtonLink>
    </main>
  );
}
