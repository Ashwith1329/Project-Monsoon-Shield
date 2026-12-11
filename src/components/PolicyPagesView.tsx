import { useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, Mail, MapPin, ShieldCheck } from 'lucide-react';
import {
  validateContactForm,
  type ContactFormErrors,
  type ContactFormValues,
  type PolicyTab,
} from '../utils/policyNavigation';

interface PolicyPagesViewProps {
  activePolicy: PolicyTab;
  onSelectPolicy: (tab: PolicyTab) => void;
  onBackToDashboard: () => void;
}

const POLICY_TABS: { id: PolicyTab; label: string; href: string }[] = [
  { id: 'about', label: 'About Us', href: '/about' },
  { id: 'privacy', label: 'Privacy Policy', href: '/privacy-policy' },
  { id: 'terms', label: 'Terms & Conditions', href: '/terms' },
  { id: 'contact', label: 'Contact Us', href: '/contact' },
];

const CONTACT_EMAIL = 'parlapalleashwith@gmail.com';
const SITE_URL = 'https://projectmonsoonshield.vercel.app';

export function PolicyPagesView({
  activePolicy,
  onSelectPolicy,
  onBackToDashboard,
}: PolicyPagesViewProps) {
  const [formValues, setFormValues] = useState<ContactFormValues>({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [formErrors, setFormErrors] = useState<ContactFormErrors>({});
  const [submittedInquiry, setSubmittedInquiry] = useState<ContactFormValues | null>(null);

  function handleContactSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const errors = validateContactForm(formValues);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});
    setSubmittedInquiry({
      name: formValues.name.trim(),
      email: formValues.email.trim(),
      subject: formValues.subject.trim(),
      message: formValues.message.trim(),
    });
    setFormValues({ name: '', email: '', subject: '', message: '' });
  }

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar for legal & institutional pages */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={onBackToDashboard}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to River Health Dashboard</span>
        </button>

        <nav className="flex flex-wrap items-center gap-2" aria-label="Policy and Information Pages">
          {POLICY_TABS.map((tab) => {
            const active = activePolicy === tab.id;
            return (
              <a
                key={tab.id}
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  onSelectPolicy(tab.id);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-600'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111923] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </a>
            );
          })}
        </nav>
      </div>

      {/* ABOUT US */}
      {activePolicy === 'about' && (
        <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] p-6 sm:p-8 space-y-6">
          <header className="space-y-2 max-w-3xl">
            <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
              Project Monsoon Shield · Civic Environmental Intelligence
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              About Narmada River Conservation &amp; Environmental Intelligence
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              We build open civic tools that track water quality benchmarks, urban drain diversion gaps, and citizen-reported pollution events across the Narmada River Basin.
            </p>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-200 dark:border-slate-800">
            <section className="space-y-2.5">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Our Conservation Mission
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Following observations raised before the National Green Tribunal (NGT) regarding incomplete sewer connections and un-diverted urban nullahs entering the Narmada River, Project Monsoon Shield was created to make river health metrics transparent and actionable for citizens, researchers, and local municipal bodies.
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Our reference benchmarks align with Central Pollution Control Board (CPCB) Class-B outdoor bathing water criteria, including Dissolved Oxygen (&ge; 5.0 mg/L), Biochemical Oxygen Demand (&le; 3.0 mg/L), pH (6.5–8.5), and Fecal Coliform (&le; 500 MPN/100mL).
              </p>
            </section>

            <section className="space-y-2.5">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                What the Platform Provides
              </h2>
              <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
                <li>
                  Interactive basin telemetry map covering key stretches from Amarkantak–Mandla through Jabalpur to Narmadapuram–Maheshwar.
                </li>
                <li>
                  NGT drain-diversion and Sewage Treatment Plant (STP) interception gap matrix.
                </li>
                <li>
                  Historical and user-contributed water quality trend visualizations across DO, BOD, pH, and coliform parameters.
                </li>
                <li>
                  Citizen pollution incident reporting backed by Cloud Firestore and an AI-powered Narmada Eco-Advisor for practical conservation guidance.
                </li>
              </ul>
            </section>
          </div>

          <section className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2 max-w-3xl">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Editorial &amp; Data Transparency
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Baseline station profiles combine publicly documented CPCB/MPPCB river stretch indicators with civic audit scenarios for educational and environmental awareness purposes. Citizen-submitted reports are moderated and stored in Cloud Firestore. If you are a municipal reviewer, researcher, or community volunteer with verified field readings, reach out via our Contact Us page.
            </p>
          </section>
        </article>
      )}

      {/* PRIVACY POLICY */}
      {activePolicy === 'privacy' && (
        <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] p-6 sm:p-8 space-y-6">
          <header className="space-y-2 max-w-3xl">
            <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
              Effective Date: December 11, 2026 · {SITE_URL}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Privacy Policy
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Your privacy is important to us. This Privacy Policy explains how Narmada River Conservation &amp; Environmental Intelligence (&ldquo;Project Monsoon Shield&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;) collects, uses, and safeguards information when you visit {SITE_URL}.
            </p>
          </header>

          <div className="space-y-5 max-w-3xl text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-200 dark:border-slate-800 pt-5">
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                1. Information We Collect
              </h2>
              <p>
                You can browse basin monitoring dashboards, hotspot tables, water quality charts, and educational resources without creating an account. If you choose to sign in with Google Authentication to submit a citizen pollution report or log water samples, we receive your basic account identifier (display name, email address, and Firebase user ID) solely to attribute and manage your submissions in Google Cloud Firestore.
              </p>
              <p>
                We also store your light/dark interface preference locally in your browser via <code className="font-mono text-xs">localStorage</code>.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                2. Google AdSense &amp; Advertising Cookies
              </h2>
              <p>
                We use Google AdSense (Publisher ID: <span className="font-mono text-xs">pub-8041252960168999</span>) to display advertisements that help sustain the hosting and maintenance of this civic conservation platform.
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  Third-party vendors, including Google, use cookies to serve ads based on a user&apos;s prior visits to this website or other websites on the internet.
                </li>
                <li>
                  Google&apos;s use of advertising cookies enables it and its partners to serve ads to users based on their visit to our site and/or other sites across the web.
                </li>
                <li>
                  Users may opt out of personalized advertising at any time by visiting{' '}
                  <a
                    href="https://adssettings.google.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-teal-700 dark:text-teal-400 underline"
                  >
                    Google Ads Settings
                  </a>{' '}
                  or by visiting{' '}
                  <a
                    href="https://www.aboutads.info/choices/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-teal-700 dark:text-teal-400 underline"
                  >
                    www.aboutads.info/choices
                  </a>
                  .
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                3. Log Files &amp; Hosting Infrastructure
              </h2>
              <p>
                Our hosting provider (Vercel) and backend services (Firebase / Google Cloud) automatically collect standard server log metadata such as IP address, browser type, referring/exit pages, and timestamps for security, rate-limiting, and reliability diagnostics. These logs are not linked to personally identifiable profiles for marketing.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                4. Third-Party Services &amp; AI Assistant
              </h2>
              <p>
                Questions submitted to the Eco Assistant are processed through our server endpoint using the Gemini API to generate environmental awareness guidance. Please avoid entering sensitive personal, financial, or confidential health information into chat prompts or public pollution incident descriptions.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                5. Your Privacy Rights &amp; Data Deletion
              </h2>
              <p>
                Depending on your jurisdiction (including GDPR in the EEA/UK and CCPA/CPRA in California), you have the right to request access to, correction of, or deletion of personal data or citizen reports associated with your account. You can delete your own reports directly inside the platform or contact us at{' '}
                <a href={`mailto:${CONTACT_EMAIL}`} className="text-teal-700 dark:text-teal-400 underline">
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                6. Children&apos;s Information
              </h2>
              <p>
                This platform is intended for general educational and civic environmental awareness. We do not knowingly collect personally identifiable information from children under 13 years of age. If you believe a child has submitted personal data, please contact us so we can promptly remove it.
              </p>
            </section>
          </div>
        </article>
      )}

      {/* TERMS & CONDITIONS */}
      {activePolicy === 'terms' && (
        <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] p-6 sm:p-8 space-y-6">
          <header className="space-y-2 max-w-3xl">
            <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
              Last Updated: December 11, 2026 · {SITE_URL}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Terms &amp; Conditions
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              By accessing or using Narmada River Conservation &amp; Environmental Intelligence ({SITE_URL}), you agree to be bound by these Terms &amp; Conditions.
            </p>
          </header>

          <div className="space-y-5 max-w-3xl text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-200 dark:border-slate-800 pt-5">
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                1. Informational &amp; Civic Monitoring Purpose
              </h2>
              <p>
                Water quality indices, drain diversion estimates, and Eco-Advisor responses presented on this platform are provided strictly for environmental awareness, education, and civic collaboration. They do not constitute certified laboratory reports, legal advice, or official government notices. Always consult accredited Central Pollution Control Board (CPCB) or State Pollution Control Board (MPPCB/GPCB) bulletins for regulatory decisions.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                2. Citizen Submissions &amp; Acceptable Use
              </h2>
              <p>When submitting pollution reports or water quality observations, you agree not to:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Submit fabricated, defamatory, abusive, or misleading incident reports.</li>
                <li>Attempt to bypass authentication, Firestore security rules, or API rate limits.</li>
                <li>Scrape, disrupt, or inject malicious code into the application or its underlying services.</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                3. Intellectual Property
              </h2>
              <p>
                Unless otherwise noted, the interface design, visualizations, documentation, and original editorial content on Project Monsoon Shield are owned by the project maintainers. Referenced statutory standards (such as CPCB water quality classes and public NGT proceedings) remain the public domain records of their respective authorities.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                4. Third-Party Links &amp; Advertisements
              </h2>
              <p>
                Our website may display advertisements served via Google AdSense and link to external environmental resources. We do not control and are not responsible for the content, privacy practices, or availability of third-party websites.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                5. Limitation of Liability &amp; Governing Law
              </h2>
              <p>
                The platform is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without warranties of any kind. To the maximum extent permitted by law, the maintainers shall not be liable for any indirect or consequential damages arising from your use of the site. These terms are governed by the applicable laws of India.
              </p>
            </section>
          </div>
        </article>
      )}

      {/* CONTACT US */}
      {activePolicy === 'contact' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] p-6 space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
                Get in Touch
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Contact Us
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Questions about Narmada basin data, citizen pollution reports, privacy inquiries, or advertising compliance? Reach our team directly.
              </p>
            </div>

            <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-sm">
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-teal-700 dark:text-teal-400 mt-0.5 shrink-0" />
                <div>
                  <div className="font-medium text-slate-900 dark:text-slate-100">Direct Email</div>
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="text-teal-700 dark:text-teal-400 hover:underline break-all"
                  >
                    {CONTACT_EMAIL}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-teal-700 dark:text-teal-400 mt-0.5 shrink-0" />
                <div>
                  <div className="font-medium text-slate-900 dark:text-slate-100">Monitoring Coverage</div>
                  <div className="text-slate-600 dark:text-slate-400">
                    Narmada River Basin (Amarkantak, Mandla, Jabalpur, Narmadapuram, Maheshwar), India
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400 mt-0.5 shrink-0" />
                <div>
                  <div className="font-medium text-slate-900 dark:text-slate-100">Response Window</div>
                  <div className="text-slate-600 dark:text-slate-400">
                    Typically within 2–3 business days for data verification and privacy requests.
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] p-6">
            {submittedInquiry ? (
              <div className="space-y-4 py-4">
                <div className="flex items-center gap-2.5 text-teal-700 dark:text-teal-400">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Inquiry Prepared
                  </h2>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Thank you, <span className="font-medium text-slate-900 dark:text-slate-100">{submittedInquiry.name}</span>. Your message has been formatted below. Click &ldquo;Send via Email App&rdquo; to dispatch it directly to <span className="font-mono text-xs">{CONTACT_EMAIL}</span>, or reset the form to compose another note.
                </p>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1117] p-4 text-xs space-y-1.5 text-slate-700 dark:text-slate-300">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Subject:</span> {submittedInquiry.subject}
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Reply-To:</span> {submittedInquiry.email}
                  </div>
                  <div className="pt-1 whitespace-pre-wrap">{submittedInquiry.message}</div>
                </div>
                <div className="flex flex-wrap gap-3 pt-1">
                  <a
                    href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
                      submittedInquiry.subject
                    )}&body=${encodeURIComponent(
                      `From: ${submittedInquiry.name} (${submittedInquiry.email})\n\n${submittedInquiry.message}`
                    )}`}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Send via Email App</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setSubmittedInquiry(null)}
                    className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Compose Another Inquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} noValidate className="space-y-4">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Send a Message
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Full Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={formValues.name}
                      onChange={(e) => setFormValues((v) => ({ ...v, name: e.target.value }))}
                      placeholder="Your name"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1117] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                    {formErrors.name && (
                      <p className="text-xs text-red-600 dark:text-red-400">{formErrors.name}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={formValues.email}
                      onChange={(e) => setFormValues((v) => ({ ...v, email: e.target.value }))}
                      placeholder="you@example.com"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1117] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                    {formErrors.email && (
                      <p className="text-xs text-red-600 dark:text-red-400">{formErrors.email}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-subject"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    value={formValues.subject}
                    onChange={(e) => setFormValues((v) => ({ ...v, subject: e.target.value }))}
                    placeholder="Data verification, feedback, or privacy request"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1117] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                  {formErrors.subject && (
                    <p className="text-xs text-red-600 dark:text-red-400">{formErrors.subject}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={formValues.message}
                    onChange={(e) => setFormValues((v) => ({ ...v, message: e.target.value }))}
                    placeholder="Share your question, stretch observation, or request..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1117] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                  {formErrors.message && (
                    <p className="text-xs text-red-600 dark:text-red-400">{formErrors.message}</p>
                  )}
                </div>

                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors cursor-pointer"
                >
                  Submit Inquiry
                </button>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
