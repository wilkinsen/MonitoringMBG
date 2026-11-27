let regionalChart = null;
let datasetOptions = null;

const $ = (id) => document.getElementById(id);

function setOptions(select, values, placeholder) {
  select.replaceChildren();
  if (!values || values.length === 0) {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = placeholder || 'Tidak ada data';
    select.appendChild(opt);
    return;
  }
  values.forEach((value) => {
    const opt = document.createElement('option');
    opt.value = value;
    opt.textContent = value;
    select.appendChild(opt);
  });
}

function selectedProvinceList(cluster) {
  return datasetOptions?.provinces_by_cluster?.[cluster] || [];
}

async function loadDatasetOptions() {
  const response = await fetch('/api/dataset/options', { cache: 'no-store' });
  const data = await response.json();
  if (!response.ok || data.status !== 'success') {
    throw new Error(data.message || 'Metadata dataset tidak dapat dimuat.');
  }
  datasetOptions = data;
  setOptions($('clusterSelect'), data.clusters, 'Cluster tidak tersedia');
  setOptions($('transportSelect'), data.transport_modes, 'Moda tidak tersedia');
  const firstCluster = data.clusters[0];
  $('clusterSelect').value = firstCluster;
  setOptions($('citySelect'), selectedProvinceList(firstCluster), 'Provinsi tidak tersedia');
  updateDatasetNote();
}

function updateProvinceOptions() {
  const cluster = $('clusterSelect').value;
  const previous = $('citySelect').value;
  const provinces = selectedProvinceList(cluster);
  setOptions($('citySelect'), provinces, 'Tidak ada provinsi pada cluster ini');
  if (provinces.includes(previous)) $('citySelect').value = previous;
  updateDatasetNote();
}

async function updateDatasetNote() {
  const cluster = $('clusterSelect').value;
  const province = $('citySelect').value;
  const mode = $('transportSelect').value;
  if (!cluster || !province) return;
  try {
    const query = new URLSearchParams({ cluster, province, mode });
    const response = await fetch(`/api/dataset/profile?${query}`, { cache: 'no-store' });
    const data = await response.json();
    if (data.status === 'success') {
      $('cityNoteLabel').textContent = `${data.records} baris historis cocok untuk kombinasi provinsi dan cluster${mode ? ' serta moda terpilih' : ''}.`;
      if (data.median_distance_km != null && !$('distanceInput').dataset.userEdited) {
        $('distanceInput').value = data.median_distance_km;
      }
    }
  } catch (error) {
    $('cityNoteLabel').textContent = 'Gagal memuat ringkasan subset dataset.';
  }
}

async function loadDatasetSummary() {
  const response = await fetch('/api/dataset/summary', { cache: 'no-store' });
  const data = await response.json();
  if (!response.ok || data.status !== 'success') throw new Error(data.message || 'Ringkasan dataset gagal dimuat.');
  const s = data.summary;
  $('kpiTotal').textContent = Number(s.total_records).toLocaleString('id-ID');
  $('kpiTransit').textContent = `${s.avg_transit_minutes.toLocaleString('id-ID')} menit`;
  $('kpiDistance').textContent = `${s.avg_distance_km.toLocaleString('id-ID')} km`;
  $('kpiRisk').textContent = `${s.risk_over_50_pct.toLocaleString('id-ID')}%`;
  $('datasetCoverageCount').textContent = `${Number(s.total_records).toLocaleString('id-ID')} baris`;
  renderRegionalChart(s.by_cluster);
}

function renderRegionalChart(rows) {
  const canvas = $('regionalChart');
  if (!canvas || !window.Chart) return;
  if (regionalChart) regionalChart.destroy();
  regionalChart = new Chart(canvas.getContext('2d'), {
    type: 'bar',
    data: {
      labels: rows.map(row => row.regional_cluster),
      datasets: [{
        label: 'Rata-rata Transit (menit)',
        data: rows.map(row => row.avg_transit_minutes),
        backgroundColor: ['#3b82f6', '#0ea5e9', '#f59e0b', '#ef4444'],
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, title: { display: true, text: 'Menit' } } }
    }
  });
}

function statusBadgeClass(status) {
  if (status === 'Tepat Waktu') return 'badge-low';
  if (status === 'Perlu Monitoring') return 'badge-medium';
  return 'badge-high';
}

function addCell(row, value, options = {}) {
  const cell = document.createElement('td');
  const text = value == null || value === '' ? '-' : String(value);
  if (options.strong) {
    const strong = document.createElement('strong');
    strong.textContent = text;
    cell.appendChild(strong);
  } else if (options.badge) {
    const badge = document.createElement('span');
    badge.className = `badge ${statusBadgeClass(text)}`;
    badge.textContent = text;
    cell.appendChild(badge);
  } else {
    cell.textContent = text;
  }
  row.appendChild(cell);
}

function renderHistoryRow(item) {
  const row = document.createElement('tr');
  row.dataset.status = item.status_riwayat || '';
  row.dataset.province = item.province || '';
  addCell(row, `#MBG-${item.id}`, { strong: true });
  addCell(row, item.province, { strong: true });
  addCell(row, item.regional_cluster);
  addCell(row, item.transport_mode);
  addCell(row, item.route_type);
  addCell(row, `${Number(item.distance_km || 0).toLocaleString('id-ID')} km`);
  addCell(row, item.speed_kmh == null ? '-' : `${Number(item.speed_kmh).toLocaleString('id-ID')} km/jam`);
  addCell(row, `${Number(item.transit_time_minutes || 0).toLocaleString('id-ID')} menit`, { strong: true });
  addCell(row, item.status_riwayat, { badge: true });
  return row;
}

