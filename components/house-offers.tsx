"use client";

import { useEffect, useState } from "react";
import { ATELIER_OFFER, SELECT_SAVE_OFFERS } from "@/lib/pricing";
import { REMEMBERED_CODE, REMEMBERED_REPEAT_MESSAGE } from "@/lib/remembered";
import { EVENING_SALE_HOURS_LABEL, TEMPORARY_SALE_ENDS_LABEL, isEveningSaleSeason, isTemporarySaleActive } from "@/lib/temporary-sale";

const REMEMBERED_LABEL = "Ten percent off the house";

type OfferCode = {
  code: string;
  label: string;
};

const HOUSE_CODES: OfferCode[] = [
  { code: ATELIER_OFFER.code, label: ATELIER_OFFER.label },
  { code: REMEMBERED_CODE, label: REMEMBERED_LABEL },
];

function eveningOfferLabel(now: number) {
  if (!isEveningSaleSeason(now)) return null;
  return isTemporarySaleActive(now)
    ? `Evening prices on until 10 pm, ${EVENING_SALE_HOURS_LABEL} India time, through ${TEMPORARY_SALE_ENDS_LABEL}.`
    : `Evening prices ${EVENING_SALE_HOURS_LABEL} India time, through ${TEMPORARY_SALE_ENDS_LABEL}.`;
}

function orderedCodes(offers?: OfferCode[]) {
  const source = offers?.length ? offers : HOUSE_CODES;
  const rank = (code: string) => {
    const upper = code.toUpperCase();
    if (upper === ATELIER_OFFER.code) return 0;
    if (upper === REMEMBERED_CODE) return 1;
    return 2;
  };
  return [...source].sort((left, right) => rank(left.code) - rank(right.code));
}

export function HouseOffers({
  offers,
  showRememberedRule = false,
  className = "",
}: {
  offers?: OfferCode[];
  showRememberedRule?: boolean;
  className?: string;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const codes = orderedCodes(offers);
  const evening = eveningOfferLabel(now);

  return (
    <aside className={`house-offers ${className}`.trim()} aria-label="Current house offers">
      <p className="eyebrow text-gold">Current offers</p>
      <ul className="mt-3 space-y-2">
        {SELECT_SAVE_OFFERS.map((offer) => (
          <li key={offer.units} className="text-lg font-bold leading-snug text-navy sm:text-xl">
            {offer.label}
          </li>
        ))}
        {codes.map((offer) => (
          <li key={offer.code}>
            <p className="text-lg font-bold leading-snug text-navy sm:text-xl">{`Code ${offer.code}: ${offer.label}`}</p>
            {showRememberedRule && offer.code.toUpperCase() === REMEMBERED_CODE ? (
              <p className="mt-1 text-sm leading-6 text-muted">{REMEMBERED_REPEAT_MESSAGE}</p>
            ) : null}
          </li>
        ))}
        {evening ? <li className="text-lg font-bold leading-snug text-navy sm:text-xl">{evening}</li> : null}
      </ul>
      <p className="mt-3 text-sm leading-6 text-muted">These offers stay on. The better offer applies once.</p>
    </aside>
  );
}
