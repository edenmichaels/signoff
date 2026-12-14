import type { MetadataRoute } from "next";
import { signoffManifest } from "@/lib/pwa/manifest";

export default function manifest(): MetadataRoute.Manifest {
  return signoffManifest();
}
