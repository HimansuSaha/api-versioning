'use strict';

const scenarioSelect = document.getElementById('scenarioSelect');
const productIdInput = document.getElementById('productIdInput');
const refreshButton = document.getElementById('refreshButton');
const scenarioDescription = document.getElementById('scenarioDescription');
const insightsRow = document.getElementById('insightsRow');

const versions = ['v1', 'v2', 'v3'];
const interestingHeaders = [
  'deprecation',
  'sunset',
  'link',
  'x-deprecated-fields',
  'x-api-version',
  'content-type',
];

const scenarios = {
  'products-list': {
    description: 'This is the cleanest contract-evolution example: v1 exposes a flat legacy shape, v2 keeps a deprecated compatibility field, and v3 removes it while adding richer metadata.',
    insights: [
      { title: 'v1 problem', body: 'No pagination and a flatter catalog shape make clients simple, but expensive to evolve.' },
      { title: 'v2 strategy', body: 'Keep the old `price` field while introducing `pricing` so consumers get a migration window.' },
      { title: 'v3 outcome', body: 'Drop transitional fields once clients have a stable replacement and upgrade path.' },
    ],
    buildPath(version, productId) {
      if (version === 'v1') return '/api/v1/products';
      if (version === 'v2') return '/api/v2/products?page=1&limit=3';
      return '/api/v3/products?limit=3&fields=id,name,pricing.base,inventory,ratings';
    },
  },
  'product-detail': {
    description: 'Single-resource comparisons make field-level breaking changes obvious. This is useful when showing how one internal product model can still serve three public contracts.',
    insights: [
      { title: 'v1', body: 'Legacy clients expect top-level `price`, `stock`, and a plain `images` array.' },
      { title: 'v2', body: 'The richer model appears, but the old field remains as a compatibility bridge.' },
      { title: 'v3', body: 'The resource becomes more explicit and self-describing with `_links` and richer nested objects.' },
    ],
    buildPath(version, productId) {
      if (version === 'v3') return `/api/v3/products/${productId}?fields=id,name,pricing,inventory,variants,_links`;
      return `/api/${version}/products/${productId}`;
    },
  },
  'reviews-list': {
    description: 'Review responses show how adjacent resource families evolve too, not just the main product object. This is useful for explaining why versioning needs consistency across the whole API surface.',
    insights: [
      { title: 'Nested impact', body: 'Once one resource evolves, nearby endpoints usually need to follow the same versioning discipline.' },
      { title: 'Response envelopes', body: 'v1, v2, and v3 each wrap data differently even when the underlying review content is similar.' },
      { title: 'Operator value', body: 'Comparing envelopes side by side helps reviewers spot parsing assumptions in client code.' },
    ],
    buildPath(version, productId) {
      if (version === 'v1') return `/api/v1/reviews?productId=${encodeURIComponent(productId)}`;
      if (version === 'v2') return `/api/v2/products/${productId}/reviews`;
      return `/api/v3/products/${productId}/reviews`;
    },
  },
  'migration-guide': {
    description: 'A deprecation policy is incomplete without a migration surface. This view shows the metadata clients should receive when a version is in transition.',
    insights: [
      { title: 'Governance', body: 'Versioning is not just routing. It also needs communication surfaces for humans and automation.' },
      { title: 'Deprecation headers', body: 'Sunset and Deprecation headers point consumers toward a concrete migration plan.' },
      { title: 'Professional signal', body: 'This is the kind of artifact architects expect in a production-grade API lifecycle.' },
    ],
    buildPath(version) {
      if (version === 'v1') return '/docs/migration/v1-to-v2';
      if (version === 'v2') return '/docs/versioning';
      return '/health';
    },
  },
  health: {
    description: 'Health and version-state metadata help platform teams track which versions are active, deprecated, or scheduled for sunset.',
    insights: [
      { title: 'Ops view', body: 'Versioning strategy should be visible to platform operators, not hidden only in route code.' },
      { title: 'Lifecycle view', body: 'A healthy service can still carry deprecated contracts that require active migration management.' },
      { title: 'Rollout view', body: 'Publishing active versions makes release governance measurable.' },
    ],
    buildPath() {
      return '/health';
    },
  },
};

function renderInsights(scenario) {
  insightsRow.innerHTML = scenario.insights
    .map((item) => `<article class="callout"><strong>${item.title}</strong><span>${item.body}</span></article>`)
    .join('');
}

function prettyJson(value) {
  return JSON.stringify(value, null, 2);
}

