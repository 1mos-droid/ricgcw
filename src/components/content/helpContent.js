/** Help centre FAQ entries, grouped by topic. */
export const HELP_TOPICS = [
  { value: 'all', label: 'All' },
  { value: 'start', label: 'Getting started' },
  { value: 'sunday', label: 'Sundays' },
  { value: 'privacy', label: 'Privacy' },
  { value: 'account', label: 'Account' },
];

export const FAQS = [
  { id: 'signin', topic: 'start', q: 'How do I get an account?', a: 'Open the sign-in page and choose “Create account”. Enter your name, branch, email and a password, then open the verification link we email you. Staff roles stay locked until an administrator approves them.' },
  { id: 'install', topic: 'start', q: 'Can I install the app on my phone?', a: 'Yes. On Android, open the Chrome menu and tap “Install app” or “Add to Home screen”. On iPhone or iPad, open the site in Safari, tap Share, then “Add to Home Screen”. On a computer, use the install icon in the address bar.' },
  { id: 'offline', topic: 'start', q: 'Can I use the app offline?', a: 'RICGCW is a progressive web app. Pages you have opened recently stay available without a connection, and changes sync when you are back online.' },
  { id: 'sync', topic: 'start', q: 'How does member data stay up to date?', a: 'Changes are saved to the cloud as you make them and appear for other staff almost instantly. Refreshing the page always loads the latest records.' },
  { id: 'qr', topic: 'sunday', q: 'How do I use QR attendance?', a: 'Open Attendance and tap the camera button in the toolbar to start the scanner. Members can find their personal QR code in their profile under the “QR ID” tab.' },
  { id: 'visitors', topic: 'sunday', q: 'How are visitors recorded?', a: 'Ushers never type visitor names. They add visitors to an anonymous count on the Attendance page. A visitor who wants a follow-up can scan the welcome QR code and fill in a short connect card on their own phone.' },
  { id: 'finance', topic: 'sunday', q: 'Who can see financial reports?', a: 'Only staff with an administrator role. Deposits also need two different administrators to sign off before they reach the ledger.' },
  { id: 'years', topic: 'sunday', q: 'Where are last year’s totals?', a: 'Totals start again from zero on 1 January and nothing is deleted. On Finance, Attendance history, Reports and Analytics, choose an earlier year from the year menu to see that year’s totals and records. Year in review keeps a recap of every year.' },
  { id: 'cards', topic: 'privacy', q: 'What happens to visitor connect cards?', a: 'Connect cards hold only what the visitor chose to enter. Only church staff can read them, and they are deleted automatically after 90 days.' },
  { id: 'notes', topic: 'privacy', q: 'Where are my sermon notes stored?', a: 'Notes you write in Live Bible are saved in this browser on this device only. Use the download button to keep a copy.' },
  { id: 'prayer', topic: 'privacy', q: 'Who can read confidential prayer requests?', a: 'Requests marked confidential are restricted to the Overseer and the pastoral council. Counselling notes are encrypted before they are stored.' },
  { id: 'password', topic: 'account', q: 'I forgot my password', a: 'On the sign-in page, tap “Forgot password?” and enter your email. We will send you a link to choose a new password.' },
  { id: 'verify', topic: 'account', q: 'Why am I asked to verify my email?', a: 'Accounts with staff access must confirm that the email address belongs to them. Open the link we emailed you, then tap “I have verified my email”.' },
  { id: 'delete', topic: 'account', q: 'How do I delete my account?', a: 'Use the account deletion page to send a request, or email privacy@ricgcw.org. We complete requests within 7 business days.' },
];
