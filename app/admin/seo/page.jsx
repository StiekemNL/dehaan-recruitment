'use client';

import { useEffect, useRef, useState } from 'react';
import {
  getSeoOverview,
  runGoogleIndexingBatch
} from './actions';

const BASE_URL = 'https://www.dehaanrecruitment.com';

const panel = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: 10,
  padding: 20,
  color: '#0f172a',
  marginBottom: 20
};

const heading = {
  fontSize: 20,
  lineHeight: 1.4,
  fontWeight: 600,
  margin: '0 0 12px'
};

const button = {
  background: '#2563eb',
  color: '#ffffff',
  border: 0,
  padding: '12px 20px',
  borderRadius: 6,
  fontWeight: 600,
  cursor: 'pointer',
  fontSize: 14
};

const cell = {
  padding: '12px 10px',
  borderBottom: '1px solid #e2e8f0',
  textAlign: 'left',
  verticalAlign: 'top',
  fontSize: 13
};

function StatCard({ label, value, detail, color }) {
  return (
    <div style={{
      ...panel,
      marginBottom: 0
    }}>
      <div style={{
        fontSize: 13,
        color: '#64748b'
      }}>
        {label}
      </div>

      <div style={{
        fontSize: 30,
        fontWeight: 700,
        color: color || '#0f172a',
        margin: '8px 0'
      }}>
        {value}
      </div>

      {detail && (
        <div style={{
          fontSize: 12,
          color: '#64748b'
        }}>
          {detail}
        </div>
      )}
    </div>
  );
}

