# Report Spec — ContosoFinance CFO Executive Report

Status: **APPROVED** (2026-11-29). Existing pages stay visible; SvgProgressBar palette change approved.

## Report identity
- Report name: ContosoFinance (existing `ContosoFinance.Report`, 3 new pages added)
- Semantic model: `ContosoFinance.SemanticModel` (local TMDL)
- Audience: CFO (and finance leadership in monthly/quarterly business reviews)
- Primary purpose: Tell, at a glance, whether the business is on plan; show where and when budget variance comes from; show which products drive sales and margin.
- Delivery target: Local PBIP only. No Fabric publishing (not requested).

## Semantic model binding
- Entry mode:          Local Model
- Model name:          ContosoFinance
- connectionString:    byPath `../ContosoFinance.SemanticModel` (already set in `definition.pbir`; unchanged)

## Dependency status
- Semantic model: local TMDL, 9 tables, 8 relationships, `_Measures` table, `Time Intelligence` calculation group, 3 user-defined functions, RLS role `West Region Managers`
- PBIP/PBIR: present. Report has 2 pages ("Page 1", "Page 2") with Deneb, HTML-content, table and matrix visuals
- Desktop preview: to be checked at build time
- Modeling MCP: `powerbi-authoring` local modeling MCP available. The hosted `fabric-skills` modeling MCP fails auth, but it isn't needed
- Report authoring: `powerbi-report-cli` authoring mode
- Fabric publishing: not in scope
- Node generator: to be checked at build time

## User decisions and constraints
- Scope: 3 pages (Overview, Budget Variance, Product Detail)
- Page count: 3 new pages, placed first. Existing "Page 1"/"Page 2" stay visible and unchanged, after the new pages, so the page navigator shows all 5 pages.
- Interactivity: page navigator in the header of every page. All 3 slicers synced across pages. Cross-filtering is set to Filter. Product Detail is a drillthrough target on `DimCategory[Category]`, with a Back button. No bookmarks in v1.
- Design direction: Eigen X house standards, because no client brand was given: Gill Sans headers, Roboto body, approved palette only
- Publishing: none
- Tooling: local modeling MCP for measures, then PBIR authoring and Desktop preview
- Model edit permissions: adds new measures to `_Measures`. Existing measures stay unchanged. One function color change is proposed (see Model requirements).
- Accessibility: WCAG 2.1 AA target. Color is never the only cue. Every visual gets alt text, and the tab order is set.
- Data caveats:
  - Actuals run to **2026-10-31**, but budget runs to **2026-12-31**. Unless budget is capped at the last actual date, 2026 variance shows Nov–Dec budget as a shortfall.
  - The same applies to prior year: Jan–Oct 2026 compared with all of 2025 understates YoY. New capped "to date" measures fix both.
  - Budget grain is Month × Region × Category. Budget variance can't go below Category (no product, brand or subcategory budget), so Product Detail shows actuals, margin and YoY only.
  - Customer Segment doesn't filter budget, so it's offered only on Product Detail.
  - Calendar year is used. No fiscal calendar exists in the model.
  - RLS: users in `West Region Managers` see West only, and region counts reflect that.
  - No customer-level visuals are planned, so customer names aren't shown.

## Narrative
- Core story: Are we on plan? → Where and when are we off plan? → Which products explain it?
- Audience promise: Each page answers its questions within 10 seconds. Every number is shown against a baseline (budget or prior year).
- Key questions answered:
  - **Overview**: Are we ahead of or behind budget year to date, and by how much? Is sales growing year over year? Is margin holding? Which regions are off plan? How does each category perform?
  - **Budget Variance**: Which months drove the gap, and is it closing or widening? Which region × category cells are off plan? How much is still needed to hit the full-year budget? How many regions are below budget?
  - **Product Detail**: Which subcategories combine scale with healthy margin, and which sell a lot at thin margin? Which brands are growing or shrinking against last year? Which individual products lead or lag on sales, growth and margin?

## Design identity
- Tone: Boardroom Restraint. Calm, white canvas, navy-led, with few accents and dense but quiet numbers.
- Signature: Every headline number carries its baseline. KPI cards show value plus delta (vs budget or PY) with ▲▼ and sign. Variance is always blue for favorable and orange for unfavorable.

## Page plan
1. **Overview**
   - Archetype: Executive Summary. Layout variant A: KPI strip, trend + ranking pair, category table.
   - Variant rationale: one time series (monthly) and one 8-member ranking (region) fit a balanced pair, and 6 categories fit a short summary table.
   - Purpose: on plan or not, and the top-level drivers.
   - Visuals: 4 KPI cards (Total Sales vs PY, Gross Margin % vs PY, Budget Variance vs %, Orders with AOV). Line chart of Sales vs Budget by month. Bar chart of Budget Variance by region. Category table with Budget Progress To Date SVG.
   - Slicers/interactions: Year (dropdown, default 2026), Region (dropdown, multi-select). Clicking a region filters the page. Category rows drill through to Product Detail.
