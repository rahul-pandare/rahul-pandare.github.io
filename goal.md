## Goal
In the **Blog** section to my website add a new blog post with one post about my
bidisperse suspension research. The post includes an **interactive plot** of my simulation data.

**Do not commit or push anything.** When you're done, run the site locally and give me the URL so I can review it.

## Inputs (in `assets/research_data/`)
- **CSV files**: results from my simulations of bidisperse suspensions. Each file (or group of
  files) is one combination of:
  - `ar`: size ratio of the large to small particles. Values run from 1 to 4. ar = 1 is monodisperse.
  - `vr`: volume fraction ratio of the two particle populations. Values are 0.25, 0.5 and 0.75.
  - Each case has columns such as volume fraction (phi), relative viscosity, shear rate,
    particle pressure, N1 and N2.
- **PDF**: my published paper on this work. Use it for the physics, terminology, figures to
  reference, and the citation.

## Step 1: Explore before building (report back before coding)
1. Look at the site's structure: framework/static generator, how pages and the nav are defined,
   existing styling, and how assets are served. The blog should match the current look and feel.
2. Read the CSVs. Tell me the actual file naming scheme, the column names and units, which
   (ar, vr) combinations exist, and whether the phi values are the same across cases. Do not
   assume column names from my description.
3. Read the PDF and pull out the key findings for the blog post.
4. Give me a short plan (files you'll add or change, the data format, the plotting library) and
   any questions. Wait for my OK before you implement.

## Step 2: Data pipeline
- Write a small, re-runnable script (Python is fine) that converts the CSVs into one compact JSON
  file the page loads. Don't hand-edit the data. I may add more cases later and want to regenerate it.
- Keep the original values. Do the interpolation in the browser, not in the preprocessing step.

## Step 3: Interactive plot
- **Axis selectors**: two dropdowns so the viewer can pick any variable for the x-axis and any
  for the y-axis (e.g. viscosity vs phi, N1 vs shear rate). Use readable labels with units.
- **Sliders** for `ar` (1 to 4) and `vr` (0.25 to 0.75) that update the curve in real time.
- **Interpolation**:
  - Between the simulated values, interpolate linearly in both ar and vr. That is bilinear
    interpolation between the four neighboring simulated cases.
  - If the cases have different phi (or x-axis) grids, resample them onto a common grid first.
    Don't extrapolate outside the range the simulations cover.
  - **Physics edge case:** at ar = 1 the suspension is monodisperse, so vr has no meaning. Treat
    the ar = 1 data as the same for every vr. You can also grey out the vr slider at ar = 1.
- **Make it honest**: when the slider sits exactly on a simulated case, show the real data
  points as markers. Show interpolated curves as a line and clearly label them
  "interpolated (ar = X.XX, vr = Y.YY)".
- Nice to have: a log/linear toggle for each axis. Some quantities, like N2, can be negative, so
  handle log scale gracefully. Also add an option to pin the current curve so the viewer can
  compare it against another.
- Use a lightweight library (Plotly.js or Chart.js via CDN, or whatever fits the existing site).
  It must work on mobile.

## Step 4: Blog post
- About 500–800 words, aimed at a technically curious reader rather than only specialists: what
  bidisperse suspensions are, why the size ratio and volume ratio matter, the main findings from
  the paper, and how to use the plot.
- Base every claim on the PDF. Don't invent results. Add a citation/link to the paper and
  author/date info.
- Set up the blog index page so more posts can be added later.

## Step 5: Verify
- Run the site locally and check it in a browser: the nav link, the post page, the dropdowns,
  the sliders (including ar = 1 and the edge values), and that there are no console errors.
- Spot-check that the plot exactly reproduces the raw CSV values at one or two simulated
  (ar, vr) cases.
- Finish with a summary: files changed, how to regenerate the data, the local URL and any
  open issues.