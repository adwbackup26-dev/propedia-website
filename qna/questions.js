// Every answer on propedia.ca/qna. Add one to buyers.js, tenants.js or sellers.js and
// the page, the list and the sitemap update by themselves.
import buyers from './buyers.js';
import tenants from './tenants.js';
import sellers from './sellers.js';

export const TOPICS = [
  { id: 'buyers',  name: 'Buyers',  title: 'Questions from buyers',  list: buyers },
  { id: 'tenants', name: 'Tenants', title: 'Questions from tenants', list: tenants },
  { id: 'sellers', name: 'Sellers', title: 'Questions from sellers', list: sellers },
];
export const QUESTIONS = TOPICS.flatMap(t => t.list.map(x => ({ ...x, topic: t.id })));
