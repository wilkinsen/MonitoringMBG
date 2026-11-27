let map, originMarker, midMarker, destMarker, routeLine;
let historyCounter = 1249;

// Database Kota / Kabupaten per Regional Cluster
// Setiap rute 'water' memakai jalur perairan ber-waypoint (channel -> mulut pelabuhan -> laut lepas)
// sehingga garis laut TIDAK PERNAH memotong daratan/tanjung/pulau pada jarak berapapun.
const clusterCityCatalog = {
  'Jawa Metropolitan': {
    'Jakarta Selatan': {
      note: 'Arus komuter metropolitan padat',
      cityMult: 0.96,
      land: {
        origin: [-6.2615, 106.8106],
        mid: [-6.2980, 106.8220],
        dest: [-6.3380, 106.8320],
        originName: 'Dapur SPPG Pasar Minggu (Jaksel)',
        midName: 'Pos Pantau Lenteng Agung',
        destName: 'Sekolah Penerima Jagakarsa / Depok'
      },
      water: {
        path: [
          [-6.1050, 106.8460],
          [-6.0750, 106.8520],
          [-6.0350, 106.8580],
          [-5.9850, 106.8650]
        ],
        originName: 'Dermaga Marina Ancol (Teluk Jakarta)',
        midName: 'Alur Pelayaran Teluk Jakarta Utara',
        destName: 'Pos Perairan Laut Jawa Utara'
      }
    },
    'Kota Bandung': {
      note: 'Kontur perbukitan & lalu lintas perkotaan',
      cityMult: 0.98,
      land: {
        origin: [-6.8915, 107.6107],
        mid: [-6.9210, 107.6250],
        dest: [-6.9510, 107.6410],
        originName: 'Dapur SPPG Coblong Bandung',
        midName: 'Simpul Arteri Asia Afrika – Buahbatu',
        destName: 'Sekolah Penerima Buahbatu Bandung'
      },
      water: {
        path: [
          [-6.9300, 107.3920],
          [-6.9255, 107.4050],
          [-6.9200, 107.4180],
          [-6.9150, 107.4320]
        ],
        maxWaterSpanKm: 12.0,
        originName: 'Dermaga Waduk Saguling Barat',
        midName: 'Alur Perairan Tengah Saguling',
        destName: 'Dermaga Pesisir Timur Saguling'
      }
    },
    'Kota Surabaya': {
      note: 'Akses arteri datar & koridor distribusi lancar',
      cityMult: 1.04,
      land: {
        origin: [-7.2756, 112.7420],
        mid: [-7.3020, 112.7560],
        dest: [-7.3290, 112.7710],
        originName: 'Dapur SPPG Gubeng Surabaya',
        midName: 'Pos Pantau Merr Kalijudan',
        destName: 'Sekolah Penerima Rungkut Surabaya'
      },
      water: {
        path: [
          [-7.2480, 112.8060],
          [-7.2540, 112.8420],
          [-7.2600, 112.8850],
          [-7.2680, 112.9350]
        ],
        originName: 'Dermaga Pesisir Kenjeran Surabaya',
        midName: 'Alur Pelayaran Selat Madura',
        destName: 'Perairan Terbuka Selat Madura Timur'
      }
    },
    'Kota Bekasi': {
      note: 'Kepadatan jalur industri & pemukiman',
      cityMult: 0.94,
      land: {
        origin: [-6.2383, 106.9756],
        mid: [-6.2490, 107.0180],
        dest: [-6.2610, 107.0610],
        originName: 'Dapur SPPG Bekasi Barat',
        midName: 'Simpul Jalan Kalimalang – Tambun',
        destName: 'Sekolah Penerima Tambun Selatan'
      },
      water: {
        path: [
          [-5.9320, 107.0320],
          [-5.8980, 107.0220],
          [-5.8580, 107.0100],
          [-5.8100, 106.9950]
        ],
        originName: 'Dermaga Pesisir Muara Gembong',
        midName: 'Alur Muara Citarum – Laut Jawa',
        destName: 'Perairan Terbuka Laut Jawa Utara'
      }
    }
  },
  'Luar Jawa Urban': {
    'Kota Medan': {
      note: 'Koridor utama Medan – Sunggal',
      cityMult: 0.98,
      land: {
        origin: [3.5896, 98.6738],
        mid: [3.5920, 98.6290],
        dest: [3.5950, 98.5850],
        originName: 'Dapur SPPG Medan Baru',
        midName: 'Simpul Jalan Gatot Subroto – Sunggal',
        destName: 'Sekolah Penerima Medan Sunggal'
      },
      water: {
        path: [
          [3.7960, 98.7180],
          [3.8160, 98.7380],
          [3.8420, 98.7650],
          [3.8750, 98.8000]
        ],
        originName: 'Dermaga Pelabuhan Belawan Medan',
        midName: 'Alur Ambang Luar Belawan',
        destName: 'Perairan Lepas Selat Malaka'
      }
    },
    'Kota Makassar': {
      note: 'Akses urban pesisir & jalur utama kota',
      cityMult: 1.02,
      land: {
        origin: [-5.1477, 119.4327],
        mid: [-5.1410, 119.4680],
        dest: [-5.1340, 119.5030],
        originName: 'Dapur SPPG Panakkukang Makassar',
        midName: 'Pos Pantau Perintis Kemerdekaan',
        destName: 'Sekolah Penerima Tamalanrea'
      },
      water: {
        path: [
          [-5.1430, 119.4005],
          [-5.1470, 119.3780],
          [-5.1520, 119.3480],
          [-5.1580, 119.3100]
        ],
        originName: 'Dermaga Kayu Bangkoa Makassar',
        midName: 'Alur Selatan Pulau Lae-Lae',
        destName: 'Perairan Terbuka Selat Makassar'
      }
    },
    'Kota Palembang': {
      note: 'Jalur lintas jembatan & koridor sungai',
      cityMult: 1.00,
      land: {
        origin: [-2.9761, 104.7754],
        mid: [-2.9960, 104.7820],
        dest: [-3.0180, 104.7890],
        originName: 'Dapur SPPG Ilir Timur Palembang',
        midName: 'Pos Pantau Jembatan Ampera',
        destName: 'Sekolah Penerima Jakabaring'
      },
      water: {
        path: [
          [-2.9918, 104.7635],
          [-2.9860, 104.7860],
          [-2.9775, 104.8120],
          [-2.9715, 104.8450]
        ],
        maxWaterSpanKm: 18.0,
        originName: 'Dermaga Benteng Kuto Besak',
        midName: 'Alur Tengah Sungai Musi',
        destName: 'Dermaga Hilir Sungai Musi'
      }
    },
    'Kota Balikpapan': {
      note: 'Kontur jalan berbukit kawasan pesisir',
      cityMult: 0.97,
      land: {
        origin: [-1.2654, 116.8312],
        mid: [-1.2380, 116.8420],
        dest: [-1.2110, 116.8540],
        originName: 'Dapur SPPG Balikpapan Kota',
        midName: 'Simpul Soekarno-Hatta KM 5',
        destName: 'Sekolah Penerima Balikpapan Utara'
      },
      water: {
        path: [
          [-1.2760, 116.8070],
          [-1.3080, 116.8220],
          [-1.3480, 116.8450],
          [-1.3950, 116.8750]
        ],
        originName: 'Dermaga Pelabuhan Semayang',
        midName: 'Alur Muara Teluk Balikpapan',
        destName: 'Perairan Terbuka Selat Makassar'
      }
    }
  },
  'Daerah Pedesaan & Kepulauan': {
    'Kab. Lombok Tengah': {
      note: 'Jalan kabupaten penghubung kecamatan',
      cityMult: 1.01,
      land: {
        origin: [-8.7050, 116.2700],
        mid: [-8.7450, 116.2820],
        dest: [-8.7850, 116.2940],
        originName: 'Dapur SPPG Praya Lombok Tengah',
        midName: 'Simpul Jalan Raya Sengkol',
        destName: 'Sekolah Penerima Kec. Pujut'
      },
      water: {
        path: [
          [-8.8920, 116.3850],
          [-8.9220, 116.3940],
          [-8.9600, 116.4040],
          [-9.0050, 116.4150]
        ],
        originName: 'Dermaga Teluk Awang Lombok Tengah',
        midName: 'Alur Muara Teluk Awang',
        destName: 'Perairan Terbuka Samudra Hindia'
      }
    },
    'Kab. Banyuwangi': {
      note: 'Koridor agraris & pesisir timur Jawa',
      cityMult: 1.03,
      land: {
        origin: [-8.3120, 114.2950],
        mid: [-8.3620, 114.3120],
        dest: [-8.4120, 114.3300],
        originName: 'Dapur SPPG Rogojampi Banyuwangi',
        midName: 'Simpul Jalan Raya Srono',
        destName: 'Sekolah Penerima Muncar Banyuwangi'
      },
      water: {
        path: [
          [-8.2150, 114.3880],
          [-8.2580, 114.4040],
          [-8.3120, 114.4220],
          [-8.3750, 114.4420]
        ],
        originName: 'Dermaga Pantai Boom Banyuwangi',
        midName: 'Alur Tengah Selat Bali',
        destName: 'Perairan Selatan Selat Bali'
      }
    },
    'Kab. Sumenep (Madura)': {
      note: 'Akses kepulauan & jalan pesisir Madura',
      cityMult: 0.95,
      land: {
        origin: [-7.0080, 113.8580],
        mid: [-7.0480, 113.8180],
        dest: [-7.0880, 113.7780],
        originName: 'Dapur SPPG Kota Sumenep',
        midName: 'Simpul Jalan Raya Saronggi',
        destName: 'Sekolah Penerima Kec. Bluto Sumenep'
      },
      water: {
        path: [
          [-7.0585, 113.9410],
          [-7.0840, 113.9540],
          [-7.1180, 113.9720],
          [-7.1620, 113.9950]
        ],
        originName: 'Pelabuhan Kalianget Sumenep',
        midName: 'Alur Selatan Selat Kalianget',
        destName: 'Perairan Terbuka Selat Madura'
      }
    },
    'Kab. Kupang': {
      note: 'Topografi perbukitan & jalur lintas Timor',
      cityMult: 0.94,
      land: {
        origin: [-10.1250, 123.7550],
        mid: [-10.1120, 123.8050],
        dest: [-10.0980, 123.8550],
        originName: 'Dapur SPPG Oelamasi Kab. Kupang',
        midName: 'Pos Pantau Jalan Timor Raya',
        destName: 'Sekolah Penerima Kupang Timur'
      },
      water: {
        path: [
          [-10.1920, 123.5220],
          [-10.1580, 123.5050],
          [-10.1150, 123.4850],
          [-10.0650, 123.4620]
        ],
        originName: 'Dermaga Tenau / Teluk Kupang',
        midName: 'Alur Utara Pulau Semau',
        destName: 'Perairan Terbuka Laut Sawu'
      }
    }
  },
  'Wilayah 3T Perbatasan & Pedalaman': {
    'Jayapura – Keerom (Papua)': {
      note: 'Koridor darat perbatasan Abepura – Keerom',
      cityMult: 0.98,
      land: {
        origin: [-2.6150, 140.6650],
        mid: [-2.6500, 140.6850],
        dest: [-2.6850, 140.7050],
        originName: 'Dapur SPPG Abepura Darat',
        midName: 'Pos Logistik Darat Koya – Keerom',
        destName: 'Sekolah Penerima Pedalaman Keerom'
      },
      water: {
        path: [
          [-2.5385, 140.7205],
          [-2.5480, 140.7430],
          [-2.5350, 140.7720],
          [-2.5100, 140.8120]
        ],
        originName: 'Dermaga Pelabuhan Jayapura',
        midName: 'Alur Muara Teluk Yos Sudarso',
        destName: 'Perairan Lepas Samudra Pasifik'
      }
    },
    'Kab. Merauke (Papua Selatan)': {
      note: 'Jalur dataran rendah & sungai pedalaman',
      cityMult: 0.96,
      land: {
        origin: [-8.4932, 140.4018],
        mid: [-8.4550, 140.4350],
        dest: [-8.4150, 140.4680],
        originName: 'Dapur SPPG Kota Merauke',
        midName: 'Pos Trans Papua Semangga',
        destName: 'Sekolah Penerima Tanah Miring'
      },
      water: {
        path: [
          [-8.4870, 140.3820],
          [-8.4960, 140.3560],
          [-8.5080, 140.3200],
          [-8.5240, 140.2750]
        ],
        originName: 'Dermaga Muara Sungai Maro Merauke',
        midName: 'Alur Muara Merauke Barat',
        destName: 'Perairan Terbuka Laut Arafura'
      }
    },
    'Kab. Natuna (Kep. Riau)': {
      note: 'Pulau terluar & akses dermaga antar-pulau',
      cityMult: 0.93,
      land: {
        origin: [3.9450, 108.3820],
        mid: [3.9180, 108.3650],
        dest: [3.8920, 108.3480],
        originName: 'Dapur SPPG Ranai Natuna',
        midName: 'Pos Pantau Bunguran Timur',
        destName: 'Sekolah Penerima Bunguran Selatan'
      },
      water: {
        path: [
          [3.9480, 108.3930],
          [3.9520, 108.4220],
          [3.9580, 108.4600],
          [3.9650, 108.5050]
        ],
        originName: 'Pelabuhan Penagi Ranai Natuna',
        midName: 'Alur Perairan Timur Bunguran',
        destName: 'Perairan Lepas Laut Natuna Utara'
      }
    },
    'Kab. Rote Ndao (NTT)': {
      note: 'Wilayah kepulauan selatan & medan berbatu',
      cityMult: 0.92,
      land: {
        origin: [-10.7320, 123.0380],
        mid: [-10.7580, 123.0650],
        dest: [-10.7840, 123.0920],
        originName: 'Dapur SPPG Ba’a Rote Ndao',
        midName: 'Simpul Jalan Lobalain',
        destName: 'Sekolah Penerima Rote Tengah'
      },
      water: {
        path: [
          [-10.7250, 123.0330],
          [-10.7020, 123.0050],
          [-10.6740, 122.9720],
          [-10.6400, 122.9320]
        ],
        originName: 'Dermaga Pelabuhan Ba’a Rote',
        midName: 'Alur Perairan Barat Laut Rote',
        destName: 'Perairan Terbuka Laut Sawu'
      }
    }
  }
};

