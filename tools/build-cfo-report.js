// CFO executive report generator for ContosoFinance.Report (Overview, Budget Variance, Product Detail + EigenXBoardroom theme).
// Implements the approved design contract in _brief/report-spec.md. Writes PBIR JSON only; model measures live in the semantic model.
// Usage (from repo root):  node tools/build-cfo-report.js ContosoFinance.Report
//   then: powerbi-report-author validate ContosoFinance.Report
// Note: each run writes a new cache-busted theme file name (EigenXBoardroom-<hex>.json).
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const REPORT = path.resolve(process.argv[2]);
const DEF = path.join(REPORT, 'definition');
const PAGES = path.join(DEF, 'pages');

const VSCHEMA = 'https://developer.microsoft.com/json-schemas/fabric/item/report/definition/visualContainer/2.15.0/schema.json';
const PSCHEMA = 'https://developer.microsoft.com/json-schemas/fabric/item/report/definition/page/2.1.0/schema.json';

// ---------- palette / fonts (approved Eigen X palette only) ----------
const NAVY = '#1D5185', SKY = '#0D99FF', BLUE = '#4472C4', GREY = '#A5A5A5', AMBER = '#FFC000', ORANGE = '#ED7D31', WHITE = '#FFFFFF';
const HEAD_FONT = 'Gill Sans MT';
const BODY_FONT = 'Roboto';

// ---------- expression helpers ----------
const lit = (v) => ({ expr: { Literal: { Value: v } } });
const str = (s) => lit(`'${String(s).replace(/'/g, "''")}'`);
const num = (n) => lit(`${n}D`);
const int = (n) => lit(`${n}L`);
const bool = (b) => lit(b ? 'true' : 'false');
const color = (hex) => ({ solid: { color: str(hex) } });
const M = (name) => ({ Measure: { Expression: { SourceRef: { Entity: '_Measures' } }, Property: name } });
const C = (t, c) => ({ Column: { Expression: { SourceRef: { Entity: t } }, Property: c } });
const ref = (f) => (f.Measure ? `_Measures.${f.Measure.Property}` : `${f.Column.Expression.SourceRef.Entity}.${f.Column.Property}`);
const prop = (f) => (f.Measure ? f.Measure.Property : f.Column.Property);
const proj = (x) => { const [f, dn] = Array.isArray(x) ? x : [x]; const p = { field: f, queryRef: ref(f), nativeQueryRef: prop(f) }; if (dn) p.displayName = dn; return p; };
const N = (f, name) => [f, name];
const role = (...fields) => ({ projections: fields.map(proj) });
const id20 = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 20);
const id24 = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 24);

// Visual-container chrome shared by data visuals: title + alt text + explicit padding.
function vco({ title, alt, padding = 8, hideTitle = false }) {
  const o = {
    padding: [{ properties: { top: num(padding), bottom: num(padding), left: num(padding), right: num(padding) } }],
    general: [{ properties: { altText: str(alt) } }],
  };
  o.subTitle = [{ properties: { show: bool(false) } }];
  if (hideTitle) o.title = [{ properties: { show: bool(false) } }];
  else o.title = [{ properties: { show: bool(true), text: str(title), fontColor: color(NAVY), fontSize: num(13), fontFamily: str(`${HEAD_FONT}, Segoe UI, sans-serif`) } }];
  return o;
}

// One-line alt text for every visual (screen readers announce this instead of the visual type).
const ALT = {
  'overview/page_title': 'Page title: are we on plan? Sales, margin and budget at a glance.',
  'overview/data_through': 'Data currency note stating the last date with actual sales.',
  'overview/page_nav': 'Page tabs to switch between the Overview, Budget variance and Product detail pages.',
  'overview/year_slicer': 'Year filter, synced across the three CFO pages.',
  'overview/region_slicer': 'Region filter, synced across the three CFO pages.',
  'overview/kpi_sales': 'Total sales with growth versus the prior year to date.',
  'overview/kpi_margin': 'Gross margin percent with the change in points versus the prior year to date.',
  'overview/kpi_variance': 'Sales minus budget to date, with the variance as a percent of budget.',
  'overview/kpi_orders': 'Number of orders with the average order value.',
  'overview/sales_vs_budget_trend': 'Line chart of monthly actual sales (solid) against budget (dashed) for the selected year.',
  'overview/variance_by_region': 'Bar chart of sales minus budget to date by region, largest shortfall first.',
  'overview/category_scorecard': 'Table of sales, growth, margin and budget variance by product category; right-click a category to drill through.',
  'budget/page_title': 'Page title: where and when are we off plan, and is the gap closing?',
  'budget/data_through': 'Data currency note stating the last date with actual sales.',
  'budget/page_nav': 'Page tabs to switch between the Overview, Budget variance and Product detail pages.',
  'budget/year_slicer': 'Year filter, synced across the three CFO pages.',
  'budget/region_slicer': 'Region filter, synced across the three CFO pages.',
  'budget/kpi_actual': 'Actual sales with budget to date.',
  'budget/kpi_variance': 'Sales minus budget to date, with the variance as a percent of budget.',
  'budget/kpi_regions_below': 'Number of regions below budget to date, with the cumulative year-to-date gap.',
  'budget/kpi_remaining': 'Sales still needed to reach the full-year budget, with the full-year budget.',
  'budget/monthly_variance': 'Column chart of each month\'s sales minus budget, blue when ahead and orange when behind.',
  'budget/variance_matrix': 'Matrix of budget variance percent by region and product category, with up or down arrows.',
  'budget/region_bridge': 'Waterfall chart showing how each region\'s variance adds up to the total budget gap.',
  'product/page_title': 'Page title: which products drive sales and margin, and which are slipping?',
  'product/back_button': 'Back button that returns to the page you drilled through from.',
  'product/data_through': 'Data currency note stating the last date with actual sales.',
  'product/page_nav': 'Page tabs to switch between the Overview, Budget variance and Product detail pages.',
  'product/year_slicer': 'Year filter, synced across the three CFO pages.',
  'product/region_slicer': 'Region filter, synced across the three CFO pages.',
  'product/segment_slicer': 'Customer segment filter for this page.',
  'product/kpi_sales': 'Total sales for the products in view with growth versus the prior year to date.',
  'product/kpi_margin': 'Gross margin dollars with the gross margin percent.',
  'product/kpi_margin_delta': 'Change in gross margin percent in points versus the prior year to date.',
  'product/kpi_aov': 'Average order value with the number of orders.',
  'product/subcategory_quadrant': 'Scatter chart of subcategory sales against gross margin percent, with a dashed 35% margin target line.',
  'product/brand_growth': 'Bar chart of sales versus prior year to date by brand, largest brand first.',
  'product/product_matrix': 'Matrix of sales, growth, margin, a 12-month sparkline and margin versus target by subcategory and product.',
};

