'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Check, CheckCircle2, Copy, Download, Mail, MessageSquare, Send, X } from 'lucide-react';
import { site } from '@/config/site';
import { categories } from '@/data/catalog';
import { useB2BShortlist } from './B2BShortlist';

type DeliveryState = 'idle' | 'sent' | 'draft' | 'error';

const CHANNEL_LABELS: Record<string, string> = {
  email: 'Email Desk',
  feishu: 'Feishu Bot',
  wecom: 'WeCom Bot',
  wechat: 'WeChat Push',
};

function subscribeUrlSearch(cb: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('popstate', cb);
  return () => window.removeEventListener('popstate', cb);
}

function getUrlSearchSnapshot(): string {
  return typeof window === 'undefined' ? '' : window.location.search;
}

function getServerSearchSnapshot(): string {
  return '';
}

function resolveInquiryType(raw: string | null): string {
  if (!raw) return 'Wholesale / Distribution';
  const key = raw.toLowerCase();
  if (key.includes('oem')) return 'OEM Private Label';
  if (key.includes('odm')) return 'Custom ODM Development';
  if (key.includes('sample') || key.includes('datasheet')) return 'Sample & Datasheet Request';
  if (key.includes('support') || key.includes('tech')) return 'Technical / Engineering Support';
  return 'Wholesale / Distribution';
}