const modeBaseSpeeds = {
  'Mobil Van Tertutup': 32.0,
  'Mobil Pickup Termal': 28.5,
  'Motor Listrik / Roda Tiga Box': 24.5,
  'Perahu Ketinting Sungai / Laut': 13.5,
  'Jalan Kaki / Gerobak': 5.2
};

const clusterMultipliers = {
  'Jawa Metropolitan': 0.85,
  'Luar Jawa Urban': 0.95,
  'Daerah Pedesaan & Kepulauan': 0.78,
  'Wilayah 3T Perbatasan & Pedalaman': 0.62
};

const datasetAvgSpeeds = {
  'Mobil Van Tertutup': 16.9,
  'Mobil Pickup Termal': 17.9,
  'Motor Listrik / Roda Tiga Box': 17.2,
  'Perahu Ketinting Sungai / Laut': 12.0,
  'Jalan Kaki / Gerobak': 5.0
};

function isRoadMotorVehicle(moda) {
  return (
    moda === 'Mobil Van Tertutup' ||
    moda === 'Mobil Pickup Termal' ||
    moda === 'Motor Listrik / Roda Tiga Box'
  );
}

function getActiveCustomSpeed() {
  const moda = document.getElementById('transportSelect').value;
  if (!isRoadMotorVehicle(moda)) return null;
  const rawVal = parseFloat(document.getElementById('customSpeedInput').value);
  if (!Number.isNaN(rawVal) && rawVal >= 5 && rawVal <= 150) {
    return Number(rawVal.toFixed(1));
  }
  return null;
}