let z = 0;
function visual(page, key, pos, body) {
  z += 1000;
  const alt = ALT[`${page}/${key}`];
  if (!alt) throw new Error(`No alt text for ${page}/${key}`);
  body.visualContainerObjects = body.visualContainerObjects || {};
  body.visualContainerObjects.general = [{ properties: { altText: str(alt) } }];
  for (const k of ['x', 'y', 'w', 'h']) if (pos[k] % 16 !== 0) throw new Error(`${page}/${key} ${k}=${pos[k]} is off the 16px grid`);
  return {
    $schema: VSCHEMA,
    name: id20(`${page}/${key}`),
    position: { x: pos.x, y: pos.y, z, height: pos.h, width: pos.w, tabOrder: z },
    visual: body,
  };
}

// ---------- layout (1920x1080, margin 32, gutter 24, 8px snap) ----------
const L = {
  title: { x: 48, y: 32, w: 1200, h: 48 },
  nav: { x: 48, y: 80, w: 512, h: 32 },
  navWithBack: { x: 160, y: 80, w: 512, h: 32 },
  back: { x: 48, y: 80, w: 96, h: 32 },
  dataThrough: { x: 1024, y: 80, w: 224, h: 32 },
  filters: { x: 1264, w: 608, y: 32, h: 80 },
  kpi: (i) => ({ x: 48 + i * 464, y: 144, w: 432, h: 144 }),
  leftTop: { x: 48, y: 320, w: 1024, h: 352 },
  rightTop: { x: 1104, y: 320, w: 768, h: 352 },
  leftBottom: { x: 48, y: 704, w: 1024, h: 336 },
  rightTall: { x: 1104, y: 320, w: 768, h: 720 },
  halfLeft: { x: 48, y: 320, w: 896, h: 352 },
  halfRight: { x: 976, y: 320, w: 896, h: 352 },
  fullBottom: { x: 48, y: 704, w: 1824, h: 336 },
};
// Every x, y, width and height is a multiple of 16 (checked in main()).
function filterSlot(i, of) {
  const gap = of === 2 ? 32 : 16;
  const w = (L.filters.w - (of - 1) * gap) / of;
  return { x: L.filters.x + i * (w + gap), y: L.filters.y, w, h: L.filters.h };
}

// ---------- building blocks ----------
function titleBox(page, text) {
  return visual(page, 'page_title', L.title, {
    visualType: 'textbox',
    objects: {
      general: [{ properties: { paragraphs: [{ textRuns: [{ value: text, textStyle: { fontFamily: `${HEAD_FONT}, Segoe UI, sans-serif`, fontSize: '20pt', color: NAVY, fontWeight: 'bold' } }], horizontalTextAlignment: 'left' }] } }],
    },
    visualContainerObjects: {
      background: [{ properties: { show: bool(false) } }],
      border: [{ properties: { show: bool(false) } }],
      padding: [{ properties: { top: num(0), bottom: num(0), left: num(0), right: num(0) } }],
    },
  });
}

const LEGACY_PAGES = ['b4ce5ba7afdd5926f90e', '04dcea2800eb3ff5d497'];

function pageNav(page, pos) {
  return visual(page, 'page_nav', pos, {
    visualType: 'pageNavigator',
    objects: {
      pages: [
        { properties: { showHiddenPages: bool(false), showTooltipPages: bool(false), showByDefault: bool(true) } },
        ...LEGACY_PAGES.map((id) => ({ properties: { showPage: bool(false) }, selector: { id } })),
      ],
      text: [
        { properties: { show: bool(true) } },
        { properties: { fontFamily: str(`${BODY_FONT}, Segoe UI, sans-serif`), fontSize: num(10), fontColor: color(NAVY) }, selector: { id: 'default' } },
        { properties: { fontColor: color(WHITE), bold: bool(true) }, selector: { id: 'selected' } },
      ],
      fill: [
        { properties: { show: bool(true) } },
        { properties: { fillColor: color(WHITE) }, selector: { id: 'default' } },
        { properties: { fillColor: color(NAVY) }, selector: { id: 'selected' } },
      ],
      outline: [
        { properties: { show: bool(true) } },
        { properties: { lineColor: color(NAVY) }, selector: { id: 'default' } },
      ],
    },
    visualContainerObjects: {
      background: [{ properties: { show: bool(false) } }],
      border: [{ properties: { show: bool(false) } }],
      padding: [{ properties: { top: num(0), bottom: num(0), left: num(0), right: num(0) } }],
      title: [{ properties: { show: bool(false) } }],
      general: [{ properties: { altText: str('Page navigation: Overview, Budget Variance, Product Detail and the two earlier analysis pages') } }],
    },
  });
}

