// How many homes one person can select, share or ask about at a time. Used by the site and the server.
// 100 is also the most homes the PropTx IDX agreement (6.3) lets one search show, so do not go higher.
export const MAX_HOMES = 100;
export const MAX_COMPARE = 20;   // more columns than this cannot be read side by side
export const LISTINGS_AT_ONCE = 25;   // homes asked for in one call when a shared list opens
