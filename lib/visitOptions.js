// The choices on the visit form (propedia.ca/visit/...), shared by the page, the server and InstantFlow.
// Income is only asked together with credit and rental history (Ontario Reg. 290/98), and never who the people are (Human Rights Code).
export const WINDOWS = [['9 to 11 am', '09:00'], ['11 am to 1 pm', '11:00'], ['1 to 3 pm', '13:00'], ['3 to 5 pm', '15:00'], ['5 to 8 pm', '17:00']];   // the time is where "Confirm" starts
export const PEOPLE = ['1', '2', '3', '4', '5', '6 or more'];
export const CREDIT = ['Below 600', '600 to 659', '660 or higher', 'Not sure or no score yet'];
export const PROOF = ['Pay stubs', 'Job letter', 'Bank statements', 'Tax papers', 'ODSP or OW letter', 'Child benefit notice', 'Pension or other benefits letter'];
export const CASH = ['No, it all has proof', 'Yes, some or all is cash'];   // the second one stops the form: nothing is sent
export const SIGNERS = ['1 person', '2 people'];   // never ask if they are married or related (Human Rights Code)
export const RENTED = ['Renting now', 'Rented before', 'Own a home', 'First time renting'];
export const MAX_DAYS = 3;
export const visitLink = key => `https://propedia.ca/visit/${key}`;
/** The first message to someone who asks "Is this available?" */
export const visitMessage = link => `Hi, thank you so much for your message! Yes, this home is available, and I would be happy to arrange a visit for you.

When I call the landlord to book, they usually ask me a few questions. Could you please help me with the answers here? It takes about a minute:
${link}

Just so you know, landlords only count income you can show proof of, like pay stubs or bank statements. We cannot arrange a visit for cash income without proof, sorry.

I will confirm your visit by email. Thank you!

Propedia
HomeLife Miracle Realty Ltd., Brokerage`;