function dataThrough(page) {
  return visual(page, 'data_through', L.dataThrough, {
    visualType: 'cardVisual',
    query: { queryState: { Data: role(M('Actuals Through Label')) } },
    objects: {
      value: [{ properties: { fontSize: num(11), fontColor: color(NAVY), bold: bool(false), fontFamily: str(`${BODY_FONT}, Segoe UI, sans-serif`), horizontalAlignment: str('left') }, selector: { id: 'default' } }],
      label: [{ properties: { show: bool(false) }, selector: { id: 'default' } }],
      padding: [{ properties: { paddingUniform: num(0) }, selector: { id: 'default' } }],
      layout: [{ properties: { paddingUniform: num(0) }, selector: { id: 'default' } }],
      outline: [{ properties: { show: bool(false) }, selector: { id: 'default' } }],
    },
    visualContainerObjects: {
      background: [{ properties: { show: bool(false) } }],
      border: [{ properties: { show: bool(false) } }],
      padding: [{ properties: { top: num(0), bottom: num(0), left: num(0), right: num(0) } }],
      title: [{ properties: { show: bool(false) } }],
    },
  });
}

function backButton(page) {
  return visual(page, 'back_button', L.back, {
    visualType: 'actionButton',
    objects: {
      text: [
        { properties: { show: bool(true) } },
        { properties: { text: str('Back'), fontSize: num(10), fontColor: color(NAVY), fontFamily: str(`${BODY_FONT}, Segoe UI, sans-serif`), horizontalAlignment: str('center') }, selector: { id: 'default' } },
      ],
      icon: [
        { properties: { show: bool(true) } },
        { properties: { shapeType: str('back'), placement: str('left'), lineColor: color(NAVY) }, selector: { id: 'default' } },
      ],
      fill: [
        { properties: { show: bool(true) } },
        { properties: { fillColor: color(WHITE) }, selector: { id: 'default' } },
      ],
      outline: [
        { properties: { show: bool(true) } },
        { properties: { lineColor: color(NAVY) }, selector: { id: 'default' } },
      ],
    },
    visualContainerObjects: {
      background: [{ properties: { show: bool(false) } }],
      border: [{ properties: { show: bool(false) } }],
      padding: [{ properties: { top: num(0), bottom: num(0), left: num(0), right: num(0) } }],
      visualLink: [{ properties: { show: bool(true), type: str('Back'), tooltip: str('Back to the page you drilled from') } }],
      general: [{ properties: { altText: str('Back button: returns to the page you drilled through from') } }],
    },
    drillFilterOtherVisuals: true,
  });
}

function slicer(page, key, field, header, pos, { year = false, sync } = {}) {
  const objects = {
    data: [{ properties: { mode: str('Dropdown') } }],
    header: [{ properties: { show: bool(true), text: str(header) } }],
  };
  if (year) {
    objects.selection = [{ properties: { singleSelect: bool(true), strictSingleSelect: bool(true) } }];
    objects.general = [{
      properties: {
        filter: {
          filter: {
            Version: 2,
            From: [{ Name: 'd', Entity: 'Date', Type: 0 }],
            Where: [{ Condition: { In: { Expressions: [{ Column: { Expression: { SourceRef: { Source: 'd' } }, Property: 'Year' } }], Values: [[{ Literal: { Value: '2026L' } }]] } } }],
          },
        },
      },
    }];
  }
  const body = {
    visualType: 'slicer',
    query: { queryState: { Values: role(field) } },
    objects,
    visualContainerObjects: {
      padding: [{ properties: { top: num(8), bottom: num(8), left: num(8), right: num(8) } }],
      general: [{ properties: { altText: str(`${header} filter`) } }],
    },
  };
  if (sync) body.syncGroup = { groupName: sync, fieldChanges: true, filterChanges: true };
  return visual(page, key, pos, body);
}

function kpiCard(page, key, slot, { value, label, refMeasure, refTitle, accent, alt }) {
  const refSel = { data: [{ dataViewWildcard: { matchingOption: 0 } }], metadata: `_Measures.${value}`, id: `refLabel_${id20(key)}` };
  return visual(page, key, L.kpi(slot), {
    visualType: 'cardVisual',
    query: { queryState: { Data: role(M(value)) } },
    objects: {
      value: [{ properties: { fontSize: num(28), fontColor: color(NAVY), fontFamily: str(`${BODY_FONT}, Segoe UI, sans-serif`) }, selector: { id: 'default' } }],
      label: [{ properties: { show: bool(true), text: str(label), fontSize: num(12), fontColor: color(NAVY), fontFamily: str(`${HEAD_FONT}, Segoe UI, sans-serif`) }, selector: { id: 'default' } }],
      padding: [{ properties: { paddingUniform: num(8) }, selector: { id: 'default' } }],
      layout: [{ properties: { paddingUniform: num(0) }, selector: { id: 'default' } }],
      outline: [{ properties: { show: bool(false) }, selector: { id: 'default' } }],
      accentBar: [{ properties: { show: bool(true), position: str('Left'), width: num(6), color: color(accent) }, selector: { id: 'default' } }],
      referenceLabel: [{ properties: { value: { expr: M(refMeasure) } }, selector: refSel }],
      referenceLabelTitle: [
        { properties: { show: bool(true), titleContentType: str('custom'), titleText: str(refTitle), titleFontSize: num(11), titleFontColor: color(NAVY) }, selector: refSel },
        { properties: { titleContentType: str('custom') }, selector: { metadata: refSel.metadata, id: refSel.id } },
      ],
      referenceLabelValue: [{ properties: { show: bool(true), valueFontSize: num(11), valueFontColor: color(NAVY), valueBold: bool(true) }, selector: refSel }],
      referenceLabelLayout: [{ properties: { position: str('below'), arrangement: str('rows') } }],
    },
    visualContainerObjects: {
      padding: [{ properties: { top: num(8), bottom: num(8), left: num(8), right: num(8) } }],
      spacing: [{ properties: { customizeSpacing: bool(true), verticalSpacing: num(2) } }],
      title: [{ properties: { show: bool(false) } }],
      general: [{ properties: { altText: str(alt) } }],
    },
  });
}

