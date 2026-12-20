import { ATELIER_OFFER, SELECT_SAVE_OFFERS } from "@/lib/pricing";
import { EVENING_SALE_HOURS_LABEL, TEMPORARY_SALE_ENDS_LABEL, isEveningSaleSeason, isTemporarySaleActive } from "@/lib/temporary-sale";

export function OfferStrip({ evening }: { evening?: boolean }) {
  const saleOn = evening ?? isTemporarySaleActive();
  const seasonOn = isEveningSaleSeason();
  return (
    <ul className="offer-strip" aria-label="Current house offers">
      {SELECT_SAVE_OFFERS.map((offer) => (
        <li key={offer.units}>{offer.label}</li>
      ))}
      <li>
        Code {ATELIER_OFFER.code}: {ATELIER_OFFER.label}
      </li>
      <li>Code REMEMBERED: Ten percent off the house</li>
      {seasonOn ? (
        <li>
          {saleOn
            ? `Evening prices on until 10 pm, ${EVENING_SALE_HOURS_LABEL} India time, through ${TEMPORARY_SALE_ENDS_LABEL}.`
            : `Evening prices ${EVENING_SALE_HOURS_LABEL} India time, through ${TEMPORARY_SALE_ENDS_LABEL}.`}
        </li>
      ) : null}
    </ul>
  );
}