function getComparablePayload(payload) {
  if (Array.isArray(payload?.data)) return payload.data[0] || {};
  if (payload?.data && typeof payload.data === 'object') return payload.data;
  return payload || {};
}

function flattenKeys(value, prefix = '') {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
  return Object.entries(value).flatMap(([key, nestedValue]) => {
    const nextKey = prefix ? `${prefix}.${key}` : key;
    if (nestedValue && typeof nestedValue === 'object' && !Array.isArray(nestedValue)) {
      return [nextKey, ...flattenKeys(nestedValue, nextKey)];
    }
    return [nextKey];
  });
}

function renderHeaders(version, response) {
  const list = document.getElementById(`headers-${version}`);
  const items = interestingHeaders
    .map((header) => [header, response.headers.get(header)])
    .filter(([, value]) => Boolean(value))
    .map(([header, value]) => `<li>${header}: ${value}</li>`);
  list.innerHTML = items.length ? items.join('') : '<li>No notable headers</li>';
}

function renderSummary(version, response, payload) {
  const title = document.getElementById(`${version}SummaryTitle`);
  const body = document.getElementById(`${version}SummaryBody`);
  const comparable = getComparablePayload(payload);
  const keys = flattenKeys(comparable).slice(0, 5);

  if (!response.ok) {
    title.textContent = `${response.status} ${response.statusText}`;
    body.textContent = 'This request does not expose the expected resource for this version or needs a different scenario.';
    return;
  }

  if (version === 'v1') {
    title.textContent = 'Legacy clients see the simplest contract.';
    body.textContent = keys.length ? `Most visible keys: ${keys.join(', ')}` : 'Legacy envelope loaded.';
    return;
  }

  if (version === 'v2') {
    title.textContent = 'Stable bridge contract with migration padding.';
    body.textContent = response.headers.get('x-deprecated-fields')
      ? `Deprecated field still exposed: ${response.headers.get('x-deprecated-fields')}`
      : (keys.length ? `Most visible keys: ${keys.join(', ')}` : 'Stable envelope loaded.');
    return;
  }

  title.textContent = 'Latest contract favors explicit structure.';
  body.textContent = keys.length ? `Most visible keys: ${keys.join(', ')}` : 'Latest envelope loaded.';
}

function renderChips(version, payload) {
  const chipRow = document.getElementById(`chips-${version}`);
  const comparable = getComparablePayload(payload);
  const chips = flattenKeys(comparable).slice(0, 8);
  chipRow.innerHTML = chips.length ? chips.map((chip) => `<span>${chip}</span>`).join('') : '<span>No fields</span>';
}

function setStatus(version, label, tone = 'idle') {
  const pill = document.getElementById(`status-${version}`);
  pill.textContent = label;
  pill.style.background = tone === 'ok'
    ? 'rgba(27, 140, 116, 0.18)'
    : tone === 'error'
      ? 'rgba(185, 72, 47, 0.18)'
      : 'rgba(29, 26, 23, 0.08)';
}

async function fetchVersion(version, scenarioName, productId) {
  const scenario = scenarios[scenarioName];
  const path = scenario.buildPath(version, productId);
  document.getElementById(`request-${version}`).textContent = path;
  setStatus(version, 'Loading…');

  const response = await fetch(path, {
    headers: { Accept: 'application/json' },
  });

  let payload;
  const text = await response.text();
  try {
    payload = JSON.parse(text);
  } catch (_error) {
    payload = { raw: text };
  }

  renderHeaders(version, response);
  renderSummary(version, response, payload);
  renderChips(version, payload);
  document.getElementById(`payload-${version}`).textContent = prettyJson(payload);
  setStatus(version, `${response.status} ${response.statusText}`, response.ok ? 'ok' : 'error');
}

async function runComparison() {
  const scenarioName = scenarioSelect.value;
  const scenario = scenarios[scenarioName];
  const productId = productIdInput.value.trim() || 'prod_macbook_001';

  scenarioDescription.textContent = scenario.description;
  renderInsights(scenario);

  await Promise.all(versions.map((version) => fetchVersion(version, scenarioName, productId)));
}

scenarioSelect.addEventListener('change', runComparison);
productIdInput.addEventListener('change', runComparison);
refreshButton.addEventListener('click', runComparison);

runComparison().catch((error) => {
  versions.forEach((version) => {
    document.getElementById(`payload-${version}`).textContent = prettyJson({ error: error.message });
    setStatus(version, 'Load failed', 'error');
  });
});