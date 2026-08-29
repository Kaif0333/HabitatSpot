# Builds the HabitatSpot Blueprint artifact (HTML) from sitemap.json + assets.json + workflow.json
import json, html, sys, os, re

S = os.path.dirname(os.path.abspath(__file__))
sitemap = json.load(open(os.path.join(S, 'sitemap.json'), encoding='utf-8'))
data = json.load(open(os.path.join(S, 'assets.json'), encoding='utf-8'))   # {"sets":[...], "research":{...}, "critic":{...}, "order":[...], "brand":{...}}

def e(s):
    return html.escape(str(s if s is not None else ''), quote=True)

MODE_LABEL = {'shared': 'Shared & brand', 'stay': 'Stay & Rentals', 'buy': 'Buy & Sell Property', 'jobs': 'Jobs'}
TOOL_CLASS = lambda t: 'flow' if 'flow' in t.lower() or 'veo' in t.lower() else ('banana' if 'banana' in t.lower() or 'gemini' in t.lower() else 'gpt')

def chip(text, cls=''):
    return f'<span class="chip {cls}">{e(text)}</span>'

# ---------- sitemap ----------
def render_sitemap():
    out = []
    for g in sitemap['groups']:
        out.append(f'<section class="smgroup" data-accent="{e(g["accent"])}" id="sm-{e(g["key"])}">')
        out.append(f'<div class="smhead"><span class="sw"></span><h3>{e(g["title"])}</h3><span class="count">{len(g["pages"])} pages</span></div>')
        out.append(f'<p class="smnote">{e(g["note"])}</p>')
        out.append('<div class="smtable"><table><thead><tr><th>Address</th><th>Page</th><th>What it does</th></tr></thead><tbody>')
        for p in g['pages']:
            out.append(f'<tr><td class="path">{e(p["path"])}</td><td class="pname">{e(p["name"])}</td><td>{e(p["what"])}</td></tr>')
        out.append('</tbody></table></div></section>')
    return '\n'.join(out)

# ---------- assets ----------
def render_asset(a, setkey, n):
    tool = a.get('tool', '') or ''
    typ = a.get('type', '')
    pri = a.get('priority', '')
    build = a.get('build', 'generate')
    crit = ''
    if a.get('fix_note'):
        crit = f'<div class="fix"><strong>Reviewer fixes applied:</strong> {e(a["fix_note"])}</div>'
    if build == 'code':
        inputs = f'<div><dt>Generated inputs it uses</dt><dd>{e(a.get("inputs",""))}</dd></div>' if a.get('inputs') else '<div><dt>Generated inputs it uses</dt><dd>None — pure code.</dd></div>'
        return f'''
<article class="asset code" id="{e(a["id"])}" data-mode="{e(setkey)}">
  <header class="ahead">
    <div class="aid"><span class="anum">{n:02d}</span><code>{e(a["id"])}</code></div>
    <h4>{e(a["name"])}</h4>
    <div class="chips">{chip('Code', 'build code')}{chip(typ, 'type')}{chip(pri, 'pri ' + pri) if pri else ''}</div>
  </header>
  <dl class="meta">
    <div><dt>Used where</dt><dd>{e(a.get("used_where",""))}</dd></div>
    <div><dt>Specs</dt><dd>{e(a.get("specs",""))}</dd></div>
    {inputs}
  </dl>
  <div class="tech"><div class="plabel">How it is built</div><p>{e(a.get("technique",""))}</p></div>
  {('<div class="avoid"><span class="plabel">Keep consistent</span> ' + e(a.get("consistency",""))+'</div>') if a.get('consistency') else ''}
  {crit}
</article>'''
    pipeline = ''.join(f'<li>{e(s)}</li>' for s in a.get('pipeline', []))
    mobile = ''
    if a.get('mobile_prompt'):
        mobile = f'''<div class="pblock"><div class="plabel">Mobile 9:16 variant <button class="copy" type="button">Copy</button></div><pre class="prompt">{e(a["mobile_prompt"])}</pre></div>'''
    return f'''
<article class="asset" id="{e(a["id"])}" data-mode="{e(setkey)}">
  <header class="ahead">
    <div class="aid"><span class="anum">{n:02d}</span><code>{e(a["id"])}</code></div>
    <h4>{e(a["name"])}</h4>
    <div class="chips">{chip('Generate', 'build gen')}{chip(tool, 'tool ' + TOOL_CLASS(tool))}{chip(typ, 'type')}{chip(pri, 'pri ' + pri) if pri else ''}</div>
  </header>
  <dl class="meta">
    <div><dt>Used where</dt><dd>{e(a.get("used_where",""))}</dd></div>
    <div><dt>Specs</dt><dd>{e(a.get("specs",""))}</dd></div>
    <div><dt>Keep consistent</dt><dd>{e(a.get("consistency",""))}</dd></div>
  </dl>
  <div class="pipe"><div class="plabel">Pipeline</div><ol>{pipeline}</ol></div>
  <div class="pblock"><div class="plabel">Prompt <button class="copy" type="button">Copy</button></div><pre class="prompt">{e(a.get("prompt",""))}</pre></div>
  {mobile}
  <div class="avoid"><span class="plabel">Negative field / constraints</span> {e(a.get("avoid",""))}</div>
  {crit}
</article>'''

