// Writes README.md: the drawn cards as <picture> tags that follow the viewer's light or dark theme,
// with plain Markdown for the parts that need clickable links.
import type { Data } from './fetch.js';
import type { Profile } from './profile.js';
import { longFacts, ossAlt, prLabel, projectStats, statsTiles, summarize, tileAlt, tileInfo } from './cards.js';
import { esc } from './svg.js';

const pic = (file: string, alt: string, attrs = 'width="100%"') =>
  `<picture><source media="(prefers-color-scheme: dark)" srcset="assets/${file}-dark.svg"><img src="assets/${file}-light.svg" ${attrs} alt="${esc(alt)}"></picture>`;

const link = (url: string, inner: string, title?: string) =>
  `<a href="${esc(url)}"${title ? ` title="${esc(title)}"` : ''}>${inner}</a>`;

export function readme(p: Profile, d: Data): string {
  const s = summarize(d);
  const gh = `https://github.com/${p.user}`;
  const out: string[] = [];

  out.push(link(gh, pic('hero', `${p.hero.title} ${p.hero.tagline}`)));
  const badges = p.links.map((l) => {
    const attrs = l.title ? `height="44" title="${esc(l.title)}"` : 'height="44"';
    return link(l.url, pic(`badge-${l.id}`, l.title ?? `${l.label} ${l.handle}`, attrs), l.title);
  });
  // More than four badges don't fit on one line, so split them into even rows of three.
  const perRow = badges.length > 4 ? 3 : badges.length;
  const rows = Array.from({ length: Math.ceil(badges.length / perRow) }, (_, i) => badges.slice(i * perRow, (i + 1) * perRow).join('\n'));
  out.push(`<p align="center">\n${rows.join('\n<br>\n')}\n</p>`);
  out.push(pic('label-projects', 'Featured projects'));
  out.push(
    `<p align="center">\n${p.featured
      .map((f) => {
        const ps = projectStats(f, d);
        // A card links to the project's docs site when it has one, otherwise to its repo.
        return link(f.docs ?? `${gh}/${f.repo}`, pic(`project-${f.id}`, `${f.id}: ${f.line} ${longFacts(ps).join(', ')}.`, 'width="49%"'));
      })
      .join('\n')}\n</p>`,
  );

  out.push(pic('label-more', 'More projects'));
  out.push(
    `<p align="center">\n${p.more
      .map((m) => link(m.docs ?? `${gh}/${m.repo}`, pic(`tile-${m.repo}`, tileAlt(tileInfo(m, d)), 'width="32%"')))
      .join('\n')}\n</p>`,
  );
  // A tile can only link one place, so link the VS Code extensions it mentions underneath.
  const extensions = p.more.flatMap((m) =>
    (m.vscode ?? []).map((id) => link(`https://marketplace.visualstudio.com/items?itemName=${id}`, `${m.repo} for VS Code`)),
  );
  if (extensions.length) out.push(`<p align="center"><sub>VS Code extensions: ${extensions.join(' · ')}</sub></p>`);

  out.push(pic('toolbox', `Toolbox: ${p.toolbox.map(([l]) => l).join(', ')}`));

  const prs = d.oss.reduce((a, o) => a + o.prs, 0);
  out.push(pic('label-oss', `Open-source contributions: ${prLabel(prs)} upstream`));
  out.push(
    `<p align="center">\n${p.contributions
      .flatMap((c) => {
        const o = d.oss.find((x) => x.repo === c.repo);
        return o ? [link(`https://github.com/${c.repo}`, pic(`oss-${c.repo.replace('/', '-')}`, ossAlt(c, o), 'width="49%"'))] : [];
      })
      .join('\n')}\n</p>`,
  );

  out.push(pic('stats', statsTiles(s).map((x) => `${x.value} ${x.label}`).join(', ')));

  out.push(
    `<p align="center"><sub>Cards drawn by <a href="${gh}/${p.user}/tree/main/src">src/</a> in this repo · numbers redrawn every night by a GitHub Action</sub></p>`,
  );
  return out.join('\n\n') + '\n';
}