2. **Budget Variance**
   - Archetype: Comparative Benchmark. Layout variant B: KPI strip, time-variance combo, tall region × category matrix, regional bridge.
   - Variant rationale: Budget grain is Month × Region × Category. The page maps one visual to each axis of the grain: when (month), where (region × category), and contribution (region bridge).
   - Purpose: diagnose the budget gap.
   - Visuals: 4 KPI cards (Actual vs Budget to date, Variance vs %, Regions Below Budget, Budget Remaining FY). Combo chart of monthly variance (columns) and cumulative YTD variance (line). Matrix of Area › Region × Category for variance %, with data bars. Waterfall of variance by region.
   - Slicers/interactions: Year, Region (synced). Matrix Category drills through to Product Detail.
3. **Product Detail**
   - Archetype: Analytical Canvas. Layout variant A: KPI strip, quadrant + ranking pair, expandable product matrix.
   - Variant rationale: 20 subcategories suit a scale-vs-margin quadrant, 8 brands suit a ranked bar, and 120 products need a scrollable, expandable matrix.
   - Purpose: find the products and brands behind the numbers.
   - Visuals: 4 KPI cards (Sales vs PY, Gross Margin vs GM %, GM % change in pts, AOV with Orders). Scatter of Subcategory by Sales × GM %, with average reference lines. Clustered bar of Sales vs PY by Brand. Matrix of Subcategory › Product with Sales, YoY %, GM, GM %, sparkline and margin SVG.
   - Slicers/interactions: Year, Region (synced), Customer Segment. Drillthrough target on Category, with a Back button.

## Design system summary
- Theme: `Eigen X Boardroom`, built from the skill base theme. White page background. Text and titles #1D5185. Gridlines #A5A5A5 at 70% transparency. Data colors in order: #1D5185, #0D99FF, #4472C4, #A5A5A5, #FFC000, #ED7D31.
- Color semantics:
  - Total Sales: #1D5185
  - Budget and prior year: #A5A5A5 baseline, never plotted together
  - Gross Margin and GM %: #0D99FF
  - Variance favorable: #4472C4. Unfavorable: #ED7D31. Near-miss (95–<100% attainment): #FFC000, used as fill only.
- Typography:
  - Headers (page title, visual titles): Gill Sans MT, falling back to Segoe UI
  - Body, labels, values: Roboto, falling back to Segoe UI
  - Sizes: page title 24pt, visual titles 14pt, KPI values 28pt, labels and axes 11–12pt
- Layout: 1920 × 1080, 12 × 12 grid, 32px margin, 24px gutter, 8px snap. Header row holds title (left), navigator (center) and slicers (right). Density is medium.
- Accessibility commitments:
  - Contrast: AA text contrast (navy on white is about 8:1).
  - Redundant cues: orange (about 2.8:1) and #0D99FF (about 3:1) appear only as graphics, never as text, and always come with a sign, ▲▼ or a data label. Yellow is fill only.
  - Alt text: every visual, written as headline plus comparison.
  - Keyboard: tab order follows reading order, and the page navigator is keyboard reachable.
  - Charts: no legend-only encoding. Data labels on variance charts.

## Model requirements
- Existing measures used: Total Sales, Total Cost, Gross Margin, Gross Margin %, Orders, Avg Order Value, Budget Sales, Sales PY, Budget Progress SVG, Sales Sparkline SVG, Margin Progress SVG
- New measures (built and validated 2026-11-29), in `_Measures`, display folder `07 CFO Report` (`06 Cards` already existed):
  - `Last Actual Date` = latest `FactSales[OrderDate]`, ignoring filters
  - `Budget Sales To Date` = Budget Sales for dates ≤ `Last Actual Date`
  - `Budget Variance To Date` = Total Sales − Budget Sales To Date
  - `Budget Variance % To Date` = VariancePct ( Total Sales, Budget Sales To Date )
  - `Budget Variance YTD` = `Budget Variance To Date` over DATESYTD
  - `Regions Below Budget` = count of visible regions where `Budget Variance To Date` < 0
  - `Budget Remaining FY` = full selected-year Budget Sales − Total Sales (floored at 0)
  - `Sales PY To Date` = Sales PY limited to dates ≤ EDATE ( `Last Actual Date`, -12 ) within the shifted period
  - `Sales YoY % To Date` = DIVIDE ( Total Sales − Sales PY To Date, Sales PY To Date )
  - `Gross Margin % PY To Date`, and `Gross Margin % Δ pts` = GM % − GM % PY To Date
  - `Variance Color` = #4472C4 if variance ≥ 0, else #ED7D31 (field-value conditional formatting)
  - `Budget Progress To Date SVG` = SvgProgressBar ( Total Sales, Budget Sales To Date ). Added during build: `Budget Progress SVG` compares against the full-year budget, so it shows about 74% (all orange) for 2026.