def render_sets():
    out = []
    for s in data['sets']:
        key = s['key']
        out.append(f'<section class="aset" data-accent="{e(key)}" id="set-{e(key)}">')
        out.append(f'<div class="sethead"><span class="sw"></span><div><h3>{e(MODE_LABEL.get(key, key))}</h3><p>{e(s.get("intro",""))}</p></div><span class="count">{len(s["assets"])} assets</span></div>')
        for i, a in enumerate(s['assets'], 1):
            out.append(render_asset(a, key, i))
        out.append('</section>')
    return '\n'.join(out)

def render_list(items, cls=''):
    return f'<ul class="{cls}">' + ''.join(f'<li>{e(i)}</li>' for i in items) + '</ul>'

def render_ol(items, cls=''):
    return f'<ol class="{cls}">' + ''.join(f'<li>{e(i)}</li>' for i in items) + '</ol>'

brand = data['brand']
swatches = ''.join(f'<div class="swatch"><span class="dot" style="background:{e(c["hex"])}"></span><b>{e(c["name"])}</b><code>{e(c["hex"])}</code><small>{e(c["use"])}</small></div>' for c in brand['colors'])

# TOC
toc_sets = ''.join(f'<li><a href="#set-{e(s["key"])}">{e(MODE_LABEL.get(s["key"], s["key"]))}</a></li>' for s in data['sets'])
toc_sm = ''.join(f'<li><a href="#sm-{e(g["key"])}">{e(g["title"])}</a></li>' for g in sitemap['groups'])

total_assets = sum(len(s['assets']) for s in data['sets'])
total_pages = sum(len(g['pages']) for g in sitemap['groups'])
n_code = sum(1 for s in data['sets'] for a in s['assets'] if a.get('build') == 'code')
n_gen = total_assets - n_code