function getRouteType(moda) {
  const lower = (moda || '').toLowerCase();
  return (lower.includes('perahu') || lower.includes('laut') || lower.includes('sungai'))
    ? 'Perairan / Laut'
    : 'Darat';
}

function getCityEntry(clusterName, cityName) {
  const clusterGroup = clusterCityCatalog[clusterName] || clusterCityCatalog['Jawa Metropolitan'];
  if (cityName && clusterGroup[cityName]) {
    return { cityKey: cityName, data: clusterGroup[cityName] };
  }
  const firstCityKey = Object.keys(clusterGroup)[0];
  return { cityKey: firstCityKey, data: clusterGroup[firstCityKey] };
}

function estimatePreviewSpeed(moda, clusterName, cityName) {
  const customSpd = getActiveCustomSpeed();
  if (customSpd !== null) return customSpd;

  const base = modeBaseSpeeds[moda] || 22.0;
  const mult = clusterMultipliers[clusterName] || 0.85;
  const { data } = getCityEntry(clusterName, cityName);
  const cityMult = data ? data.cityMult : 1.0;
  return Number((base * mult * cityMult * 0.85).toFixed(1));
}

function updateSpeedControlVisibility() {
  const moda = document.getElementById('transportSelect').value;
  const speedGroup = document.getElementById('vehicleSpeedGroup');
  if (!speedGroup) return;

  if (isRoadMotorVehicle(moda)) {
    speedGroup.classList.remove('hidden');
  } else {
    speedGroup.classList.add('hidden');
  }
}

