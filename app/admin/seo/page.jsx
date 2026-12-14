'use client';

import { useEffect, useRef, useState } from 'react';

import {
  getSeoOverview,
  getSeoQuota,
  getSeoHistory,
  getSeoQueue,
  prepareGoogleQueue,
  runGoogleIndexingBatch
} from './actions';

const BASE_URL =
  'https://www.dehaanrecruitment.com';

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
    'repeat(auto-fit, minmax(160px, 1fr))',
  gap: 14,
  marginBottom: 20
};

const selectStyle = {
  padding: 10,
  border: '1px solid #cbd5e1',
  borderRadius: 6
};

const STATUS_LABELS = {
  pending: 'In wachtrij',
  processing: 'In verwerking',
  accepted: 'Geaccepteerd',
  failed: 'Mislukt',
  skipped: 'Overgeslagen',
  cancelled: 'Geannuleerd'
};

const EMPTY_QUEUE = {
  total: 0,
  pending: 0,
  processing: 0,
  accepted: 0,
  failed: 0,
  cancelled: 0,
  ready: 0,
  retryExhausted: 0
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
        fontSize: 28,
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
    skipped: '#64748b',
    cancelled: '#64748b'
  };

  return (
    <strong style={{
      color: colors[status] || '#475569'
    }}>
      {STATUS_LABELS[status] || status}
    </strong>
  );
}

function ActionButton({
  children,
  onClick,
  disabled = false,
  color = '#2563eb'
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{
        ...button,
        background: color,
        opacity: disabled ? 0.5 : 1,
        cursor: disabled
          ? 'not-allowed'
          : 'pointer'
      }}
    >
      {children}
    </button>
  );
}