const sortBy = (field, dir) => ({ sort: [{ field, direction: dir }], isDefaultSort: false });
const fillByMeasureColor = (target) => ({
  properties: { fill: { solid: { color: { expr: M('Variance Color') } } } },
  selector: target ? { data: [{ dataViewWildcard: { matchingOption: 1 } }], metadata: target } : { data: [{ dataViewWildcard: { matchingOption: 1 } }] },
});
const seriesFill = (measure, hex) => ({ properties: { fill: color(hex) }, selector: { metadata: `_Measures.${measure}` } });
const tableChrome = (extra = {}) => Object.assign({
  columnHeaders: [{ properties: { columnAdjustment: str('growToFit'), autoSizeColumnWidth: bool(true), fontColor: color(NAVY), backColor: color(WHITE), bold: bool(true), fontFamily: str(`${HEAD_FONT}, Segoe UI, sans-serif`) } }],
  values: [{ properties: { backColorPrimary: color(WHITE), backColorSecondary: color(WHITE), fontColorPrimary: color(NAVY), fontColorSecondary: color(NAVY) } }],
  grid: [{ properties: { gridHorizontalColor: color(GREY), gridVertical: bool(false), imageHeight: num(24), imageWidth: num(200), rowPadding: num(4) } }],
}, extra);

// ---------- pages ----------
const PAGE_IDS = { overview: id20('page/overview'), budget: id20('page/budget'), product: id20('page/product') };

function overview() {
  const p = 'overview'; z = 0;
  const v = [];
  v.push(titleBox(p, 'Are we on plan? Sales, margin and budget at a glance'));
  v.push(pageNav(p, L.nav));
  v.push(dataThrough(p));
  v.push(slicer(p, 'year_slicer', C('Date', 'Year'), 'Year', filterSlot(0, 2), { year: true, sync: 'cfo_year' }));
  v.push(slicer(p, 'region_slicer', C('DimRegion', 'RegionName'), 'Region', filterSlot(1, 2), { sync: 'cfo_region' }));
  v.push(kpiCard(p, 'kpi_sales', 0, { value: 'Total Sales', label: 'Total sales', refMeasure: 'Sales YoY % To Date', refTitle: 'vs prior year to date', accent: NAVY, alt: 'Total sales for the selected period, with growth against the same period last year' }));
  v.push(kpiCard(p, 'kpi_margin', 1, { value: 'Gross Margin %', label: 'Gross margin %', refMeasure: 'Gross Margin % Δ pts', refTitle: 'vs prior year to date', accent: SKY, alt: 'Gross margin percent, with change in percentage points against last year' }));
  v.push(kpiCard(p, 'kpi_variance', 2, { value: 'Budget Variance To Date', label: 'Variance to budget (to date)', refMeasure: 'Budget Variance % To Date', refTitle: 'of budget to date', accent: BLUE, alt: 'Sales minus budget to the last date with actuals, with the variance as a percent of budget' }));
  v.push(kpiCard(p, 'kpi_orders', 3, { value: 'Orders', label: 'Orders', refMeasure: 'Avg Order Value', refTitle: 'average order value', accent: GREY, alt: 'Number of orders, with average order value' }));

  v.push(visual(p, 'sales_vs_budget_trend', L.leftTop, {
    visualType: 'lineChart',
    query: {
      queryState: { Category: role(C('Date', 'Month')), Y: role(N(M('Total Sales'), 'Actual sales'), N(M('Budget Sales'), 'Budget')) },
      sortDefinition: sortBy(C('Date', 'Month'), 'Ascending'),
    },
    objects: {
      dataPoint: [seriesFill('Total Sales', NAVY), seriesFill('Budget Sales', BLUE)],
      lineStyles: [
        { properties: { areaShow: bool(false), lineChartType: str('linear'), strokeWidth: num(3), showMarker: bool(true), markerSize: num(4) } },
        { properties: { lineStyle: str('dashed'), strokeWidth: num(2) }, selector: { metadata: '_Measures.Budget Sales' } },
      ],
      labels: [{ properties: { show: bool(false) } }],
      legend: [{ properties: { show: bool(true), position: str('TopRight'), labelColor: color(NAVY) } }],
      valueAxis: [{ properties: { show: bool(true), labelColor: color(NAVY), gridlineShow: bool(true), gridlineColor: color(GREY), gridlineStyle: str('dotted') } }],
      categoryAxis: [{ properties: { labelColor: color(NAVY) } }],
    },
    visualContainerObjects: vco({ title: 'Monthly sales vs budget', alt: 'Line chart: monthly total sales (solid navy) against budget (dashed grey) for the selected year. Months without actuals show budget only.' }),
  }));

  v.push(visual(p, 'variance_by_region', L.rightTop, {
    visualType: 'barChart',
    query: {
      queryState: { Category: role(N(C('DimRegion', 'RegionName'), 'Region')), Y: role(N(M('Budget Variance To Date'), 'Variance to budget')), Tooltips: role(N(M('Budget Variance % To Date'), 'Variance %')) },
      sortDefinition: sortBy(M('Budget Variance To Date'), 'Ascending'),
    },
    objects: {
      dataPoint: [fillByMeasureColor(), { properties: { borderShow: bool(true), borderColor: color(NAVY), borderSize: num(1) } }],
      labels: [{ properties: { show: bool(true), color: color(NAVY) } }],
      categoryAxis: [{ properties: { labelColor: color(NAVY) } }],
    },
    visualContainerObjects: vco({ title: 'Variance to budget by region (to date)', alt: 'Bar chart: sales minus budget to date for each region, largest shortfall first. Blue bars are ahead of budget, orange bars behind; each bar is labelled with its signed value.' }),
  }));

  v.push(visual(p, 'category_scorecard', L.fullBottom, {
    visualType: 'pivotTable',
    query: {
      queryState: {
        Rows: role(C('DimCategory', 'Category')),
        Values: role(N(M('Total Sales'), 'Sales'), N(M('Sales YoY % To Date'), 'vs prior year'), N(M('Gross Margin %'), 'Margin %'), N(M('Budget Sales To Date'), 'Budget to date'), N(M('Budget Variance To Date'), 'Variance $'), N(M('Budget Variance % To Date'), 'Variance %'), N(M('Budget Progress To Date SVG'), 'Sales vs budget to date')),
      },
      sortDefinition: sortBy(M('Total Sales'), 'Descending'),
    },
    objects: tableChrome({
      rowHeaders: [{ properties: { fontColor: color(NAVY), bold: bool(true) } }],
      rowTotal: [{ properties: { fontColor: color(NAVY), backColor: color(WHITE) } }],
    }),
    visualContainerObjects: Object.assign(vco({ title: 'Category scorecard: sales, growth, margin and budget (right-click a category to drill through)', alt: 'Table: each product category with total sales, growth vs prior year to date, gross margin percent, budget to date, variance in dollars and percent, and a progress bar of sales against budget to date. Right-click a category to drill through to Product Detail.' }),
      { stylePreset: [{ properties: { name: str('None') } }] }),
  }));
  return { name: PAGE_IDS.overview, displayName: 'Overview', visuals: v };
}

