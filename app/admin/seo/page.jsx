'use client';

import { useEffect, useState } from 'react';
import {
  getSeoOverview,
  runGoogleIndexingBatch
} from './actions';

export default function SeoPage() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState([]);
  const [processed, setProcessed] = useState(0);
  const [total, setTotal] = useState(0);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    getSeoOverview()
      .then(setOverview)
      .catch(() => {
        setError('SEO-overzicht ophalen mislukt.');
      })
      .finally(() => setLoading(false));
  }, []);

  async function startIndexing() {
    if (running || !overview?.totalUrls) return;

    if (!window.confirm(
      'Wil je alle geschikte vacature-URL’s aanmelden bij Google?'
    )) return;

    setRunning(true);
    setResults([]);
    setProcessed(0);
    setTotal(overview.totalUrls);
    setError('');
    setMessage('Indexeringsaanvragen worden verwerkt...');

    let offset = 0;

    try {
      while (true) {
        const batch = await runGoogleIndexingBatch(offset);

        setResults(previous => [
          ...previous,
          ...batch.results
        ]);

        setProcessed(batch.nextOffset);
        setTotal(batch.total);

        if (batch.stopped) {
          setError(
            batch.stopReason ||
            'Indexering voortijdig gestopt.'
          );
          setMessage('Indexering gestopt.');
          break;
        }

        if (batch.completed) {
          setMessage('Alle aanvragen zijn verwerkt.');
          break;
        }

        if (batch.nextOffset <= offset) {
          throw new Error(
            'Geen voortgang mogelijk.'
          );
        }

        offset = batch.nextOffset;

        await new Promise(resolve =>
          setTimeout(resolve, 750)
        );
      }
    } catch (err) {
      setError(
        err.message || 'Indexering mislukt.'
      );
      setMessage('Indexering onderbroken.');
    } finally {
      setRunning(false);
    }
  }

  const successful = results.filter(
    result => result.success
  ).length;

  const failed = results.filter(
    result => !result.success
  ).length;

  const progress = total
    ? Math.min(100, Math.round(processed / total * 100))
    : 0;

  const panel = {
    background: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: 12,
    padding: 20,
    color: '#0f172a'
  };

  return (
    <main style={{
      maxWidth: 1200,
      margin: '0 auto',
      padding: 24
    }}>
      <h1>SEO &amp; Indexering</h1>

      <p>
        Beheer de automatische aanmelding van vacatures
        bij Google.
      </p>

      {loading && <p>Gegevens laden...</p>}

      {error && (
        <p style={{ color: '#dc2626' }}>
          {error}
        </p>
      )}

      {overview && (
        <>
          <div style={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 16,
            margin: '24px 0'
          }}>
            {[
              ['Actieve vacatures', overview.activeJobs],
              ['Nederlandse URL’s', overview.dutch],
              ['Engelse URL’s', overview.english],
              ['Totaal URL’s', overview.totalUrls]
            ].map(([label, value]) => (
              <div key={label} style={panel}>
                <small>{label}</small>
                <div style={{
                  fontSize: 32,
                  fontWeight: 700,
                  marginTop: 8
                }}>
                  {value}
                </div>
              </div>
            ))}
          </div>

          <section style={panel}>
            <h2>Google Indexing API</h2>

            <p>
              Meld actieve openbare vacatures aan bij
              Google. Engelse vacatures worden alleen
              meegenomen wanneer een Engelse titel en
              omschrijving beschikbaar zijn.
            </p>

            <button
              onClick={startIndexing}
              disabled={running || !overview.totalUrls}
              style={{
                background: '#2563eb',
                color: '#ffffff',
                border: 0,
                padding: '12px 20px',
                borderRadius: 8,
                cursor: running ? 'wait' : 'pointer',
                opacity: running ? 0.6 : 1,
                fontWeight: 600
              }}
            >
              {running
                ? 'Bezig met aanmelden...'
                : 'Alle vacatures aanmelden bij Google'}
            </button>

            {message && (
              <p style={{ marginTop: 20 }}>
                {message}
              </p>
            )}

            {total > 0 && (
              <div style={{ marginTop: 20 }}>
                <progress
                  value={processed}
                  max={total}
                  style={{ width: '100%' }}
                />

                <p>
                  {processed} van {total} URL’s
                  verwerkt ({progress}%)
                </p>

                <p>
                  <strong style={{ color: '#15803d' }}>
                    Geaccepteerd: {successful}
                  </strong>
                  {' | '}
                  <strong style={{ color: '#dc2626' }}>
                    Mislukt: {failed}
                  </strong>
                </p>
              </div>
            )}

            <small>
              Een geaccepteerde aanvraag betekent niet
              dat Google de pagina daadwerkelijk heeft
              geïndexeerd.
            </small>
          </section>

          {results.length > 0 && (
            <section style={{
              ...panel,
              marginTop: 24
            }}>
              <h2>Resultaten</h2>

              <div style={{ overflowX: 'auto' }}>
                <table style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  textAlign: 'left'
                }}>
                  <thead>
                    <tr>
                      <th>URL</th>
                      <th>Status</th>
                      <th>HTTP</th>
                      <th>Melding</th>
                    </tr>
                  </thead>

                  <tbody>
                    {results.map((result, index) => (
                      <tr
                        key={`${result.url}-${index}`}
                        style={{
                          borderBottom: '1px solid #e2e8f0'
                        }}
                      >
                        <td style={{
                          padding: '12px 8px',
                          overflowWrap: 'anywhere'
                        }}>
                          <a
                            href={result.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {result.url.replace(
                              'https://www.dehaanrecruitment.com',
                              ''
                            )}
                          </a>
                        </td>

                        <td style={{
                          color: result.success
                            ? '#15803d'
                            : '#dc2626'
                        }}>
                          {result.success
                            ? 'Geaccepteerd'
                            : 'Mislukt'}
                        </td>

                        <td>{result.status || '—'}</td>
                        <td>{result.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
}
