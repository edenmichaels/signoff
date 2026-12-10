import { SkeletonListPage } from "@/components/skeleton";

export default function Loading() {
  return <SkeletonListPage className="page max-w-5xl" action={false} rows={4} />;
}
