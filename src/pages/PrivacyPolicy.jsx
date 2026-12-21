import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import LegalLayout from '../components/content/LegalLayout';

const SECTIONS = [
  {
    id: 'overview',
    title: 'Who we are',
    body: (
      <>
        <p>
          This Privacy Policy explains how <strong>Rhema Inner Court Gospel Church (Word Assembly Worldwide)</strong> (“RICGCW”, “the Ministry”, “we”, “our” or “us”)
          collects, stores, uses and protects information across its digital platforms, including the <strong>RICGCW Connect</strong> mobile app (Android and iOS)
          and the <strong>RICGCW web portal</strong> (https://ricgcw.web.app).
        </p>
        <p>We are committed to keeping the trust of our members, partners and visitors by safeguarding personal information and honouring the spiritual confidentiality of our congregation.</p>
      </>
    ),
  },
  {
    id: 'collect',
    title: 'Information we collect',
    body: (
      <>
        <p>We collect only what we need to provide ministry services, spiritual support and community life:</p>
        <ul>
          <li><strong>Profile and contact details:</strong> full name, email address, phone number, home address, date of birth, home branch (for example Main Sanctuary, Langma, Mallam, Kokrobitey or Diaspora) and ministry department.</li>
          <li><strong>Attendance and safety records:</strong> self check-in logs, service attendance and the pickup tag tokens used for children’s check-in.</li>
          <li><strong>Prayer and spiritual requests:</strong> prayer petitions, thanksgiving testimonies and pastoral counselling notes you submit.</li>
          <li><strong>Giving:</strong> transaction references, contribution type (tithes, offerings, welfare, missions), dates and amounts. Card details and Mobile Money PINs are handled by PCI-DSS certified payment providers and are never collected or stored on our servers.</li>
          <li><strong>Technical data:</strong> device model, operating system version, crash reports and connection status, used only to troubleshoot and keep the service reliable.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'visitors',
    title: 'Visitors',
    body: (
      <>
        <p>We do not record the names of people who visit a service.</p>
        <ul>
          <li><strong>Anonymous counts:</strong> ushers record visitors only as a number, split into first-time and returning visitors. No name, photo or contact detail is attached to that count.</li>
          <li><strong>Connect cards are optional:</strong> a visitor who would like us to follow up can fill in a connect card on their own phone. We store only what they choose to enter, such as a first name, a way to reach them, their interests or a prayer request.</li>
          <li><strong>Who can see them:</strong> connect cards are visible to church staff only. They are kept separate from the member directory and are never used to create a member record.</li>
          <li><strong>How long we keep them:</strong> connect cards are deleted automatically after 90 days.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'pastoral',
    title: 'Pastoral confidentiality',
    body: (
      <>
        <p>All prayer requests, spiritual petitions and pastoral counselling notes submitted through RICGCW Connect are held in the strictest spiritual and ethical confidence.</p>
        <p>
          Requests marked <strong>Confidential</strong> are restricted to Overseer Rev. Nicholas Dobeng and the ordained Pastoral Council for prayer and intercession.
          We never sell, rent, commercialise or publicly share personal prayer requests.
        </p>
      </>
    ),
  },
  {
    id: 'permissions',
    title: 'Device permissions',
    body: (
      <>
        <p>The RICGCW Connect mobile app asks for these device permissions to provide its core features:</p>
        <ul>
          <li><strong>Foreground service and media playback</strong> (FOREGROUND_SERVICE, FOREGROUND_SERVICE_MEDIA_PLAYBACK): keeps the 24/7 church radio and sermon audio playing when your screen is locked or you switch apps.</li>
          <li><strong>Push notifications</strong> (POST_NOTIFICATIONS): tells you when a live broadcast starts and shares service updates, daily scriptures and urgent pastoral announcements. You can turn notifications off at any time in your device settings.</li>
          <li><strong>Network access</strong> (INTERNET, ACCESS_NETWORK_STATE): loads sermon archives, sends prayer requests, streams radio and keeps your profile in sync.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'children',
    title: 'Children and families',
    body: (
      <>
        <p>
          Keeping children safe in our sanctuary is a foundational priority. Information about children in the Children’s Court is collected only through
          verified parents or legal guardians, for safe check-in, age-appropriate grouping and secure pickup tag verification.
        </p>
        <p>We do not knowingly collect personal data directly from children under 13 without parental consent.</p>
      </>
    ),
  },
  {
    id: 'rights',
    title: 'Your rights and data deletion',
    body: (
      <>
        <p>In line with international data protection standards and Google Play policy, you are in control of your personal information:</p>
        <ul>
          <li><strong>Access and correction:</strong> view and update your profile at any time in the app or web portal.</li>
          <li><strong>Deletion:</strong> ask us to delete your account, prayer logs, giving history and personal records.</li>
        </ul>
        <p><strong>To request account and data deletion</strong>, use any of these:</p>
        <ol>
          <li>The online <Link to="/delete-account">account and data deletion request page</Link>.</li>
          <li>In the mobile app, under <em>Profile &gt; Security &gt; Delete account</em>.</li>
          <li>Email <a href="mailto:privacy@ricgcw.org">privacy@ricgcw.org</a> with your registered email address and name.</li>
        </ol>
        <p>We complete requests within 7 business days.</p>
      </>
    ),
  },
  {
    id: 'providers',
    title: 'Service providers',
    body: (
      <>
        <p>We use established cloud providers that follow strict data security frameworks:</p>
        <ul>
          <li><strong>Google Cloud and Firebase:</strong> sign-in, encrypted Cloud Firestore database hosting and crash analytics.</li>
          <li><strong>Zeno Media:</strong> streaming for the 24/7 church radio broadcast.</li>
          <li><strong>Payment processors:</strong> licensed banks and mobile money carriers for digital giving.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'contact',
    title: 'Contact us',
    body: (
      <>
        <p>If you have questions, feedback or requests about this policy, please contact our administration:</p>
        <div className="ct-doc-callout" data-tone="brand">
          <strong>Rhema Inner Court Gospel Church (RICGCW)</strong><br />
          Administration and IT Data Office, Word Assembly Worldwide<br />
          Email: <a href="mailto:privacy@ricgcw.org">privacy@ricgcw.org</a> or <a href="mailto:info@ricgcw.org">info@ricgcw.org</a><br />
          Website: https://ricgcw.web.app<br />
          Leadership: Overseer Rev. Nicholas Dobeng
        </div>
      </>
    ),
  },
];

const PrivacyPolicy = () => {
  useEffect(() => {
    document.title = 'Privacy Policy | RICGCW';
  }, []);

  return (
    <LegalLayout
      title="Privacy Policy"
      intro="We treat your personal and spiritual information with care, high security standards and pastoral discretion."
      meta="Last updated December 2026 · Version 1.1"
      sections={SECTIONS}
      footer={(
        <>
          <span>Rhema Inner Court Gospel Church Worldwide</span>
          <span><Link to="/terms-of-service">Terms of Service</Link> · <Link to="/delete-account">Delete my account</Link></span>
        </>
      )}
    />
  );
};

export default PrivacyPolicy;