export default function SeoPage() {
  const [overview, setOverview] =
    useState(null);

  const [quota, setQuota] =
    useState(null);

  const [queue, setQueue] =
    useState(null);

  const [history, setHistory] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [preparing, setPreparing] =
    useState(false);

  const [running, setRunning] =
    useState(false);

  const [roundLimit, setRoundLimit] =
    useState(180);

  const [results, setResults] =
    useState([]);

  const [processed, setProcessed] =
    useState(0);

  const [total, setTotal] =
    useState(0);

  const [message, setMessage] =
    useState('');

  const [error, setError] =
    useState('');

  const [showExcluded, setShowExcluded] =
    useState(false);

  const [historyFilter, setHistoryFilter] =
    useState('all');

  const [providerFilter, setProviderFilter] =
    useState('all');

  const stopRequested = useRef(false);
  const busyRef = useRef(false);

  const googleQueue =
    queue?.google || EMPTY_QUEUE;

  const indexNowQueue =
    queue?.indexnow || EMPTY_QUEUE;

  const busy =
    loading || preparing || running;

  const maximumRound = Math.max(
    0,
    Math.min(
      180,
      googleQueue.ready,
      quota?.bulkRemaining || 0
    )
  );

  function updateRoundLimit(
    currentQueue,
    currentQuota
  ) {
    setRoundLimit(
      Math.max(
        0,
        Math.min(
          180,
          currentQueue?.google?.ready || 0,
          currentQuota?.bulkRemaining || 0
        )
      )
    );
  }

  async function loadOverview() {
    setLoading(true);
    setError('');

    try {
      const data = await getSeoOverview();

      setOverview(data);
      setQuota(data.quota);
      setQueue(data.queue);
      setHistory(data.history || []);

      updateRoundLimit(
        data.queue,
        data.quota
      );

    } catch (err) {
      setError(
        err.message ||
        'SEO-overzicht ophalen mislukt.'
      );

    } finally {
      setLoading(false);
    }
  }

  async function refreshStatus() {
    const [
      newQuota,
      newQueue,
      newHistory
    ] = await Promise.all([
      getSeoQuota(),
      getSeoQueue(),
      getSeoHistory(500)
    ]);

    setQuota(newQuota);
    setQueue(newQueue);
    setHistory(newHistory);

    updateRoundLimit(
      newQueue,
      newQuota
    );

    return {
      quota: newQuota,
      queue: newQueue
    };
  }

  async function refreshHistory() {
    try {
      setHistory(
        await getSeoHistory(500)
      );

    } catch (err) {
      setError(
        err.message ||
        'Indexeringshistorie vernieuwen mislukt.'
      );
    }
  }

  useEffect(() => {
    loadOverview();
  }, []);

  async function prepareQueue() {
    if (busyRef.current) return;

    busyRef.current = true;

    setPreparing(true);
    setError('');
    setMessage(
      'Actieve vacatures worden gecontroleerd...'
    );

    try {
      const data =
        await prepareGoogleQueue();

      setQueue(data.queue);
      setQuota(data.quota);

      updateRoundLimit(
        data.queue,
        data.quota
      );

      setMessage(
        `${data.urls} geschikte URL’s gecontroleerd. ` +
        `${data.queue.google.ready} URL’s staan klaar ` +
        'voor verwerking. Er zijn geen aanvragen ' +
        'naar Google verstuurd.'
      );

    } catch (err) {
      setError(
        err.message ||
        'Wachtrij voorbereiden mislukt.'
      );

      setMessage(
        'Voorbereiding onderbroken.'
      );

      try {
        await refreshStatus();
      } catch {
        // Bestaande gegevens blijven zichtbaar.
      }

    } finally {
      setPreparing(false);
      busyRef.current = false;
    }
  }

  async function startIndexing() {
    if (
      busyRef.current ||
      !quota ||
      !queue
    ) return;

    busyRef.current = true;

    setError('');

    try {
      const [
        currentQuota,
        currentQueue
      ] = await Promise.all([
        getSeoQuota(),
        getSeoQueue()
      ]);

      setQuota(currentQuota);
      setQueue(currentQueue);

      const target = Math.min(
        Number(roundLimit),
        currentQuota.bulkRemaining,
        currentQueue.google.ready,
        180
      );

      if (
        !Number.isInteger(target) ||
        target < 1
      ) {
        setError(
          'Geen beschikbare URL’s of bulkquotum.'
        );

        return;
      }

      const confirmed = window.confirm(
        `Wil je maximaal ${target} openstaande ` +
        'URL’s uit de permanente wachtrij verwerken? ' +
        'Controleer eerst het werkelijke Google Cloud-quotum.'
      );

      if (!confirmed) return;

      stopRequested.current = false;

      const batchId = crypto.randomUUID();

      setRunning(true);
      setResults([]);
      setProcessed(0);
      setTotal(target);

      setMessage(
        'Permanente wachtrij wordt verwerkt...'
      );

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
            attempted,
            batchLimit,
            batchId
          );

        setResults(previous => [
          ...previous,
          ...(batch.results || [])
        ]);

        attempted += batch.processed;

        setProcessed(attempted);

        if (batch.quota) {
          setQuota(batch.quota);
        }

        if (batch.queue) {
          setQueue(batch.queue);
        }

        if (batch.stopped) {
          setError(
            batch.stopReason ||
            'Indexering voortijdig gestopt.'
          );

          setMessage(
            'Verwerking gestopt. ' +
            'De wachtrij blijft opgeslagen.'
          );

          break;
        }

        if (batch.waiting) {
          setMessage(
            'Geen direct beschikbare URL’s meer. ' +
            'Uitgestelde of mislukte aanvragen ' +
            'blijven in de wachtrij.'
          );

          break;
        }

        if (batch.completed) {
          setMessage(
            'Alle direct beschikbare URL’s verwerkt.'
          );

          break;
        }

        if (attempted >= target) {
          setMessage(
            'Het ingestelde maximum voor deze ' +
            'indexeringsronde is bereikt.'
          );

          break;
        }

        if (batch.processed === 0) {
          setMessage(
            'Geen verdere voortgang mogelijk. ' +
            'De wachtrij blijft behouden.'
          );

          break;
        }

        await new Promise(resolve =>
          setTimeout(resolve, 750)
        );
      }

      if (stopRequested.current) {
        setMessage(
          'Indexering handmatig gestopt. ' +
          'Openstaande URL’s blijven opgeslagen.'
        );
      }

    } catch (err) {
      setError(
        err.message ||
        'Indexering mislukt.'
      );

      setMessage(
        'Verwerking onderbroken. ' +
        'De permanente wachtrij blijft behouden.'
      );

    } finally {
      setRunning(false);

      try {
        await refreshStatus();

      } catch {
        setError(previous =>
          previous ||
          'Actuele wachtrijstatus ophalen mislukt.'
        );
      }

      busyRef.current = false;
    }
  }

  const successful = results.filter(
    result => result.success
  ).length;

  const failed = results.filter(
    result =>
      !result.success &&
      result.attempted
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

  const queueProgress =
    googleQueue.total
      ? Math.round(
          googleQueue.accepted /
          googleQueue.total * 100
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

        <ActionButton
          onClick={loadOverview}
          disabled={busy}
          color="#475569"
        >
          Gegevens vernieuwen
        </ActionButton>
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
            <div key={warning}>
              {warning}
            </div>
          ))}
        </div>
      )}

      {overview && (
        <>
          <div style={grid}>
            <StatCard
              label="Actieve vacatures"
              value={overview.activeJobs}
              detail="Openbare actieve vacatures"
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
              <StatCard
                label="Nederlandse URL’s"
                value={overview.publicDutch}
                detail={
                  `Google Jobs: ${overview.dutch}`
                }
              />

              <StatCard
                label="Engelse URL’s"
                value={overview.publicEnglish}
                detail={
                  `Google Jobs: ${overview.english}`
                }
              />

              <StatCard
                label="Niet vertaald"
                value={overview.untranslatedJobs}
                color="#b45309"
              />

              <StatCard
                label="Vertalingsdekking"
                value={`${translationCoverage}%`}
              />
            </div>

            <progress
              value={translationCoverage}
              max={100}
              style={{ width: '100%' }}
            />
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
                  Veiligheidsmarge:
                  {' '}{quota.reservedForAutomatic}
                  {' '}aanvragen.
                </p>

                <small>
                  Begin huidige quotumdag:
                  {' '}{formatDate(quota.dayStart)}
                </small>
              </>
            ) : (
              <p>
                Quotumteller niet beschikbaar.
                Verwerking is uitgeschakeld.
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
              aanvragen via onze database.
              Controleer ook het werkelijke
              Google Cloud-verbruik.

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
              Permanente Google-wachtrij
            </h2>

            {!queue ? (
              <p>
                Wachtrij niet beschikbaar.
              </p>
            ) : (
              <>
                <div style={grid}>
                  <StatCard
                    label="Totaal geregistreerd"
                    value={googleQueue.total}
                  />

                  <StatCard
                    label="Openstaand"
                    value={googleQueue.pending}
                    color="#b45309"
                  />

                  <StatCard
                    label="Direct beschikbaar"
                    value={googleQueue.ready}
                    color="#2563eb"
                  />

                  <StatCard
                    label="In verwerking"
                    value={googleQueue.processing}
                    color="#2563eb"
                  />

                  <StatCard
                    label="Geaccepteerd"
                    value={googleQueue.accepted}
                    color="#15803d"
                  />

                  <StatCard
                    label="Mislukt"
                    value={googleQueue.failed}
                    color="#dc2626"
                  />

                  <StatCard
                    label="Geannuleerd"
                    value={googleQueue.cancelled}
                  />

                  <StatCard
                    label="Pogingen uitgeput"
                    value={googleQueue.retryExhausted}
                    color="#dc2626"
                  />
                </div>

                <progress
                  value={queueProgress}
                  max={100}
                  style={{
                    width: '100%',
                    height: 18
                  }}
                />

                <p>
                  {googleQueue.accepted} van
                  {' '}{googleQueue.total}
                  {' '}wachtrijregistraties
                  geaccepteerd ({queueProgress}%).
                </p>
              </>
            )}

            <div style={{
              background: '#f8fafc',
              padding: 16,
              borderRadius: 8,
              marginTop: 16
            }}>
              <h3 style={{
                fontSize: 16,
                marginTop: 0
              }}>
                1. Wachtrij synchroniseren
              </h3>

              <p>
                Controleer alle actieve vacatures.
                Nieuwe en gewijzigde URL’s worden
                toegevoegd of bijgewerkt.
                Ongewijzigde registraties behouden
                hun bestaande status.
              </p>

              <ActionButton
                onClick={prepareQueue}
                disabled={busy || !queue}
                color="#475569"
              >
                {preparing
                  ? 'Wachtrij synchroniseren...'
                  : 'Wachtrij voorbereiden / synchroniseren'}
              </ActionButton>

              <p style={{
                fontSize: 12,
                color: '#64748b'
              }}>
                Deze actie verstuurt geen aanvragen
                naar Google en gebruikt geen
                Google Indexing-quotum.
              </p>
            </div>

            <div style={{
              background: '#f8fafc',
              padding: 16,
              borderRadius: 8,
              marginTop: 16
            }}>
              <h3 style={{
                fontSize: 16,
                marginTop: 0
              }}>
                2. Openstaande URL’s verwerken
              </h3>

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
                  busy ||
                  maximumRound === 0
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
                  ...selectStyle,
                  width: 140
                }}
              />

              <p style={{
                fontSize: 12,
                color: '#64748b'
              }}>
                Beschikbaar voor deze ronde:
                {' '}{maximumRound} URL’s.
              </p>

              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 10
              }}>
                <ActionButton
                  onClick={startIndexing}
                  disabled={
                    busy ||
                    !quota ||
                    !queue ||
                    roundLimit < 1 ||
                    maximumRound < 1
                  }
                >
                  {running
                    ? 'Wachtrij wordt verwerkt...'
                    : `Maximaal ${roundLimit} URL’s verwerken`}
                </ActionButton>

                {running && (
                  <ActionButton
                    color="#dc2626"
                    onClick={() => {
                      stopRequested.current = true;

                      setMessage(
                        'Stoppen na huidige batch...'
                      );
                    }}
                  >
                    Verwerking stoppen
                  </ActionButton>
                )}
              </div>

              <p style={{
                fontSize: 12,
                color: '#64748b'
              }}>
                Een volgende ronde gaat verder
                met beschikbare wachtrij-items.
                Acceptatie door Google is geen
                garantie op daadwerkelijke indexering.
              </p>
            </div>

            {message && (
              <div style={{
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: 6,
                padding: 14,
                marginTop: 16
              }}>
                {message}
              </div>
            )}

            {total > 0 && (
              <div style={{
                background: '#f8fafc',
                padding: 16,
                borderRadius: 8,
                marginTop: 16
              }}>
                <h3 style={{ marginTop: 0 }}>
                  Voortgang huidige ronde
                </h3>

                <progress
                  value={processed}
                  max={total}
                  style={{
                    width: '100%',
                    height: 18
                  }}
                />

                <p>
                  {processed} van {total}
                  {' '}aanvragen uitgevoerd
                  ({progress}%).
                </p>

                <div style={{
                  display: 'flex',
                  gap: 24,
                  flexWrap: 'wrap'
                }}>
                  <strong style={{
                    color: '#15803d'
                  }}>
                    Geaccepteerd: {successful}
                  </strong>

                  <strong style={{
                    color: '#dc2626'
                  }}>
                    Mislukt: {failed}
                  </strong>

                  <strong style={{
                    color: '#64748b'
                  }}>
                    Niet uitgevoerd: {notAttempted}
                  </strong>
                </div>
              </div>
            )}
          </section>

          <section style={panel}>
            <h2 style={heading}>
              IndexNow
            </h2>

            <div style={grid}>
              <StatCard
                label="Geregistreerd"
                value={indexNowQueue.total}
              />

              <StatCard
                label="Openstaand"
                value={indexNowQueue.pending}
                color="#b45309"
              />

              <StatCard
                label="Geaccepteerd"
                value={indexNowQueue.accepted}
                color="#15803d"
              />

              <StatCard
                label="Mislukt"
                value={indexNowQueue.failed}
                color="#dc2626"
              />
            </div>

            <p style={{
              color: '#64748b',
              fontSize: 13
            }}>
              De permanente IndexNow-wachtrij is
              voorbereid. Verwerking via deze
              wachtrij wordt nog aangesloten.
            </p>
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
              <ActionButton
                color="#475569"
                onClick={() =>
                  setShowExcluded(!showExcluded)
                }
              >
                {showExcluded
                  ? 'Overzicht verbergen'
                  : 'Uitgesloten vacatures bekijken'}
              </ActionButton>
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
              Permanente indexeringshistorie
            </h2>

            <p>
              Alle opgehaalde aanvragen vanuit
              de Supabase-indexeringshistorie.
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
                style={selectStyle}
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
                style={selectStyle}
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

              <ActionButton
                onClick={refreshHistory}
                disabled={busy}
                color="#475569"
              >
                Historie vernieuwen
              </ActionButton>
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