export function InquiryForm({ product, title = 'Service Inquiry' }: { product?: string; title?: string }) {
  const [liveConfigured, setLiveConfigured] = useState(false);
  const [deliveryState, setDeliveryState] = useState<DeliveryState>('idle');
  const [status, setStatus] = useState('');
  const [referenceId, setReferenceId] = useState('');
  const [deliveredChannels, setDeliveredChannels] = useState<string[]>([]);
  const [draftText, setDraftText] = useState('');
  const [draftSubject, setDraftSubject] = useState('Heatnexis — B2B Project Inquiry');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { shortlistProducts, removeFromShortlist, clearShortlist } = useB2BShortlist();
  const urlSearch = useSyncExternalStore(subscribeUrlSearch, getUrlSearchSnapshot, getServerSearchSnapshot);
  const params = new URLSearchParams(urlSearch);
  const initialType = resolveInquiryType(params.get('type'));
  const urlProduct = params.get('product') || '';

  useEffect(() => {
    let active = true;
    fetch('/api/inquiry')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { configured?: boolean } | null) => {
        if (active && data && data.configured === true) {
          setLiveConfigured(true);
        }
      })
      .catch(() => {
        // Keep unconfigured local-draft mode if status check fails.
      });
    return () => {
      active = false;
    };
  }, []);

  const shortlistedSummary =
    shortlistProducts.length > 0
      ? shortlistProducts.map((p) => `${p.name} (${p.reference})`).join(', ')
      : '';

  const defaultProductValue = product || urlProduct || shortlistedSummary || '';

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const companyName = String(d.get('company') || '').trim();
    const contactName = String(d.get('name') || '').trim();
    const emailAddress = String(d.get('email') || '').trim();
    const phoneNumber = String(d.get('phone') || '').trim();
    const marketName = String(d.get('market') || '').trim();
    const inquiryType = String(d.get('inquiryType') || 'Wholesale / Distribution');
    const orderScope = String(d.get('orderScope') || 'Sample Evaluation');
    const regionalStandard = String(d.get('regionalStandard') || 'EU 86mm Wall-Box (230V)');
    const primaryProduct = String(d.get('product') || defaultProductValue || 'General Thermostat Lineup').trim();
    const requirements = String(d.get('message') || '').trim();
    const honeypot = String(d.get('website') || '');
    const shortlistedModels = shortlistProducts.map((p) => `${p.name} [${p.reference}] (${p.application})`);

    const subject = `Heatnexis B2B RFQ — ${companyName || 'Partner'} (${inquiryType})`;
    const body = [
      'Heatnexis — B2B Project Inquiry Draft',
      '======================================',
      `Company: ${companyName}`,
      `Name: ${contactName}`,
      `Business Email: ${emailAddress}`,
      `Phone / WhatsApp: ${phoneNumber || 'Not provided'}`,
      `Country / Market: ${marketName}`,
      `Inquiry Type: ${inquiryType}`,
      `Project Stage / Scope: ${orderScope}`,
      `Regional Wall-Box / Standard: ${regionalStandard}`,
      `Primary Product / Project: ${primaryProduct || 'General Thermostat Lineup'}`,
      ...(shortlistedModels.length > 0
        ? ['', 'Shortlisted RFQ Models:', ...shortlistedModels.map((m) => `- ${m}`)]
        : []),
      '',
      'Project Requirements:',
      requirements,
    ].join('\n');

    setSubmitting(true);
    setCopied(false);
    setReferenceId('');
    setDeliveredChannels([]);

    try {
      const res = await fetch('/api/inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company: companyName,
          name: contactName,
          email: emailAddress,
          phone: phoneNumber,
          market: marketName,
          inquiryType,
          orderScope,
          regionalStandard,
          product: primaryProduct,
          shortlistedModels,
          message: requirements,
          pageUrl: typeof window !== 'undefined' ? window.location.href : '',
          website: honeypot,
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        referenceId?: string;
        deliveredChannels?: string[];
        error?: string;
      } | null;

      if (res.ok && data?.ok) {
        const refId = data.referenceId || 'Recorded';
        const channels = Array.isArray(data.deliveredChannels) ? data.deliveredChannels : [];
        const receiptBody = [`Reference ID: ${refId}`, '', body].join('\n');
        setDeliveryState('sent');
        setReferenceId(refId);
        setDeliveredChannels(channels);
        setDraftSubject(`Heatnexis B2B RFQ Receipt [${refId}] — ${companyName}`);
        setDraftText(receiptBody);
        setStatus(
          `Your B2B inquiry has been sent to the Heatnexis desk (Reference: ${refId}). A copy of your brief is ready below for your records.`,
        );
        form.reset();
      } else if (res.status === 400) {
        setDeliveryState('error');
        setStatus(data?.error || 'Please check the required inquiry fields and try again.');
      } else {
        setDeliveryState('draft');
        setDraftSubject(subject);
        setDraftText(body);
        setStatus(
          res.status === 502 && data?.error
            ? data.error
            : 'Your inquiry draft is ready to download. It has not been sent: live inquiry delivery is not configured on this preview (HTTP 503).',
        );
      }
    } catch {
      setDeliveryState('draft');
      setDraftSubject(subject);
      setDraftText(body);
      setStatus(
        'Your inquiry draft is ready to download. It has not been sent: live inquiry delivery could not be reached.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappDraftUrl = draftText
    ? `${site.contact.whatsappUrl}?text=${encodeURIComponent(draftText)}`
    : site.contact.whatsappUrl;

  const mailtoDraftUrl = draftText
    ? `mailto:${site.contact.email}?subject=${encodeURIComponent(draftSubject)}&body=${encodeURIComponent(draftText)}`
    : `mailto:${site.contact.email}`;

  return (
    <form className="inquiry-form" onSubmit={handleSubmit}>
      <div className="inquiry-form-head">
        <span className="section-eyebrow">STRUCTURED B2B RFQ BUILDER</span>
        <h2>{title}</h2>
        <p>Prepare your sourcing, distribution or OEM/ODM customization requirements for Heatnexis.</p>
      </div>

      {shortlistProducts.length > 0 && (
        <div className="inquiry-shortlist-box">
          <div className="inquiry-shortlist-head">
            <strong>Attached RFQ Shortlist ({shortlistProducts.length})</strong>
            <button type="button" className="inquiry-shortlist-clear" onClick={clearShortlist}>
              Clear all
            </button>
          </div>
          <div className="inquiry-shortlist-chips">
            {shortlistProducts.map((item) => (
              <span className="inquiry-shortlist-chip" key={item.slug}>
                <span>
                  {item.name} <em>({item.reference})</em>
                </span>
                <button
                  type="button"
                  aria-label={`Remove ${item.name} from RFQ`}
                  onClick={() => removeFromShortlist(item.slug)}
                >
                  <X size={13} aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="inquiry-honeypot-wrap" aria-hidden="true">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" className="inquiry-honeypot" />
        </label>
      </div>

      <label>
        Company *
        <input name="company" required autoComplete="organization" maxLength={150} placeholder="Corporate Name" />
      </label>

      <div className="form-grid">
        <label>
          Name *
          <input name="name" required autoComplete="name" maxLength={100} placeholder="Your full name" />
        </label>
        <label>
          Business email *
          <input name="email" type="email" required autoComplete="email" maxLength={150} placeholder="name@company.com" />
        </label>
        <label>
          Country / Market *
          <input name="market" required maxLength={100} placeholder="e.g. Germany, UK, EU, North America" />
        </label>
        <label>
          Phone / WhatsApp
          <input name="phone" type="tel" maxLength={60} placeholder="Optional contact number" />
        </label>
      </div>

      <div className="form-grid">
        <label>
          Inquiry Type
          <select name="inquiryType" key={initialType} defaultValue={initialType}>
            <option value="Wholesale / Distribution">Wholesale / Distribution</option>
            <option value="OEM Private Label">OEM Private Label</option>
            <option value="Custom ODM Development">Custom ODM Development</option>
            <option value="Sample & Datasheet Request">Sample &amp; Datasheet Request</option>
            <option value="Technical / Engineering Support">Technical / Engineering Support</option>
          </select>
        </label>
        <label>
          Interested Product / Project
          <input
            name="product"
            list="heatnexis-product-categories"
            key={defaultProductValue}
            defaultValue={defaultProductValue}
            maxLength={300}
            placeholder="Select or enter a product line or OEM/ODM project"
          />
          <datalist id="heatnexis-product-categories">
            {categories.map((c) => (
              <option key={c.slug} value={c.name} />
            ))}
            <option value="OEM/ODM Custom Thermostat Development" />
          </datalist>
        </label>
      </div>

      <div className="form-grid">
        <label>
          Order Scope / Project Stage
          <select name="orderScope" defaultValue="Sample Evaluation">
            <option value="Sample Evaluation">Sample Evaluation &amp; Testing</option>
            <option value="Pilot / Trial Batch">Pilot / Trial Batch Order</option>
            <option value="Wholesale Distribution">Wholesale Channel Distribution</option>
            <option value="Annual OEM/ODM Program">Annual OEM / ODM Brand Program</option>
          </select>
        </label>
        <label>
          Target Regional Standard
          <select name="regionalStandard" defaultValue="EU 86mm Wall-Box (230V)">
            <option value="EU 86mm Wall-Box (230V)">EU 86mm Round / Square (230V)</option>
            <option value="UK Back-Box Standard">UK Standard Back-Box</option>
            <option value="North America (120V / 24VAC)">North America (120V / 24VAC)</option>
            <option value="Global / Multi-Region">Global / Multi-Region Portfolio</option>
            <option value="To Be Confirmed">To Be Confirmed with Engineer</option>
          </select>
        </label>
      </div>

      <label>
        Project requirements *
        <textarea
          name="message"
          required
          minLength={10}
          maxLength={5000}
          rows={5}
          placeholder="Share heating system type, target voltage/market, connectivity needs and estimated project scope..."
        />
      </label>

      <label className="consent">
        <input type="checkbox" required />
        <span>
          I have read the <Link href="/privacy">privacy notice</Link>. *
        </span>
      </label>

      {liveConfigured ? (
        <p className="notice-box inquiry-notice-live">
          Direct B2B desk delivery is active. Submitting routes your inquiry straight to Heatnexis sales &amp;
          engineering channels and saves a local copy below.
        </p>
      ) : (
        <p className="notice-box">
          Online email/CRM delivery is not configured yet. Submitting prepares a verified local inquiry draft (ready to
          download or hand off via WhatsApp/Email) and never claims a message was automatically transmitted.
        </p>
      )}

      <div className="inquiry-submit-wrap">
        <button className="btn-primary" type="submit" disabled={submitting}>
          {liveConfigured ? (
            <>
              <Send size={15} aria-hidden="true" />
              <span>{submitting ? 'Sending...' : 'Send B2B Inquiry'}</span>
            </>
          ) : (
            <span>{submitting ? 'Preparing...' : 'Prepare Inquiry'}</span>
          )}
        </button>
      </div>

      {status && (
        <div
          role="status"
          className={`notice-box ${
            deliveryState === 'sent' ? 'inquiry-success-result' : 'inquiry-draft-result'
          }`}
          style={{ marginTop: 6 }}
        >
          <p className="inquiry-result-heading">
            {deliveryState === 'sent' && <CheckCircle2 size={17} aria-hidden="true" />}
            <span>{status}</span>
          </p>

          {deliveryState === 'sent' && deliveredChannels.length > 0 && (
            <div className="inquiry-channel-pills" aria-label="Confirmed delivery channels">
              {referenceId && <span className="inquiry-ref-badge">{referenceId}</span>}
              {deliveredChannels.map((ch) => (
                <span className="inquiry-channel-pill" key={ch}>
                  <Check size={12} aria-hidden="true" />
                  <span>{CHANNEL_LABELS[ch] || ch}</span>
                </span>
              ))}
            </div>
          )}

          {draftText && deliveryState !== 'error' && (
            <div className="inquiry-handoff-actions">
              <a
                href={whatsappDraftUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary inquiry-handoff-btn"
              >
                <MessageSquare size={15} aria-hidden="true" />
                <span>{deliveryState === 'sent' ? 'Follow Up via WhatsApp' : 'Send Draft via WhatsApp'}</span>
              </a>

              {deliveryState === 'draft' && (
                <a href={mailtoDraftUrl} className="btn-dark inquiry-handoff-btn">
                  <Mail size={15} aria-hidden="true" />
                  <span>Open in Email Client</span>
                </a>
              )}

              <button
                type="button"
                className="btn-outline inquiry-handoff-btn"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(draftText);
                    setCopied(true);
                  } catch {
                    setCopied(false);
                  }
                }}
              >
                {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                <span>{copied ? 'Copied Brief' : deliveryState === 'sent' ? 'Copy Receipt Brief' : 'Copy RFQ Brief'}</span>
              </button>

              <button
                type="button"
                className="btn-outline inquiry-handoff-btn"
                onClick={() => {
                  const url = URL.createObjectURL(new Blob([draftText], { type: 'text/plain' }));
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = referenceId
                    ? `heatnexis-rfq-${referenceId.toLowerCase()}.txt`
                    : 'heatnexis-project-inquiry.txt';
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download size={15} aria-hidden="true" />
                <span>{deliveryState === 'sent' ? 'Download Receipt (.txt)' : 'Download (.txt)'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </form>
  );
}
