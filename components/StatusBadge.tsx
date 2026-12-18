import type { OfferStatus } from "@/lib/types";

export const STATUS_LABELS: Record<OfferStatus, string> = {
  draft: "Entwurf",
  sent: "Versendet",
  accepted: "Angenommen",
  rejected: "Abgelehnt",
};

export default function StatusBadge({ status }: { status: OfferStatus }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABELS[status]}</span>;
}
