import { Spinner } from "@/components/base/spinner/spinner";

export function LoadingReadings() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Spinner size="xl" className="text-accent-300" aria-label="Loading your readings" />
    </div>
  );
}