function populateCityDropdown(clusterName, preferredCity = null) {
  const citySelect = document.getElementById('citySelect');
  const clusterGroup = clusterCityCatalog[clusterName] || clusterCityCatalog['Jawa Metropolitan'];
  const cities = Object.keys(clusterGroup);

  citySelect.innerHTML = '';
  cities.forEach((city) => {
    const opt = document.createElement('option');
    opt.value = city;
    opt.textContent = city;
    citySelect.appendChild(opt);
  });

  if (preferredCity && cities.includes(preferredCity)) {
    citySelect.value = preferredCity;
  } else {
    citySelect.value = cities[0];
  }

  updateCityNoteDisplay();
}

function updateCityNoteDisplay() {
  const clusterName = document.getElementById('clusterSelect').value;
  const cityName = document.getElementById('citySelect').value;
  const { data } = getCityEntry(clusterName, cityName);
  const noteEl = document.getElementById('cityNoteLabel');
  if (noteEl && data) {
    noteEl.textContent = `${data.note} (Indeks Kecepatan ${data.cityMult.toFixed(2)}x)`;
  }
}

function populateHistoryLocationFilter() {
  const filterCitySelect = document.getElementById('filterCitySelect');
  if (!filterCitySelect) return;

  const currentVal = filterCitySelect.value || 'ALL';
  const citiesSet = new Set();
  document.querySelectorAll('#historyBody tr').forEach((row) => {
    const c = row.getAttribute('data-city');
    if (c) citiesSet.add(c);
  });

  filterCitySelect.innerHTML = '<option value="ALL">Semua Lokasi</option>';
  Array.from(citiesSet).forEach((city) => {
    const opt = document.createElement('option');
    opt.value = city;
    opt.textContent = city;
    filterCitySelect.appendChild(opt);
  });

  if (Array.from(citiesSet).includes(currentVal)) {
    filterCitySelect.value = currentVal;
  } else {
    filterCitySelect.value = 'ALL';
  }
}


function statusBadgeClass(status) {
  if (status === 'Tepat Waktu') return 'badge-low';
  if (status === 'Perlu Monitoring') return 'badge-medium';
  return 'badge-high';
}

function addHistoryCell(rowEl, value, options = {}) {
  const cell = document.createElement('td');
  if (options.strong) {
    const strong = document.createElement('strong');
    strong.textContent = value ?? '-';
    cell.appendChild(strong);
  } else if (options.tagClass) {
    const tag = document.createElement('span');
    tag.className = options.tagClass;
    tag.textContent = value ?? '-';
    cell.appendChild(tag);
  } else if (options.badge) {
    const badge = document.createElement('span');
    badge.className = `badge ${statusBadgeClass(value)}`;
    badge.textContent = value ?? '-';
    cell.appendChild(badge);
  } else {
    cell.textContent = value ?? '-';
  }
  rowEl.appendChild(cell);
}

function renderHistoryRow(item) {
  const row = document.createElement('tr');
  row.dataset.status = item.status_riwayat || '';
  row.dataset.city = item.city_name || '';
  addHistoryCell(row, `#MBG-${item.id}`, { strong: true });
  addHistoryCell(row, item.city_name || '-', { strong: true });
  addHistoryCell(row, item.regional_cluster);
  addHistoryCell(row, item.transport_mode);
  addHistoryCell(row, item.route_type, {
    tagClass: item.route_type === 'Perairan / Laut' ? 'tag-marine' : 'tag-slate'
  });
  addHistoryCell(row, `${Number(item.distance_km || 0).toLocaleString('id-ID')} km`);
  addHistoryCell(row, item.speed_kmh == null ? '-' : `${Number(item.speed_kmh).toLocaleString('id-ID')} km/jam`);
  addHistoryCell(row, `${Number(item.transit_time_minutes || 0).toLocaleString('id-ID')} menit`, { strong: true });
  addHistoryCell(row, item.status_riwayat, { badge: true });
  return row;
}

async function loadHistory() {
  const tbody = document.getElementById('historyBody');
  if (!tbody) return;
  try {
    const response = await fetch('/api/history', { cache: 'no-store' });
    const data = await response.json();
    if (!response.ok || data.status !== 'success') {
      throw new Error(data.message || 'Riwayat tidak dapat dimuat.');
    }
    tbody.replaceChildren();
    (data.history || []).forEach((item) => tbody.appendChild(renderHistoryRow(item)));
    if (!data.history || data.history.length === 0) {
      const row = document.createElement('tr');
      const cell = document.createElement('td');
      cell.colSpan = 9;
      cell.textContent = 'Belum ada riwayat simulasi tersimpan.';
      cell.className = 'history-empty';
      row.appendChild(cell);
      tbody.appendChild(row);
    }
    populateHistoryLocationFilter();
    applyHistoryFilter();
  } catch (error) {
    console.error('Gagal memuat riwayat:', error);
    tbody.replaceChildren();
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 9;
    cell.textContent = `Gagal memuat riwayat: ${error.message}`;
    cell.className = 'history-empty';
    row.appendChild(cell);
    tbody.appendChild(row);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const initialCluster = document.getElementById('clusterSelect').value;
  populateCityDropdown(initialCluster);
  updateSpeedControlVisibility();

  const initialDist = parseFloat(document.getElementById('distanceInput').value) || 10;
  const initialModa = document.getElementById('transportSelect').value;
  const initialCity = document.getElementById('citySelect').value;

  initMap(initialDist, initialCluster, initialCity, initialModa, null, null);
  initRegionalChart();
  setupNavigation();
  setupRouteChoiceControls();
  setupPredictionForm();
  setupHistoryControls();
  setupLiveFormPreview();
  setupMapResizeObserver();
  populateHistoryLocationFilter();
});