function budget() {
  const p = 'budget'; z = 0;
  const v = [];
  v.push(titleBox(p, 'Where and when are we off plan, and is the gap closing?'));
  v.push(pageNav(p, L.nav));
  v.push(dataThrough(p));
  v.push(slicer(p, 'year_slicer', C('Date', 'Year'), 'Year', filterSlot(0, 2), { year: true, sync: 'cfo_year' }));
  v.push(slicer(p, 'region_slicer', C('DimRegion', 'RegionName'), 'Region', filterSlot(1, 2), { sync: 'cfo_region' }));
  v.push(kpiCard(p, 'kpi_actual', 0, { value: 'Total Sales', label: 'Actual sales', refMeasure: 'Budget Sales To Date', refTitle: 'budget to date', accent: NAVY, alt: 'Actual sales, with budget to the last date with actuals' }));
  v.push(kpiCard(p, 'kpi_variance', 1, { value: 'Budget Variance To Date', label: 'Variance to budget (to date)', refMeasure: 'Budget Variance % To Date', refTitle: 'of budget to date', accent: BLUE, alt: 'Sales minus budget to date, with the variance as a percent of budget' }));
  v.push(kpiCard(p, 'kpi_regions_below', 2, { value: 'Regions Below Budget', label: 'Regions below budget', refMeasure: 'Budget Variance YTD', refTitle: 'cumulative gap', accent: ORANGE, alt: 'Number of regions in view with sales below budget to date, with the cumulative year-to-date gap' }));
  v.push(kpiCard(p, 'kpi_remaining', 3, { value: 'Budget Remaining FY', label: 'Still needed to hit full-year budget', refMeasure: 'Budget Sales', refTitle: 'full-year budget', accent: GREY, alt: 'Sales still needed to reach the full-year budget for the selected year, with the full-year budget' }));

  v.push(visual(p, 'monthly_variance', L.leftTop, {
    visualType: 'clusteredColumnChart',
    query: {
      queryState: { Category: role(C('Date', 'Month')), Y: role(N(M('Budget Variance To Date'), 'Variance to budget')), Tooltips: role(N(M('Budget Variance % To Date'), 'Variance %'), N(M('Budget Variance YTD'), 'Cumulative gap')) },
      sortDefinition: sortBy(C('Date', 'Month'), 'Ascending'),
    },
    objects: {
      dataPoint: [fillByMeasureColor(), { properties: { borderShow: bool(true), borderColor: color(NAVY), borderSize: num(1) } }],
      labels: [{ properties: { show: bool(true), color: color(NAVY), labelDisplayUnits: num(1000), labelPrecision: int(0) } }],
      legend: [{ properties: { show: bool(false) } }],
      valueAxis: [{ properties: { show: bool(true), labelColor: color(NAVY), gridlineShow: bool(true), gridlineColor: color(GREY), gridlineStyle: str('dotted') } }],
      categoryAxis: [{ properties: { labelColor: color(NAVY) } }],
    },
    visualContainerObjects: vco({ title: 'Monthly variance to budget (hover for the cumulative gap)', alt: 'Column chart: each month\'s sales minus budget, blue when ahead and orange when behind, labelled in thousands. Months without actuals are empty. Hover a column for the variance percent and the cumulative year-to-date gap.' }),
  }));

  v.push(visual(p, 'variance_matrix', L.rightTall, {
    visualType: 'pivotTable',
    query: {
      queryState: {
        Rows: role(N(C('DimRegion', 'RegionName'), 'Region')),
        Columns: role(C('DimCategory', 'Category')),
        Values: role(N(M('Budget Variance % To Date'), 'Variance %')),
      },
    },
    objects: tableChrome({
      rowHeaders: [{ properties: { fontColor: color(NAVY), fontSize: num(11), wordWrap: bool(true) } }],
      rowTotal: [{ properties: { fontColor: color(NAVY), backColor: color(WHITE) } }],
      columnTotal: [{ properties: { fontColor: color(NAVY), backColor: color(WHITE) } }],
      subTotals: [{ properties: { fontColor: color(NAVY), backColor: color(WHITE), bold: bool(true) } }],
      values: [{ properties: { backColorPrimary: color(WHITE), backColorSecondary: color(WHITE), fontColorPrimary: color(NAVY), fontColorSecondary: color(NAVY), fontSize: num(11) } }],
      columnHeaders: [{ properties: { columnAdjustment: str('growToFit'), autoSizeColumnWidth: bool(true), fontColor: color(NAVY), backColor: color(WHITE), bold: bool(true), fontSize: num(10), wordWrap: bool(true), fontFamily: str(`${HEAD_FONT}, Segoe UI, sans-serif`) } }],
      grid: [{ properties: { gridHorizontalColor: color(GREY), gridVertical: bool(false), rowPadding: num(18) } }],
    }),
    visualContainerObjects: Object.assign(vco({ title: 'Variance % by region and category (right-click a cell to drill through)', alt: 'Matrix: budget variance percent to date for each region (rows) by product category (columns). Values carry an up arrow when ahead and a down arrow when behind.' }),
      { stylePreset: [{ properties: { name: str('None') } }] }),
  }));

  v.push(visual(p, 'region_bridge', L.leftBottom, {
    visualType: 'waterfallChart',
    query: {
      queryState: { Category: role(N(C('DimRegion', 'RegionName'), 'Region')), Y: role(N(M('Budget Variance To Date'), 'Variance to budget')) },
      sortDefinition: sortBy(M('Budget Variance To Date'), 'Descending'),
    },
    objects: {
      sentimentColors: [{ properties: { increaseFill: color(BLUE), decreaseFill: color(ORANGE), totalFill: color(NAVY) } }],
      labels: [{ properties: { show: bool(true), color: color(NAVY), labelDisplayUnits: num(1000), labelPrecision: int(0), labelPosition: str('OutsideEnd') } }],
      categoryAxis: [{ properties: { labelColor: color(NAVY) } }],
      valueAxis: [{ properties: { labelColor: color(NAVY), gridlineColor: color(GREY), start: { expr: M('Waterfall Axis Min') } } }],
      legend: [{ properties: { show: bool(false) } }],
    },
    visualContainerObjects: vco({ title: 'How each region adds up to the total gap', alt: 'Waterfall chart: each region\'s sales minus budget to date, stepping from zero to the total variance (navy). Blue steps are ahead of budget, orange steps behind; every step is labelled.' }),
  }));
  return { name: PAGE_IDS.budget, displayName: 'Budget variance', visuals: v };
}