function applyHistoryFilter() {
  const status = $('filterRiskSelect').value;
  const province = $('filterCitySelect').value;
  document.querySelectorAll('#historyBody tr').forEach((row) => {
    const statusMatch = status === 'ALL' || row.dataset.status === status;
    const provinceMatch = province === 'ALL' || row.dataset.province === province;
    row.style.display = statusMatch && provinceMatch ? '' : 'none';
  });
}

function populateHistoryProvinceFilter() {
  const select = $('filterCitySelect');
  const current = select.value || 'ALL';
  const provinces = [...new Set(
    [...document.querySelectorAll('#historyBody tr')]
      .map(row => row.dataset.province).filter(Boolean)
  )].sort();
  setOptions(select, ['ALL', ...provinces], 'Semua Provinsi');
  select.options[0].textContent = 'Semua Provinsi';
  select.value = provinces.includes(current) ? current : 'ALL';
}

async function loadHistory() {
  const tbody = $('historyBody');
  if (!tbody) return;
  try {
    const response = await fetch('/api/history', { cache: 'no-store' });
    const data = await response.json();
    if (!response.ok || data.status !== 'success') {
      throw new Error(data.message || 'Riwayat tidak dapat dimuat.');
    }
    tbody.replaceChildren();
    (data.history || []).forEach(item => tbody.appendChild(renderHistoryRow(item)));
    if (!data.history || data.history.length === 0) {
      const row = document.createElement('tr');
      const cell = document.createElement('td');
      cell.colSpan = 9;
      cell.className = 'history-empty';
      cell.textContent = 'Belum ada riwayat prediksi tersimpan di database.';
      row.appendChild(cell);
      tbody.appendChild(row);
    }
    populateHistoryProvinceFilter();
    applyHistoryFilter();
  } catch (error) {
    tbody.replaceChildren();
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 9;
    cell.className = 'history-empty';
    cell.textContent = `Gagal memuat riwayat: ${error.message}`;
    row.appendChild(cell);
    tbody.appendChild(row);
  }
}

function showPrediction(pred) {
  $('predictionResult').classList.remove('hidden');
  $('resultMinutes').textContent = `${pred.transit_time_minutes} menit`;
  $('resultBadge').className = `badge ${pred.badge_class}`;
  $('resultBadge').textContent = `Risiko ${pred.risk_level}`;
  $('resultLocationChip').textContent = `Provinsi: ${pred.province}`;
  $('resultRouteType').textContent = `Jalur: ${pred.route_type}`;
  $('resultSpeed').textContent = `Kecepatan empiris: ${pred.speed_kmh} km/jam`;
  $('resultRecommendation').textContent =
    `${pred.recommendation} Sumber: ${pred.prediction_method}. ` +
    `Jumlah data pembanding: ${Number(pred.matched_records).toLocaleString('id-ID')} (${pred.match_level}).`;
}

function setupPredictionForm() {
  $('predictForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = $('predictForm').querySelector('button[type="submit"]');
    const distance = Number($('distanceInput').value);
    const province = $('citySelect').value;
    const cluster = $('clusterSelect').value;
    const mode = $('transportSelect').value;
    if (!distance || distance <= 0 || !province || !cluster || !mode) {
      alert('Lengkapi provinsi, cluster, moda transportasi, dan jarak.');
      return;
    }
    button.disabled = true;
    button.textContent = 'Menghitung dari dataset...';
    try {
      const response = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          delivery_distance_km: distance,
          province,
          regional_cluster: cluster,
          delivery_transport_mode: mode
        })
      });
      const data = await response.json();
      if (!response.ok || data.status !== 'success') throw new Error(data.message || 'Prediksi gagal.');
      showPrediction(data.prediction);
      await loadHistory();
    } catch (error) {
      alert(`Prediksi gagal: ${error.message}`);
    } finally {
      button.disabled = false;
      button.textContent = 'Prediksi Waktu Transit';
    }
  });
}

function setupHistoryControls() {
  $('filterRiskSelect').addEventListener('change', applyHistoryFilter);
  $('filterCitySelect').addEventListener('change', applyHistoryFilter);
  $('clearHistoryBtn').addEventListener('click', async () => {
    if (!confirm('Hapus seluruh riwayat prediksi yang tersimpan di database?')) return;
    const button = $('clearHistoryBtn');
    button.disabled = true;
    try {
      const response = await fetch('/api/history/clear', { method: 'POST' });
      const data = await response.json();
      if (!response.ok || data.status !== 'success') throw new Error(data.message || 'Gagal menghapus riwayat.');
      await loadHistory();
    } catch (error) {
      alert(`Gagal menghapus riwayat: ${error.message}`);
    } finally {
      button.disabled = false;
    }
  });
}

function setupNavigation() {
  document.querySelectorAll('.nav-item').forEach((item) => {
    item.addEventListener('click', (event) => {
      event.preventDefault();
      document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
      item.classList.add('active');
      const target = document.getElementById(item.dataset.section);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  setupNavigation();
  setupPredictionForm();
  setupHistoryControls();
  $('clusterSelect').addEventListener('change', async () => {
    updateProvinceOptions();
    await updateDatasetNote();
  });
  $('citySelect').addEventListener('change', updateDatasetNote);
  $('transportSelect').addEventListener('change', updateDatasetNote);
  $('distanceInput').addEventListener('input', () => {
    $('distanceInput').dataset.userEdited = 'true';
  });

  try {
    await loadDatasetOptions();
    await loadDatasetSummary();
  } catch (error) {
    alert(`Dataset gagal dimuat: ${error.message}`);
  }
  await loadHistory();
});
