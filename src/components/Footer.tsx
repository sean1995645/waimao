'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronDown, Globe, Mail, MessageSquare, Share2 } from 'lucide-react';
import { site } from '@/config/site';
import { navigation } from '@/data/catalog';
import { Container } from './LayoutPrimitives';

export function Footer() {
  const [openCol, setOpenCol] = useState<string | null>(null);
  const navGroups = navigation.filter((n) => n.children);

  return (
    <footer className="site-footer">
      <Container>
        <div className="footer-grid">
          <div className="footer-contact-col">
            <Link href="/" aria-label="HeatNexis home">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/brand/heatnexis-logo-light.png"
                alt="HeatNexis"
                className="footer-logo-img"
                width={124}
                height={34}
                decoding="async"
              />
            </Link>
            <p className="footer-slogan">{site.slogan}</p>
            <div>
              <strong>Company : </strong>
              {site.legalNameEn} ({site.legalNameZh})
            </div>
            <div>
              <strong>Website : </strong>
              <a href={`https://${site.domain}`} target="_blank" rel="noopener noreferrer">
                {site.domain}
              </a>
            </div>
            <div>
              <strong>Address : </strong>
              {site.contact.address}
            </div>
            <div>
              <strong>WhatsApp : </strong>
              <a href={site.contact.whatsappUrl} target="_blank" rel="noopener noreferrer">
                {site.contact.whatsapp}
              </a>
            </div>
            <div>
              <strong>Email : </strong>
              <a href={`mailto:${site.contact.email}`}>{site.contact.email}</a>
            </div>
            <div className="footer-qr-row">
              <a
                href={site.contact.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-qr-box"
                aria-label="Scan WhatsApp QR code to chat with HeatNexis"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/brand/whatsapp-qr.png"
                  alt="HeatNexis WhatsApp QR Code"
                  width={74}
                  height={74}
                  decoding="async"
                />
              </a>
              <div>
                <div>Scan WhatsApp QR</div>
                <div>{site.contact.whatsapp}</div>
                <Link href="/contact" className="text-link" style={{ marginTop: 4 }}>
                  Request a Quote →
                </Link>
              </div>
            </div>
          </div>

          {navGroups.map((group) => {
            const isOpen = openCol === group.name;
            return (
              <div className={`footer-col ${isOpen ? 'is-open' : ''}`} key={group.href}>
                <h2>
                  <Link href={group.href}>{group.name}</Link>
                </h2>
                <button
                  type="button"
                  className="footer-col-toggle"
                  aria-expanded={isOpen}
                  onClick={() => setOpenCol((c) => (c === group.name ? null : group.name))}
                >
                  <span>{group.name}</span>
                  <ChevronDown
                    size={16}
                    style={{ transform: isOpen ? 'rotate(180deg)' : undefined, transition: 'transform 200ms' }}
                  />
                </button>
                <ul>
                  {group.children?.map((child) => (
                    <li key={child.href}>
                      <Link href={child.href}>{child.name}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <div className="footer-bottom">
          <div className="footer-bottom-links">
            <Link href="/sitemap">Site Map</Link>
            <Link href="/legal-notice">Legal Disclaimer</Link>
            <Link href="/privacy">Privacy Policy</Link>
            <span>
              Copyright © {new Date().getFullYear()} {site.legalNameEn} ({site.name}). All rights reserved.
            </span>
          </div>
          <div className="footer-socials" aria-label="HeatNexis quick links">
            <Link href="/contact" aria-label="Contact inquiry">
              <Mail size={14} />
            </Link>
            <Link href="/support/faqs" aria-label="Technical FAQs">
              <MessageSquare size={14} />
            </Link>
            <Link href="/solutions" aria-label="Global heating solutions">
              <Globe size={14} />
            </Link>
            <Link href="/sitemap" aria-label="Website sitemap">
              <Share2 size={14} />
            </Link>
          </div>
        </div>
      </Container>
    </footer>
  );
}