- Existing measures `Budget Variance`, `Budget Variance %`, `Sales YoY %`: unchanged, because the existing pages use them
- Proposed function change: `SvgProgressBar` fills use green (16,124,65) and red (192,32,32), which aren't in the approved palette. Change them to #4472C4 / #FFC000 / #ED7D31. This also restyles the existing pages' progress bars. **Approved.**
- New calculated columns: none
- Relationships/sort: none. `Date[Month]` already sorts by `Month Number`.

## Canonical design contract

```yaml
Design Brief:
  generated_by: powerbi-report-cli
  contract_version: 1
  mode: greenfield
  design_identity:
    tone: "Boardroom Restraint: white canvas, navy-led, sparse accents, Gill Sans MT headers, Roboto body"
    signature: "Every headline number carries its baseline: KPI value + signed delta with up/down glyph vs budget or prior year; variance always blue (favorable) / orange (unfavorable)"
  archetype: Executive Summary
  navigation_model: page_navigator
  color_map:
    - measure: _Measures[Total Sales]
      color: "#1D5185"
    - measure: _Measures[Budget Sales]
      color: "#A5A5A5"
    - measure: _Measures[Budget Sales To Date]
      color: "#A5A5A5"
    - measure: _Measures[Sales PY To Date]
      color: "#A5A5A5"
    - measure: _Measures[Gross Margin]
      color: "#0D99FF"
    - measure: _Measures[Gross Margin %]
      color: "#0D99FF"
    - measure: _Measures[Budget Variance To Date]
      semantic: { favorable: "#4472C4", unfavorable: "#ED7D31" }
    - measure: _Measures[Budget Variance YTD]
      color: "#1D5185"
    - measure: _Measures[Budget Variance % To Date]
      semantic: { favorable: "#4472C4", unfavorable: "#ED7D31" }
    - measure: _Measures[Sales YoY % To Date]
      semantic: { favorable: "#4472C4", unfavorable: "#ED7D31" }
  pages:
    - name: Overview
      role: landing
      archetype: Executive
      layout_variant: A
      variant_rationale: "One monthly series and one 8-member region ranking pair evenly; 6 categories fit a compact summary table."
      navigation:
        - element: page_navigator
          action: PageNavigation
          target: "Overview | Budget Variance | Product Detail | Page 1 | Page 2 (all visible pages)"
          label: "Overview / Budget Variance / Product Detail"
      page_background: "#FFFFFF"
      layout_summary: "Title, navigator, slicers in header row; 4-card KPI strip; sales-vs-budget trend left, regional variance ranking right; category scorecard table across the bottom."
      layout_contract:
        canvas: { width: 1920, height: 1080, margin: 32, gutter: 24, snap: 8 }
        grid:
          columns: 12
          rows: 12
          regions:
            header:   [1, 1, 6, 2]
            nav:      [6, 1, 9, 2]
            filters:  [9, 1, 13, 2]
            kpis:     [1, 2, 13, 4]
            trend:    [1, 4, 8, 9]
            variance: [8, 4, 13, 9]
            detail:   [1, 9, 13, 13]
        placements:
          - id: page_title
            region: header
            kind: textbox
            text: "Are we on plan? Sales, margin and budget at a glance"
            purpose: "Frame the page question before any chart."
          - id: page_nav
            region: nav
            kind: pageNavigator
            purpose: "Move between the three CFO pages."
          - id: year_slicer
            region: filters
            kind: slicer
            field_bindings: Date[Year]
            slicer_type: dropdown
            default_selection: 2026
            single_select: true
            sync_group: cfo_year
            slot: 1
            of: 2
          - id: region_slicer
            region: filters
            kind: slicer
            field_bindings: DimRegion[RegionName]
            slicer_type: dropdown
            sync_group: cfo_region
            slot: 2
            of: 2
          - id: kpi_sales
            region: kpis
            kind: cardVisual
            purpose: "How much have we sold, and is it growing?"
            field_bindings: { value: _Measures[Total Sales], reference: _Measures[Sales YoY % To Date] }
            insight_basis: "Signed YoY % vs prior year to date with up/down glyph"
            color_strategy: measure_match
            slot: 1
            of: 4
          - id: kpi_margin
            region: kpis
            kind: cardVisual
            purpose: "Is margin holding?"
            field_bindings: { value: _Measures[Gross Margin %], reference: _Measures[Gross Margin % Δ pts] }
            insight_basis: "Change in margin points vs prior year to date"
            color_strategy: measure_match
            slot: 2
            of: 4
          - id: kpi_variance
            region: kpis
            kind: cardVisual
            purpose: "Are we ahead of or behind budget, and by how much?"
            field_bindings: { value: _Measures[Budget Variance To Date], reference: _Measures[Budget Variance % To Date] }
            insight_basis: "Variance vs budget capped at last actual date, with %"
            color_strategy: semantic
            slot: 3
            of: 4
          - id: kpi_orders
            region: kpis
            kind: cardVisual
            purpose: "How many orders, at what average value?"
            field_bindings: { value: _Measures[Orders], reference: _Measures[Avg Order Value] }
            insight_basis: "Average order value as secondary context"
            color_strategy: none
            slot: 4
            of: 4
          - id: sales_vs_budget_trend
            region: trend
            kind: lineChart
            purpose: "How are monthly sales tracking against the budget plan?"
            field_bindings: { Category: Date[Month], Y: [_Measures[Total Sales], _Measures[Budget Sales]] }
            sort_policy: natural_order
            color_strategy: measure_match
            formatting_notes: "Budget line dashed #A5A5A5; actuals solid #1D5185; remaining months show budget only"
          - id: variance_by_region
            region: variance
            kind: barChart
            purpose: "Which regions are furthest off plan?"
            field_bindings: { Category: DimRegion[RegionName], X: _Measures[Budget Variance To Date] }
            sort_policy: value_asc
            color_strategy: semantic
            conditional_color: _Measures[Variance Color]
            data_labels: true
          - id: category_scorecard
            region: detail
            kind: tableEx
            purpose: "How does each category perform on sales, growth, margin and budget?"
            field_bindings: [DimCategory[Category], _Measures[Total Sales], _Measures[Sales YoY % To Date], _Measures[Gross Margin %], _Measures[Budget Variance To Date], _Measures[Budget Variance % To Date], _Measures[Budget Progress To Date SVG]]
            sort_policy: value_desc
            sort_by: _Measures[Total Sales]
            color_strategy: semantic
            conditional_formatting: "Font color via _Measures[Variance Color] on variance columns; up/down icons on Sales YoY % To Date"
            drillthrough_source: "Product Detail on DimCategory[Category]"
        space_audit:
          content_cell_count: 132
          placed_cell_count: 132
          empty_cell_pct: 0
          unplaced_regions: []
          largest_region: { name: detail, pct_of_content: 36 }
          balance_rationale: "KPI strip answers 'on plan?' instantly; trend (35 cells) and regional ranking (25 cells) carry when/where; 6-row category scorecard uses the full width so all seven columns stay readable."
    - name: Budget Variance
      role: detail
      archetype: Comparative
      layout_variant: B
      variant_rationale: "Budget grain is Month x Region x Category, so one visual per grain axis: when (monthly combo), where (region x category matrix), contribution (regional bridge)."
      navigation:
        - element: page_navigator
          action: PageNavigation
          target: "Overview | Budget Variance | Product Detail | Page 1 | Page 2 (all visible pages)"
          label: "Overview / Budget Variance / Product Detail"
      page_background: "#FFFFFF"
      layout_summary: "Header row; 4-card KPI strip; monthly variance combo top-left; tall region x category matrix right; regional waterfall bottom-left."
      layout_contract:
        canvas: { width: 1920, height: 1080, margin: 32, gutter: 24, snap: 8 }
        grid:
          columns: 12
          rows: 12
          regions:
            header:  [1, 1, 6, 2]
            nav:     [6, 1, 9, 2]
            filters: [9, 1, 13, 2]
            kpis:    [1, 2, 13, 4]
            monthly: [1, 4, 8, 9]
            matrix:  [8, 4, 13, 13]
            bridge:  [1, 9, 8, 13]
        placements:
          - id: page_title
            region: header
            kind: textbox
            text: "Where and when are we off plan, and is the gap closing?"
            purpose: "Frame the diagnostic question."
          - id: page_nav
            region: nav
            kind: pageNavigator
            purpose: "Move between the three CFO pages."
          - id: year_slicer
            region: filters
            kind: slicer
            field_bindings: Date[Year]
            slicer_type: dropdown
            default_selection: 2026
            single_select: true
            sync_group: cfo_year
            slot: 1
            of: 2
          - id: region_slicer
            region: filters
            kind: slicer
            field_bindings: DimRegion[RegionName]
            slicer_type: dropdown
            sync_group: cfo_region
            slot: 2
            of: 2
          - id: kpi_actual_vs_budget
            region: kpis
            kind: cardVisual
            purpose: "What did we sell against what we planned to date?"
            field_bindings: { value: _Measures[Total Sales], reference: _Measures[Budget Sales To Date] }
            insight_basis: "Budget to date as the comparison label"
            color_strategy: measure_match
            slot: 1
            of: 4
          - id: kpi_variance
            region: kpis
            kind: cardVisual
            purpose: "How big is the gap?"
            field_bindings: { value: _Measures[Budget Variance To Date], reference: _Measures[Budget Variance % To Date] }
            insight_basis: "Signed variance $ and %"
            color_strategy: semantic
            slot: 2
            of: 4
          - id: kpi_regions_below
            region: kpis
            kind: cardVisual
            purpose: "How widespread is the miss?"
            field_bindings: { value: _Measures[Regions Below Budget] }
            insight_basis: "Count of regions with negative variance out of regions in view"
            color_strategy: none
            slot: 3
            of: 4
          - id: kpi_remaining
            region: kpis
            kind: cardVisual
            purpose: "How much must we still sell to hit the full-year budget?"
            field_bindings: { value: _Measures[Budget Remaining FY] }
            insight_basis: "Full-year budget minus actuals to date"
            color_strategy: none
            slot: 4
            of: 4
          - id: monthly_variance
            region: monthly
            kind: lineClusteredColumnComboChart
            purpose: "Which months drove the gap, and is the cumulative gap closing or widening?"
            field_bindings: { Category: Date[Month], ColumnY: _Measures[Budget Variance To Date], LineY: _Measures[Budget Variance YTD] }
            sort_policy: natural_order
            color_strategy: semantic
            conditional_color: _Measures[Variance Color]
            comparison_basis: "Budget capped at last actual date"
            data_labels: true
          - id: variance_matrix
            region: matrix
            kind: pivotTable
            purpose: "Which region x category cells are off plan?"
            field_bindings: { Rows: [DimRegion[Area], DimRegion[RegionName]], Columns: DimCategory[Category], Values: _Measures[Budget Variance % To Date] }
            sort_policy: category_asc
            color_strategy: semantic
            conditional_formatting: "Data bars: positive #4472C4, negative #ED7D31, axis at 0; values shown with sign; text stays #1D5185"
            drillthrough_source: "Product Detail on DimCategory[Category]"
          - id: region_bridge
            region: bridge
            kind: waterfallChart
            purpose: "Which regions add up to the total budget gap?"
            field_bindings: { Category: DimRegion[RegionName], Y: _Measures[Budget Variance To Date] }
            sort_policy: value_desc
            color_strategy: semantic
            formatting_notes: "Increase #4472C4, decrease #ED7D31, total #1D5185; data labels on"
        space_audit:
          content_cell_count: 132
          placed_cell_count: 132
          empty_cell_pct: 0
          unplaced_regions: []
          largest_region: { name: matrix, pct_of_content: 34 }
          balance_rationale: "Matrix gets the tall right column because 3 areas + 8 regions + total need vertical room; monthly combo (35 cells) and bridge (28 cells) stack on the left so when and contribution read together."
    - name: Product Detail
      role: drillthrough
      archetype: Analytical
      layout_variant: A
      variant_rationale: "20 subcategories suit a scale-vs-margin quadrant, 8 brands a ranked bar, 120 products an expandable matrix."
      drillthrough_fields: [DimCategory[Category]]
      navigation:
        - element: button
          action: Back
          label: "Back"
        - element: page_navigator
          action: PageNavigation
          target: "Overview | Budget Variance | Product Detail | Page 1 | Page 2 (all visible pages)"
          label: "Overview / Budget Variance / Product Detail"
      page_background: "#FFFFFF"
      layout_summary: "Header row with Back button; 4-card KPI strip; subcategory quadrant left, brand growth bar right; expandable product matrix across the bottom."
      layout_contract:
        canvas: { width: 1920, height: 1080, margin: 32, gutter: 24, snap: 8 }
        grid:
          columns: 12
          rows: 12
          regions:
            header:   [1, 1, 6, 2]
            back:     [6, 1, 7, 2]
            nav:      [7, 1, 9, 2]
            filters:  [9, 1, 13, 2]
            kpis:     [1, 2, 13, 4]
            quadrant: [1, 4, 7, 9]
            brands:   [7, 4, 13, 9]
            detail:   [1, 9, 13, 13]
        placements:
          - id: page_title
            region: header
            kind: textbox
            text: "Which products drive sales and margin, and which are slipping?"
            purpose: "Frame the product question."
          - id: back_button
            region: back
            kind: actionButton
            action: Back
            text: "Back"
            purpose: "Return to the page the user drilled from."
          - id: page_nav
            region: nav
            kind: pageNavigator
            purpose: "Move between the three CFO pages."
          - id: year_slicer
            region: filters
            kind: slicer
            field_bindings: Date[Year]
            slicer_type: dropdown
            default_selection: 2026
            single_select: true
            sync_group: cfo_year
            slot: 1
            of: 3
          - id: region_slicer
            region: filters
            kind: slicer
            field_bindings: DimRegion[RegionName]
            slicer_type: dropdown
            sync_group: cfo_region
            slot: 2
            of: 3
          - id: segment_slicer
            region: filters
            kind: slicer
            field_bindings: DimCustomer[Segment]
            slicer_type: dropdown
            slot: 3
            of: 3
          - id: kpi_sales
            region: kpis
            kind: cardVisual
            purpose: "How much did these products sell, and is it growing?"
            field_bindings: { value: _Measures[Total Sales], reference: _Measures[Sales YoY % To Date] }
            insight_basis: "Signed YoY % to date"
            color_strategy: measure_match
            slot: 1
            of: 4
          - id: kpi_margin
            region: kpis
            kind: cardVisual
            purpose: "How much margin did they earn?"
            field_bindings: { value: _Measures[Gross Margin], reference: _Measures[Gross Margin %] }
            insight_basis: "Margin rate as context for margin dollars"
            color_strategy: measure_match
            slot: 2
            of: 4
          - id: kpi_margin_delta
            region: kpis
            kind: cardVisual
            purpose: "Is margin rate improving or eroding?"
            field_bindings: { value: _Measures[Gross Margin % Δ pts], reference: _Measures[Gross Margin % PY To Date] }
            insight_basis: "Margin-point change vs prior year to date"
            color_strategy: semantic
            slot: 3
            of: 4
          - id: kpi_aov
            region: kpis
            kind: cardVisual
            purpose: "What is the average order worth?"
            field_bindings: { value: _Measures[Avg Order Value], reference: _Measures[Orders] }
            insight_basis: "Order count as context"
            color_strategy: none
            slot: 4
            of: 4
          - id: subcategory_quadrant
            region: quadrant
            kind: scatterChart
            purpose: "Which subcategories combine scale with healthy margin?"
            field_bindings: { Details: DimProduct[Subcategory], X: _Measures[Total Sales], Y: _Measures[Gross Margin %], Tooltips: [_Measures[Sales YoY % To Date], _Measures[Gross Margin]] }
            color_strategy: measure_match
            formatting_notes: "Single color #0D99FF; X and Y average reference lines in #A5A5A5 dashed; category labels on"
          - id: brand_growth
            region: brands
            kind: clusteredBarChart
            purpose: "Which brands are growing or shrinking against last year?"
            field_bindings: { Category: DimProduct[Brand], X: [_Measures[Total Sales], _Measures[Sales PY To Date]], Tooltips: [_Measures[Sales YoY % To Date]] }
            sort_policy: value_desc
            sort_by: _Measures[Total Sales]
            color_strategy: measure_match
          - id: product_matrix
            region: detail
            kind: pivotTable
            purpose: "Which individual products lead or lag on sales, growth and margin?"
            field_bindings: { Rows: [DimProduct[Subcategory], DimProduct[ProductName]], Values: [_Measures[Total Sales], _Measures[Sales YoY % To Date], _Measures[Gross Margin], _Measures[Gross Margin %], _Measures[Sales Sparkline SVG], _Measures[Margin Progress SVG]] }
            sort_policy: value_desc
            sort_by: _Measures[Total Sales]
            color_strategy: semantic
            conditional_formatting: "Up/down icons and semantic font color on Sales YoY % To Date"
            expand_default: "Subcategory level collapsed"
        space_audit:
          content_cell_count: 132
          placed_cell_count: 132
          empty_cell_pct: 0
          unplaced_regions: []
          largest_region: { name: detail, pct_of_content: 36 }
          balance_rationale: "Quadrant and brand bar split evenly (30 cells each) as peer analyses; product matrix takes full width for 6 value columns including SVG columns."
  interaction_pattern:
    drill_targets: ["Product Detail (DimCategory[Category]) from Overview category_scorecard and Budget Variance variance_matrix"]
    cross_filter_rules: "Filter for all chart/table sources to all page visuals including KPI cards; slicers are not cross-filtered by visuals"
    slicer_sync: "cfo_year and cfo_region synced across all three pages; segment slicer Product Detail only"
    tooltips: "Default tooltips with formatted measures; no report-page tooltips in v1"
    bookmarks: []
  accessibility:
    alt_text_strategy: "headline+comparison, e.g. 'Line chart: monthly sales vs budget for the selected year'"
    contrast_notes: "Text #1D5185 on #FFFFFF about 8:1. #ED7D31 (about 2.8:1) and #0D99FF (about 3:1) are graphics only, never text, and always paired with signed data labels or up/down glyphs. #FFC000 is fill only. #A5A5A5 is for baselines and gridlines, never sole data carrier."
    tab_order: "Title, navigator, slicers, KPI cards left to right, then visuals top-left to bottom-right"
    min_font_pt: 11
  theme:
    base: "references/design/assets/base.json adapted: Eigen X Boardroom (data colors #1D5185, #0D99FF, #4472C4, #A5A5A5, #FFC000, #ED7D31; header font 'Gill Sans MT', fallback Segoe UI; body font Roboto, fallback Segoe UI)"
    user_overrides: "Existing Page 1/Page 2 visuals keep their current formatting; only theme-inherited defaults change."
```

