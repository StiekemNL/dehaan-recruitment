'use client';

import { useEffect, useRef, useState } from 'react';

import {
  getSeoOverview,
  getSeoQuota,
  getSeoHistory,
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

const grid = {
  display: 'grid',
  gridTemplateColumns:
    'repeat(auto-fit, minmax(180px, 1fr))',
  gap: 14,
  marginBottom: 20
};

const STATUS_LABELS = {
  pending: 'In wachtrij',
  processing: 'In verwerking',
  accepted: 'Geaccepteerd',
  failed: 'Mislukt',
  skipped: 'Overgeslagen'
};

function formatDate(value) {
  if (!value) return '—';

  return new Intl.DateTimeFormat('nl-NL', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Europe/Amsterdam'
  }).format(new Date(value));
}

function StatCard({
  label,
  value,
  detail,
  color
}) {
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

function StatusLabel({ status }) {
  const colors = {
    accepted: '#15803d',
    failed: '#dc2626',
    processing: '#2563eb',
    pending: '#b45309',
    skipped: '#64748b'
  };

  return (
    <strong style={{
      color: colors[status] || '#475569'
    }}>
      {STATUS_LABELS[status] || status}
    </strong>
  );
}

export default function SeoPage() {
  const [overview, setOverview] = useState(null);
  const [quota, setQuota] = useState(null);
  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const [roundLimit, setRoundLimit] = useState(180);
  const [results, setResults] = useState([]);
  const [processed, setProcessed] = useState(0);
  const [total, setTotal] = useState(0);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [showExcluded, setShowExcluded] =
    useState(false);

  const [historyFilter, setHistoryFilter] =
    useState('all');

  const [providerFilter, setProviderFilter] =
    useState('all');

  const stopRequested = useRef(false);
  const runningRef = useRef(false);

  async function loadOverview() {
    setLoading(true);
    setError('');

    try {
      const data = await getSeoOverview();

      setOverview(data);
      setQuota(data.quota);
      setHistory(data.history || []);

      if (data.quota) {
        setRoundLimit(
          Math.min(
            180,
            data.totalUrls,
            data.quota.bulkRemaining
          )
        );
      } else {
        setRoundLimit(0);
      }

    } catch (err) {
      setError(
        err.message ||
        'SEO-overzicht ophalen mislukt.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function refreshHistory() {
    try {
      const data = await getSeoHistory(500);
      setHistory(data);
    } catch (err) {
      setError(
        'Indexeringshistorie vernieuwen mislukt.'
      );
    }
  }

  useEffect(() => {
    loadOverview();
  }, []);

  const maximumRound = Math.max(
    0,
    Math.min(
      180,
      overview?.totalUrls || 0,
      quota?.bulkRemaining || 0
    )
  );

  async function startIndexing() {
    if (
      runningRef.current ||
      !overview?.totalUrls ||
      !quota
    ) return;

    runningRef.current = true;

    try {
      const currentQuota = await getSeoQuota();

      setQuota(currentQuota);

      const target = Math.min(
        Number(roundLimit),
        currentQuota.bulkRemaining,
        overview.totalUrls,
        180
      );

      if (
        !Number.isInteger(target) ||
        target < 1
      ) {
        setError(
          'Geen beschikbaar bulkquotum.'
        );
        return;
      }

      const confirmed = window.confirm(
        `Wil je maximaal ${target} URL's ` +
        'aanmelden bij Google? ' +
        'Controleer ook het werkelijke quotum ' +
        'in Google Cloud.'
      );

      if (!confirmed) return;

      stopRequested.current = false;

      const batchId = crypto.randomUUID();

      setRunning(true);
      setResults([]);
      setProcessed(0);
      setTotal(target);
      setError('');

      setMessage(
        'Indexeringsaanvragen worden verwerkt...'
      );

      let offset = 0;
      let attempted = 0;

      while (
        !stopRequested.current &&
        attempted < target
      ) {
        const batchLimit = Math.min(
          5,
          target - attempted
        );

        const batch =
          await runGoogleIndexingBatch(
            offset,
            batchLimit,
            batchId
          );

        setResults(previous => [
          ...previous,
          ...batch.results
        ]);

        attempted += batch.processed;

        setProcessed(attempted);

        if (batch.quota) {
          setQuota(batch.quota);
        }

        if (batch.stopped) {
          setError(
            batch.stopReason ||
            'Indexering voortijdig gestopt.'
          );

          setMessage('Indexering gestopt.');
          break;
        }

        if (
          batch.completed ||
          attempted >= target
        ) {
          setMessage(
            'Indexeringsronde afgerond.'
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
      runningRef.current = false;

      try {
        const [newQuota, newHistory] =
          await Promise.all([
            getSeoQuota(),
            getSeoHistory(500)
          ]);

        setQuota(newQuota);
        setHistory(newHistory);

        setRoundLimit(
          Math.min(
            180,
            overview.totalUrls,
            newQuota.bulkRemaining
          )
        );

      } catch {
        // De bestaande resultaten blijven zichtbaar.
      }
    }
  }

  const successful = results.filter(
    result => result.success
  ).length;

  const failed = results.filter(
    result =>
      !result.success && result.attempted
  ).length;

  const notAttempted = results.filter(
    result => !result.attempted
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

  const filteredHistory = history.filter(row => {
    const statusMatches =
      historyFilter === 'all' ||
      row.status === historyFilter;

    const providerMatches =
      providerFilter === 'all' ||
      row.provider === providerFilter;

    return statusMatches && providerMatches;
  });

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

      {overview?.warnings?.length > 0 && (
        <div style={{
          ...panel,
          background: '#fffbeb',
          color: '#92400e'
        }}>
          {overview.warnings.map(warning => (
            <div key={warning}>{warning}</div>
          ))}
        </div>
      )}

      {overview && (
        <>
          <div style={grid}>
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
              detail="Met JobPosting-schema"
              color="#15803d"
            />

            <StatCard
              label="Uitgesloten URL’s"
              value={overview.excludedUrls}
              detail="Buiten huidige selectie"
              color="#b45309"
            />
          </div>

          <section style={panel}>
            <h2 style={heading}>
              Talen &amp; vertalingen
            </h2>

            <div style={grid}>
              <div>
                Nederlandse URL’s
                <div style={{ fontSize: 24 }}>
                  <strong>
                    {overview.publicDutch}
                  </strong>
                </div>
                Google Jobs: {overview.dutch}
              </div>

              <div>
                Engelse URL’s
                <div style={{ fontSize: 24 }}>
                  <strong>
                    {overview.publicEnglish}
                  </strong>
                </div>
                Google Jobs: {overview.english}
              </div>

              <div>
                Niet vertaald
                <div style={{ fontSize: 24 }}>
                  <strong>
                    {overview.untranslatedJobs}
                  </strong>
                </div>
              </div>

              <div>
                Vertalingsdekking
                <div style={{ fontSize: 24 }}>
                  <strong>
                    {translationCoverage}%
                  </strong>
                </div>

                <progress
                  value={translationCoverage}
                  max={100}
                  style={{ width: '100%' }}
                />
              </div>
            </div>
          </section>

          <section style={panel}>
            <h2 style={heading}>
              Google API-quotum
            </h2>

            {quota ? (
              <>
                <div style={grid}>
                  <StatCard
                    label="Dagelijks maximum"
                    value={quota.dailyLimit}
                  />

                  <StatCard
                    label="Vandaag gereserveerd"
                    value={quota.used}
                    color="#2563eb"
                  />

                  <StatCard
                    label="Intern resterend"
                    value={quota.remaining}
                    color="#15803d"
                  />

                  <StatCard
                    label="Beschikbaar voor bulk"
                    value={quota.bulkRemaining}
                    color="#15803d"
                  />
                </div>

                <progress
                  value={Math.min(
                    quota.used,
                    quota.dailyLimit
                  )}
                  max={quota.dailyLimit}
                  style={{
                    width: '100%',
                    height: 18
                  }}
                />

                <p>
                  {quota.used} van {quota.dailyLimit}
                  {' '}interne reserveringen gebruikt.
                </p>

                <p>
                  Veiligheidsmarge voor automatische
                  meldingen: {quota.reservedForAutomatic}.
                </p>

                <small>
                  Begin huidige quotumdag:
                  {' '}{formatDate(quota.dayStart)}
                </small>
              </>
            ) : (
              <p>
                De interne quotumteller is niet
                beschikbaar. Bulkindexering is
                uitgeschakeld.
              </p>
            )}

            <div style={{
              background: '#fffbeb',
              border: '1px solid #fde68a',
              borderRadius: 6,
              padding: 14,
              color: '#92400e',
              marginTop: 16
            }}>
              Deze teller registreert uitsluitend
              aanvragen via onze nieuwe database.
              Controleer ook het werkelijke verbruik
              in Google Cloud.

              <div style={{ marginTop: 8 }}>
                <a
                  href="https://console.cloud.google.com/apis/api/indexing.googleapis.com/quotas"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Google Cloud-quotum bekijken ↗
                </a>
              </div>
            </div>
          </section>

          <section style={panel}>
            <h2 style={heading}>
              Google-bulkindexering
            </h2>

            <p>
              Meld actieve vacatures met een
              gegenereerd JobPosting-schema aan.
            </p>

            <div style={{ marginBottom: 20 }}>
              <label
                htmlFor="roundLimit"
                style={{
                  display: 'block',
                  fontWeight: 600,
                  marginBottom: 6
                }}
              >
                Maximum URL’s per ronde
              </label>

              <input
                id="roundLimit"
                type="number"
                min={maximumRound > 0 ? 1 : 0}
                max={maximumRound}
                step={1}
                value={roundLimit}
                disabled={
                  running || maximumRound === 0
                }
                onChange={event => {
                  const value = Number(
                    event.target.value
                  );

                  setRoundLimit(
                    Math.max(
                      0,
                      Math.min(
                        maximumRound,
                        Math.floor(value)
                      )
                    )
                  );
                }}
                style={{
                  width: 140,
                  padding: 10,
                  border: '1px solid #cbd5e1',
                  borderRadius: 6
                }}
              />

              <div style={{
                fontSize: 12,
                color: '#64748b',
                marginTop: 6
              }}>
                Intern maximum beschikbaar:
                {' '}{maximumRound} URL’s.
              </div>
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
                  !quota ||
                  roundLimit < 1 ||
                  maximumRound < 1
                }
                style={{
                  ...button,
                  opacity:
                    running ||
                    loading ||
                    !quota ||
                    roundLimit < 1 ||
                    maximumRound < 1
                      ? 0.5
                      : 1
                }}
              >
                {running
                  ? 'Bezig met aanmelden...'
                  : `Maximaal ${roundLimit} URL’s aanmelden`}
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
              color: '#64748b'
            }}>
              Acceptatie door de API is geen
              garantie op daadwerkelijke indexering.
              Een nieuwe ronde begint momenteel
              opnieuw bij de eerste URL.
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

                  <strong style={{ color: '#64748b' }}>
                    Niet uitgevoerd: {notAttempted}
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
              vallen volledig buiten de huidige
              Google Jobs-selectie.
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
                    <tr>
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
                Resultaten huidige ronde
              </h2>

              <div style={{ overflowX: 'auto' }}>
                <table style={{
                  width: '100%',
                  borderCollapse: 'collapse'
                }}>
                  <thead>
                    <tr>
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
                          {result.url.replace(
                            BASE_URL,
                            ''
                          )}
                        </td>

                        <td style={cell}>
                          <StatusLabel
                            status={
                              result.success
                                ? 'accepted'
                                : result.attempted
                                  ? 'failed'
                                  : 'skipped'
                            }
                          />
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

          <section style={panel}>
            <h2 style={heading}>
              Indexeringshistorie
            </h2>

            <p>
              Permanent opgeslagen aanvragen
              vanuit Supabase.
            </p>

            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 12,
              marginBottom: 20
            }}>
              <select
                aria-label="Zoekmachine"
                value={providerFilter}
                onChange={event =>
                  setProviderFilter(event.target.value)
                }
                style={{
                  padding: 10,
                  border: '1px solid #cbd5e1',
                  borderRadius: 6
                }}
              >
                <option value="all">
                  Alle zoekmachines
                </option>

                <option value="google">
                  Google
                </option>

                <option value="indexnow">
                  IndexNow
                </option>
              </select>

              <select
                aria-label="Aanvraagstatus"
                value={historyFilter}
                onChange={event =>
                  setHistoryFilter(event.target.value)
                }
                style={{
                  padding: 10,
                  border: '1px solid #cbd5e1',
                  borderRadius: 6
                }}
              >
                <option value="all">
                  Alle statussen
                </option>

                {Object.entries(STATUS_LABELS).map(
                  ([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  )
                )}
              </select>

              <button
                type="button"
                onClick={refreshHistory}
                disabled={running}
                style={{
                  ...button,
                  background: '#475569'
                }}
              >
                Historie vernieuwen
              </button>
            </div>

            <p style={{
              fontSize: 12,
              color: '#64748b'
            }}>
              {filteredHistory.length} resultaten
              binnen {history.length} opgehaalde
              aanvragen.
            </p>

            {filteredHistory.length === 0 ? (
              <p>
                Geen indexeringsaanvragen gevonden.
              </p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{
                  width: '100%',
                  borderCollapse: 'collapse'
                }}>
                  <thead>
                    <tr>
                      <th style={cell}>Datum</th>
                      <th style={cell}>Zoekmachine</th>
                      <th style={cell}>URL</th>
                      <th style={cell}>Type</th>
                      <th style={cell}>Bron</th>
                      <th style={cell}>Status</th>
                      <th style={cell}>HTTP</th>
                      <th style={cell}>Melding</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredHistory.map(row => (
                      <tr key={row.id}>
                        <td style={cell}>
                          {formatDate(
                            row.requested_at ||
                            row.created_at
                          )}
                        </td>

                        <td style={cell}>
                          {row.provider === 'google'
                            ? 'Google'
                            : 'IndexNow'}
                        </td>

                        <td style={{
                          ...cell,
                          overflowWrap: 'anywhere'
                        }}>
                          {row.url.replace(BASE_URL, '')}
                        </td>

                        <td style={cell}>
                          {row.notification_type ===
                            'URL_DELETED'
                              ? 'Verwijdering'
                              : 'Update'}
                        </td>

                        <td style={cell}>
                          {row.source}
                        </td>

                        <td style={cell}>
                          <StatusLabel
                            status={row.status}
                          />
                        </td>

                        <td style={cell}>
                          {row.http_status || '—'}
                        </td>

                        <td style={cell}>
                          {row.response_message || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
