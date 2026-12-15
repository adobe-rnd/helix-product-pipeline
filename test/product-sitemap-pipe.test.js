/*
 * Copyright 2021 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

import assert from 'assert';
import esmock from 'esmock';
import { PipelineRequest, PipelineState } from '@adobe/helix-html-pipeline';
import { readFile } from 'fs/promises';
import { FileS3Loader } from './FileS3Loader.js';
import { bodyText, pathOfLength, requestPath } from './utils.js';
import { productSitemapPipe } from '../src/index.js';
import { toSitemapXML } from '../src/product-sitemap-pipe.js';
import { getPathInfo } from '../src/utils/path.js';

const DEFAULT_CONFIG = {
  contentBusId: 'foo-id',
  owner: 'adobe',
  repo: 'helix-pages',
  ref: 'main',
};

const DEFAULT_STATE = (opts = {}) => (new PipelineState({
  config: DEFAULT_CONFIG,
  site: 'site',
  org: 'org',
  ref: 'ref',
  partition: 'live',
  s3Loader: new FileS3Loader(),
  ...opts,
}));

describe('Product Sitemap Pipe Test', () => {
  it('renders a sitemap xml', async () => {
    const s3Loader = new FileS3Loader();

    s3Loader.statusCodeOverrides = {
      index: 200,
    };

    const state = DEFAULT_STATE({
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/sitemap.xml',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/sitemap.xml');
    const resp = await productSitemapPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/sitemap.xml')),
    );
    assert.strictEqual(resp.status, 200);

    const body = await bodyText(resp);
    const sitemapXMLExpected = await readFile(new URL('./fixtures/index/sitemap.xml', import.meta.url), 'utf-8');

    assert.deepStrictEqual(body, sitemapXMLExpected);
    assert.deepStrictEqual(Object.fromEntries(resp.headers.entries()), {
      'cache-control': 'max-age=7200, must-revalidate',
      'content-type': 'application/xml',
      'last-modified': 'Fri, 30 Apr 2021 03:47:18 GMT',
    });
  });

  it('sends 400 for non xml path', async () => {
    const state = DEFAULT_STATE({
      path: '/blog/index',
    });
    const result = await productSitemapPipe(state, new PipelineRequest('https://acme.com/products/'));
    assert.strictEqual(result.status, 400);
    assert.strictEqual(result.headers.get('x-error'), 'only xml resources supported.');
  });

  it('handles a 404', async () => {
    const s3Loader = new FileS3Loader();
    s3Loader.rewrite('index.json', 'missing-file-404.json');

    const state = DEFAULT_STATE({
      s3Loader,
      path: '/products/sitemap.xml',
    });
    state.info = getPathInfo('/products/sitemap.xml');

    const result = await productSitemapPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products2/sitemap.xml')),
    );
    assert.strictEqual(result.status, 404);
    assert.strictEqual(result.headers.get('x-error'), 'failed to load org/site/indices/products/index.json from product-bus: 404');
  });

  it('returns 400 when the path info was rejected (//, . or .. segments)', async () => {
    const state = DEFAULT_STATE({
      log: console,
      ref: 'main',
      path: '/products/sitemap.xml',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = null;

    const result = await productSitemapPipe(
      state,
      new PipelineRequest(new URL('https://acme.com//products/sitemap.xml')),
    );
    assert.strictEqual(result.status, 400);
    assert.strictEqual(result.headers.get('x-error'), 'Illegal path');
  });

  it('sets state type to sitemap', async () => {
    const s3Loader = new FileS3Loader();

    const state = DEFAULT_STATE({
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/sitemap.xml',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/sitemap.xml');
    await productSitemapPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/sitemap.xml')),
    );
    assert.strictEqual(state.type, 'sitemap');
  });

  it('returns early when res.error is set but res.status is less than 400', async () => {
    // Mock fetchContent to set res.error and res.status < 400
    const { productSitemapPipe: pipe } = await esmock('../src/product-sitemap-pipe.js', {
      '../src/steps/fetch-productbus.js': {
        default: async (state, req, res) => {
          res.error = 'Some non-critical error';
          res.status = 200; // Status less than 400
        },
      },
    });

    const state = DEFAULT_STATE({
      log: console,
      ref: 'main',
      path: '/products/sitemap.xml',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/sitemap.xml');

    const result = await pipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/sitemap.xml')),
    );

    // Should return early without throwing PipelineStatusError
    assert.strictEqual(result.status, 200);
    assert.strictEqual(result.error, 'Some non-critical error');
    // Should not have gone through the full pipeline (no JSON body, no cache headers)
    assert.strictEqual(result.body, '');
  });

  describe('toSitemapXML', () => {
    it('returns a sitemap xml', () => {
      const xml = toSitemapXML(
        {
          prodHost: 'https://www.example.com',
          config: {
            public: {
              productSitemapConfig: {
                lastmod: 'YYYY-MM-DD',
              },
            },
            route: {
              matchedPatterns: ['/products/{{urlKey}}'],
            },
          },
        },
        {
          foo: {
            data: {
              id: 'foo',
              description: 'This is a description',
              url: 'https://www.example.com/foo',
              lastModified: '2021-04-30T03:47:18Z',
            },
          },
        },
      );
      assert.deepStrictEqual(xml, `<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>https://www.example.com/foo</loc>
    <lastmod>2021-04-30</lastmod>
  </url>
</urlset>`);
    });

    it('filters out noindex products', () => {
      const xml = toSitemapXML(
        {
          prodHost: 'https://www.example.com',
          config: {
            public: {
              productSitemapConfig: {
                lastmod: 'YYYY-MM-DD',
              },
            },
            route: {
              matchedPatterns: ['/products/{{urlKey}}'],
            },
          },
        },
        {
          foo: {
            data: {
              id: 'foo',
              description: 'This is a description',
              url: 'https://www.example.com/foo',
              lastModified: '2021-04-30T03:47:18Z',
            },
            filters: {
              noindex: true,
            },
          },
          bar: {
            data: {
              id: 'bar',
              description: 'This is a description',
              url: 'https://www.example.com/bar',
              lastModified: '2021-04-30T03:47:18Z',
            },
          },
        },
      );
      assert.deepStrictEqual(xml, `<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>https://www.example.com/bar</loc>
    <lastmod>2021-04-30</lastmod>
  </url>
</urlset>`);
    });

    it('omits products without url or path', () => {
      const xml = toSitemapXML(
        {
          prodHost: 'https://www.example.com',
          config: {},
        },
        {
          foo: {
            data: {
              id: 'foo',
              description: 'This is a description',
              urlKey: 'foo-url-key',
              lastModified: '2021-04-30T03:47:18Z',
            },
          },
        },
      );
      assert.deepStrictEqual(xml, `<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
</urlset>`);
    });

    it('constructs location from path when url is not provided', () => {
      const xml = toSitemapXML(
        {
          prodHost: 'https://www.example.com',
          config: {
            public: {
              productSitemapConfig: {
                lastmod: 'YYYY-MM-DD',
              },
            },
          },
        },
        {
          foo: {
            data: {
              id: 'foo',
              description: 'This is a description',
              path: '/products/foo-product',
              lastModified: '2021-04-30T03:47:18Z',
            },
          },
        },
      );
      assert.deepStrictEqual(xml, `<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>https://www.example.com/products/foo-product</loc>
    <lastmod>2021-04-30</lastmod>
  </url>
</urlset>`);
    });

    it('constructs location from path with extension when url is not provided', () => {
      const xml = toSitemapXML(
        {
          prodHost: 'https://www.example.com',
          config: {
            public: {
              productSitemapConfig: {
                extension: '.html',
                lastmod: 'YYYY-MM-DD',
              },
            },
          },
        },
        {
          foo: {
            data: {
              id: 'foo',
              description: 'This is a description',
              path: '/products/foo-product',
              lastModified: '2021-04-30T03:47:18Z',
            },
          },
        },
      );
      assert.deepStrictEqual(xml, `<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>https://www.example.com/products/foo-product.html</loc>
    <lastmod>2021-04-30</lastmod>
  </url>
</urlset>`);
    });

    it('adds https protocol to prodHost if not present', () => {
      const xml = toSitemapXML(
        {
          prodHost: 'www.example.com',
          config: {
            public: {
              productSitemapConfig: {
                lastmod: 'YYYY-MM-DD',
              },
            },
          },
        },
        {
          foo: {
            data: {
              id: 'foo',
              description: 'This is a description',
              path: '/products/foo-product',
              lastModified: '2021-04-30T03:47:18Z',
            },
          },
        },
      );
      assert.deepStrictEqual(xml, `<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>https://www.example.com/products/foo-product</loc>
    <lastmod>2021-04-30</lastmod>
  </url>
</urlset>`);
    });
  });
  describe('malformed stores', () => {
    const run = async (data, url) => {
      const { productSitemapPipe: pipe } = await esmock('../src/product-sitemap-pipe.js', {
        '../src/steps/fetch-productbus.js': {
          default: async (st, req, res) => {
            res.status = 200;
            st.content.data = data;
          },
        },
      });
      const errors = [];
      const log = {
        error: (msg) => errors.push(msg), warn: () => {}, info: () => {}, debug: () => {},
      };
      const state = DEFAULT_STATE({ log, timer: { update: () => {} } });
      state.info = getPathInfo(new URL(url).pathname);
      const resp = await pipe(state, new PipelineRequest(new URL(url)));
      return { resp, errors };
    };

    it('returns 500 for a listed entry without data', async () => {
      const { resp } = await run({ '/products/a': {} }, 'https://acme.com/products/sitemap.xml');
      assert.strictEqual(resp.status, 500);
      assert.ok(resp.headers.get('x-error'));
    });

    it('still skips a noindex entry without data', async () => {
      const { resp } = await run({
        '/products/a': { filters: { noindex: true } },
        '/products/b': { data: { url: 'https://acme.com/products/b' } },
      }, 'https://acme.com/products/sitemap.xml');
      assert.strictEqual(resp.status, 200);
      assert.match(await bodyText(resp), /<loc>https:\/\/acme.com\/products\/b<\/loc>/);
    });

    it('returns 500 when an entry fails to render (before the response starts)', async () => {
      const { resp } = await run({ '/products/a': { data: { path: Symbol('p') } } }, 'https://acme.com/products/sitemap.xml');
      assert.strictEqual(resp.status, 500);
      assert.match(resp.headers.get('x-error'), /Symbol/);
    });
  });
});

describe('Product Sitemap Pipe path validation', () => {
  const run = (path, s3Loader = new FileS3Loader()) => requestPath(
    productSitemapPipe,
    DEFAULT_STATE,
    path,
    s3Loader,
  );

  for (const [path, status, error] of [
    ['/products/a%20b/sitemap.xml', 404, 'Unsupported characters in path'],
    ['/products/a..b/sitemap.xml', 400, 'Illegal path'],
    [pathOfLength('/sitemap.xml'), 400, 'Path too long (max length: 950)'],
    ['/products/a--b/sitemap.xml', 404, 'invalid path'],
    ['/products/-a/sitemap.xml', 404, 'invalid path'],
    ['/products/a_/b-/sitemap.xml', 404, 'invalid path'],
    // only sitemap.xml is a sitemap
    ['/products/item.xml', 404, 'invalid path'],
    ['/products/index.xml', 404, 'invalid path'],
    ['/products/merchant-center-feed.xml', 404, 'invalid path'],
  ]) {
    it(`returns ${status} without reading storage for ${path.slice(0, 40)}`, async () => {
      const { resp, reads } = await run(path);
      assert.strictEqual(resp.status, status);
      assert.strictEqual(resp.headers.get('x-error'), error);
      assert.deepStrictEqual(reads, []);
    });
  }

  it('reads storage for a 950-character path', async () => {
    const path = pathOfLength('/sitemap.xml', 950);
    const { reads } = await run(path);
    assert.deepStrictEqual(reads, [`org/site/indices${path.slice(0, -'/sitemap.xml'.length)}/index.json`]);
  });

  for (const [path, key] of [
    ['/sitemap.xml', 'org/site/indices/index.json'],
    ['/products/_p/sitemap.xml', 'org/site/indices/products/_p/index.json'],
    ['/products/_p/_q/s_t/sitemap.xml', 'org/site/indices/products/_p/_q/s_t/index.json'],
    ['/products/V1.2/sitemap.xml', 'org/site/indices/products/V1.2/index.json'],
  ]) {
    it(`reads ${key}`, async () => {
      const { resp, reads } = await run(path);
      assert.strictEqual(resp.status, 200);
      assert.deepStrictEqual(reads, [key]);
    });
  }
});