function setupMapResizeObserver() {
  const mapEl = document.getElementById('routeMap');
  if (mapEl && window.ResizeObserver) {
    const observer = new ResizeObserver(() => {
      if (map) {
        map.invalidateSize({ pan: false });
        if (routeLine) {
          map.fitBounds(routeLine.getBounds(), { padding: [35, 35] });
        }
      }
    });
    observer.observe(mapEl);
  }
}

// Interpolasi sepanjang multi-waypoint perairan agar rute laut selalu mengikuti alur laut & tidak pernah memotong daratan
function buildWaterPolyline(waterLoc, distanceKm) {
  const basePath = waterLoc.path;
  const effectiveDist = waterLoc.maxWaterSpanKm
    ? Math.min(distanceKm, waterLoc.maxWaterSpanKm)
    : distanceKm;

  const segLengths = [];
  let totalBaseLen = 0;
  for (let i = 0; i < basePath.length - 1; i++) {
    const dLat = basePath[i + 1][0] - basePath[i][0];
    const dLng = basePath[i + 1][1] - basePath[i][1];
    const len = Math.hypot(dLat, dLng);
    segLengths.push(len);
    totalBaseLen += len;
  }

  // Skala jarak relatif terhadap 12 km jalur dasar, tetap mengikuti alur kanal pelabuhan terlebih dahulu
  const ratio = Math.max(effectiveDist / 12.0, 0.25);
  let polyPoints = [basePath[0]];

  if (ratio <= 1.0) {
    const targetLen = totalBaseLen * ratio;
    let acc = 0;
    for (let i = 0; i < segLengths.length; i++) {
      if (acc + segLengths[i] >= targetLen) {
        const frac = (targetLen - acc) / segLengths[i];
        const pt = [
          basePath[i][0] + (basePath[i + 1][0] - basePath[i][0]) * frac,
          basePath[i][1] + (basePath[i + 1][1] - basePath[i][1]) * frac
        ];
        polyPoints.push(pt);
        break;
      } else {
        polyPoints.push(basePath[i + 1]);
        acc += segLengths[i];
      }
    }
  } else {
    // Setelah keluar dari alur pelabuhan (p0->p1->p2->p3), perpanjang lurus ke arah laut lepas (vektor p2->p3)
    polyPoints = [...basePath];
    const lastIdx = basePath.length - 1;
    const prevIdx = lastIdx - 1;
    const extFactor = Math.min(ratio - 1.0, 4.5);
    const extLat = (basePath[lastIdx][0] - basePath[prevIdx][0]) * extFactor;
    const extLng = (basePath[lastIdx][1] - basePath[prevIdx][1]) * extFactor;
    polyPoints.push([
      basePath[lastIdx][0] + extLat,
      basePath[lastIdx][1] + extLng
    ]);
  }

  const origin = polyPoints[0];
  const dest = polyPoints[polyPoints.length - 1];
  const midIdx = Math.floor(polyPoints.length / 2);
  const mid = polyPoints.length === 2
    ? [(origin[0] + dest[0]) * 0.5, (origin[1] + dest[1]) * 0.5]
    : polyPoints[midIdx];

  return { origin, mid, dest, polyPoints };
}

function computeRoutePoints(distanceKm, clusterName, cityName, routeType) {
  const { cityKey, data } = getCityEntry(clusterName, cityName);

  if (routeType === 'Perairan / Laut') {
    const loc = data.water;
    const { origin, mid, dest, polyPoints } = buildWaterPolyline(loc, distanceKm);
    return { cityKey, loc, origin, mid, dest, polyPoints };
  }

  const loc = data.land;
  const scaleFactor = Math.min(Math.max(distanceKm / 10.0, 0.35), 2.5);
  const deltaLat = (loc.dest[0] - loc.origin[0]) * scaleFactor;
  const deltaLng = (loc.dest[1] - loc.origin[1]) * scaleFactor;

  const origin = loc.origin;
  const dest = [loc.origin[0] + deltaLat, loc.origin[1] + deltaLng];
  const mid = [
    loc.origin[0] + deltaLat * 0.5 + 0.003,
    loc.origin[1] + deltaLng * 0.5 - 0.0015
  ];

  return { cityKey, loc, origin, mid, dest, polyPoints: [origin, mid, dest] };
}

function initMap(distanceKm, clusterName, cityName, moda, speedKmh, estMinutes) {
  const routeType = getRouteType(moda);
  const { cityKey, loc, origin, mid, dest, polyPoints } = computeRoutePoints(distanceKm, clusterName, cityName, routeType);
  const speedDisplay = speedKmh ?? estimatePreviewSpeed(moda, clusterName, cityKey);
  const estText = estMinutes != null ? `${estMinutes} menit` : 'Simulasi rute';

  map = L.map('routeMap').setView(origin, 11);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  originMarker = L.marker(origin)
    .addTo(map)
    .bindPopup(`<b>Asal: ${loc.originName}</b><br>Lokasi: ${cityKey} (${routeType})`);

  midMarker = L.circleMarker(mid, {
    radius: 7,
    color: routeType === 'Perairan / Laut' ? '#0284c7' : '#d97706',
    fillColor: routeType === 'Perairan / Laut' ? '#38bdf8' : '#fbbf24',
    fillOpacity: 0.9,
    weight: 2
  })
    .addTo(map)
    .bindPopup(`<b>Checkpoint: ${loc.midName}</b><br>Moda: ${moda}<br>Kecepatan: ${speedDisplay} km/jam`);

  destMarker = L.marker(dest)
    .addTo(map)
    .bindPopup(`<b>Tujuan: ${loc.destName}</b><br>Jarak: ${distanceKm} km | Estimasi: ${estText}`)
    .openPopup();

  routeLine = L.polyline(polyPoints, {
    color: routeType === 'Perairan / Laut' ? '#0284c7' : '#1d4ed8',
    weight: 5,
    dashArray: routeType === 'Perairan / Laut' ? '8, 8' : null
  }).addTo(map);

  map.fitBounds(routeLine.getBounds(), { padding: [35, 35] });
  updateMapInfoLabels(clusterName, cityKey, moda, distanceKm, speedDisplay, routeType, loc);
}