## Implementation notes
- Model changes (DONE): add the 13 measures listed under Model requirements to the local model through the modeling MCP. Validate each with a DAX query (2026 to-date totals, and a check that Nov–Dec budget is excluded). Export to TMDL. Apply the approved `SvgProgressBar` color change.
- PBIR/report authoring: add 3 pages and the custom theme. Put the new pages first in page order; keep Page 1/Page 2 visible after them. Set slicer sync groups, the drillthrough and the Back button.
- Validation: `powerbi-report-author` validate after each page. Check that every JSON file parses.
- Desktop screenshot verification: reload in Power BI Desktop and screenshot all 3 pages. Then fix overlap, truncation and contrast issues.
- Publishing boundary: local only. No Fabric calls.
- Risks:
  - Gill Sans MT and Roboto render only where they're installed. Viewers without them, and the Power BI service, fall back to Segoe UI.
  - Changing `SvgProgressBar` also restyles the existing pages.
  - Pivot tables with SVG image columns need a fixed row height to render cleanly.
  - Report text (titles, labels) isn't covered by the model's es-ES and fr-FR translations.

## As-built changes after screenshot review (2026-11-29)

The YAML contract above is the approved design. `tools/build-cfo-report.js` is the as-built implementation; these deviations came out of Desktop screenshot review:

