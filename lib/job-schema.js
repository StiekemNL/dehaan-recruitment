
const BASE_URL = 'https://www.dehaanrecruitment.com';

const COUNTRIES = {
  Netherlands: 'NL',
  Nederland: 'NL',
  Belgium: 'BE',
  België: 'BE',
  Spain: 'ES',
  Spanje: 'ES',
  Greece: 'GR',
  Griekenland: 'GR',
  Portugal: 'PT',
  Bulgaria: 'BG',
  Bulgarije: 'BG',
  Germany: 'DE',
  Duitsland: 'DE',
  France: 'FR',
  Frankrijk: 'FR'
};

const EMPLOYMENT_TYPES = {
  full_time: 'FULL_TIME',
  part_time: 'PART_TIME',
  temporary: 'TEMPORARY',
  contract: 'CONTRACTOR',
  fulltime: 'FULL_TIME',
  parttime: 'PART_TIME',
  'full-time': 'FULL_TIME',
  'part-time': 'PART_TIME'
};

const SALARY_PERIODS = {
  hourly: 'HOUR',
  monthly: 'MONTH',
  yearly: 'YEAR'
};

function validAmount(value) {
  return value !== null &&
    value !== undefined &&
    value !== '' &&
    Number.isFinite(Number(value)) &&
    Number(value) > 0;
}

function buildSalary(j) {
  if (!j.show_salary) return null;

  if (['negotiable', 'indicative'].includes(j.salary_type)) {
    return null;
  }

  const unitText = SALARY_PERIODS[j.salary_period];

  if (!unitText) return null;

  const value = {
    '@type': 'QuantitativeValue',
    unitText
  };

  if (j.salary_type === 'fixed') {
    if (!validAmount(j.salary_amount)) return null;

    value.value = Number(j.salary_amount);

  } else if (!j.salary_type || j.salary_type === 'range') {
    const min = validAmount(j.salary_min)
      ? Number(j.salary_min)
      : null;

    const max = validAmount(j.salary_max)
      ? Number(j.salary_max)
      : null;

    if (min !== null && max !== null) {
      if (max < min) return null;

      if (min === max) {
        value.value = min;
      } else {
        value.minValue = min;
        value.maxValue = max;
      }
    } else {
      return null;
    }
  } else {
    return null;
  }

  return {
    '@type': 'MonetaryAmount',
    currency: j.salary_currency || 'EUR',
    value
  };
}

export function buildJobSchema(j, en = false) {
  if (!j || !j.published_at || !j.title || !j.slug) {
    return null;
  }

  const description = [
    j.description,
    j.responsibilities,
    j.requirements,
    j.benefits
  ].filter(Boolean).join('\n\n');

  const country = COUNTRIES[j.country] || (/^(NL|BE|ES|GR|PT|BG|DE|FR)$/.test(j.country)?j.country:null);

  if (!description || !country) return null;

  // Remote vacatures vereisen bevestigde
  // geografische sollicitatievoorwaarden.
  if (j.workplace_type === 'remote') return null;

  if (!j.city) return null;

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',

    title: j.title,
    description,
    datePosted: j.published_at,

    identifier: {
      '@type': 'PropertyValue',
      name: 'DeHaan Recruitment',
      value: String(j.id)
    },

    hiringOrganization: {
      '@type': 'Organization',
      name: 'confidential'
    },

    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: j.city,
        addressCountry: country
      }
    },

    url:
      BASE_URL +
      (en ? '/en' : '') +
      '/jobs/' +
      encodeURIComponent(j.slug)
  };

  if (j.closing_date) {
    schema.validThrough = j.closing_date;
  }

  const employmentType =
    EMPLOYMENT_TYPES[String(j.employment_type || '').trim().toLowerCase()];

  if (employmentType) {
    schema.employmentType = employmentType;
  }

  const baseSalary = buildSalary(j);

  if (baseSalary) {
    schema.baseSalary = baseSalary;
  }

  return schema;
}
