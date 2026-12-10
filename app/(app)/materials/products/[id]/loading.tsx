import { SkeletonFormPage } from "@/components/skeleton";

export default function Loading() {
  return <SkeletonFormPage className="page max-w-3xl" fields={6} />;
}
