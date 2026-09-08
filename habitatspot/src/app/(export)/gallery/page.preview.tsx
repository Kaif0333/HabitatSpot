import type { Metadata } from "next";
import { GalleryClient } from "@/gallery/GalleryClient";

export const metadata: Metadata = {
  title: "Visual gallery",
  description: "Every code-built visual, in one place, for approval.",
  robots: { index: false, follow: false },
};

export default function GalleryPage() {
  return <GalleryClient />;
}
