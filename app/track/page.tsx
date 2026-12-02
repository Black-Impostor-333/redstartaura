import type { Metadata } from "next";
import { TrackView } from "@/components/track-view";

export const metadata: Metadata = { title: "Track an order", description: "Track an AURA order with its id and your email or phone." };

export default function TrackPage() {
  return <TrackView />;
}
