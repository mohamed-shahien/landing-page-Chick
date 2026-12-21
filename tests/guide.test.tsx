import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import catalog from '../data/catalog.json';
import prompts from '../data/twilight-prompt-links.json';
import { anchor, flatten, guideUrl, type Detail } from '../data/types';
import { site } from '../data/site';
import SettingsExplorer from '../app/guide/SettingsExplorer';
import PromptCard from '../app/guide/PromptCard';
import ComponentCard from '../app/guide/ComponentCard';

const noop = () => {};
test('47 guide cards render every field and retain collection and page ownership', () => {
  assert.equal(catalog.length, 47);
  const imageKeys = new Set<string>();
  let controls = 0;
  for (const entry of catalog) {
    const doc: Detail = JSON.parse(readFileSync('public/guide-data/' + entry.slug + '.json', 'utf8'));
    const fields = flatten(doc.fields).filter((f) => f.type !== 'static');
    const owner = entry.category === 6 ? 'global-settings' : entry.slug;
    const images = prompts.filter((p) => p.component === owner && entry.prompts.includes(p.fieldId));
    const card = renderToStaticMarkup(<ComponentCard entry={entry} open={noop} />);
    assert(card.includes(entry.ar));
    const html = renderToStaticMarkup(
      <SettingsExplorer fields={doc.fields} prompts={images} open={noop} />,
    );
    assert.equal(entry.count, fields.length);
    assert.equal(html.match(/data-field=/g)?.length, entry.count, entry.slug);
    controls += fields.length;
    for (const field of fields) {
      assert(html.includes('data-field="' + field.id + '"'), field.id);
      if (field.format === 'image') {
        assert(images.some((p) => p.fieldId === field.id));
        imageKeys.add(anchor(owner, field.id));
      }
    }
  }
  assert.equal(controls, 1350);
  assert.equal(imageKeys.size, 74);
});

test('all 74 Salla labels resolve to matching, unique rendered prompt IDs', () => {
  const seen = new Set<string>();
  for (const p of prompts) {
    const id = anchor(p.component, p.fieldId);
    assert(!seen.has(id));
    seen.add(id);
    const url = site.base + guideUrl(p.component, p.fieldId);
    assert.equal(p.labelHTML.match(/href="([^"]+)"/)?.[1], url);
    assert.equal(p.deepLinkUrl, url);
    assert(catalog.find((e) => e.slug === p.component)?.prompts.includes(p.fieldId));
    const html = renderToStaticMarkup(<PromptCard item={p} />);
    assert(html.includes('id="' + id + '"'));
    assert(html.includes(p.recommendedSize));
    assert(html.includes('[YOUR_PRODUCT]') && html.includes('[COLOR]'));
  }
  assert.equal(seen.size, 74);
});