function updateMap(distanceKm, clusterName, cityName, moda, speedKmh, estMinutes) {
  if (!map) return;
  const routeType = getRouteType(moda);
  const { cityKey, loc, origin, mid, dest, polyPoints } = computeRoutePoints(distanceKm, clusterName, cityName, routeType);
  const speedDisplay = speedKmh ?? estimatePreviewSpeed(moda, clusterName, cityKey);
  const estText = estMinutes != null ? `${estMinutes} menit` : 'Simulasi rute';

  originMarker
    .setLatLng(origin)
    .setPopupContent(`<b>Asal: ${loc.originName}</b><br>Lokasi: ${cityKey} (${routeType})`);

  midMarker
    .setLatLng(mid)
    .setStyle({
      color: routeType === 'Perairan / Laut' ? '#0284c7' : '#d97706',
      fillColor: routeType === 'Perairan / Laut' ? '#38bdf8' : '#fbbf24'
    })
    .setPopupContent(`<b>Checkpoint: ${loc.midName}</b><br>Moda: ${moda}<br>Kecepatan: ${speedDisplay} km/jam`);

  destMarker
    .setLatLng(dest)
    .setPopupContent(`<b>Tujuan: ${loc.destName}</b><br>Jarak: ${distanceKm} km | Estimasi: ${estText}`)
    .openPopup();

  routeLine
    .setLatLngs(polyPoints)
    .setStyle({
      color: routeType === 'Perairan / Laut' ? '#0284c7' : '#1d4ed8',
      weight: 5,
      dashArray: routeType === 'Perairan / Laut' ? '8, 8' : null
    });

  map.fitBounds(routeLine.getBounds(), { padding: [35, 35] });
  updateMapInfoLabels(clusterName, cityKey, moda, distanceKm, speedDisplay, routeType, loc);
}

function updateMapInfoLabels(clusterName, cityName, moda, distanceKm, speedDisplay, routeType, loc) {
  const cityTag = document.getElementById('map-city-tag');
  const distTag = document.getElementById('map-distance-tag');
  const typeTag = document.getElementById('map-route-type-tag');
  const clusterLabel = document.getElementById('mapClusterLabel');
  const speedLabel = document.getElementById('mapSpeedLabel');

  const wpOrigin = document.getElementById('wpOriginLabel');
  const wpMid = document.getElementById('wpMidLabel');
  const wpDest = document.getElementById('wpDestLabel');

  if (cityTag) cityTag.textContent = cityName;
  if (distTag) distTag.textContent = `${distanceKm} km`;
  if (typeTag) {
    typeTag.textContent = routeType;
    typeTag.className = routeType === 'Perairan / Laut' ? 'tag-marine' : 'tag-slate';
  }
  if (clusterLabel) clusterLabel.textContent = `${cityName} • ${clusterName} (${moda})`;
  if (speedLabel) speedLabel.textContent = `${speedDisplay} km/jam`;

  if (loc) {
    if (wpOrigin) wpOrigin.textContent = loc.originName;
    if (wpMid) wpMid.textContent = loc.midName;
    if (wpDest) wpDest.textContent = loc.destName;
  }
}

function setupLiveFormPreview() {
  const distanceEl = document.getElementById('distanceInput');
  const transportEl = document.getElementById('transportSelect');
  const clusterEl = document.getElementById('clusterSelect');
  const cityEl = document.getElementById('citySelect');
  const speedPresetEl = document.getElementById('speedPresetSelect');
  const customSpeedEl = document.getElementById('customSpeedInput');

  const syncPreview = () => {
    const jarak = parseFloat(distanceEl.value);
    const moda = transportEl.value;
    const klaster = clusterEl.value;
    const kota = cityEl.value;
    updateCityNoteDisplay();
    if (!Number.isNaN(jarak) && jarak > 0) {
      updateMap(jarak, klaster, kota, moda, null, null);
    }
  };

  clusterEl.addEventListener('change', () => {
    populateCityDropdown(clusterEl.value);
    syncPreview();
  });

  cityEl.addEventListener('change', syncPreview);

  transportEl.addEventListener('change', () => {
    updateSpeedControlVisibility();
    syncPreview();
  });

  speedPresetEl.addEventListener('change', () => {
    const val = speedPresetEl.value;
    if (val === 'AUTO') {
      customSpeedEl.value = '';
    } else if (val === 'CUSTOM') {
      if (!customSpeedEl.value) customSpeedEl.value = '35';
      customSpeedEl.focus();
    } else {
      customSpeedEl.value = val;
    }
    syncPreview();
  });

  customSpeedEl.addEventListener('input', () => {
    const val = customSpeedEl.value.trim();
    if (val === '') {
      speedPresetEl.value = 'AUTO';
    } else if (['20', '30', '45', '60'].includes(val)) {
      speedPresetEl.value = val;
    } else {
      speedPresetEl.value = 'CUSTOM';
    }
    syncPreview();
  });

  distanceEl.addEventListener('input', syncPreview);
}

function initRegionalChart() {
  const ctx = document.getElementById('regionalChart').getContext('2d');
  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Jawa Metropolitan', 'Luar Jawa Urban', 'Pedesaan & Kepulauan', 'Wilayah 3T'],
      datasets: [{
        label: 'Rata-rata Transit (Menit)',
        data: [14.4, 16.1, 31.1, 48.3],
        backgroundColor: ['#3b82f6', '#0ea5e9', '#f59e0b', '#ef4444'],
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true } }
    }
  });
}

function setupNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  const mainScrollArea = document.getElementById('mainScrollArea');

  navItems.forEach((item) => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      navItems.forEach((nav) => nav.classList.remove('active'));
      item.classList.add('active');

      const targetId = item.getAttribute('data-section');
      const targetEl = document.getElementById(targetId);
      if (targetEl && mainScrollArea) {
        const scrollTopTarget = Math.max(targetEl.offsetTop - 20, 0);
        mainScrollArea.scrollTo({ top: scrollTopTarget, behavior: 'smooth' });

        if (targetEl.classList.contains('card')) {
          targetEl.classList.add('card-highlight');
          setTimeout(() => targetEl.classList.remove('card-highlight'), 900);
        }
      }
      if (targetId === 'section-map' && map) {
        setTimeout(() => map.invalidateSize(), 250);
      }
    });
  });
}

function applyHistoryFilter() {
  const selectedStatus = document.getElementById('filterRiskSelect').value;
  const selectedCity = document.getElementById('filterCitySelect').value;
  const rows = document.querySelectorAll('#historyBody tr');

  rows.forEach((row) => {
    const rowStatus = row.getAttribute('data-status');
    const rowCity = row.getAttribute('data-city');
    const matchStatus = (selectedStatus === 'ALL' || rowStatus === selectedStatus);
    const matchCity = (selectedCity === 'ALL' || rowCity === selectedCity);
    row.style.display = (matchStatus && matchCity) ? '' : 'none';
  });
}

function setupHistoryControls() {
  const filterStatusSelect = document.getElementById('filterRiskSelect');
  const filterCitySelect = document.getElementById('filterCitySelect');
  const clearBtn = document.getElementById('clearHistoryBtn');

  filterStatusSelect.addEventListener('change', applyHistoryFilter);
  filterCitySelect.addEventListener('change', applyHistoryFilter);

  clearBtn.addEventListener('click', async () => {
    if (!window.confirm('Hapus seluruh riwayat simulasi yang tersimpan di database?')) return;
    clearBtn.disabled = true;
    try {
      const response = await fetch('/api/history/clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await response.json();
      if (!response.ok || data.status !== 'success') {
        throw new Error(data.message || 'Riwayat gagal dihapus.');
      }
      await loadHistory();
    } catch (error) {
      alert(`Gagal menghapus riwayat: ${error.message}`);
    } finally {
      clearBtn.disabled = false;
    }
  });
}


function decodePolyline6(geometry) {
  // Backend ORS mengirim GeoJSON coordinates: [longitude, latitude].
  if (Array.isArray(geometry)) return geometry.map(([lon, lat]) => [Number(lat), Number(lon)]);
  // Kompatibilitas jika server mengirim encoded polyline6.
  let index = 0, lat = 0, lng = 0;
  const points = [];
  while (index < geometry.length) {
    let result = 0, shift = 0, byte;
    do { byte = geometry.charCodeAt(index++) - 63; result |= (byte & 0x1f) << shift; shift += 5; } while (byte >= 0x20);
    lat += (result & 1) ? ~(result >> 1) : (result >> 1);
    result = 0; shift = 0;
    do { byte = geometry.charCodeAt(index++) - 63; result |= (byte & 0x1f) << shift; shift += 5; } while (byte >= 0x20);
    lng += (result & 1) ? ~(result >> 1) : (result >> 1);
    points.push([lat / 1e6, lng / 1e6]);
  }
  return points;
}

async function requestRealRoadRoute(clusterName, cityName, tollPreference) {
  const { data } = getCityEntry(clusterName, cityName);
  const origin = data.land.origin;
  const destination = data.land.dest;
  const response = await fetch('/api/route', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      origin: { lat: origin[0], lon: origin[1] },
      destination: { lat: destination[0], lon: destination[1] },
      toll_preference: tollPreference
    })
  });
  const result = await response.json();
  if (!response.ok || result.status !== 'success') throw new Error(result.message || 'Rute jalan tidak dapat dihitung.');
  return { ...result, points: decodePolyline6(result.geometry) };
}

function drawRealRoadRoute(route, clusterName, cityName, moda, tollPreference) {
  if (!route || !route.points || route.points.length < 2) return;
  const { data } = getCityEntry(clusterName, cityName);
  const start = route.points[0];
  const end = route.points[route.points.length - 1];
  const mid = route.points[Math.floor(route.points.length / 2)];
  const loc = data.land;
  if (originMarker) originMarker.setLatLng(start).setPopupContent(`<b>Asal: ${loc.originName}</b>`);
  if (midMarker) midMarker.setLatLng(mid).setPopupContent(`<b>Checkpoint rute</b><br>${route.distance_km} km`);
  if (destMarker) destMarker.setLatLng(end).setPopupContent(`<b>Tujuan: ${loc.destName}</b><br>Jarak jalan: ${route.distance_km} km`);
  if (routeLine) routeLine.setLatLngs(route.points).setStyle({ color: '#1d4ed8', weight: 5, dashArray: null });
  if (map) map.fitBounds(routeLine.getBounds(), { padding: [35, 35] });
  const distTag = document.getElementById('map-distance-tag');
  if (distTag) distTag.textContent = `${route.distance_km} km`;
  const wpOrigin = document.getElementById('wpOriginLabel');
  const wpMid = document.getElementById('wpMidLabel');
  const wpDest = document.getElementById('wpDestLabel');
  if (wpOrigin) wpOrigin.textContent = loc.originName;
  if (wpMid) wpMid.textContent = `Checkpoint jalan (${route.distance_km} km)`;
  if (wpDest) wpDest.textContent = loc.destName;
  const clusterLabel = document.getElementById('mapClusterLabel');
  if (clusterLabel) clusterLabel.textContent = `${cityName} • ${clusterName} • ${tollPreference === 'allow' ? 'Tol diizinkan' : 'Tanpa tol'}`;
}