function product() {
  const p = 'product'; z = 0;
  const v = [];
  v.push(titleBox(p, 'Which products drive sales and margin, and which are slipping?'));
  v.push(backButton(p));
  v.push(pageNav(p, L.navWithBack));
  v.push(dataThrough(p));
  v.push(slicer(p, 'year_slicer', C('Date', 'Year'), 'Year', filterSlot(0, 3), { year: true, sync: 'cfo_year' }));
  v.push(slicer(p, 'region_slicer', C('DimRegion', 'RegionName'), 'Region', filterSlot(1, 3), { sync: 'cfo_region' }));
  v.push(slicer(p, 'segment_slicer', C('DimCustomer', 'Segment'), 'Customer segment', filterSlot(2, 3)));
  v.push(kpiCard(p, 'kpi_sales', 0, { value: 'Total Sales', label: 'Total sales', refMeasure: 'Sales YoY % To Date', refTitle: 'vs prior year to date', accent: NAVY, alt: 'Total sales for the products in view, with growth against last year' }));
  v.push(kpiCard(p, 'kpi_margin', 1, { value: 'Gross Margin', label: 'Gross margin', refMeasure: 'Gross Margin %', refTitle: 'margin rate', accent: SKY, alt: 'Gross margin dollars, with gross margin percent' }));
  v.push(kpiCard(p, 'kpi_margin_delta', 2, { value: 'Gross Margin % Δ pts', label: 'Margin change vs prior year', refMeasure: 'Gross Margin % PY To Date', refTitle: 'prior-year margin', accent: BLUE, alt: 'Change in gross margin percent, in percentage points, against the same period last year' }));
  v.push(kpiCard(p, 'kpi_aov', 3, { value: 'Avg Order Value', label: 'Average order value', refMeasure: 'Orders', refTitle: 'orders', accent: GREY, alt: 'Average order value, with the number of orders' }));

  v.push(visual(p, 'subcategory_quadrant', L.halfLeft, {
    visualType: 'scatterChart',
    query: {
      queryState: {
        Category: role(C('DimProduct', 'Subcategory')),
        X: role(N(M('Total Sales'), 'Total sales')),
        Y: role(N(M('Gross Margin %'), 'Gross margin %')),
        Tooltips: role(N(M('Sales YoY % To Date'), 'vs prior year'), N(M('Gross Margin'), 'Gross margin')),
      },
    },
    objects: {
      dataPoint: [{ properties: { defaultColor: color(NAVY) } }],
      categoryLabels: [{ properties: { show: bool(true), color: color(NAVY), fontSize: num(9) } }],
      y1AxisReferenceLine: [{ properties: { show: bool(true), value: num(0.35), lineColor: color(GREY), style: str('dashed'), width: num(2), displayName: str('Margin target 35%'), dataLabelShow: bool(true), dataLabelText: str('Name'), dataLabelColor: color(NAVY), dataLabelHorizontalPosition: str('right'), dataLabelVerticalPosition: str('under') }, selector: { id: '1' } }],
      valueAxis: [{ properties: { labelColor: color(NAVY), gridlineColor: color(GREY), showAxisTitle: bool(true) } }],
      categoryAxis: [{ properties: { labelColor: color(NAVY), showAxisTitle: bool(true), maxMarginFactor: num(25) } }],
    },
    visualContainerObjects: vco({ title: 'Subcategories: sales (x) vs gross margin % (y)', alt: 'Scatter chart: one point per product subcategory, total sales across, gross margin percent up. A dashed line marks the 35 percent margin target; points below it sell at thin margin.' }),
  }));

  v.push(visual(p, 'brand_growth', L.halfRight, {
    visualType: 'clusteredBarChart',
    query: {
      queryState: { Category: role(N(C('DimProduct', 'Brand'), 'Brand')), Y: role(N(M('Total Sales'), 'Sales'), N(M('Sales PY To Date'), 'Prior year to date')), Tooltips: role(N(M('Sales YoY % To Date'), 'vs prior year')) },
      sortDefinition: sortBy(M('Total Sales'), 'Descending'),
    },
    objects: {
      dataPoint: [seriesFill('Total Sales', NAVY), seriesFill('Sales PY To Date', GREY), { properties: { borderShow: bool(true), borderColor: color(NAVY), borderSize: num(1) } }],
      labels: [{ properties: { show: bool(true), color: color(NAVY) } }, { properties: { showSeries: bool(false) }, selector: { metadata: '_Measures.Sales PY To Date' } }],
      legend: [{ properties: { show: bool(true), position: str('TopRight'), labelColor: color(NAVY) } }],
      categoryAxis: [{ properties: { labelColor: color(NAVY) } }],
    },
    visualContainerObjects: vco({ title: 'Brands: sales vs prior year to date', alt: 'Clustered bar chart: for each brand, total sales (navy) next to prior-year sales to date (grey), largest brand first. Hover for growth percent.' }),
  }));

  v.push(visual(p, 'product_matrix', L.fullBottom, {
    visualType: 'pivotTable',
    query: {
      queryState: {
        Rows: role(C('DimProduct', 'Subcategory'), C('DimProduct', 'ProductName')),
        Values: role(N(M('Total Sales'), 'Sales'), N(M('Sales YoY % To Date'), 'vs prior year'), N(M('Gross Margin'), 'Margin $'), N(M('Gross Margin %'), 'Margin %'), N(M('Sales Sparkline SVG'), 'Last 12 months'), N(M('Margin Progress SVG'), 'Margin vs 35% target')),
      },
      sortDefinition: sortBy(M('Total Sales'), 'Descending'),
    },
    objects: tableChrome({
      rowHeaders: [{ properties: { fontColor: color(NAVY), stepped: bool(true), autoExpand: bool(false), showExpandCollapseButtons: bool(true) } }],
      rowTotal: [{ properties: { fontColor: color(NAVY), backColor: color(WHITE) } }],
      subTotals: [{ properties: { fontColor: color(NAVY), backColor: color(WHITE) } }],
    }),
    visualContainerObjects: Object.assign(vco({ title: 'Subcategory and product detail (expand + to see products)', alt: 'Matrix: product subcategories, expandable to individual products, with total sales, growth vs prior year to date, gross margin dollars and percent, a 12-month sales sparkline and a margin-vs-35%-target progress bar.' }),
      { stylePreset: [{ properties: { name: str('None') } }] }),
  }));
  return { name: PAGE_IDS.product, displayName: 'Product detail', visuals: v, drillthrough: C('DimCategory', 'Category') };
}

