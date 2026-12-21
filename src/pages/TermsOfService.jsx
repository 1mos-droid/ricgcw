import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import LegalLayout from '../components/content/LegalLayout';

const SECTIONS = [
  {
    id: 'acceptance',
    title: 'Acceptance of these terms',
    body: (
      <>
        <p>
          Welcome to the digital platform of <strong>Rhema Inner Court Gospel Church (Word Assembly Worldwide)</strong> (“RICGCW”, “the Church”, “we”, “us” or “our”).
          These Terms of Service govern your use of our web application (https://ricgcw.web.app), mobile apps, member directories and related digital ministry services.
        </p>
        <p>By using, creating an account on or registering with RICGCW’s digital services, you confirm that you have read, understood and agree to these terms. If you do not agree, please stop using the service.</p>
      </>
    ),
  },
  {
    id: 'membership',
    title: 'Membership and directory integrity',
    body: (
      <>
        <p>Our member directory supports pastoral care, fellowship, discipleship and church administration across our campuses (Mallam, Langma, Kokrobitey, Diaspora and affiliated assemblies).</p>
        <p>
          When you register, you agree to give accurate, truthful and current information. Member information must be handled with reverence and confidentiality.
          Scraping, bulk exporting or commercially redistributing directory data without authorisation is strictly prohibited.
        </p>
      </>
    ),
  },
  {
    id: 'giving',
    title: 'Giving, tithes and contributions',
    body: (
      <>
        <p>All gifts, tithes, freewill offerings, building funds and welfare donations made through this platform are voluntary acts of worship and stewardship, dedicated to the mission and outreach of the Church.</p>
        <p>
          Electronic gifts are processed by PCI-DSS compliant payment providers, including licensed mobile money and banking partners. RICGCW does not store card numbers or Mobile Money PINs.
          Because gifts are directed straight to ministry obligations, they are generally non-refundable, except for verified duplicate transactions.
        </p>
      </>
    ),
  },
  {
    id: 'security',
    title: 'Account credentials and security',
    body: (
      <>
        <p>Leaders, administrators and members are responsible for keeping their sign-in details confidential. Tell the IT administration team at <a href="mailto:support@ricgcw.org">support@ricgcw.org</a> straight away if you suspect someone else has accessed your account.</p>
        <p>Role-based access control applies across pastoral, administrative and volunteer roles. Only use the data and features your assigned role allows.</p>
      </>
    ),
  },
  {
    id: 'content',
    title: 'Intellectual property and ministry content',
    body: (
      <>
        <p>Sermon notes, study curricula, devotional materials, service recordings, designs and logos in this application belong to Rhema Inner Court Gospel Church Worldwide, or are licensed for ministry use.</p>
        <p>You are welcome to read, study and share materials for spiritual growth. Modifying, publishing for profit or commercialising church curricula without written pastoral approval is not allowed.</p>
      </>
    ),
  },
  {
    id: 'safeguarding',
    title: 'Pastoral care and safeguarding',
    body: (
      <>
        <p>Prayer requests and pastoral counselling notes are treated with strict ministerial confidentiality. Sensitive counselling details are protected with field-level encryption.</p>
        <p>Children’s attendance and guardian check-in and check-out tokens follow our Child Protection and Safeguarding Policy. Only verified parents and registered guardians may collect checked-in children.</p>
        <p>Visitors are counted anonymously. Connect cards are optional, are seen by staff only and are deleted after 90 days. See the <Link to="/privacy-policy#visitors">Privacy Policy</Link> for details.</p>
      </>
    ),
  },
  {
    id: 'conduct',
    title: 'Community standards',
    body: (
      <>
        <p>Treat one another with love, honour and Christ-like respect. The platform may not be used for harassment, defamation, solicitation, spam or interference with church operations.</p>
        <p>Church leadership may suspend or end access for any account that breaks these standards or disrupts the community.</p>
      </>
    ),
  },
  {
    id: 'governance',
    title: 'Governing law and contact',
    body: (
      <>
        <p>These terms are governed by the constitution of Rhema Inner Court Gospel Church Worldwide and the laws of the Republic of Ghana, including the Data Protection Act, 2012 (Act 843).</p>
        <p>For questions about these terms, your account or church administration, contact us:</p>
        <div className="ct-doc-callout">
          <strong>Rhema Inner Court Gospel Church Worldwide</strong><br />
          Secretariat and IT Department<br />
          P.O. Box DS 1234, Dansoman / Mallam, Accra, Ghana<br />
          Email: <a href="mailto:administration@ricgcw.org">administration@ricgcw.org</a> or <a href="mailto:it@ricgcw.org">it@ricgcw.org</a>
        </div>
      </>
    ),
  },
];

const TermsOfService = () => {
  useEffect(() => {
    document.title = 'Terms of Service | RICGCW';
  }, []);

  return (
    <LegalLayout
      title="Terms of Service"
      intro="The guidelines for membership registration, digital administration, giving and use of the platform across Rhema Inner Court assemblies."
      meta="Last updated December 2026"
      sections={SECTIONS}
      footer={(
        <>
          <span>Rhema Inner Court Gospel Church Worldwide</span>
          <span><Link to="/privacy-policy">Privacy Policy</Link> · <Link to="/delete-account">Delete my account</Link></span>
        </>
      )}
    />
  );
};

export default TermsOfService;