function populateRouteLocationDropdowns() {
  const clusterName = document.getElementById('clusterSelect').value;
  const cityName = document.getElementById('citySelect').value;
  const { data } = getCityEntry(clusterName, cityName);
  const originSelect = document.getElementById('originSelect');
  const schoolSelect = document.getElementById('schoolSelect');
  if (!originSelect || !schoolSelect || !data || !data.land) return;

  // Isi pilihan awal agar dropdown tidak kosong saat halaman pertama dibuka.
  originSelect.innerHTML = '';
  schoolSelect.innerHTML = '';
  const originOption = document.createElement('option');
  originOption.value = 'default-origin';
  originOption.textContent = data.land.originName;
  originSelect.appendChild(originOption);

  const schoolOption = document.createElement('option');
  schoolOption.value = 'default-school';
  schoolOption.textContent = data.land.destName;
  schoolSelect.appendChild(schoolOption);
}

function setupRouteChoiceControls() {
  const mode = document.getElementById('routeModeSelect');
  const schoolFields = document.getElementById('schoolRouteFields');
  const manualFields = document.getElementById('manualDistanceFields');
  const tollFields = document.getElementById('tollFields');
  const transport = document.getElementById('transportSelect');
  const distance = document.getElementById('distanceInput');
  const sync = () => {
    const schoolMode = mode.value === 'school';
    schoolFields.classList.toggle('hidden', !schoolMode);
    manualFields.classList.toggle('hidden', schoolMode);
    distance.required = !schoolMode;
    tollFields.classList.toggle('hidden', !isRoadMotorVehicle(transport.value) || !schoolMode);
  };
  mode.addEventListener('change', sync);
  transport.addEventListener('change', sync);
  document.getElementById('clusterSelect').addEventListener('change', () => {
    populateCityDropdown(document.getElementById('clusterSelect').value);
    populateRouteLocationDropdowns();
  });
  document.getElementById('citySelect').addEventListener('change', populateRouteLocationDropdowns);
  populateRouteLocationDropdowns();
  sync();
}

function setupPredictionForm() {
  const form = document.getElementById('predictForm');
  const submitBtn = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    let jarak = parseFloat(document.getElementById('distanceInput').value);
    const moda = document.getElementById('transportSelect').value;
    const klaster = document.getElementById('clusterSelect').value;
    const kota = document.getElementById('citySelect').value;
    const customSpeed = getActiveCustomSpeed();
    const routeMode = document.getElementById('routeModeSelect').value;
    const tollPreference = document.getElementById('tollSelect').value;
    let realRoadRoute = null;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Memproses Prediksi...';

    try {
      if (routeMode === 'school' && isRoadMotorVehicle(moda)) {
        submitBtn.textContent = 'Menghitung rute jalan sebenarnya...';
        realRoadRoute = await requestRealRoadRoute(klaster, kota, tollPreference);
        jarak = Number(realRoadRoute.distance_km);
        drawRealRoadRoute(realRoadRoute, klaster, kota, moda, tollPreference);
      }
      if (routeMode === 'school' && !isRoadMotorVehicle(moda)) {
        throw new Error('Pilihan sekolah dan rute tol saat ini khusus kendaraan darat. Untuk perahu, gunakan input jarak manual.');
      }
      if (!Number.isFinite(jarak) || jarak <= 0) throw new Error('Masukkan jarak pengiriman yang valid.');
      submitBtn.textContent = 'Memproses Prediksi...';
      const response = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          delivery_distance_km: jarak,
          delivery_transport_mode: moda,
          regional_cluster: klaster,
          city_name: kota,
          custom_speed_kmh: customSpeed,
          toll_preference: routeMode === 'school' ? tollPreference : 'not_applicable'
        })
      });

      const data = await response.json();
      if (data.status === 'success') {
        const pred = data.prediction;
        const minutes = Number(pred.transit_time_minutes);
        const safeCity = pred.city_name || kota;
        const safeRouteType = pred.route_type || getRouteType(moda);
        const safeSpeed = pred.speed_kmh ?? Number((jarak / (minutes / 60)).toFixed(1));
        const safeDatasetSpeed = pred.dataset_avg_speed_kmh ?? (datasetAvgSpeeds[moda] || 17.0);
        const routeTagClass = safeRouteType === 'Perairan / Laut' ? 'tag-marine' : 'tag-slate';
        const speedSourceText = pred.is_custom_speed
          ? `Kecepatan: ${safeSpeed} km/jam (Pilihan Manual)`
          : `Kecepatan: ${safeSpeed} km/jam (Dataset: ${safeDatasetSpeed} km/jam)`;

        const box = document.getElementById('predictionResult');
        box.classList.remove('hidden');
        document.getElementById('resultMinutes').textContent = `${minutes} menit`;

        const badge = document.getElementById('resultBadge');
        badge.className = `badge ${pred.badge_class}`;
        badge.textContent = `Risiko ${pred.risk_level}`;

        const locChip = document.getElementById('resultLocationChip');
        const routeTypeEl = document.getElementById('resultRouteType');
        const speedEl = document.getElementById('resultSpeed');
        if (locChip) locChip.textContent = `Lokasi: ${safeCity}`;
        if (routeTypeEl) routeTypeEl.textContent = `Jalur: ${safeRouteType}`;
        if (speedEl) speedEl.textContent = speedSourceText;

        document.getElementById('resultRecommendation').textContent = pred.recommendation;

        if (realRoadRoute) {
          drawRealRoadRoute(realRoadRoute, klaster, safeCity, moda, tollPreference);
          const routeTypeEl = document.getElementById('resultRouteType');
          if (routeTypeEl) routeTypeEl.textContent = `Jalur: Darat • ${tollPreference === 'allow' ? 'Tol diizinkan' : 'Tanpa tol'}`;
        } else {
          updateMap(jarak, klaster, safeCity, moda, safeSpeed, minutes);
        }

        await loadHistory();
      } else {
        alert('Terjadi kesalahan: ' + data.message);
      }
    } catch (err) {
      alert('Gagal terhubung ke server Flask: ' + err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Prediksi Waktu Transit';
    }
  });
}