- Layout: header band is 80px (slicers need 80px), with the page navigator under the title; KPI cards are 136px tall (value, label and reference line); chart rows start at y=296.
- Monthly variance: plain column chart instead of a combo; combo charts ignore field-value colours. The cumulative gap is in the tooltip and on the "Regions below budget" card.
- Variance matrix: regions as rows (Area > Region expansion state was not honoured) and no in-cell data bars, because navy text on orange/blue bars failed contrast. Direction is carried by the ▲/▼ format strings.
- Tables: no conditional font colour, since orange text fails AA; ▲/▼ format strings on `Sales YoY % To Date`, `Budget Variance % To Date` and `Gross Margin % Δ pts` carry direction.
- Overview scorecard uses `Budget Progress To Date SVG` (added); `Budget Progress SVG` compares against the full-year budget.
- Scatter: 35% margin target line instead of an average line.
- KPI reference-label custom titles need two `referenceLabelTitle` entries (pattern taken from a Desktop-saved card).
- Fonts: Gill Sans MT and Roboto fall back to Segoe UI where they are not installed.

## Standards pass (2026-11-29): sentence case, 16px grid, alt text, contrast

- **Sentence case:** visual titles were already sentence case. Page names are now "Budget variance" and "Product detail" (they appear in the page tabs). Axis, legend, tooltip and column names show friendly sentence-case labels ("Total sales", "Gross margin %", "Variance to budget", "Region").
- **16px grid:** every x, y, width and height is a multiple of 16. CFO pages use 48px side margins, a 32px top margin and 32px gutters, and the generator refuses to write an off-grid visual. Page 1 and Page 2 visuals were snapped to the nearest 16px, with no overlaps.
- **Alt text:** every visual on all 5 pages has a one-sentence description (35 CFO visuals, enforced by the generator; 6 on Page 1 and Page 2).
- **Theme contrast (WCAG 2.1; text 4.5:1, meaningful graphics 3:1, against white):**
  - Navy #1D5185 8.18:1 (all text); blue #4472C4 4.72:1.
  - Sky #0D99FF 2.99:1, orange #ED7D31 2.77:1, grey #A5A5A5 2.46:1, amber #FFC000 1.64:1.
  - Fixes:
    - Budget line grey → blue, dashed.
    - Prior-year and variance bars get a 1px navy outline.
    - Scatter points sky → navy.
    - Waterfall labels moved outside the bars in navy; the value axis starts at the new hidden measure `Waterfall Axis Min` (1.25 × total variance) so they clear the category axis.
  - Remaining fills that are below 3:1 but always carry a text label: amber/orange progress-bar fills, card accent bars, grey borders and gridlines.

