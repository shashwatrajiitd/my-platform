export const targetUrl = 'https://app.example.com/atlas'

export const checks = [
  {
    name: 'Pause',
    scenario: 'Pause the run at 42%.',
    expected: 'Hold at 42%',
    state: 'Paused',
    progress: 42,
  },
  {
    name: 'Resume',
    scenario: 'Resume without a reset.',
    expected: 'Above 42%',
    state: 'Resumed',
    progress: 68,
  },
]

export function reportUrl(): string {
  const domain = new URL(targetUrl).hostname
  const results = checks
    .map(({ name, scenario, expected, state, progress }, i) => {
      return `<article>
      <div>
        <h2>${name} <small>Passed</small></h2>
        <p>${scenario}</p>
        <dl>
          <div><dt>Expected</dt><dd>${expected}</dd></div>
          <div><dt>Observed</dt><dd>42% → ${progress}%</dd></div>
        </dl>
      </div>
      <figure>
        <div class="browser">
          <div class="url"><span aria-hidden="true">● ● ●</span> ${domain}</div>
          <div class="status"><b>Atlas</b> ${state} <strong>${progress}%</strong></div>
          <div class="track" aria-hidden="true"><div style="width:${progress}%"></div></div>
        </div>
        <figcaption>Screenshot 0${i + 1} · Reviewed by QA</figcaption>
      </figure>
    </article>`
    })
    .join('')

  const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Atlas</title>
<style>
body{margin:0;background:#f0f4f3;color:#162a30;font:1rem/1.5 system-ui,sans-serif}
main{background:white;max-width:45rem;margin:4vh auto;padding:clamp(1.25rem,5vw,4rem);border-top:5px solid #07684e}
h1{font:normal 3.5rem/1.1 Georgia,serif;margin:.45em 0 .2em}
p,h2,dl,dd,figure{margin:0}
header>p:first-child,dt,small{font:600 .8rem/1.5 monospace;text-transform:uppercase;letter-spacing:.07em}
header>p:first-child,small,strong{color:#07684e}
header>p:last-child{margin:1.6rem 0;overflow-wrap:anywhere}
h2,dl,.status{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.8rem}
small{padding:.12rem .6rem;border:1px solid;border-radius:1rem}
article{display:grid;grid-template-columns:1.2fr 1fr;gap:2rem;align-items:center;border-top:1px solid #b8cac5;padding:1.45rem 0;break-inside:avoid}
article p,dt,figcaption{color:#465961}
dl{margin-top:1rem;font-variant-numeric:tabular-nums}
dl div{flex:1 0 8rem}
.browser{border:1px solid #91a6aa;border-radius:.6rem;overflow:hidden}
.url{padding:.35rem .8rem;background:#eef3f4;border-bottom:1px solid #cdd9db;font: .8rem/1.5 monospace}
.url span{color:#60777e;margin-right:.5rem}
.status{padding:.6rem 1rem;font-size:.9rem}
.status strong{font-size:1.15rem}
.track{margin:0 1rem 1rem;border:1px solid #9caaad;border-radius:1rem;overflow:hidden}
.track div{border-top:.46rem solid #bc5016}
figcaption{margin-top:.35rem;font-size:.8rem}
@media screen and (max-width:46rem){article{grid-template-columns:1fr;gap:1rem}}
@page{size:A4;margin:18mm}
@media print{html{font-size:11pt}body{background:white}main{margin:auto;padding:1rem 0;max-width:none}article{gap:1.5rem}}
</style></head>
<body><main>
<header>
<p>Run QA-042 · Simulated data and screenshots</p>
<h1>Atlas</h1>
<p>Two agents each wrote one test. A QA tester reviewed the recorded run and checked both screenshots against the expected results.</p>
<p><b>${domain}</b><br>${targetUrl}</p>
</header>
<p><strong>${checks.length} passed</strong> · 0 failed</p>
${results}
</main></body></html>`
  return 'data:text/html;charset=utf-8,' + encodeURIComponent(html)
}
