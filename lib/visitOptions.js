// The choices on the visit form (propedia.ca/booking/...), shared by the page, the server and InstantFlow.
// Income is only asked together with credit and rental history (Ontario Reg. 290/98), and never who the people are (Human Rights Code).
export const WINDOWS = [['9 to 11 am', '09:00'], ['11 am to 1 pm', '11:00'], ['1 to 3 pm', '13:00'], ['3 to 5 pm', '15:00'], ['5 to 8 pm', '17:00']];   // the time is where "Confirm" starts
export const PEOPLE = ['1', '2', '3', '4', '5', '6 or more'];
export const CREDIT = ['Below 600', '600 to 659', '660 or more', 'I do not know / no score'];
export const PROOF = ['Pay stubs', 'Job letter', 'Bank statements', 'Tax papers (Notice of Assessment)', 'Business registration', 'Benefit or pension letter'];   // the form shows only the ones that fit the source
export const OTHER = ['Child benefit', 'ODSP', 'Ontario Works (OW)', 'Pension', 'EI (lost my job)', 'Other'];   // asked only to add up the full income. Never a reason to refuse: receipt of public assistance is protected (Human Rights Code)
export const PAID = ['Bank or cheque', 'Cash', 'Both'];   // 'Cash' stops the form and nothing is sent. Asked before any warning, so nobody learns which answer to fake.
export const SIGNERS = ['Only me', 'Me and 1 more person', 'Me and 2 more people'];   // never ask if they are married, a couple, family or friends (Human Rights Code: marital and family status)
export const SOURCE = ['Job (salary or hourly)', 'Self-employed', 'Benefits or pension', 'No income now'];   // asked for each person who signs: often only one of them earns
export const RENTED = ['Yes, I rent now', 'I rented before', 'I own a home', 'No, this is my first time'];
export const MAX_DAYS = 3;
export const COMMON_LINK = 'https://propedia.ca/booking';   // for every rental; the request does not say which home
export const visitLink = key => `https://propedia.ca/booking/${key}`;
/** The first message to someone who asks "Is this available?" */
export const visitMessage = link => `Hi, thank you for your message! Yes, this home is available.

Do you want to visit? Please answer a few short questions here. It takes 2 minutes:
${link}

The landlord asks me these questions when I call to book.

Please note: landlords need to see papers for your income, like pay stubs or bank statements. They do not accept cash income without papers, sorry.

Thank you!

Propedia
HomeLife Miracle Realty Ltd., Brokerage`;