## CFO UX review (2026-11-29)

### Implemented
- **Contradicting budget figures no longer reachable.**
  - Page 1 and Page 2 are `HiddenInViewMode`, and the page tabs exclude them explicitly.
  - Their visuals use the uncapped `Budget Variance` measures, e.g. "▼ 9.4% vs budget" against "▼ 0.9%" on Overview.
  - Both pages stay in the file. Authors can still open them in Desktop editing.
- **Data currency stamp.** Each CFO page shows "Actuals through 31 Oct 2026" right of the page tabs. It comes from the new `Actuals Through Label` measure (built from `Last Actual Date`, en-US date format), so it updates on refresh.

### Open findings (not implemented), ranked by impact
1. **No full-year landing view.**
   - "Still needed: $15M" reads as alarming without context.
   - The Nov–Dec 2026 budget ($14.28M) is close to the Nov–Dec 2025 actuals ($13.56M) grown at +4.7% (about $14.2M), so the year lands at about −$0.47M (−0.8%) on that rough estimate.
   - Add a projected full-year vs budget KPI and a cumulative actual + forecast line.
2. **Product detail doesn't show "which are slipping".** Add a diverging YoY % or margin-change bar by subcategory, colour the scatter by trend, and put brand YoY % on labels.
3. **Drillthrough context isn't visible.** Add a dynamic subtitle with the active category, region and segment.
4. **Overview trend chart answers the wrong question.**
   - Actual and budget overlap, so the 0.9% gap is invisible.
   - The truncated y-axis exaggerates the Nov–Dec budget ramp.
   - Replace it with cumulative YTD actual + forecast vs budget.