export default function SeoPage() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const [results, setResults] = useState([]);
  const [processed, setProcessed] = useState(0);
  const [total, setTotal] = useState(0);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [showExcluded, setShowExcluded] =
    useState(false);

  const stopRequested = useRef(false);

  async function loadOverview() {
    setLoading(true);
    setError('');

    try {
      const data = await getSeoOverview();
      setOverview(data);
    } catch (err) {
      setError(
        err.message ||
        'SEO-overzicht ophalen mislukt.'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
  }, []);

  async function startIndexing() {
    if (running || !overview?.totalUrls) return;

    const confirmed = window.confirm(
      `Wil je ${overview.totalUrls} geschikte URL's ` +
      'aanmelden bij Google? Controleer eerst het ' +
      'beschikbare dagelijkse API-quotum.'
    );

    if (!confirmed) return;

    stopRequested.current = false;

    setRunning(true);
    setResults([]);
    setProcessed(0);
    setTotal(overview.totalUrls);
    setError('');
    setMessage('Indexeringsaanvragen worden verwerkt...');

    let offset = 0;

    try {
      while (!stopRequested.current) {
        const batch =
          await runGoogleIndexingBatch(offset);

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
          setMessage(
            'Alle indexeringsaanvragen zijn verwerkt.'
          );

          break;
        }

        if (batch.nextOffset <= offset) {
          throw new Error(
            'Geen verdere voortgang mogelijk.'
          );
        }

        offset = batch.nextOffset;

        await new Promise(resolve =>
          setTimeout(resolve, 750)
        );
      }

      if (stopRequested.current) {
        setMessage(
          'Indexering handmatig gestopt.'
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
    ? Math.min(
        100,
        Math.round(processed / total * 100)
      )
    : 0;

  const translationCoverage =
    overview?.activeJobs
      ? Math.round(
          overview.publicEnglish /
          overview.activeJobs * 100
        )
      : 0;

  return (
    <main style={{
      maxWidth: 1400,
      margin: '0 auto',
      padding: 20,
      fontSize: 14,
      lineHeight: 1.6
    }}>

      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 24
      }}>
        <div>
          <h1 style={{
            fontSize: 28,
            fontWeight: 700,
            lineHeight: 1.3,
            margin: 0
          }}>
            SEO &amp; Indexering
          </h1>

          <p style={{
            color: '#64748b',
            margin: '6px 0 0'
          }}>
            Beheer de vindbaarheid van vacatures
            in zoekmachines.
          </p>
        </div>

        <button
          type="button"
          onClick={loadOverview}
          disabled={loading || running}
          style={{
            ...button,
            background: '#475569'
          }}
        >
          Gegevens vernieuwen
        </button>
      </div>

      {loading && (
        <div style={panel}>
          SEO-gegevens worden geladen...
        </div>
      )}

      {error && (
        <div style={{
          ...panel,
          background: '#fef2f2',
          borderColor: '#fecaca',
          color: '#b91c1c'
        }}>
          {error}
        </div>
      )}

      {overview && (
        <>
          <div style={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fit, minmax(190px, 1fr))',
            gap: 14,
            marginBottom: 24
          }}>

            <StatCard
              label="Actieve vacatures"
              value={overview.activeJobs}
              detail="Openbare, actieve vacatures"
            />

            <StatCard
              label="Openbare URL’s"
              value={overview.publicTotal}
              detail="Nederlands en Engels"
            />

            <StatCard
              label="Google Jobs-URL’s"
              value={overview.totalUrls}
              detail="Met gegenereerd JobPosting-schema"
              color="#15803d"
            />

            <StatCard
              label="Uitgesloten URL’s"
              value={overview.excludedUrls}
              detail="Niet geschikt voor huidige selectie"
              color="#b45309"
            />

          </div>

          <section style={panel}>
            <h2 style={heading}>
              Talen &amp; vertalingen
            </h2>

            <div style={{
              display: 'grid',
              gridTemplateColumns:
                'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 20
            }}>

              <div>
                <div>Nederlandse URL’s</div>
                <strong style={{ fontSize: 24 }}>
                  {overview.publicDutch}
                </strong>

                <div style={{ color: '#64748b' }}>
                  Google Jobs: {overview.dutch}
                </div>
              </div>

              <div>
                <div>Engelse URL’s</div>
                <strong style={{ fontSize: 24 }}>
                  {overview.publicEnglish}
                </strong>

                <div style={{ color: '#64748b' }}>
                  Google Jobs: {overview.english}
                </div>
              </div>

              <div>
                <div>Niet vertaald</div>
                <strong style={{ fontSize: 24 }}>
                  {overview.untranslatedJobs}
                </strong>

                <div style={{ color: '#64748b' }}>
                  Vertaling niet volledig
                </div>
              </div>

              <div>
                <div>Vertalingsdekking</div>
                <strong style={{ fontSize: 24 }}>
                  {translationCoverage}%
                </strong>

                <progress
                  value={translationCoverage}
                  max={100}
                  style={{
                    display: 'block',
                    width: '100%',
                    marginTop: 8
                  }}
                />
              </div>

            </div>
          </section>

          <section style={panel}>
            <h2 style={heading}>
              Google Indexing API
            </h2>

            <p>
              Meld actieve vacatures met een
              gegenereerd JobPosting-schema aan
              bij Google.
            </p>

            <div style={{
              display: 'grid',
              gridTemplateColumns:
                'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 16,
              background: '#f8fafc',
              padding: 16,
              borderRadius: 8,
              margin: '16px 0'
            }}>
              <div>
                <small>Standaard dagquotum</small>
                <div style={{
                  fontSize: 24,
                  fontWeight: 700
                }}>
                  200
                </div>
              </div>

              <div>
                <small>Geschikte URL’s</small>
                <div style={{
                  fontSize: 24,
                  fontWeight: 700
                }}>
                  {overview.totalUrls}
                </div>
              </div>

              <div>
                <small>Actueel beschikbaar quotum</small>
                <div style={{
                  fontSize: 16,
                  fontWeight: 600
                }}>
                  Niet gekoppeld
                </div>
              </div>
            </div>

            <div style={{
              background: '#fffbeb',
              border: '1px solid #fde68a',
              padding: 14,
              borderRadius: 6,
              color: '#92400e',
              marginBottom: 18
            }}>
              Controleer het beschikbare quotum in
              Google Cloud voordat je een bulkronde
              start. Automatische vacaturemeldingen
              tellen ook mee.
            </div>

            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 10
            }}>
              <button
                type="button"
                onClick={startIndexing}
                disabled={
                  running ||
                  loading ||
                  !overview.totalUrls
                }
                style={{
                  ...button,
                  opacity:
                    running ||
                    loading ||
                    !overview.totalUrls
                      ? 0.5
                      : 1
                }}
              >
                {running
                  ? 'Bezig met aanmelden...'
                  : 'Geschikte vacatures aanmelden'}
              </button>

              {running && (
                <button
                  type="button"
                  onClick={() => {
                    stopRequested.current = true;
                    setMessage(
                      'Stoppen na huidige batch...'
                    );
                  }}
                  style={{
                    ...button,
                    background: '#dc2626'
                  }}
                >
                  Indexering stoppen
                </button>
              )}
            </div>

            <p style={{
              fontSize: 12,
              color: '#64748b',
              marginTop: 12
            }}>
              Een geaccepteerde aanvraag betekent
              niet dat Google de pagina daadwerkelijk
              heeft geïndexeerd.
            </p>

            {message && (
              <p style={{ fontWeight: 600 }}>
                {message}
              </p>
            )}

            {total > 0 && (
              <div style={{
                background: '#f8fafc',
                padding: 16,
                borderRadius: 8,
                marginTop: 20
              }}>
                <progress
                  value={processed}
                  max={total}
                  style={{
                    width: '100%',
                    height: 18
                  }}
                />

                <p>
                  {processed} van {total} URL’s
                  verwerkt ({progress}%)
                </p>

                <div style={{
                  display: 'flex',
                  gap: 24,
                  flexWrap: 'wrap'
                }}>
                  <strong style={{ color: '#15803d' }}>
                    Geaccepteerd: {successful}
                  </strong>

                  <strong style={{ color: '#dc2626' }}>
                    Mislukt: {failed}
                  </strong>
                </div>
              </div>
            )}
          </section>

          <section style={panel}>
            <h2 style={heading}>
              Uitgesloten vacatures
            </h2>

            <p>
              {overview.excludedCount} vacatures
              hebben geen geschikte URL binnen
              de huidige Google Jobs-selectie.
            </p>

            {overview.excludedCount > 0 && (
              <button
                type="button"
                onClick={() =>
                  setShowExcluded(!showExcluded)
                }
                style={{
                  ...button,
                  background: '#475569'
                }}
              >
                {showExcluded
                  ? 'Overzicht verbergen'
                  : 'Uitgesloten vacatures bekijken'}
              </button>
            )}

            {showExcluded && (
              <div style={{
                overflowX: 'auto',
                marginTop: 16
              }}>
                <table style={{
                  width: '100%',
                  borderCollapse: 'collapse'
                }}>
                  <thead>
                    <tr style={{
                      background: '#f8fafc'
                    }}>
                      <th style={cell}>Vacature</th>
                      <th style={cell}>Plaats</th>
                      <th style={cell}>Land</th>
                      <th style={cell}>Reden</th>
                    </tr>
                  </thead>

                  <tbody>
                    {overview.excludedJobs.map(job => (
                      <tr key={job.id}>
                        <td style={cell}>
                          <a
                            href={
                              BASE_URL +
                              '/jobs/' +
                              encodeURIComponent(job.slug)
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {job.title}
                          </a>
                        </td>

                        <td style={cell}>
                          {job.city || '—'}
                        </td>

                        <td style={cell}>
                          {job.country || '—'}
                        </td>

                        <td style={{
                          ...cell,
                          color: '#b45309'
                        }}>
                          {job.reasons.join('; ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {results.length > 0 && (
            <section style={panel}>
              <h2 style={heading}>
                Indexeringsresultaten
              </h2>

              <div style={{ overflowX: 'auto' }}>
                <table style={{
                  width: '100%',
                  borderCollapse: 'collapse'
                }}>
                  <thead>
                    <tr style={{
                      background: '#f8fafc'
                    }}>
                      <th style={cell}>URL</th>
                      <th style={cell}>Status</th>
                      <th style={cell}>HTTP</th>
                      <th style={cell}>Melding</th>
                    </tr>
                  </thead>

                  <tbody>
                    {results.map((result, index) => (
                      <tr key={`${result.url}-${index}`}>
                        <td style={{
                          ...cell,
                          overflowWrap: 'anywhere'
                        }}>
                          <a
                            href={result.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {result.url.replace(
                              BASE_URL,
                              ''
                            )}
                          </a>
                        </td>

                        <td style={{
                          ...cell,
                          color: result.success
                            ? '#15803d'
                            : '#dc2626'
                        }}>
                          {result.success
                            ? 'Geaccepteerd'
                            : 'Mislukt'}
                        </td>

                        <td style={cell}>
                          {result.status || '—'}
                        </td>

                        <td style={cell}>
                          {result.message}
                        </td>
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
