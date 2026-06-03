/**
 * Currency Configuration Tab
 * Displays currency configuration (read-only for POC)
 */
import React, { useState, useEffect } from 'react';
import { getAllCurrencies } from '../../services/api/configService';
import './CurrencyConfigTab.css';

const CurrencyConfigTab = () => {
  const [currencies, setCurrencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadCurrencies();
  }, []);

  const loadCurrencies = async () => {
    try {
      setLoading(true);
      const data = await getAllCurrencies();
      setCurrencies(data);
      setError(null);
    } catch (err) {
      console.error('Error loading currencies:', err);
      setError('Failed to load currency configuration');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="currency-config-loading">
        <div className="auth-spinner" />
      </div>
    );
  }

  return (
    <div className="currency-config-page">
      {error && <div className="currency-alert error">{error}</div>}

      <section className="currency-table-card">
        <div className="currency-table-wrap">
          <table className="currency-table">
            <thead>
              <tr>
                <th>Currency Code</th>
                <th>Symbol</th>
                <th>Decimal Places</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {currencies.map((currency) => (
                <tr key={currency.id}>
                  <td className="currency-code">{currency.currency_code}</td>
                  <td className="currency-symbol">{currency.currency_symbol}</td>
                  <td>{currency.decimal_places}</td>
                  <td>
                    <span className={`currency-pill ${currency.active ? 'active' : 'inactive'}`}>
                      {currency.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
              {currencies.length === 0 && (
                <tr>
                  <td colSpan={4} className="currency-empty">
                    No currencies configured
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default CurrencyConfigTab;
