/* Portal WebGIS Café Dois Irmãos — dados GeoJSON mantidos na pasta ../GeoJSON. */
(function () {
  'use strict';

  const PROJECTIONS = {
    'EPSG:31983': '+proj=utm +zone=23 +south +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs',
    'EPSG:5880': '+proj=poly +lat_0=0 +lon_0=-54 +x_0=5000000 +y_0=10000000 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs'
  };

  const layers = [
    { id: 'limite', group: 'area', name: 'Limite da propriedade', file: 'limite.geojson', color: '#b7802e', kind: 'polygon', initial: true, fillOpacity: 0.08, weight: 3 },
    { id: 'ponto_rep', group: 'area', name: 'Ponto de referência', file: 'ponto_rep.geojson', color: '#274b38', kind: 'point', initial: false, radius: 7 },
    { id: 'inconfidentes', group: 'area', name: 'Município de Inconfidentes', file: 'inconfidentes.geojson', color: '#f70b0b', kind: 'polygon', initial: false, fillOpacity: 0.025, weight: 1.5 },
    { id: 'talhao1', group: 'talhoes', name: 'Talhão 1', file: 'talhao1.geojson', color: '#71966e', kind: 'polygon', initial: false, fillOpacity: 0.14, weight: 2 },
    { id: 'talhao2', group: 'talhoes', name: 'Talhão 2', file: 'talhao2.geojson', color: '#88a766', kind: 'polygon', initial: false, fillOpacity: 0.14, weight: 2 },
    { id: 'talhao3', group: 'talhoes', name: 'Talhão 3', file: 'talhao3.geojson', color: '#b1a058', kind: 'polygon', initial: false, fillOpacity: 0.14, weight: 2 },
    { id: 'Talhao4', group: 'talhoes', name: 'Talhão 4', file: 'Talhao4.geojson', color: '#bb8659', kind: 'polygon', initial: false, fillOpacity: 0.14, weight: 2 },
    { id: 'Talhao5', group: 'talhoes', name: 'Talhão 5', file: 'Talhao5.geojson', color: '#8f795e', kind: 'polygon', initial: false, fillOpacity: 0.14, weight: 2 },
    { id: 'catuai-vermelho', group: 'cultivares', name: 'Catuaí Vermelho', file: 'catuai vermelho.geojson', color: '#b7383e', kind: 'point', initial: false, radius: 4.2 },
    { id: 'catuai-vermelho-antiga', group: 'cultivares', name: 'Catuaí Vermelho Antiga', file: 'catuai vermelho antiga.geojson', color: '#762c3c', kind: 'point', initial: false, radius: 4.2 },
    { id: 'catuai-vermelho-nova', group: 'cultivares', name: 'Catuaí Vermelho Nova', file: 'catuai vermelho nova.geojson', color: '#df6657', kind: 'point', initial: false, radius: 4.2 },
    { id: 'catuai-vermelho2', group: 'cultivares', name: 'Catuaí Vermelho 2', file: 'catuai vermelho2.geojson', color: '#a64d64', kind: 'point', initial: false, radius: 4.2 },
    { id: 'catui-amarelo', group: 'cultivares', name: 'Catuaí Amarelo', file: 'catui amarelo.geojson', color: '#d6a92e', kind: 'point', initial: false, radius: 4.2 },
    { id: 'novo-mundo', group: 'cultivares', name: 'Novo Mundo', file: 'novo mundo.geojson', color: '#43735b', kind: 'point', initial: false, radius: 4.2 },
    { id: 'obata', group: 'cultivares', name: 'Obatã', file: 'obata.geojson', color: '#765c91', kind: 'point', initial: false, radius: 4.2 }
  ];

  const baseLayers = {
    ruas: L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }),
    satelite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19,
      attribution: 'Tiles &copy; Esri &mdash; Sources: Esri, Maxar, Earthstar Geographics, and the GIS User Community'
    })
  };
  const map = L.map('map', { zoomControl: false, preferCanvas: true, minZoom: 3, maxZoom: 21 }).setView([-22.31, -46.33], 15);
  baseLayers.ruas.addTo(map);
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  L.control.scale({ imperial: false, position: 'bottomleft', maxWidth: 100 }).addTo(map);
  proj4.defs('EPSG:31983', PROJECTIONS['EPSG:31983']);
  proj4.defs('EPSG:5880', PROJECTIONS['EPSG:5880']);

  const layerData = new Map();
  let selected = null;
  let activeBase = 'ruas';
  let readyCount = 0;
  let failedCount = 0;
  const totalFeatures = { count: 0 };
  const $ = (selector, parent) => (parent || document).querySelector(selector);
  const $$ = (selector, parent) => Array.from((parent || document).querySelectorAll(selector));

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  }

  function displayValue(value) {
    if (value === null || value === undefined || value === '') return '—';
    if (typeof value === 'number') return Number.isInteger(value) ? value.toLocaleString('pt-BR') : value.toLocaleString('pt-BR', { maximumFractionDigits: 5 });
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  function labelForProperty(key) {
    const labels = {
      nome: 'Identificação', Name: 'Identificação', descriptio: 'Descrição', area: 'Área (ha)', AREA_KM2: 'Área (km²)', gli: 'Índice GLI',
      fid: 'ID do ponto', id: 'ID', CD_MUN: 'Código do município', NM_MUN: 'Município', NM_UF: 'Estado', SIGLA_UF: 'UF',
      CD_UF: 'Código do estado', NM_REGIAO: 'Região', begin: 'Início', end: 'Fim', altitudeMo: 'Altitude', tessellate: 'Tesselagem',
      extrude: 'Extrusão', visibility: 'Visibilidade', drawOrder: 'Ordem de desenho', icon: 'Ícone', timestamp: 'Data e hora'
    };
    return labels[key] || key.replace(/_/g, ' ');
  }

  function getCRS(collection) {
    const name = collection && collection.crs && collection.crs.properties && collection.crs.properties.name;
    if (!name) return 'EPSG:4326';
    const code = String(name).match(/(?:EPSG(?::|::|\/|\/0\/)|::)(\d+)$/i);
    return code ? `EPSG:${code[1]}` : 'EPSG:4326';
  }

  function transformCoordinates(value, source) {
    if (!Array.isArray(value)) return value;
    if (value.length >= 2 && typeof value[0] === 'number' && typeof value[1] === 'number') {
      const output = source === 'EPSG:4326' ? [value[0], value[1]] : proj4(source, 'EPSG:4326', [value[0], value[1]]);
      if (value.length > 2) output.push(...value.slice(2));
      return output;
    }
    return value.map(part => transformCoordinates(part, source));
  }

  function transformCollection(collection) {
    const source = getCRS(collection);
    if (source !== 'EPSG:4326' && !PROJECTIONS[source]) throw new Error(`Sistema de coordenadas sem definição: ${source}`);
    return {
      ...collection,
      crs: undefined,
      features: (collection.features || []).map(feature => {
        const geometry = feature.geometry;
        if (!geometry) return feature;
        const transformedGeometry = geometry.type === 'GeometryCollection'
          ? { ...geometry, geometries: (geometry.geometries || []).map(g => ({ ...g, coordinates: transformCoordinates(g.coordinates, source) })) }
          : { ...geometry, coordinates: transformCoordinates(geometry.coordinates, source) };
        return { ...feature, geometry: transformedGeometry };
      })
    };
  }

  function featureCount(collection) {
    return (collection.features || []).reduce((sum, feature) => {
      const geometry = feature.geometry;
      if (!geometry) return sum;
      if (geometry.type === 'MultiPoint') return sum + (geometry.coordinates || []).length;
      return sum + 1;
    }, 0);
  }

  function geometryStyle(config) {
    return { color: config.color, weight: config.weight || 2, opacity: 0.95, fillColor: config.color, fillOpacity: config.fillOpacity || 0.12, lineJoin: 'round' };
  }

  function pointStyle(config) {
    return {
      radius: config.radius || 4.5,
      color: '#ffffff',
      weight: 1,
      opacity: 1,
      fillColor: config.color,
      fillOpacity: 0.92
    };
  }

  function makeLayer(config, collection) {
    const geoJson = L.geoJSON(collection, {
      style: () => geometryStyle(config),
      pointToLayer: (_feature, latlng) => L.circleMarker(latlng, pointStyle(config)),
      onEachFeature: (feature, featureLayer) => {
        featureLayer.on('click', event => {
          if (selected && selected.layer && selected.layer.setStyle) selected.layer.setStyle(selected.originalStyle);
          const originalStyle = featureLayer.options && featureLayer.setStyle ? { ...featureLayer.options } : null;
          selected = { config, feature, layer: featureLayer, originalStyle };
          if (featureLayer.setStyle) featureLayer.setStyle({ color: '#183d31', weight: 4, fillColor: '#e8bd64', fillOpacity: 0.3, radius: (config.radius || 4.5) + 2 });
          if (event && event.latlng) $('#map-coordinate strong').textContent = `${event.latlng.lat.toFixed(5)}, ${event.latlng.lng.toFixed(5)}`;
          showFeature(config, feature, featureLayer);
        });
      }
    });
    return geoJson;
  }

  function buildLayerRows() {
    const groupTitles = { area: 'ÁREA E CONTEXTO', talhoes: 'TALHÕES', cultivares: 'CULTIVARES' };
    layers.forEach(config => {
      const list = $(`[data-layer-list="${config.group}"]`);
      const row = document.createElement('div');
      row.className = `layer-row ${config.kind === 'polygon' ? 'is-polygon' : ''}`;
      row.dataset.layerId = config.id;
      row.dataset.searchText = `${config.name} ${groupTitles[config.group]}`.toLocaleLowerCase('pt-BR');
      row.innerHTML = `<input class="layer-checkbox" type="checkbox" aria-label="Ativar camada ${escapeHTML(config.name)}" ${config.initial ? 'checked' : ''}>
        <span class="layer-swatch" style="background:${config.color}"></span><span class="layer-name">${escapeHTML(config.name)}</span>
        <span class="layer-meta" data-layer-count="${escapeHTML(config.id)}">…</span>
        <button class="layer-focus" type="button" title="Enquadrar ${escapeHTML(config.name)}" aria-label="Enquadrar ${escapeHTML(config.name)}"><svg viewBox="0 0 20 20"><path d="M7 3H3v4m10-4h4v4M3 13v4h4m10-4v4h-4"/></svg></button>`;
      const checkbox = $('.layer-checkbox', row);
      checkbox.addEventListener('change', () => setLayerVisible(config, checkbox.checked));
      $('.layer-focus', row).addEventListener('click', () => fitLayer(config.id));
      list.appendChild(row);
    });
  }

  function setLayerVisible(config, visible) {
    const data = layerData.get(config.id);
    if (!data) return;
    const checkbox = $(`[data-layer-id="${CSS.escape(config.id)}"] .layer-checkbox`);
    if (checkbox) checkbox.checked = visible;
    if (visible && !map.hasLayer(data.layer)) data.layer.addTo(map);
    if (!visible && map.hasLayer(data.layer)) map.removeLayer(data.layer);
    if (!visible && selected && selected.config.id === config.id) closeFeature();
    updateGroupToggles();
    updateMapSummary();
  }

  function updateGroupToggles() {
    $$('[data-group-toggle]').forEach(toggle => {
      const groupId = toggle.dataset.groupToggle;
      const boxes = $$(`[data-layer-list="${CSS.escape(groupId)}"] .layer-checkbox`);
      const checked = boxes.filter(box => box.checked).length;
      toggle.checked = checked === boxes.length && boxes.length > 0;
      toggle.indeterminate = checked > 0 && checked < boxes.length;
      toggle.disabled = boxes.length === 0;
    });
  }

  function updateMapSummary() {
    const visible = layers.filter(config => {
      const data = layerData.get(config.id);
      return data && map.hasLayer(data.layer);
    });
    $('#visible-layer-count').textContent = `${visible.length} ${visible.length === 1 ? 'ativa' : 'ativas'}`;
    const legend = $('#legend-items');
    legend.innerHTML = visible.length
      ? visible.map(config => `<span class="legend-entry"><i class="legend-chip ${config.kind === 'polygon' ? 'is-polygon' : ''}" style="background:${config.color}"></i>${escapeHTML(config.name)}</span>`).join('')
      : '<span class="legend-empty">Ative uma camada para começar</span>';
    const pointCount = visible.reduce((sum, config) => sum + (layerData.get(config.id)?.count || 0), 0);
    $('#footer-summary').textContent = `${visible.length} ${visible.length === 1 ? 'camada ativa' : 'camadas ativas'} · ${pointCount.toLocaleString('pt-BR')} ${pointCount === 1 ? 'elemento visível' : 'elementos visíveis'}`;
  }

  function fitLayer(id) {
    const data = layerData.get(id);
    if (!data || !data.layer.getBounds || !data.layer.getBounds().isValid()) return;
    map.fitBounds(data.layer.getBounds(), { padding: [60, 60], maxZoom: 19, animate: true });
  }

  function fitVisibleLayers() {
    const visible = layers.map(config => layerData.get(config.id)).filter(data => data && map.hasLayer(data.layer));
    const bounds = visible.reduce((result, data) => {
      const next = data.layer.getBounds && data.layer.getBounds();
      return next && next.isValid() ? result.extend(next) : result;
    }, L.latLngBounds([]));
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [60, 60], maxZoom: 19, animate: true });
  }

  function closeFeature() {
    if (selected && selected.layer && selected.layer.setStyle && selected.originalStyle) selected.layer.setStyle(selected.originalStyle);
    selected = null;
    $('#feature-card').hidden = true;
  }

  function featureTitle(config, feature) {
    const properties = feature.properties || {};
    return properties.nome || properties.Name || properties.NM_MUN || config.name;
  }

  function showFeature(config, feature, featureLayer) {
    const properties = feature.properties || {};
    $('#feature-layer-name').textContent = config.name.toLocaleUpperCase('pt-BR');
    $('#feature-title').textContent = featureTitle(config, feature);
    const host = $('#feature-properties');
    const rows = Object.entries(properties).filter(([, value]) => value !== null && value !== undefined && value !== '');
    host.innerHTML = rows.length
      ? rows.map(([key, value]) => `<div class="property-row"><span class="property-label">${escapeHTML(labelForProperty(key))}</span><span class="property-value">${escapeHTML(displayValue(value))}</span></div>`).join('')
      : '<div class="property-row"><span class="property-label">Atributos</span><span class="property-value">Sem atributos preenchidos</span></div>';
    $('#feature-card').hidden = false;
    $('#feature-zoom').onclick = () => {
      if (featureLayer.getBounds && featureLayer.getBounds().isValid()) map.fitBounds(featureLayer.getBounds(), { padding: [90, 90], maxZoom: 19 });
      else if (featureLayer.getLatLng) map.flyTo(featureLayer.getLatLng(), Math.max(map.getZoom(), 18));
    };
  }

  async function loadLayer(config) {
    const response = await fetch(`../GeoJSON/${encodeURIComponent(config.file)}`);
    if (!response.ok) throw new Error(`Falha ao ler ${config.file} (${response.status})`);
    const sourceCollection = await response.json();
    const collection = transformCollection(sourceCollection);
    const layer = makeLayer(config, collection);
    const count = featureCount(collection);
    layerData.set(config.id, { layer, count, sourceCRS: getCRS(sourceCollection) });
    totalFeatures.count += count;
    const row = $(`[data-layer-id="${CSS.escape(config.id)}"]`);
    if (row) {
      $(`[data-layer-count="${CSS.escape(config.id)}"]`, row).textContent = count.toLocaleString('pt-BR');
      row.classList.add('is-loaded');
    }
    if (config.initial) layer.addTo(map);
    readyCount += 1;
    updateGroupToggles();
    return { config, layer, count };
  }

  function setStatus() {
    const status = $('#data-status');
    const label = $('.data-status span', status);
    if (readyCount + failedCount < layers.length) {
      label.textContent = `Carregando ${readyCount + failedCount}/${layers.length}`;
      return;
    }
    status.classList.remove('is-error');
    if (failedCount) {
      status.classList.add('is-error');
      label.textContent = `${failedCount} camada(s) indisponível(is)`;
    } else {
      status.classList.add('is-ready');
      label.textContent = `${readyCount} camadas carregadas`;
    }
    $('#map-loading').classList.add('is-hidden');
    $('#footer-summary').textContent = `${readyCount} camadas · ${totalFeatures.count.toLocaleString('pt-BR')} elementos disponíveis`;
    updateMapSummary();
    const property = layerData.get('limite');
    if (property) {
      const bounds = property.layer.getBounds();
      if (bounds.isValid()) map.fitBounds(bounds, { padding: [100, 100], maxZoom: 18 });
    }
  }

  function filterLayers(term) {
    const normalized = term.trim().toLocaleLowerCase('pt-BR');
    $$('.layer-row').forEach(row => { row.hidden = normalized && !row.dataset.searchText.includes(normalized); });
    $$('.layer-group').forEach(group => {
      const visibleRows = $$('.layer-row', group).some(row => !row.hidden);
      group.hidden = !visibleRows;
    });
  }

  function installEvents() {
    $$('input[name="basemap"]').forEach(input => input.addEventListener('change', () => {
      if (!input.checked || input.value === activeBase) return;
      map.removeLayer(baseLayers[activeBase]);
      activeBase = input.value;
      baseLayers[activeBase].addTo(map);
      baseLayers[activeBase].bringToBack();
      $$('[data-basemap-card]').forEach(card => card.classList.toggle('is-selected', card.dataset.basemapCard === activeBase));
    }));
    $$('[data-group-toggle]').forEach(toggle => toggle.addEventListener('change', () => {
      const groupId = toggle.dataset.groupToggle;
      layers.filter(config => config.group === groupId).forEach(config => setLayerVisible(config, toggle.checked));
    }));
    $('#layer-search').addEventListener('input', event => filterLayers(event.target.value));
    $('#fit-visible').addEventListener('click', fitVisibleLayers);
    $('#print-map').addEventListener('click', () => window.print());
    $('#close-feature').addEventListener('click', closeFeature);
    $('#open-sidebar').addEventListener('click', () => $('#sidebar').classList.add('is-open'));
    $('#close-sidebar').addEventListener('click', () => $('#sidebar').classList.remove('is-open'));
    document.addEventListener('keydown', event => {
      if (event.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        event.preventDefault();
        $('#layer-search').focus();
      }
      if (event.key === 'Escape') {
        $('#sidebar').classList.remove('is-open');
        closeFeature();
      }
    });
    map.on('mousemove', event => {
      $('#map-coordinate strong').textContent = `${event.latlng.lat.toFixed(5)}, ${event.latlng.lng.toFixed(5)}`;
    });
    map.on('mouseout', () => { $('#map-coordinate strong').textContent = '—'; });
  }

  buildLayerRows();
  installEvents();
  updateGroupToggles();
  updateMapSummary();

  Promise.allSettled(layers.map(loadLayer)).then(results => {
    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        failedCount += 1;
        const config = layers[index];
        const row = $(`[data-layer-id="${CSS.escape(config.id)}"]`);
        if (row) {
          row.classList.add('is-error');
          $(`[data-layer-count="${CSS.escape(config.id)}"]`, row).textContent = 'erro';
          const checkbox = $('.layer-checkbox', row);
          checkbox.checked = false;
          checkbox.disabled = true;
        }
        console.error(result.reason);
      }
    });
    setStatus();
    map.invalidateSize();
  });

  window.addEventListener('resize', () => map.invalidateSize());
})();
