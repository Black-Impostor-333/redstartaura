import { ATELIER_OFFER, SELECT_SAVE_OFFERS } from "@/lib/pricing";
import { EVENING_SALE_HOURS_LABEL, isTemporarySaleActive } from "@/lib/temporary-sale";

export function OfferStrip({ evening }: { evening?: boolean }) {
  const saleOn = evening ?? isTemporarySaleActive();
  return (
    <ul className="offer-strip" aria-label="Current house offers">
      {SELECT_SAVE_OFFERS.map((offer) => (
        <li key={offer.units}>{offer.label}</li>
      ))}
      <li>
        Code {ATELIER_OFFER.code}: {ATELIER_OFFER.label}
      </li>
      <li>Code REMEMBERED: Ten percent off the house</li>
      <li>{saleOn ? `Evening prices on until 10 pm, ${EVENING_SALE_HOURS_LABEL} India time.` : `Evening prices ${EVENING_SALE_HOURS_LABEL} India time.`}</li>
    </ul>
  );
}