// ---------- write ----------
function writeJson(file, obj) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(obj, null, 2) + '\n', 'utf8');
}

function writePage(pg) {
  const dir = path.join(PAGES, pg.name);
  fs.rmSync(dir, { recursive: true, force: true });
  const page = {
    $schema: PSCHEMA,
    name: pg.name,
    displayName: pg.displayName,
    displayOption: 'FitToPage',
    height: 1080,
    width: 1920,
    objects: { background: [{ properties: { color: color(WHITE), transparency: num(0) } }] },
  };
  if (pg.drillthrough) {
    const filterName = 'Filter' + id24('drillthrough/' + pg.name);
    page.filterConfig = { filters: [{ name: filterName, field: pg.drillthrough, type: 'Categorical', howCreated: 'Drillthrough' }] };
    page.pageBinding = { name: 'Pod', type: 'Drillthrough', parameters: [{ name: 'Param_' + filterName, boundFilter: filterName, fieldExpr: pg.drillthrough }] };
  }
  writeJson(path.join(dir, 'page.json'), page);
  for (const vis of pg.visuals) writeJson(path.join(dir, 'visuals', vis.name, 'visual.json'), vis);
}

// Theme
function buildTheme(fileName) {
  const font = (f) => `${f}, Segoe UI, sans-serif`;
  return {
    $schema: 'https://raw.githubusercontent.com/microsoft/powerbi-desktop-samples/main/Report%20Theme%20JSON%20Schema/reportThemeSchema-2.153.json',
    name: fileName,
    dataColors: [NAVY, SKY, BLUE, GREY, AMBER, ORANGE],
    good: BLUE, neutral: AMBER, bad: ORANGE,
    maximum: BLUE, center: WHITE, minimum: ORANGE, null: GREY,
    foreground: NAVY, background: WHITE, tableAccent: NAVY,
    textClasses: {
      callout: { fontSize: 28, fontFace: font(BODY_FONT), color: NAVY },
      title: { fontSize: 14, fontFace: font(HEAD_FONT), color: NAVY },
      header: { fontSize: 12, fontFace: font(HEAD_FONT), color: NAVY },
      label: { fontSize: 10, fontFace: font(BODY_FONT), color: NAVY },
    },
    visualStyles: {
      '*': {
        '*': {
          border: [{ show: true, color: { solid: { color: GREY } }, radius: 8 }],
          dropShadow: [{ show: false }],
          padding: [{ top: 8, bottom: 8, left: 8, right: 8 }],
          title: [{ fontFamily: font(HEAD_FONT), fontColor: { solid: { color: NAVY } } }],
          categoryAxis: [{ gridlineStyle: 'dotted', gridlineColor: { solid: { color: GREY } }, labelColor: { solid: { color: NAVY } } }],
          valueAxis: [{ gridlineStyle: 'dotted', gridlineColor: { solid: { color: GREY } }, labelColor: { solid: { color: NAVY } } }],
        },
      },
      tableEx: { '*': {
        columnHeaders: [{ autoSizeColumnWidth: true, columnAdjustment: 'growToFit', backColor: { solid: { color: WHITE } }, fontColor: { solid: { color: NAVY } }, bold: true }],
        values: [{ backColorPrimary: { solid: { color: WHITE } }, backColorSecondary: { solid: { color: WHITE } }, fontColorPrimary: { solid: { color: NAVY } }, fontColorSecondary: { solid: { color: NAVY } } }],
      } },
      pivotTable: { '*': {
        columnHeaders: [{ autoSizeColumnWidth: true, columnAdjustment: 'growToFit', backColor: { solid: { color: WHITE } }, fontColor: { solid: { color: NAVY } }, bold: true }],
        values: [{ backColorPrimary: { solid: { color: WHITE } }, backColorSecondary: { solid: { color: WHITE } }, fontColorPrimary: { solid: { color: NAVY } }, fontColorSecondary: { solid: { color: NAVY } } }],
      } },
      cardVisual: { '*': {
        value: [{ bold: true, $id: 'default' }],
        label: [{ show: true, $id: 'default' }],
        cardCalloutArea: [{ paddingUniform: 0 }],
        border: [{ show: true, color: { solid: { color: GREY } } }],
        title: [{ show: false }],
      } },
      textbox: { '*': { padding: [{ top: 0, bottom: 0, left: 0, right: 0 }], background: [{ show: false }], border: [{ show: false }] } },
      slicer: { '*': {
        header: [{ fontFamily: font(HEAD_FONT), textSize: 10, fontColor: { solid: { color: NAVY } }, outlineStyle: 0 }],
        items: [{ fontFamily: font(BODY_FONT), textSize: 9, fontColor: { solid: { color: NAVY } }, outlineStyle: 0, padding: 2 }],
      } },
    },
  };
}

