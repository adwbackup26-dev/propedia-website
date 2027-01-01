import React from 'react';
import ListingNotice from './ListingNotice.jsx';
import PageLinks from './PageLinks.jsx';

export default function SiteLegal() {
  return (
    <><PageLinks end/>
    <div className="mp-compliance" role="contentinfo">
      <p>Listing data provided by the Toronto Regional Real Estate Board (TRREB) through PropTx. The trademarks MLS®, Multiple Listing Service® and the associated logos are owned by The Canadian Real Estate Association (CREA). Not intended to solicit properties already listed. <ListingNotice/></p>
      <p>Propedia is operated by <strong>Anirudha Warhadpande</strong>, REALTOR®, HomeLife Miracle Realty Ltd., Brokerage. 1339 Matheson Blvd E, Mississauga ON L4W 1R1. RECO #6011384. <a href="tel:+16478035288">647-803-5288</a>. <a href="/terms">Terms</a>, <a href="/privacy">Privacy</a></p>
    </div></>
  );
}
