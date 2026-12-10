import { SkeletonListPage } from "@/components/skeleton";

export default function Loading() {
  return <SkeletonListPage action={false} rows={5} />;
}