page = f'''<title>HabitatSpot Blueprint</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,700&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500&display=swap">
<style>
:root{{
  --paper:#F8F6F1; --paper-2:#FFFFFF; --paper-3:#EFEBE3; --ink:#1B1A17; --ink-2:#4A463F; --muted:#6F6A60; --line:#DED9CF;
  --stay:#E76F51; --stay-soft:#FBE9E2; --buy:#2A9D8F; --buy-soft:#E1F1EE; --jobs:#4F5BFF; --jobs-soft:#E6E8FF; --neutral:#8A847A; --neutral-soft:#ECE8E0; --shared:#B08D57; --shared-soft:#F3EBDD;
  --code-bg:#F1EEE7; --shadow:0 1px 2px rgba(27,26,23,.06),0 8px 24px -12px rgba(27,26,23,.18);
}}
@media (prefers-color-scheme: dark){{ :root:not([data-theme="light"]){{
  --paper:#151412; --paper-2:#1D1B18; --paper-3:#24211D; --ink:#EDE9E1; --ink-2:#C9C3B7; --muted:#9A948A; --line:#33302A;
  --stay-soft:#3A2119; --buy-soft:#163330; --jobs-soft:#1E2150; --neutral-soft:#2A2723; --shared-soft:#33291B; --code-bg:#1A1816; --shadow:0 1px 2px rgba(0,0,0,.4),0 8px 24px -12px rgba(0,0,0,.6);
}} }}
:root[data-theme="dark"]{{
  --paper:#151412; --paper-2:#1D1B18; --paper-3:#24211D; --ink:#EDE9E1; --ink-2:#C9C3B7; --muted:#9A948A; --line:#33302A;
  --stay-soft:#3A2119; --buy-soft:#163330; --jobs-soft:#1E2150; --neutral-soft:#2A2723; --shared-soft:#33291B; --code-bg:#1A1816; --shadow:0 1px 2px rgba(0,0,0,.4),0 8px 24px -12px rgba(0,0,0,.6);
}}
*{{box-sizing:border-box}}
body{{margin:0;background:var(--paper);color:var(--ink);font-family:Geist,"Segoe UI",system-ui,sans-serif;font-size:16px;line-height:1.55;-webkit-font-smoothing:antialiased}}
h1,h2,h3,h4{{font-family:"Bricolage Grotesque",Geist,system-ui,sans-serif;text-wrap:balance;margin:0;letter-spacing:-.01em}}
a{{color:inherit}}
code,pre,.path{{font-family:"Geist Mono",ui-monospace,Menlo,Consolas,monospace}}
.wrap{{display:grid;grid-template-columns:240px minmax(0,1fr);gap:48px;max-width:1240px;margin:0 auto;padding:40px 28px 120px}}
@media (max-width:900px){{.wrap{{grid-template-columns:1fr;gap:24px;padding:24px 16px 80px}} .rail{{position:static!important}}}}
.rail{{position:sticky;top:24px;align-self:start;font-size:13px}}
.rail .brand{{font-family:"Bricolage Grotesque";font-weight:700;font-size:20px;margin-bottom:18px}}
.rail .brand small{{display:block;font-family:Geist;font-weight:400;color:var(--muted);font-size:12px;margin-top:2px}}
.rail h5{{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:16px 0 6px;font-weight:600}}
.rail ul{{list-style:none;margin:0;padding:0}}
.rail li a{{display:block;padding:4px 0;color:var(--ink-2);text-decoration:none;border-left:2px solid transparent;padding-left:10px}}
.rail li a:hover,.rail li a:focus-visible{{color:var(--ink);border-left-color:var(--ink)}}
.rail li.sub a{{padding-left:22px;font-size:12px}}
main{{min-width:0}}
.hero{{padding:8px 0 40px;border-bottom:1px solid var(--line);margin-bottom:40px}}
.eyebrow{{font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:600}}
.hero h1{{font-size:clamp(38px,5vw,60px);line-height:1.02;font-weight:700;margin:10px 0 16px;max-width:14ch}}
.hero p{{max-width:62ch;color:var(--ink-2);font-size:17px;margin:0 0 14px}}
.stats{{display:flex;gap:28px;flex-wrap:wrap;margin-top:20px}}
.stats div{{font-family:"Bricolage Grotesque";font-size:28px;font-weight:600;font-variant-numeric:tabular-nums}}
.stats div small{{display:block;font-family:Geist;font-size:12px;color:var(--muted);font-weight:400;letter-spacing:.04em;text-transform:uppercase}}
.modes{{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:22px 0 0}}
@media (max-width:640px){{.modes{{grid-template-columns:1fr}}}}
.mode{{padding:14px 16px;border-radius:14px;border:1px solid var(--line);background:var(--paper-2)}}
.mode b{{display:flex;align-items:center;gap:8px;font-family:"Bricolage Grotesque";font-size:17px}}
.mode span.dot{{width:12px;height:12px;border-radius:50%;display:inline-block}}
.mode p{{margin:6px 0 0;font-size:13px;color:var(--muted)}}
section.part{{margin:0 0 64px}}
section.part>h2{{font-size:clamp(26px,3.2vw,36px);font-weight:600;margin-bottom:6px}}
section.part>p.lead{{color:var(--ink-2);max-width:66ch;margin:0 0 22px;font-size:16px}}
.callout{{border:1px solid var(--line);background:var(--paper-2);border-radius:14px;padding:16px 18px;margin:0 0 18px;box-shadow:var(--shadow)}}
.callout h4{{font-size:15px;margin-bottom:6px}}
.callout ul,.callout ol{{margin:6px 0 0;padding-left:20px;color:var(--ink-2)}}
.callout li{{margin:4px 0}}
.grid2{{display:grid;grid-template-columns:1fr 1fr;gap:16px}}
@media (max-width:760px){{.grid2{{grid-template-columns:1fr}}}}
/* sitemap */
.smgroup{{margin:0 0 28px;border:1px solid var(--line);border-radius:16px;background:var(--paper-2);overflow:hidden}}
.smhead{{display:flex;align-items:center;gap:12px;padding:14px 18px;border-bottom:1px solid var(--line)}}
.smhead h3,.sethead h3{{font-size:19px;font-weight:600;flex:1}}
.count{{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}}
.sw{{width:14px;height:14px;border-radius:4px;background:var(--neutral);flex:none}}
[data-accent="stay"] .sw{{background:var(--stay)}} [data-accent="buy"] .sw{{background:var(--buy)}} [data-accent="jobs"] .sw{{background:var(--jobs)}} [data-accent="shared"] .sw{{background:var(--shared)}}
[data-accent="stay"] .smhead,[data-accent="stay"] .sethead{{background:var(--stay-soft)}} [data-accent="buy"] .smhead,[data-accent="buy"] .sethead{{background:var(--buy-soft)}} [data-accent="jobs"] .smhead,[data-accent="jobs"] .sethead{{background:var(--jobs-soft)}} [data-accent="shared"] .sethead{{background:var(--shared-soft)}} [data-accent="neutral"] .smhead{{background:var(--neutral-soft)}}
.smnote{{margin:0;padding:12px 18px;color:var(--ink-2);font-size:14px;border-bottom:1px solid var(--line)}}
.smtable{{overflow-x:auto}}
table{{border-collapse:collapse;width:100%;font-size:14px}}
th{{text-align:left;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);font-weight:600;padding:10px 18px;border-bottom:1px solid var(--line)}}
td{{padding:10px 18px;border-bottom:1px solid var(--line);vertical-align:top;color:var(--ink-2)}}
tr:last-child td{{border-bottom:0}}
td.path{{font-size:12.5px;white-space:nowrap;color:var(--ink)}}
td.pname{{font-weight:600;color:var(--ink);white-space:nowrap}}
/* brand */
.swatches{{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:8px 0 18px}}
.swatch{{border:1px solid var(--line);border-radius:12px;padding:10px;background:var(--paper-2);font-size:12px}}
.swatch .dot{{display:block;height:34px;border-radius:8px;margin-bottom:8px;border:1px solid rgba(0,0,0,.06)}}
.swatch b{{display:block;font-size:13px}} .swatch code{{color:var(--muted);font-size:11px}} .swatch small{{display:block;color:var(--muted);margin-top:2px}}
/* assets */
.aset{{margin:0 0 40px}}
.sethead{{display:flex;align-items:center;gap:14px;padding:16px 18px;border:1px solid var(--line);border-radius:16px;margin-bottom:14px}}
.sethead p{{margin:2px 0 0;font-size:13.5px;color:var(--ink-2)}}
.asset{{border:1px solid var(--line);border-radius:16px;background:var(--paper-2);padding:18px 20px;margin:0 0 14px;box-shadow:var(--shadow)}}
.ahead{{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:baseline;margin-bottom:10px}}
.aid{{display:flex;gap:8px;align-items:baseline;font-size:12px;color:var(--muted)}}
.anum{{font-family:"Bricolage Grotesque";font-weight:700;font-size:13px;color:var(--ink)}}
.aid code{{font-size:11.5px}}
.ahead h4{{font-size:18px;font-weight:600;flex:1 1 100%;order:3}}
@media (min-width:760px){{.ahead h4{{flex:1 1 auto;order:0}}}}
.chips{{display:flex;gap:6px;flex-wrap:wrap}}
.chip{{font-size:11.5px;padding:3px 9px;border-radius:999px;border:1px solid var(--line);color:var(--ink-2);background:var(--paper)}}
.chip.tool{{font-weight:600;color:var(--ink)}}
.chip.tool.flow{{background:var(--jobs-soft)}} .chip.tool.banana{{background:var(--stay-soft)}} .chip.tool.gpt{{background:var(--buy-soft)}}
.chip.pri.must{{border-color:var(--ink);color:var(--ink);font-weight:600}}
.chip.build{{font-weight:700;letter-spacing:.04em;text-transform:uppercase;font-size:10.5px}}
.chip.build.code{{background:var(--ink);color:var(--paper);border-color:var(--ink)}}
.chip.build.gen{{background:var(--paper-3);color:var(--ink);border-color:var(--line)}}
.asset.code{{background:var(--paper-3);box-shadow:none}}
.tech p{{margin:0;font-size:14px;color:var(--ink);line-height:1.55}}
.legend{{display:flex;gap:14px;flex-wrap:wrap;margin:0 0 18px;font-size:13px;color:var(--ink-2)}}
.legend span{{display:inline-flex;align-items:center;gap:6px}}
.meta{{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:0 0 12px}}
@media (max-width:760px){{.meta{{grid-template-columns:1fr}}}}
.meta dt{{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);font-weight:600;margin-bottom:3px}}
.meta dd{{margin:0;font-size:13.5px;color:var(--ink-2)}}
.plabel{{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);font-weight:600;display:flex;align-items:center;gap:10px;margin-bottom:6px}}
.pipe ol{{margin:0 0 12px;padding-left:20px;font-size:13.5px;color:var(--ink-2)}} .pipe li{{margin:3px 0}}
.pblock{{margin:0 0 10px}}
pre.prompt{{margin:0;white-space:pre-wrap;word-wrap:break-word;background:var(--code-bg);border:1px solid var(--line);border-radius:12px;padding:14px 16px;font-size:13px;line-height:1.55;color:var(--ink)}}
.copy{{font:inherit;font-size:11px;letter-spacing:.06em;text-transform:uppercase;font-weight:600;padding:3px 10px;border-radius:999px;border:1px solid var(--line);background:var(--paper-2);color:var(--ink);cursor:pointer}}
.copy:hover{{border-color:var(--ink)}} .copy:focus-visible{{outline:2px solid var(--jobs);outline-offset:2px}} .copy.done{{background:var(--buy-soft);border-color:var(--buy)}}
.avoid{{font-size:13px;color:var(--ink-2);margin-top:8px}} .avoid .plabel{{display:inline;margin-right:6px}}
.fix{{margin-top:10px;font-size:13px;color:var(--ink-2);border-top:1px dashed var(--line);padding-top:8px}}
.order li{{margin:5px 0}}
.rules{{columns:2;column-gap:28px;font-size:14px;color:var(--ink-2);padding-left:18px}} @media (max-width:760px){{.rules{{columns:1}}}}
.rules li{{break-inside:avoid;margin:0 0 6px}}
footer{{color:var(--muted);font-size:12px;border-top:1px solid var(--line);padding-top:18px;margin-top:40px}}
@media (prefers-reduced-motion:no-preference){{ .asset{{transition:box-shadow .2s}} }}
</style>

<div class="wrap">
<nav class="rail" aria-label="Contents">
  <div class="brand">HabitatSpot Blueprint<small>Sitemap · brand bible · asset prompts</small></div>
  <h5>Start here</h5><ul><li><a href="#read">Read me first</a></li><li><a href="#workflow">Production workflow</a></li><li><a href="#brand">Brand bible</a></li></ul>
  <h5>Sitemap</h5><ul>{toc_sm}</ul>
  <h5>Asset prompts</h5><ul>{toc_sets}</ul>
  <h5>Before you generate</h5><ul><li><a href="#order">Generation order</a></li><li><a href="#checks">Reviewer checklist</a></li></ul>
</nav>

<main>
<header class="hero">
  <div class="eyebrow">Planning document · no code yet</div>
  <h1>HabitatSpot Blueprint</h1>
  <p>Everything needed before the first line of code: the complete sitemap for all three modes, the brand bible every asset must obey, and a paste-ready prompt for each image and video — with the tool to use, the specs, and the pipeline.</p>
  <div class="stats"><div>{total_pages}<small>pages in sitemap</small></div><div>{n_gen}<small>assets you generate</small></div><div>{n_code}<small>visuals built in code</small></div><div>3<small>modes · one account</small></div></div>
  <div class="modes">
    <div class="mode"><b><span class="dot" style="background:var(--stay)"></span>Stay &amp; Rentals</b><p>Warm morning light. Amber-coral on cream.</p></div>
    <div class="mode"><b><span class="dot" style="background:var(--buy)"></span>Buy &amp; Sell Property</b><p>Grounded earth. Green-teal on stone.</p></div>
    <div class="mode"><b><span class="dot" style="background:var(--jobs)"></span>Jobs</b><p>Electric. Cobalt-violet on cool grey.</p></div>
  </div>
</header>

<section class="part" id="read">
  <h2>Read me first</h2>
  <p class="lead">{e(data['readme']['lead'])}</p>
  <div class="grid2">
    <div class="callout"><h4>Decisions folded into this document</h4>{render_list(data['readme']['decisions'])}</div>
    <div class="callout"><h4>Free tiers — what to know</h4>{render_list(data['readme']['free_tier'])}</div>
  </div>
  <div class="callout"><h4>How "no manual work" is handled legally</h4>{render_list(data['readme']['automation'])}</div>
</section>

<section class="part" id="workflow">
  <h2>Production workflow</h2>
  <p class="lead">{e(data['workflow']['lead'])}</p>
  <div class="grid2">
    <div class="callout"><h4>Which tool for what</h4>{render_list(data['workflow']['tools'])}</div>
    <div class="callout"><h4>Still first, then video</h4>{render_ol(data['workflow']['still_first'])}</div>
    <div class="callout"><h4>Scroll-scrub sequences (frames from video)</h4>{render_ol(data['workflow']['scrub'])}</div>
    <div class="callout"><h4>Cursor-follow turntables</h4>{render_ol(data['workflow']['turntable'])}</div>
    <div class="callout"><h4>Background loops</h4>{render_list(data['workflow']['loops'])}</div>
    <div class="callout"><h4>Transparent icons &amp; cut-outs</h4>{render_list(data['workflow']['icons'])}</div>
  </div>
</section>

<section class="part" id="brand">
  <h2>Brand bible</h2>
  <p class="lead">{e(brand['lead'])}</p>
  <div class="swatches">{swatches}</div>
  <div class="grid2">
    <div class="callout"><h4>Lighting &amp; materials</h4>{render_list(brand['lighting'])}</div>
    <div class="callout"><h4>Camera rules</h4>{render_list(brand['camera'])}</div>
    <div class="callout"><h4>Always</h4>{render_list(brand['always'])}</div>
    <div class="callout"><h4>Never</h4>{render_list(brand['never'])}</div>
  </div>
  <div class="callout"><h4>File naming</h4><p style="margin:0;font-size:14px;color:var(--ink-2)"><code>{e(brand['naming'])}</code></p></div>
</section>

<section class="part" id="sitemap">
  <h2>Sitemap</h2>
  <p class="lead">{e(data['sitemap_lead'])}</p>
  {render_sitemap()}
</section>

<section class="part" id="assets">
  <h2>Asset prompts</h2>
  <p class="lead">{e(data['assets_lead'])}</p>
  <div class="legend"><span>{chip('Code', 'build code')} built at build time — nothing to generate</span><span>{chip('Generate', 'build gen')} you make it with the prompt on the card</span><span>{chip('must', 'pri must')} launch needs it</span></div>
  {render_sets()}
</section>

<section class="part" id="order">
  <h2>Generation order</h2>
  <p class="lead">Make these first; later assets reference them.</p>
  <div class="callout">{render_ol(data['order'], 'order')}</div>
</section>

<section class="part" id="checks">
  <h2>Reviewer checklist</h2>
  <p class="lead">Run every generated file against this list before handing it to the build tooling.</p>
  {render_list(data['checks'], 'rules')}
</section>

<footer>HabitatSpot Blueprint · prepared for the founder · planning only, no code. Prices, tool limits and legal notes reflect research done in August 2026 — re-check before launch.</footer>
</main>
</div>
<script>
(function(){{
  document.querySelectorAll('.copy').forEach(function(btn){{
    btn.addEventListener('click',function(){{
      var pre=btn.closest('.pblock').querySelector('pre');
      var txt=pre.textContent;
      function done(){{btn.textContent='Copied';btn.classList.add('done');setTimeout(function(){{btn.textContent='Copy';btn.classList.remove('done');}},1600);}}
      if(navigator.clipboard&&navigator.clipboard.writeText){{navigator.clipboard.writeText(txt).then(done,function(){{fallback();}});}}else{{fallback();}}
      function fallback(){{var r=document.createRange();r.selectNodeContents(pre);var s=window.getSelection();s.removeAllRanges();s.addRange(r);try{{document.execCommand('copy');done();}}catch(e){{}}}}
    }});
  }});
}})();
</script>
'''
out = os.path.join(S, 'habitatspot-blueprint.html')
open(out, 'w', encoding='utf-8').write(page)
print('wrote', out, len(page), 'bytes;', total_pages, 'pages;', total_assets, 'assets')
