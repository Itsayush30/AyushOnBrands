import { useEffect, useState } from 'react';
import { SITE } from '../config.js';

export default function CoffeeModal({ close }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && close();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [close]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(SITE.upi); } catch {}
    setCopied(true); setTimeout(() => setCopied(false), 1800);
  };
  return (
    <div className="md" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="mb" role="dialog" aria-modal="true" aria-label="Buy me a coffee">
        <button className="mx" onClick={close} aria-label="Close">×</button>
        <h3>Buy me a coffee</h3>
        <p>Thank you for supporting my work! Scan the QR code or use my UPI ID below.</p>
        <img id="mq" src={SITE.qr} alt="UPI QR code" />
        <div className="mh">
          <a className="btn" href={SITE.qr} download="ayush-upi-qr.jpg">Save QR to gallery</a>
          <p>On a phone? Save the QR, then open your UPI app and choose <b>Upload QR from gallery</b>.</p>
        </div>
        <div className="uid"><b>{SITE.upi}</b><button className="btn" onClick={copy}>{copied ? 'Copied!' : 'Copy'}</button></div>
        <ol className="how">
          <li>Scan the QR code above with any UPI app.</li>
          <li>Or tap <b>Copy</b>, open Google Pay, PhonePe or Paytm, choose <b>Pay to UPI ID</b> and paste it.</li>
        </ol>
      </div>
    </div>
  );
}