5. **Overview progress bars are all ~99% yellow** (90%/100% thresholds). Use a diverging variance bar or tighter thresholds.
6. **Variance matrix has nothing to draw the eye.** Sort by Total, worst first, and flag cells beyond −2%. A heatmap needs a palette exception for light tints.
7. **Budget page waterfall repeats the Overview region bar chart.** Use it for budget → actual → projected full year, or for category effects.
8. **"Margin vs 35% target" label reads as a margin** (58.2% shown next to a 20.4% margin). Show the gap in points, or use a bullet chart.
9. **Weak KPI choice.** Replace "Orders" on Overview with the projected landing or margin $.
10. **Key numbers are hover-only.** The cumulative gap and brand growth don't appear on touch devices or in print.
11. **Scatter labels.** Point labels overlap around $1.5M, and "Laptops" is clipped at the right edge.
12. **Accessibility leftovers.**
    - Yellow and orange progress fills look alike to people with red-green colour blindness (the % label carries the meaning).
    - Slicer dropdown borders are likely below 3:1.
    - Page 2's HTML card uses its own colours and hasn't been checked.
13. **No mobile layouts.** Add portrait layouts for the three CFO pages: title, Year slicer, 2×2 KPIs and one main visual, without the matrices.

## Margin page review (2026-11-29)