function main() {
  const pages = [overview(), budget(), product()];
  for (const pg of pages) writePage(pg);

  // pages.json: new pages first, existing pages after (unchanged, visible).
  const pagesJsonFile = path.join(PAGES, 'pages.json');
  const pagesJson = JSON.parse(fs.readFileSync(pagesJsonFile, 'utf8'));
  const ours = pages.map((p) => p.name);
  const others = pagesJson.pageOrder.filter((n) => !ours.includes(n));
  pagesJson.pageOrder = [...ours, ...others];
  pagesJson.activePageName = PAGE_IDS.overview;
  writeJson(pagesJsonFile, pagesJson);

  // Theme: remove any previous generated theme, write a new cache-busted file.
  const rrDir = path.join(REPORT, 'StaticResources', 'RegisteredResources');
  fs.mkdirSync(rrDir, { recursive: true });
  for (const f of fs.readdirSync(rrDir)) if (/^EigenXBoardroom-[0-9a-f]+\.json$/.test(f)) fs.rmSync(path.join(rrDir, f));
  const themeFile = `EigenXBoardroom-${crypto.randomBytes(5).toString('hex')}.json`;
  writeJson(path.join(rrDir, themeFile), buildTheme(themeFile));

  const reportFile = path.join(DEF, 'report.json');
  const report = JSON.parse(fs.readFileSync(reportFile, 'utf8'));
  const rva = report.themeCollection.baseTheme.reportVersionAtImport;
  report.themeCollection.customTheme = { name: themeFile, reportVersionAtImport: rva, type: 'RegisteredResources' };
  report.resourcePackages = report.resourcePackages.filter((r) => r.name !== 'RegisteredResources' || r.items.some((i) => !/^EigenXBoardroom-/.test(i.name)));
  let rr = report.resourcePackages.find((r) => r.name === 'RegisteredResources');
  if (!rr) { rr = { name: 'RegisteredResources', type: 'RegisteredResources', items: [] }; report.resourcePackages.push(rr); }
  rr.items = rr.items.filter((i) => !/^EigenXBoardroom-/.test(i.name));
  rr.items.push({ name: themeFile, path: themeFile, type: 'CustomTheme' });
  writeJson(reportFile, report);

  console.log(JSON.stringify({ pages: pages.map((p) => ({ id: p.name, name: p.displayName, visuals: p.visuals.length })), theme: themeFile }, null, 2));
}
main();
