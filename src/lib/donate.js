// The "cup of tea" link in the top bar. Set PAYPAL_ME to the name from
// paypal.me/<name>; while it is empty the link is not shown.
export const PAYPAL_ME = 'VTsernosev';
export const TEA_URL = PAYPAL_ME ? `https://www.paypal.com/paypalme/${encodeURIComponent(PAYPAL_ME)}` : '';
