import React from 'react';
const Out = ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;

/** Where the list of schools comes from, and what a home on it does not promise */
export default function SchoolNote({ city }) {
  const halton = ['Oakville', 'Burlington', 'Milton', 'Halton Hills'].includes(city), peel = city && !halton;
  return (
    <p className="finds-note">
      These public and Catholic high schools placed in the top quarter of Ontario in the <Out href="https://www.fraserinstitute.org/sites/default/files/2025-11/ontario-secondary-school-rankings-2025_0.pdf">Fraser Institute's 2025 report card</Out>. Homes are matched by neighbourhood, so a home here can belong to a different school. School zones change every year. Before you decide, check the address with
      {!peel && <> <Out href="https://www.hdsb.ca/our-board/departments/planning/current-school-boundaries/">Halton public schools</Out> or <Out href="https://schoolplanning.hcdsb.org/find-your-school/">Halton Catholic schools</Out></>}
      {!city && ','}{!halton && <> <Out href="https://www.peelschools.org/">Peel public schools</Out> or <Out href="https://www.dpcdsb.org/">Dufferin-Peel Catholic schools</Out></>}.
    </p>
  );
}
