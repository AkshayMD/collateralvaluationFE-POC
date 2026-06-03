/**
 * Footer Component
 * Thin, inconspicuous footer with logo, "Powered by FractalHive" text, and version
 */
import React from 'react';
import './SharedShell.css';

const Footer = () => {
  return (
    <footer className="footer-thin">
      <div className="footer-left">
        <img
          src="/FractalHive_Logo_Website.png"
          alt="FractalHive Logo"
          style={{
            height: '14px',
            width: 'auto',
            opacity: 0.7,
          }}
        />
        <span className="footer-caption">Powered by FractalHive</span>
      </div>
      <span className="footer-caption">V1.0</span>
    </footer>
  );
};

export default Footer;