Senior review of the `Discount %` measure and the new **Margin** page (fourth visible page: header, small multiples of Gross Margin % and Discount % by quarter per category, category × quarter matrix).

### Fixed
- **H1. Line chart colours.** Six category lines used theme colours, four of them below 3:1 on white (#FFC000 1.64, #A5A5A5 2.46, #ED7D31 2.77, #0D99FF 2.99), and colour was the only way to tell the lines apart. Both charts are now small multiples (one panel per category, 3 × 2) with a single navy (#1D5185) line. No legend, no colour coding.
- **M1. Translations.** Added es-ES (`Descuento %`, folder `01 Ventas`) and fr-FR (`Remise %`, folder `01 Ventes`) for `Discount %`.
- **M2. Navigator alt text** now lists all four pages, on every CFO page.
- **L1. Slicer alt text** reads "synced across the CFO pages" instead of "three CFO pages", on every CFO page.

### Open findings
- **M3. Page navigator may truncate.** It's still 512 px wide, now for four tabs (~128 px each). "Budget variance" may truncate at 10 pt. Measure with `powerbi-report-author text`. If needed, widen it to ~640 px on all four pages and move the "Actuals through" card left.
- **M4. No rendered check yet.** Power BI Desktop isn't installed on the build machine. Screenshot Margin, plus the three pages whose navigator alt text changed. Confirm the small-multiples panels and the matrix read well.
- **L2. No DAX test for Discount %.** Add Test 5 to `DAXQueries/Tests.dax`: compare with `SUMX(Quantity*UnitPrice*DiscountPct) / SUMX(Quantity*UnitPrice)` for 2026, within 0.0001.
- **L3. Docs drift.** This spec's identity and page-plan sections still describe three pages. `ContosoFinance_Data_Dictionary.xlsx` has no `Discount %` row.
- **L4. Rounding mix in Discount %.** The measure combines `[Total Sales]` (cent-rounded lines) with unrounded list sales. The error is negligible, but computing the discount directly (`SUMX(Quantity*UnitPrice*DiscountPct)`) states the intent exactly.
- **L5. Partial Q4 2026.** Actuals end 31 Oct 2026, so Q4 2026 is October only. Add a subtitle, or show months for the current year.
- **P1 (pre-existing). The YoY % calculation item on ratio measures** returns a relative change (5% → 6% shows +20%), not percentage points. This affects Gross Margin % and Discount %. Decide whether ratio measures should get a points delta, or document the limitation.
