/* =========================================================
   DataTech Salary Dashboard — main.js
   Vanilla JavaScript (ES6+) + Chart.js v4
   ========================================================= */

'use strict';

(() => {
  /* ------------------------- Konstanta ------------------------- */
  const DATA_URL = './data/ds_salaries.json';
  const TOP_JOB_LIMIT = 8;

  // Jobicy: API publik tanpa API key, CORS terbuka, khusus lowongan remote.
  // Data live dipakai sebagai pelengkap dataset dasar, bukan pengganti.
  const LIVE_API_URL = 'https://jobicy.com/api/jobs?count=50&geo=usa&industry=data-science';
  const LIVE_CACHE_KEY = 'datatech.live-jobs.v1';
  const LIVE_CACHE_MAX = 120;
  const LIVE_FETCH_TIMEOUT = 9000;
  const LIVE_SOURCE = 'jobicy';

  const COLORS = {
    blue: '#2563EB',
    blueDark: '#1D4ED8',
    blueFill: 'rgba(37, 99, 235, 0.12)',
    teal: '#0D9488',
    amber: '#F59E0B',
    text: '#0F172A',
    muted: '#64748B',
    grid: '#E2E8F0',
    font: "'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif",
  };

  const EXPERIENCE_LABELS = {
    EN: 'Entry-level',
    MI: 'Mid-level',
    SE: 'Senior-level',
    EX: 'Executive',
  };

  const WORK_MODES = [
    { ratio: 100, label: 'Remote', color: COLORS.blue },
    { ratio: 50, label: 'Hybrid', color: COLORS.teal },
    { ratio: 0, label: 'On-site', color: COLORS.amber },
  ];

  const currencyFormatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });

  const numberFormatter = new Intl.NumberFormat('id-ID');

  const dateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  /* --------------------------- State --------------------------- */
  const state = {
    year: 'all',
    level: 'all',
    dataset: [],
    baseDataset: [],
    liveDataset: [],
    liveUpdatedAt: null,
  };

  const charts = {
    line: null,
    pie: null,
    bar: null,
  };

  let chartsReady = false;
  let toastTimer = null;
  let barIsHorizontal = window.matchMedia('(max-width: 640px)').matches;
  let resizeTimer = null;
  let liveFetching = false;

  /* ------------------------- DOM Cache ------------------------- */
  const $ = (id) => document.getElementById(id);

  const el = {
    yearFilter: $('yearFilter'),
    levelFilter: $('levelFilter'),
    resetFilter: $('resetFilter'),
    resultCount: $('resultCount'),
    datasetSizeBadge: $('datasetSizeBadge'),
    periodText: $('periodText'),
    liveDot: $('liveDot'),
    liveStatus: $('liveStatus'),
    liveMeta: $('liveMeta'),
    refreshLive: $('refreshLive'),

    kpiTotal: $('kpiTotal'),
    kpiTotalHint: $('kpiTotalHint'),
    kpiAvg: $('kpiAvg'),
    kpiAvgHint: $('kpiAvgHint'),
    kpiTopRole: $('kpiTopRole'),
    kpiTopRoleSalary: $('kpiTopRoleSalary'),
    kpiRemote: $('kpiRemote'),
    kpiRemoteHint: $('kpiRemoteHint'),

    lineCanvas: $('salaryTrendChart'),
    pieCanvas: $('workModeChart'),
    barCanvas: $('jobSalaryChart'),

    lineEmpty: $('lineEmpty'),
    pieEmpty: $('pieEmpty'),
    barEmpty: $('barEmpty'),

    lineInsight: $('lineInsight'),
    pieInsight: $('pieInsight'),
    barInsight: $('barInsight'),

    toast: $('toast'),
    toastText: $('toastText'),
    toastClose: $('toastClose'),
  };

  /* -------------------------- Helpers -------------------------- */
  const formatCurrency = (value) => currencyFormatter.format(Math.round(value));

  const formatCompactCurrency = (value) => {
    if (value >= 1000) {
      const thousands = value / 1000;
      return `$${Number.isInteger(thousands) ? thousands : thousands.toFixed(1)}K`;
    }
    return `$${Math.round(value)}`;
  };

  const formatPercent = (part, total) => {
    if (!total) return '0';
    const value = (part / total) * 100;
    return Number.isInteger(value) ? String(value) : value.toFixed(1).replace('.', ',');
  };

  const average = (numbers) =>
    numbers.length ? numbers.reduce((sum, value) => sum + value, 0) / numbers.length : 0;

  const getLabelForExperience = (code) => EXPERIENCE_LABELS[code] || code;

  const countIn = (data, predicate) => data.reduce((total, item) => total + (predicate(item) ? 1 : 0), 0);

  function setInsight(element, message) {
    const text = element.querySelector('.insight__text');
    if (text) text.textContent = message;
  }

  function setKpi(element, value) {
    element.textContent = value;
    element.classList.remove('is-updated');
    // Force reflow agar animasi kecil dapat diputar ulang.
    void element.offsetWidth;
    element.classList.add('is-updated');
  }

  function showToast(message, options = {}) {
    const { error = false, duration = error ? 8000 : 4800 } = options;

    clearTimeout(toastTimer);
    el.toastText.textContent = message;
    el.toast.classList.toggle('toast--error', error);
    el.toast.hidden = false;

    toastTimer = window.setTimeout(() => {
      el.toast.hidden = true;
    }, duration);
  }

  function hideToast() {
    clearTimeout(toastTimer);
    el.toast.hidden = true;
  }

  /* ------------------------- Data utils ------------------------ */
  function normalizeBaseRecord(record) {
    const salary = Number(record.salary_in_usd);
    const year = Number(record.work_year);
    const remote = Number(record.remote_ratio);

    if (!Number.isFinite(salary) || !Number.isFinite(year) || !Number.isFinite(remote)) {
      return null;
    }

    return {
      work_year: year,
      experience_level: String(record.experience_level || '').trim().toUpperCase(),
      job_title: String(record.job_title || '').trim(),
      salary_in_usd: salary,
      remote_ratio: remote,
      company_size: String(record.company_size || '').trim().toUpperCase(),
      source: 'kaggle',
    };
  }

  /**
   * Menyeragamkan judul lowongan live ke 8 kategori posisi yang sudah ada.
   * Lowongan yang tidak bisa dikategorikan diabaikan agar chart tetap bersih.
   */
  function mapLiveJobTitle(title) {
    const text = title.toLowerCase();

    if (/mlops|ml platform|machine learning platform/.test(text)) return 'MLOps Engineer';
    if (/business intelligence|\bbi\b|bi analyst|bi developer/.test(text)) return 'BI Analyst';
    if (/data engineer|analytics engineer|data integration engineer|data platform engineer/.test(text)) return 'Data Engineer';
    if (/data scientist/.test(text)) return 'Data Scientist';
    if (/research scientist|researcher|research engineer|research staff|applied scientist/.test(text)) return 'Research Scientist';
    if (/machine learning engineer|ml engineer|applied ml/.test(text)) return 'Machine Learning Engineer';
    if (/ai engineer|artificial intelligence|applied ai|\bai\b/.test(text)) return 'AI Engineer';
    if (/analyst|analytics|insights/.test(text)) return 'Data Analyst';

    return null;
  }

  function inferLiveExperienceLevel(job) {
    const text = String(job.jobTitle || '').toLowerCase();

    // Judul lowongan lebih dipercaya daripada label level dari API.
    if (/director|head of|vice president|\bvp\b|chief|executive/.test(text)) return 'EX';
    if (/principal|staff|lead|senior|sr\.?\b/.test(text)) return 'SE';
    if (/junior|entry|intern|associate/.test(text)) return 'EN';
    if (/\banalyst\b/.test(text)) return 'MI';
    if (/manager|supervisor/.test(text)) return 'MI';

    const level = String(job.jobLevel || '').toLowerCase();
    if (/director|executive|head/.test(level)) return 'EX';
    if (/senior/.test(level)) return 'SE';
    if (/entry|junior|intern/.test(level)) return 'EN';

    return 'MI';
  }

  function normalizeLiveJob(job) {
    if (!job || !job.id) return null;

    const title = String(job.jobTitle || '').trim();
    const mappedTitle = mapLiveJobTitle(title);
    if (!mappedTitle) return null;

    const salaryMin = Number(job.salaryMin);
    const salaryMax = Number(job.salaryMax);
    const hasMin = Number.isFinite(salaryMin) && salaryMin > 0;
    const hasMax = Number.isFinite(salaryMax) && salaryMax > 0;
    if (!hasMin && !hasMax) return null;

    const currency = String(job.salaryCurrency || 'USD').trim().toUpperCase();
    const period = String(job.salaryPeriod || 'yearly').trim().toLowerCase();
    if (currency !== 'USD' || period !== 'yearly') return null;

    const salary = hasMin && hasMax ? (salaryMin + salaryMax) / 2 : (hasMin ? salaryMin : salaryMax);
    if (!Number.isFinite(salary) || salary < 30000 || salary > 600000) return null;

    const publishedYear = new Date(job.pubDate).getFullYear();
    const year = Number.isFinite(publishedYear) ? publishedYear : new Date().getFullYear();

    return {
      work_year: year,
      experience_level: inferLiveExperienceLevel(job),
      job_title: mappedTitle,
      salary_in_usd: Math.round(salary),
      remote_ratio: 100, // Jobicy hanya menayangkan lowongan remote.
      company_size: 'M', // Ukuran perusahaan tidak tersedia pada feed API.
      source: LIVE_SOURCE,
      source_id: `jobicy-${job.id}`,
      company_name: String(job.companyName || '').trim(),
      original_title: title,
      job_url: String(job.url || '').trim(),
      fetched_at: new Date().toISOString(),
    };
  }

  function normalizeStoredLiveRecord(record) {
    if (!record || record.source !== LIVE_SOURCE || !record.source_id) return null;

    const salary = Number(record.salary_in_usd);
    const year = Number(record.work_year);
    const remote = Number(record.remote_ratio);

    if (!Number.isFinite(salary) || !Number.isFinite(year) || !Number.isFinite(remote)) {
      return null;
    }

    return {
      work_year: year,
      experience_level: String(record.experience_level || 'MI').toUpperCase(),
      job_title: String(record.job_title || '').trim(),
      salary_in_usd: salary,
      remote_ratio: remote,
      company_size: String(record.company_size || 'M').toUpperCase(),
      source: LIVE_SOURCE,
      source_id: String(record.source_id),
      company_name: String(record.company_name || '').trim(),
      original_title: String(record.original_title || '').trim(),
      job_url: String(record.job_url || '').trim(),
      fetched_at: String(record.fetched_at || new Date().toISOString()),
    };
  }

  function getFilteredData() {
    return state.dataset.filter((record) => {
      const matchesYear = state.year === 'all' || String(record.work_year) === state.year;
      const matchesLevel = state.level === 'all' || record.experience_level === state.level;
      return matchesYear && matchesLevel;
    });
  }

  /* -------------------------- Live data ------------------------- */
  function readLiveCache() {
    try {
      const raw = window.localStorage.getItem(LIVE_CACHE_KEY);
      if (!raw) return [];

      const parsed = JSON.parse(raw);
      const records = Array.isArray(parsed) ? parsed : parsed && parsed.records;
      if (!Array.isArray(records)) return [];

      return records.map(normalizeStoredLiveRecord).filter(Boolean);
    } catch (error) {
      console.warn('[Live] Cache tidak dapat dibaca:', error);
      return [];
    }
  }

  function writeLiveCache(records) {
    try {
      const trimmed = records.slice(-LIVE_CACHE_MAX);
      window.localStorage.setItem(LIVE_CACHE_KEY, JSON.stringify(trimmed));
      return true;
    } catch (error) {
      console.warn('[Live] Cache tidak dapat disimpan:', error);
      return false;
    }
  }

  function mergeLiveRecords(existing, incoming) {
    const merged = new Map();

    existing.forEach((record) => {
      if (record && record.source_id) merged.set(record.source_id, record);
    });

    incoming.forEach((record) => {
      if (record && record.source_id) merged.set(record.source_id, record);
    });

    return [...merged.values()].sort(
      (a, b) => a.work_year - b.work_year || a.source_id.localeCompare(b.source_id),
    );
  }

  function getLatestLiveTimestamp(records) {
    const timestamps = records
      .map((record) => new Date(record.fetched_at).getTime())
      .filter((value) => Number.isFinite(value));

    return timestamps.length ? new Date(Math.max(...timestamps)) : null;
  }

  function getYearRange() {
    const years = state.dataset.map((record) => record.work_year).filter((year) => Number.isFinite(year));
    if (!years.length) return null;

    return { min: Math.min(...years), max: Math.max(...years) };
  }

  function syncYearOptions() {
    if (!el.yearFilter) return;

    const years = [...new Set(state.dataset.map((record) => record.work_year))]
      .filter((year) => Number.isFinite(year))
      .sort((a, b) => a - b);

    years.forEach((year) => {
      const value = String(year);
      if ([...el.yearFilter.options].some((option) => option.value === value)) return;

      const option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      el.yearFilter.appendChild(option);
    });

    const allOption = el.yearFilter.querySelector('option[value="all"]');
    const yearOptions = [...el.yearFilter.options]
      .filter((option) => option.value !== 'all')
      .sort((a, b) => Number(a.value) - Number(b.value));

    yearOptions.forEach((option) => el.yearFilter.appendChild(option));
    if (allOption) el.yearFilter.insertBefore(allOption, el.yearFilter.firstChild);
  }

  function updateDatasetBadge() {
    if (!el.datasetSizeBadge) return;

    const total = state.dataset.length;
    const live = state.liveDataset.length;

    el.datasetSizeBadge.textContent = `${numberFormatter.format(total)} data pekerjaan`;
    el.datasetSizeBadge.title = live
      ? `${numberFormatter.format(state.baseDataset.length)} data dasar + ${numberFormatter.format(live)} lowongan live Jobicy`
      : `${numberFormatter.format(total)} data pekerjaan`;
  }

  function updatePeriodLabel() {
    if (!el.periodText) return;

    const range = getYearRange();
    if (!range) {
      el.periodText.textContent = 'Periode tidak tersedia';
      return;
    }

    el.periodText.textContent = range.min === range.max
      ? `Periode ${range.min}`
      : `Periode ${range.min}–${range.max}`;
  }

  function applyLiveDataset() {
    state.dataset = [...state.baseDataset, ...state.liveDataset];

    syncYearOptions();
    updateDatasetBadge();
    updatePeriodLabel();
  }

  function setLiveStatus(kind, text, meta) {
    if (el.liveDot) {
      el.liveDot.className = kind === 'idle' ? 'live-dot' : `live-dot live-dot--${kind}`;
    }
    if (el.liveStatus) el.liveStatus.textContent = text;
    if (meta !== undefined && el.liveMeta) el.liveMeta.textContent = meta;
  }

  function setRefreshLoading(isLoading) {
    if (!el.refreshLive) return;

    el.refreshLive.disabled = isLoading;
    el.refreshLive.classList.toggle('is-loading', isLoading);
    el.refreshLive.setAttribute('aria-busy', String(isLoading));
  }

  function updateLiveSummary() {
    const liveCount = state.liveDataset.length;
    const baseCount = state.baseDataset.length;
    const total = state.dataset.length;

    if (!liveCount) {
      setLiveStatus(
        'idle',
        'Data live belum tersinkron',
        `${numberFormatter.format(baseCount)} data dasar tetap tampil · klik Perbarui Live`,
      );
      return;
    }

    const stamp = state.liveUpdatedAt
      ? dateTimeFormatter.format(state.liveUpdatedAt)
      : 'baru saja';

    setLiveStatus(
      'live',
      `Live Jobicy · ${numberFormatter.format(liveCount)} lowongan remote`,
      `${numberFormatter.format(baseCount)} data dasar + ${numberFormatter.format(liveCount)} live = ${numberFormatter.format(total)} data · ${stamp}`,
    );
  }

  async function fetchLiveJobs() {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), LIVE_FETCH_TIMEOUT);

    try {
      const response = await fetch(LIVE_API_URL, {
        cache: 'no-store',
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        throw new Error(`Jobicy membalas HTTP ${response.status}.`);
      }

      const payload = await response.json();
      const jobs = payload && Array.isArray(payload.jobs) ? payload.jobs : [];

      return jobs.map(normalizeLiveJob).filter(Boolean);
    } finally {
      window.clearTimeout(timer);
    }
  }

  async function refreshLiveData(options = {}) {
    const { silent = false } = options;
    if (liveFetching) return;

    liveFetching = true;
    setRefreshLoading(true);

    if (!silent || !state.liveDataset.length) {
      setLiveStatus(
        'loading',
        'Menarik lowongan terbaru dari Jobicy…',
        'Data dasar tetap tampil selama proses berlangsung.',
      );
    } else {
      setLiveStatus(
        'live',
        `Live Jobicy · ${numberFormatter.format(state.liveDataset.length)} lowongan tersimpan`,
        'Memeriksa lowongan baru…',
      );
    }

    try {
      const jobs = await fetchLiveJobs();
      const knownIds = new Set(state.liveDataset.map((record) => record.source_id));
      const newCount = jobs.reduce(
        (total, job) => total + (knownIds.has(job.source_id) ? 0 : 1),
        0,
      );

      state.liveDataset = mergeLiveRecords(state.liveDataset, jobs);
      state.liveUpdatedAt = new Date();
      writeLiveCache(state.liveDataset);
      applyLiveDataset();
      updateLiveSummary();
      render();

      if (!silent) {
        if (!jobs.length) {
          showToast('Belum ada lowongan ber-gaji USD yang bisa ditambahkan saat ini.');
        } else if (newCount) {
          showToast(`${newCount} lowongan baru ditambahkan. Total ${state.dataset.length} data.`);
        } else {
          showToast(`Tidak ada lowongan baru. ${jobs.length} lowongan live sudah tersinkron.`);
        }
      }
    } catch (error) {
      console.warn('[Live] Gagal mengambil data Jobicy:', error);

      if (state.liveDataset.length) {
        updateLiveSummary();
        setLiveStatus(
          'live',
          `Live Jobicy · ${numberFormatter.format(state.liveDataset.length)} lowongan tersimpan`,
          'Gagal memperbarui · memakai cache terakhir',
        );
      } else {
        setLiveStatus(
          'error',
          'Data live tidak tersedia',
          'Dataset dasar tetap tampil · coba Perbarui Live',
        );
      }

      if (!silent) {
        showToast('Gagal memperbarui data live. Dataset dasar tetap tampil.', { error: true });
      }
    } finally {
      liveFetching = false;
      setRefreshLoading(false);
    }
  }

  function aggregateBy(data, keySelector) {
    const map = new Map();

    data.forEach((record) => {
      const key = keySelector(record);
      if (!map.has(key)) {
        map.set(key, { key, total: 0, count: 0 });
      }
      const group = map.get(key);
      group.total += record.salary_in_usd;
      group.count += 1;
    });

    return [...map.values()].map((group) => ({
      ...group,
      average: group.total / group.count,
    }));
  }

  /* ------------------------ Chart setup ------------------------ */
  function configureChartDefaults() {
    if (!chartsReady) return;

    Chart.defaults.font.family = COLORS.font;
    Chart.defaults.font.size = 11;
    Chart.defaults.color = COLORS.muted;
    Chart.defaults.borderColor = COLORS.grid;

    Chart.defaults.plugins.legend.labels.usePointStyle = true;
    Chart.defaults.plugins.legend.labels.pointStyle = 'circle';
    Chart.defaults.plugins.legend.labels.boxWidth = 8;
    Chart.defaults.plugins.legend.labels.boxHeight = 8;
    Chart.defaults.plugins.legend.labels.padding = 16;
    Chart.defaults.plugins.legend.labels.font = {
      family: COLORS.font,
      size: 11,
      weight: '600',
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      Chart.defaults.animation = false;
    }
  }

  function baseTooltipOptions() {
    return {
      backgroundColor: '#0F172A',
      titleColor: '#F8FAFC',
      bodyColor: '#E2E8F0',
      borderColor: 'rgba(148, 163, 184, 0.22)',
      borderWidth: 1,
      padding: 12,
      cornerRadius: 8,
      caretSize: 6,
      caretPadding: 8,
      displayColors: true,
      boxPadding: 4,
      titleFont: { family: COLORS.font, size: 12, weight: '700' },
      bodyFont: { family: COLORS.font, size: 12, weight: '500' },
      titleMarginBottom: 6,
    };
  }

  function axisTitleOptions(text) {
    return {
      display: true,
      text,
      color: COLORS.muted,
      font: { family: COLORS.font, size: 11, weight: '600' },
      padding: { top: 8, bottom: 4 },
    };
  }

  function destroyChart(key) {
    if (charts[key]) {
      charts[key].destroy();
      charts[key] = null;
    }
  }

  function destroyAllCharts() {
    destroyChart('line');
    destroyChart('pie');
    destroyChart('bar');
  }

  function removeSkeletons() {
    document.querySelectorAll('.chart-skeleton').forEach((skeleton) => skeleton.remove());
  }

  function resetEmptyCopy() {
    const defaults = {
      lineEmpty: ['Belum ada data', 'Kombinasi filter ini tidak menghasilkan data. Coba ubah atau reset filter.'],
      pieEmpty: ['Belum ada data', 'Tidak ada data sistem kerja untuk filter yang dipilih.'],
      barEmpty: ['Belum ada data', 'Tidak ada posisi pekerjaan yang cocok dengan filter aktif.'],
    };

    Object.entries(defaults).forEach(([key, [title, text]]) => {
      const empty = el[key];
      if (!empty) return;
      empty.querySelector('.chart-empty__title').textContent = title;
      empty.querySelector('.chart-empty__text').textContent = text;
    });
  }

  function setChartVisibility(key, visible, emptyMessage) {
    const canvas = el[`${key}Canvas`];
    const empty = el[`${key}Empty`];

    canvas.hidden = visible;
    empty.hidden = !visible;

    if (visible && emptyMessage) {
      empty.querySelector('.chart-empty__title').textContent = emptyMessage.title;
      empty.querySelector('.chart-empty__text').textContent = emptyMessage.text;
    }
  }

  /* --------------------------- Filters ------------------------- */
  function syncResetButton() {
    const isDefault = state.year === 'all' && state.level === 'all';
    el.resetFilter.disabled = isDefault;
    el.resetFilter.style.opacity = isDefault ? '0.55' : '1';
    el.resetFilter.style.cursor = isDefault ? 'not-allowed' : 'pointer';
  }

  function updateResultCount(visibleCount) {
    el.resultCount.textContent = `Menampilkan ${numberFormatter.format(visibleCount)} dari ${numberFormatter.format(state.dataset.length)} data pekerjaan`;
  }

  function syncUrl() {
    try {
      const params = new URLSearchParams();
      if (state.year !== 'all') params.set('year', state.year);
      if (state.level !== 'all') params.set('level', state.level);

      const query = params.toString();
      const nextUrl = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
      window.history.replaceState(null, '', nextUrl);
    } catch (error) {
      // Diabaikan: beberapa browser membatasi history API pada protokol file://.
    }
  }

  function restoreFiltersFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const year = params.get('year');
    const level = params.get('level');

    if (year && [...el.yearFilter.options].some((option) => option.value === year)) {
      state.year = year;
      el.yearFilter.value = year;
    }

    if (level && [...el.levelFilter.options].some((option) => option.value === level)) {
      state.level = level;
      el.levelFilter.value = level;
    }
  }

  function handleFilterChange() {
    render();
  }

  function resetFilters() {
    state.year = 'all';
    state.level = 'all';
    el.yearFilter.value = 'all';
    el.levelFilter.value = 'all';
    render();
    showToast('Filter direset. Menampilkan seluruh dataset.');
  }

  /* ----------------------------- KPI ---------------------------- */
  function renderKpis(data) {
    const totalSalary = data.reduce((sum, record) => sum + record.salary_in_usd, 0);
    const averageSalary = totalSalary / data.length;

    const byJob = aggregateBy(data, (record) => record.job_title).sort((a, b) => b.average - a.average);
    const topJob = byJob[0];

    const remoteCount = countIn(data, (record) => record.remote_ratio === 100);
    const remotePercentage = Math.round((remoteCount / data.length) * 100);

    setKpi(el.kpiTotal, numberFormatter.format(data.length));
    const range = getYearRange();
    const periodLabel = range ? `${range.min}–${range.max}` : 'semua tahun';
    el.kpiTotalHint.textContent = state.year === 'all'
      ? `Dari ${numberFormatter.format(state.dataset.length)} data · ${periodLabel}`
      : `Data pekerjaan tahun ${state.year}`;

    setKpi(el.kpiAvg, formatCurrency(averageSalary));
    el.kpiAvgHint.textContent = state.level === 'all'
      ? 'Seluruh tingkat pengalaman'
      : `Level ${getLabelForExperience(state.level)}`;

    setKpi(el.kpiTopRole, topJob.key);
    el.kpiTopRoleSalary.textContent = `${formatCurrency(topJob.average)} rata-rata · ${topJob.count} data`;

    setKpi(el.kpiRemote, `${remotePercentage}%`);
    el.kpiRemoteHint.textContent = `${numberFormatter.format(remoteCount)} dari ${numberFormatter.format(data.length)} data full remote`;
  }

  function renderEmptyKpis() {
    setKpi(el.kpiTotal, '0');
    el.kpiTotalHint.textContent = 'Tidak ada data untuk filter ini';
    setKpi(el.kpiAvg, '—');
    el.kpiAvgHint.textContent = 'Tidak ada data';
    setKpi(el.kpiTopRole, '—');
    el.kpiTopRoleSalary.textContent = 'Tidak ada data';
    setKpi(el.kpiRemote, '—');
    el.kpiRemoteHint.textContent = 'Tidak ada data';
  }

  /* -------------------------- Line chart ------------------------ */
  function renderLineChart(data) {
    destroyChart('line');

    const grouped = aggregateBy(data, (record) => record.work_year)
      .sort((a, b) => a.key - b.key);
    const years = grouped.map((group) => group.key);
    const averages = grouped.map((group) => group.average);
    const samples = grouped.map((group) => group.count);

    const minValue = Math.min(...averages);
    const maxValue = Math.max(...averages);

    setChartVisibility('line', false);
    el.lineCanvas.hidden = false;
    el.lineEmpty.hidden = true;

    charts.line = new Chart(el.lineCanvas, {
      type: 'line',
      data: {
        labels: years.map(String),
        datasets: [
          {
            label: 'Rata-rata Gaji Tahunan',
            data: averages,
            borderColor: COLORS.blue,
            backgroundColor: COLORS.blueFill,
            borderWidth: 2.5,
            fill: true,
            tension: years.length > 1 ? 0.34 : 0,
            pointRadius: years.length > 1 ? 4 : 6,
            pointHoverRadius: 7,
            pointBackgroundColor: '#FFFFFF',
            pointBorderColor: COLORS.blue,
            pointBorderWidth: 2,
            pointHoverBackgroundColor: COLORS.blue,
            pointHoverBorderColor: '#FFFFFF',
            pointHoverBorderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        layout: { padding: { top: 4, right: 6 } },
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: { padding: 14 },
          },
          tooltip: {
            ...baseTooltipOptions(),
            callbacks: {
              title: (items) => `Tahun ${items[0].label}`,
              label: (context) => `Rata-rata: ${formatCurrency(context.parsed.y)}`,
              afterLabel: (context) => `Sampel: ${numberFormatter.format(samples[context.dataIndex])} data`,
            },
          },
        },
        scales: {
          x: {
            title: axisTitleOptions('Tahun (work_year)'),
            grid: { display: false },
            border: { display: false },
            ticks: {
              color: COLORS.muted,
              font: { family: COLORS.font, size: 11, weight: '600' },
              maxRotation: 0,
            },
          },
          y: {
            title: axisTitleOptions('Rata-rata Gaji (USD)'),
            suggestedMin: Math.floor((minValue * 0.9) / 1000) * 1000,
            suggestedMax: Math.ceil((maxValue * 1.06) / 1000) * 1000,
            grid: { color: 'rgba(226, 232, 240, 0.8)', drawTicks: false },
            border: { display: false },
            ticks: {
              color: COLORS.muted,
              padding: 8,
              font: { family: COLORS.font, size: 10, weight: '500' },
              callback: (value) => formatCompactCurrency(value),
            },
          },
        },
      },
    });

    // Insight tren
    if (years.length > 1) {
      const first = averages[0];
      const last = averages[averages.length - 1];
      const growth = ((last - first) / first) * 100;
      const direction = growth >= 0 ? 'meningkat' : 'menurun';
      const growthText = Math.abs(growth).toFixed(1).replace('.', ',');

      setInsight(
        el.lineInsight,
        `Rata-rata gaji ${direction} ${growthText}% dari ${formatCurrency(first)} pada ${years[0]} menjadi ${formatCurrency(last)} pada ${years[years.length - 1]}.`
      );
    } else {
      setInsight(
        el.lineInsight,
        `Rata-rata gaji tahun ${years[0]} sebesar ${formatCurrency(averages[0])} dari ${samples[0]} data. Pilih "Semua Tahun" untuk melihat tren lengkap.`
      );
    }
  }

  /* --------------------------- Pie chart ------------------------ */
  function renderPieChart(data) {
    destroyChart('pie');

    const counts = WORK_MODES.map((mode) => countIn(data, (record) => record.remote_ratio === mode.ratio));
    const total = data.length;

    el.pieCanvas.hidden = false;
    el.pieEmpty.hidden = true;

    charts.pie = new Chart(el.pieCanvas, {
      type: 'pie',
      data: {
        labels: WORK_MODES.map((mode) => mode.label),
        datasets: [
          {
            label: 'Jumlah data',
            data: counts,
            backgroundColor: WORK_MODES.map((mode) => mode.color),
            borderColor: '#FFFFFF',
            borderWidth: 3,
            hoverOffset: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        radius: '82%',
        layout: { padding: { top: 2, bottom: 0 } },
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: { padding: 16 },
          },
          tooltip: {
            ...baseTooltipOptions(),
            callbacks: {
              title: (items) => items[0].label,
              label: (context) => {
                const count = context.parsed;
                return `${formatPercent(count, total)}% · ${numberFormatter.format(count)} data`;
              },
              afterLabel: () => `Dari ${numberFormatter.format(total)} data terfilter`,
            },
          },
        },
      },
    });

    const modeStats = WORK_MODES.map((mode, index) => ({
      ...mode,
      count: counts[index],
      percentage: formatPercent(counts[index], total),
    })).sort((a, b) => b.count - a.count);

    const [first, second, third] = modeStats;
    setInsight(
      el.pieInsight,
      `${first.label} mendominasi dengan ${first.percentage}% (${first.count} data), diikuti ${second.label} ${second.percentage}% dan ${third.label} ${third.percentage}%.`
    );
  }

  /* --------------------------- Bar chart ------------------------ */
  function renderBarChart(data) {
    destroyChart('bar');

    const isHorizontal = window.matchMedia('(max-width: 640px)').matches;
    barIsHorizontal = isHorizontal;
    const grouped = aggregateBy(data, (record) => record.job_title)
      .sort((a, b) => b.average - a.average)
      .slice(0, TOP_JOB_LIMIT);

    const labels = grouped.map((group) => group.key);
    const averages = grouped.map((group) => group.average);
    const samples = grouped.map((group) => group.count);

    const valueAxis = {
      beginAtZero: true,
      title: axisTitleOptions('Rata-rata Gaji (USD)'),
      grid: { color: 'rgba(226, 232, 240, 0.8)', drawTicks: false },
      border: { display: false },
      ticks: {
        color: COLORS.muted,
        padding: 8,
        font: { family: COLORS.font, size: 10, weight: '500' },
        callback: (value) => formatCompactCurrency(value),
      },
    };

    const categoryAxis = {
      title: axisTitleOptions('Posisi Pekerjaan'),
      grid: { display: false },
      border: { display: false },
      ticks: {
        color: COLORS.muted,
        autoSkip: false,
        maxRotation: 0,
        font: { family: COLORS.font, size: 10, weight: '600' },
        callback(value) {
          const label = this.getLabelForValue(value);
          if (!isHorizontal && window.innerWidth <= 900) return label.split(' ');
          return label;
        },
      },
    };

    el.barCanvas.hidden = false;
    el.barEmpty.hidden = true;

    charts.bar = new Chart(el.barCanvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Rata-rata Gaji Tahunan',
            data: averages,
            backgroundColor: (context) => {
              const { chart } = context;
              const { ctx, chartArea } = chart;

              if (!chartArea) return COLORS.teal;

              const gradient = isHorizontal
                ? ctx.createLinearGradient(chartArea.left, 0, chartArea.right, 0)
                : ctx.createLinearGradient(0, chartArea.bottom, 0, chartArea.top);

              gradient.addColorStop(0, 'rgba(13, 148, 136, 0.42)');
              gradient.addColorStop(1, 'rgba(13, 148, 136, 0.95)');
              return gradient;
            },
            hoverBackgroundColor: COLORS.teal,
            borderRadius: 8,
            borderSkipped: false,
            maxBarThickness: 54,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: isHorizontal ? 'y' : 'x',
        interaction: { mode: 'index', intersect: false },
        layout: { padding: { top: 4, right: 6 } },
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: { padding: 14 },
          },
          tooltip: {
            ...baseTooltipOptions(),
            callbacks: {
              title: (items) => items[0].label,
              label: (context) => `Rata-rata: ${formatCurrency(context.raw)}`,
              afterLabel: (context) => `Sampel: ${numberFormatter.format(samples[context.dataIndex])} data`,
            },
          },
        },
        scales: isHorizontal
          ? { x: valueAxis, y: categoryAxis }
          : { x: categoryAxis, y: valueAxis },
      },
    });

    const topJob = grouped[0];
    const lowestJob = grouped[grouped.length - 1];
    const gap = ((topJob.average - lowestJob.average) / lowestJob.average) * 100;
    const gapText = gap.toFixed(1).replace('.', ',');

    setInsight(
      el.barInsight,
      `${topJob.key} mencatat rata-rata gaji tertinggi (${formatCurrency(topJob.average)}), ${gapText}% lebih tinggi dibanding ${lowestJob.key} (${formatCurrency(lowestJob.average)}).`
    );
  }

  /* --------------------------- Rendering ------------------------ */
  function renderEmptyState() {
    renderEmptyKpis();
    destroyAllCharts();
    removeSkeletons();

    ['line', 'pie', 'bar'].forEach((key) => setChartVisibility(key, true));

    setInsight(el.lineInsight, 'Tidak ada data untuk filter yang dipilih. Ubah tahun atau tingkat pengalaman, lalu coba lagi.');
    setInsight(el.pieInsight, 'Proporsi sistem kerja tidak dapat dihitung karena tidak ada data yang cocok.');
    setInsight(el.barInsight, 'Perbandingan posisi pekerjaan tidak tersedia untuk kombinasi filter ini.');
  }

  function renderChartsUnavailable() {
    destroyAllCharts();
    removeSkeletons();

    const message = {
      title: 'Chart.js tidak tersedia',
      text: 'Library grafik gagal dimuat dari CDN. Periksa koneksi internet lalu muat ulang halaman.',
    };

    ['line', 'pie', 'bar'].forEach((key) => setChartVisibility(key, true, message));
    setInsight(el.lineInsight, 'Grafik tidak dapat ditampilkan tanpa library Chart.js.');
    setInsight(el.pieInsight, 'Grafik tidak dapat ditampilkan tanpa library Chart.js.');
    setInsight(el.barInsight, 'Grafik tidak dapat ditampilkan tanpa library Chart.js.');
  }

  function render() {
    const filtered = getFilteredData();

    updateResultCount(filtered.length);
    syncResetButton();
    syncUrl();
    resetEmptyCopy();

    if (!filtered.length) {
      renderEmptyState();
      return;
    }

    renderKpis(filtered);

    if (!chartsReady) {
      renderChartsUnavailable();
      return;
    }

    removeSkeletons();
    renderLineChart(filtered);
    renderPieChart(filtered);
    renderBarChart(filtered);
  }

  /* ----------------------------- Init --------------------------- */
  function bindEvents() {
    el.yearFilter.addEventListener('change', (event) => {
      state.year = event.target.value;
      handleFilterChange();
    });

    el.levelFilter.addEventListener('change', (event) => {
      state.level = event.target.value;
      handleFilterChange();
    });

    el.resetFilter.addEventListener('click', resetFilters);
    el.toastClose.addEventListener('click', hideToast);
    el.refreshLive.addEventListener('click', () => refreshLiveData());

    window.addEventListener('resize', () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        const nextOrientation = window.matchMedia('(max-width: 640px)').matches;

        if (nextOrientation !== barIsHorizontal && chartsReady) {
          const filtered = getFilteredData();
          if (filtered.length) renderBarChart(filtered);
        }
      }, 250);
    });
  }

  async function loadDataset() {
    const response = await fetch(DATA_URL, { cache: 'no-cache' });

    if (!response.ok) {
      throw new Error(`Gagal memuat dataset (HTTP ${response.status}).`);
    }

    const rawData = await response.json();

    if (!Array.isArray(rawData) || rawData.length === 0) {
      throw new Error('Dataset kosong atau formatnya tidak valid.');
    }

    const cleaned = rawData.map(normalizeBaseRecord).filter(Boolean);

    if (!cleaned.length) {
      throw new Error('Tidak ada baris data yang valid di dalam dataset.');
    }

    return cleaned;
  }

  async function init() {
    chartsReady = typeof window.Chart !== 'undefined';

    restoreFiltersFromUrl();
    bindEvents();
    syncResetButton();
    el.resultCount.textContent = 'Memuat data…';

    configureChartDefaults();

    try {
      state.baseDataset = await loadDataset();
      state.liveDataset = readLiveCache();
      state.liveUpdatedAt = getLatestLiveTimestamp(state.liveDataset);

      applyLiveDataset();
      restoreFiltersFromUrl();
      updateLiveSummary();
      render();

      if (!chartsReady) {
        showToast('Dataset termuat, tetapi Chart.js gagal dimuat dari CDN.', { error: true });
      }

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          Object.values(charts).forEach((chart) => chart && chart.resize());
        });
      }

      // Data dasar sudah tampil; lowongan live dimuat di belakang layar.
      refreshLiveData({ silent: true });
    } catch (error) {
      console.error('[Dashboard]', error);

      removeSkeletons();
      el.resultCount.textContent = 'Gagal memuat data';
      el.datasetSizeBadge.textContent = 'Dataset tidak tersedia';

      ['line', 'pie', 'bar'].forEach((key) => {
        destroyChart(key);
        setChartVisibility(key, true, {
          title: 'Dataset gagal dimuat',
          text: 'Jalankan dashboard melalui server lokal (bukan file://) agar fetch() dapat membaca data/ds_salaries.json.',
        });
      });

      setInsight(el.lineInsight, 'Data belum tersedia. Periksa lokasi file data dan jalankan melalui server lokal.');
      setInsight(el.pieInsight, 'Data belum tersedia. Periksa lokasi file data dan jalankan melalui server lokal.');
      setInsight(el.barInsight, 'Data belum tersedia. Periksa lokasi file data dan jalankan melalui server lokal.');

      showToast(error.message || 'Terjadi kesalahan saat memuat dashboard.', { error: true });
    }
  }

  init();
})();
