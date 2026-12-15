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
import { readFile } from 'fs/promises';
import { PipelineRequest, PipelineState } from '@adobe/helix-html-pipeline';
import { FileS3Loader } from './FileS3Loader.js';
import { bodyText, pathOfLength, requestPath } from './utils.js';
import { productIndexPipe } from '../src/index.js';
import { toSpreadsheet, toSpreadsheetJSON } from '../src/product-index-pipe.js';
import { joinParts } from '../src/utils/body.js';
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

describe('Product Index Pipe Test', () => {
  it('renders an index json in spreadsheet format (with urlKey based path)', async () => {
    const s3Loader = new FileS3Loader();

    s3Loader.statusCodeOverrides = {
      index: 200,
    };

    const state = DEFAULT_STATE({
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/index.json',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/index.json');
    const resp = await productIndexPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/index.json')),
    );
    assert.strictEqual(resp.status, 200);

    const spreadsheetIndexFixture = JSON.parse(
      await readFile(new URL('./fixtures/index/spreadsheet.json', import.meta.url), 'utf-8'),
    );
    const body = JSON.parse(await bodyText(resp));
    assert.deepStrictEqual(body, spreadsheetIndexFixture);
    assert.deepStrictEqual(Object.fromEntries(resp.headers.entries()), {
      'cache-control': 'max-age=7200, must-revalidate',
      'content-type': 'application/json',
      'last-modified': 'Fri, 30 Apr 2021 03:47:18 GMT',
    });
  });

  it('renders an index json in spreadsheet format (with sku based path)', async () => {
    const s3Loader = new FileS3Loader();

    s3Loader.statusCodeOverrides = {
      index: 200,
    };

    const state = DEFAULT_STATE({
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/index.json',
      partition: 'live',
      timer: {
        update: () => { },
      },
      config: {
        ...DEFAULT_CONFIG,
      },
    });
    state.info = getPathInfo('/products/index.json');
    const resp = await productIndexPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/index.json')),
    );
    assert.strictEqual(resp.status, 200);

    const spreadsheetIndexFixture = JSON.parse(
      await readFile(new URL('./fixtures/index/spreadsheet.json', import.meta.url), 'utf-8'),
    );
    const body = JSON.parse(await bodyText(resp));
    assert.deepStrictEqual(body, spreadsheetIndexFixture);
    assert.deepStrictEqual(Object.fromEntries(resp.headers.entries()), {
      'cache-control': 'max-age=7200, must-revalidate',
      'content-type': 'application/json',
      'last-modified': 'Fri, 30 Apr 2021 03:47:18 GMT',
    });
  });

  it('emits cache-control: no-store when x-env: stage is set', async () => {
    const s3Loader = new FileS3Loader();
    s3Loader.statusCodeOverrides = { index: 200 };
    s3Loader.dirs['helix-commerce-pricing-dev'] = s3Loader.dirs['helix-product-bus'];

    const state = DEFAULT_STATE({
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/index.json',
      partition: 'live',
      timer: { update: () => { } },
    });
    state.info = getPathInfo('/products/index.json');
    const resp = await productIndexPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/index.json'), {
        headers: { 'x-env': 'stage' },
      }),
    );
    assert.strictEqual(resp.status, 200);
    assert.strictEqual(state.stagePricing, true);
    assert.strictEqual(resp.headers.get('cache-control'), 'no-store');
  });

  it('sends 400 for non json path', async () => {
    const state = DEFAULT_STATE({
      path: '/blog/index',
    });
    const result = await productIndexPipe(state, new PipelineRequest('https://acme.com/products/'));
    assert.strictEqual(result.status, 400);
    assert.strictEqual(result.headers.get('x-error'), 'only json resources supported.');
  });

  it('handles a 404', async () => {
    const s3Loader = new FileS3Loader();
    s3Loader.rewrite('index.json', 'missing-file-404.json');

    const state = DEFAULT_STATE({
      s3Loader,
      path: '/products/index.json',
    });
    state.info = getPathInfo('/products/index.json');

    const result = await productIndexPipe(state, new PipelineRequest(new URL('https://acme.com/products/index.json')));
    assert.strictEqual(result.status, 404);
    assert.strictEqual(result.headers.get('x-error'), 'failed to load org/site/indices/products/index.json from product-bus: 404');
  });

  it('returns 400 when the path info was rejected (//, . or .. segments)', async () => {
    const state = DEFAULT_STATE({
      log: console,
      ref: 'main',
      path: '/products/product-configurable.json',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = null;

    const result = await productIndexPipe(
      state,
      new PipelineRequest(new URL('https://acme.com//products/product-configurable.json')),
    );
    assert.strictEqual(result.status, 400);
    assert.strictEqual(result.headers.get('x-error'), 'Illegal path');
  });

  it('sets state type to index', async () => {
    const s3Loader = new FileS3Loader();

    const state = DEFAULT_STATE({
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/index.json',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/index.json');
    await productIndexPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/index.json')),
    );
    assert.strictEqual(state.type, 'index');
  });

  it('returns early when res.error is set but res.status is less than 400', async () => {
    // Mock fetchContent to set res.error and res.status < 400
    const { productIndexPipe: pipe } = await esmock('../src/product-index-pipe.js', {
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
      path: '/products/index.json',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/index.json');

    const result = await pipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/index.json')),
    );

    // Should return early without throwing PipelineStatusError
    assert.strictEqual(result.status, 200);
    assert.strictEqual(result.error, 'Some non-critical error');
    // Should not have gone through the full pipeline (no JSON body, no cache headers)
    assert.strictEqual(result.body, '');
  });

  it('handles root-level index path', async () => {
    const s3Loader = new FileS3Loader();

    const state = DEFAULT_STATE({
      log: console,
      s3Loader,
      ref: 'main',
      path: '/index.json',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/index.json');
    const resp = await productIndexPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/index.json')),
    );
    assert.strictEqual(resp.status, 200);

    const spreadsheetIndexFixture = JSON.parse(
      await readFile(new URL('./fixtures/index/spreadsheet.json', import.meta.url), 'utf-8'),
    );
    const body = JSON.parse(await bodyText(resp));
    assert.deepStrictEqual(body, spreadsheetIndexFixture);
  });

  it('applies limit query param to paginate results', async () => {
    const s3Loader = new FileS3Loader();

    s3Loader.statusCodeOverrides = {
      index: 200,
    };

    const state = DEFAULT_STATE({
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/index.json',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/index.json');
    const resp = await productIndexPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/index.json?limit=5')),
    );
    assert.strictEqual(resp.status, 200);

    const body = JSON.parse(await bodyText(resp));
    assert.strictEqual(body.total, 88);
    assert.strictEqual(body.offset, 0);
    assert.strictEqual(body.limit, 5);
    assert.strictEqual(body.data.length, 5);
  });

  it('applies offset query param to paginate results', async () => {
    const s3Loader = new FileS3Loader();

    s3Loader.statusCodeOverrides = {
      index: 200,
    };

    const state = DEFAULT_STATE({
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/index.json',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/index.json');
    const resp = await productIndexPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/index.json?limit=10&offset=80')),
    );
    assert.strictEqual(resp.status, 200);

    const body = JSON.parse(await bodyText(resp));
    assert.strictEqual(body.total, 88);
    assert.strictEqual(body.offset, 80);
    assert.strictEqual(body.limit, 8); // only 8 items remain after offset 80
    assert.strictEqual(body.data.length, 8);
  });

  describe('toSpreadsheet', () => {
    it('returns a spreadsheet', () => {
      const spreadsheet = toSpreadsheet({
        vbndax5ks: {
          data: {
            urlKey: 'ascent-x5-smartprep-kitchen-system',
            title: 'Ascent® X5 SmartPrep™ Kitchen System',
            price: '949.95',
            image: './media_20b43ff4abb1e54666eb0fa736b1343ac894a794.jpg',
            description: '',
            series: 'Ascent X Series',
            variants: {
              '073495-04-VB': {
                title: 'Ascent X5-Brushed Stainless Metal Finish',
                price: '949.95',
                image: './media_a7274c9d79252baba87664333cf9400a9e9e7035.jpg',
              },
              '074104-04-VB': {
                title: 'Ascent X5-Graphite Metal Finish',
                price: '949.95',
                image: './media_2e1b9f1b8aeb6c9c53a8dc1726d56c40604f5b39.png',
              },
            },
            colors: 'Brushed Stainless Metal Finish,Black',
          },
        },
        'x2-kitchen-system': {
          data: {
            urlKey: 'ascent-x2-smartprep-kitchen-system',
            title: 'Ascent® X2 SmartPrep Kitchen System',
            price: '749.95',
            colors: 'Shadow Black',
            image: './media_42814a23e6b2d867123d19097af62a27234991ab.jpg',
            description: '',
            series: 'Ascent X Series',
            variants: {
              '075710-100': {
                title: 'Ascent® X2 SmartPrep Kitchen System-Shadow Black',
                price: '749.95',
                image: './media_42814a23e6b2d867123d19097af62a27234991ab.jpg',
              },
            },
          },
        },
        'ascent-x5': {
          data: {
            urlKey: 'ascent-x5',
            title: 'Ascent® X5',
            price: '749.95',
            colors: 'Brushed Stainless Metal Finish,Graphite Metal Finish',
            image: './media_7bacc89abbcd1d51e8395fd123cdd3c5d5a3d057.png',
            description: '',
            series: 'Ascent X Series',
            variants: {
              '073495-04': {
                title: 'Ascent X5-Brushed Stainless Metal Finish',
                price: '749.95',
                image: './media_caee0cae83d8cb8fba9d445b91c91574c4a05e34.jpg',
              },
              '074104-04': {
                title: 'Ascent® X5-Graphite Metal Finish',
                price: '749.95',
                image: './media_2e1b9f1b8aeb6c9c53a8dc1726d56c40604f5b39.png',
              },
            },
          },
        },
      }, {});
      assert.deepStrictEqual(spreadsheet, {
        ':type': 'sheet',
        total: 8,
        offset: 0,
        limit: 8,
        columns: [
          'sku',
          'urlKey',
          'title',
          'price',
          'colors',
          'image',
          'description',
          'series',
          'parentSku',
          'variantSkus',
        ],
        data: [
          {
            sku: 'ascent-x5',
            urlKey: 'ascent-x5',
            title: 'Ascent® X5',
            price: '749.95',
            colors: 'Brushed Stainless Metal Finish,Graphite Metal Finish',
            image: './media_7bacc89abbcd1d51e8395fd123cdd3c5d5a3d057.png',
            description: '',
            series: 'Ascent X Series',
            variants: undefined,
            variantSkus: '073495-04,074104-04',
          },
          {
            parentSku: 'ascent-x5',
            sku: '073495-04',
            title: 'Ascent X5-Brushed Stainless Metal Finish',
            price: '749.95',
            image: './media_caee0cae83d8cb8fba9d445b91c91574c4a05e34.jpg',
          },
          {
            parentSku: 'ascent-x5',
            sku: '074104-04',
            title: 'Ascent® X5-Graphite Metal Finish',
            price: '749.95',
            image: './media_2e1b9f1b8aeb6c9c53a8dc1726d56c40604f5b39.png',
          },
          {
            sku: 'vbndax5ks',
            urlKey: 'ascent-x5-smartprep-kitchen-system',
            title: 'Ascent® X5 SmartPrep™ Kitchen System',
            price: '949.95',
            image: './media_20b43ff4abb1e54666eb0fa736b1343ac894a794.jpg',
            description: '',
            series: 'Ascent X Series',
            variants: undefined,
            colors: 'Brushed Stainless Metal Finish,Black',
            variantSkus: '073495-04-VB,074104-04-VB',
          },
          {
            parentSku: 'vbndax5ks',
            sku: '073495-04-VB',
            title: 'Ascent X5-Brushed Stainless Metal Finish',
            price: '949.95',
            image: './media_a7274c9d79252baba87664333cf9400a9e9e7035.jpg',
          },
          {
            parentSku: 'vbndax5ks',
            sku: '074104-04-VB',
            title: 'Ascent X5-Graphite Metal Finish',
            price: '949.95',
            image: './media_2e1b9f1b8aeb6c9c53a8dc1726d56c40604f5b39.png',
          },
          {
            sku: 'x2-kitchen-system',
            urlKey: 'ascent-x2-smartprep-kitchen-system',
            title: 'Ascent® X2 SmartPrep Kitchen System',
            price: '749.95',
            colors: 'Shadow Black',
            image: './media_42814a23e6b2d867123d19097af62a27234991ab.jpg',
            description: '',
            series: 'Ascent X Series',
            variants: undefined,
            variantSkus: '075710-100',
          },
          {
            parentSku: 'x2-kitchen-system',
            sku: '075710-100',
            title: 'Ascent® X2 SmartPrep Kitchen System-Shadow Black',
            price: '749.95',
            image: './media_42814a23e6b2d867123d19097af62a27234991ab.jpg',
          },
        ],
      });
    });

    it('handles includes - noindex, includes all, should include', () => {
      const spreadsheet = toSpreadsheet({
        foo: {
          filters: {
            noindex: true,
          },
          data: {
            urlKey: 'foo',
            title: 'Foo',
          },
        },
      }, { all: true });
      assert.deepStrictEqual(spreadsheet, {
        ':type': 'sheet',
        total: 1,
        offset: 0,
        limit: 1,
        columns: [
          'sku',
          'urlKey',
          'title',
        ],
        data: [
          {
            sku: 'foo',
            urlKey: 'foo',
            title: 'Foo',
            variants: undefined,
          },
        ],
      });
    });

    it('handles includes - noindex, includes noindex, should include', () => {
      const spreadsheet = toSpreadsheet({
        foo: {
          filters: {
            noindex: true,
          },
          data: {
            urlKey: 'foo',
            title: 'Foo',
          },
        },
      }, { noindex: true });
      assert.deepStrictEqual(spreadsheet, {
        ':type': 'sheet',
        total: 1,
        offset: 0,
        limit: 1,
        columns: [
          'sku',
          'urlKey',
          'title',
        ],
        data: [
          {
            sku: 'foo',
            urlKey: 'foo',
            title: 'Foo',
            variants: undefined,
          },
        ],
      });
    });

    it('handles includes - noindex, includes foo, should not include', () => {
      const spreadsheet = toSpreadsheet({
        foo: {
          filters: {
            noindex: true,
          },
          data: {
            urlKey: 'foo',
            title: 'Foo',
          },
        },
      }, { foo: true });
      assert.deepStrictEqual(spreadsheet, {
        ':type': 'sheet',
        total: 0,
        offset: 0,
        limit: 0,
        columns: [
          'sku',
        ],
        data: [],
      });
    });
  });

  describe('pagination (limit/offset)', () => {
    const createTestIndex = (count) => {
      const index = {};
      for (let i = 0; i < count; i += 1) {
        index[`product-${i}`] = {
          data: {
            sku: `SKU-${i}`,
            title: `Product ${i}`,
            price: `${100 + i}.00`,
          },
        };
      }
      return index;
    };

    it('returns total, offset, limit, columns, and data in response', () => {
      const index = createTestIndex(5);
      const spreadsheet = toSpreadsheet(index, {}, { limit: 10, offset: 0 });

      assert.strictEqual(spreadsheet[':type'], 'sheet');
      assert.strictEqual(spreadsheet.total, 5);
      assert.strictEqual(spreadsheet.offset, 0);
      assert.strictEqual(spreadsheet.limit, 5);
      assert.ok(Array.isArray(spreadsheet.columns));
      assert.ok(Array.isArray(spreadsheet.data));
      assert.strictEqual(spreadsheet.data.length, 5);
    });

    it('limits results to specified limit', () => {
      const index = createTestIndex(10);
      const spreadsheet = toSpreadsheet(index, {}, { hasParams: true, limit: 3, offset: 0 });

      assert.strictEqual(spreadsheet.total, 10);
      assert.strictEqual(spreadsheet.limit, 3);
      assert.strictEqual(spreadsheet.data.length, 3);
    });

    it('applies offset to skip items', () => {
      const index = createTestIndex(10);
      const spreadsheet = toSpreadsheet(index, {}, { hasParams: true, limit: 3, offset: 5 });

      assert.strictEqual(spreadsheet.total, 10);
      assert.strictEqual(spreadsheet.offset, 5);
      assert.strictEqual(spreadsheet.limit, 3);
      assert.strictEqual(spreadsheet.data.length, 3);
    });

    it('handles offset near end of data', () => {
      const index = createTestIndex(10);
      const spreadsheet = toSpreadsheet(index, {}, { hasParams: true, limit: 5, offset: 8 });

      assert.strictEqual(spreadsheet.total, 10);
      assert.strictEqual(spreadsheet.offset, 8);
      assert.strictEqual(spreadsheet.limit, 2); // only 2 items remaining
      assert.strictEqual(spreadsheet.data.length, 2);
    });

    it('returns empty data when offset exceeds total', () => {
      const index = createTestIndex(5);
      const spreadsheet = toSpreadsheet(index, {}, { hasParams: true, limit: 10, offset: 100 });

      assert.strictEqual(spreadsheet.total, 5);
      assert.strictEqual(spreadsheet.offset, 100);
      assert.strictEqual(spreadsheet.limit, 0);
      assert.strictEqual(spreadsheet.data.length, 0);
    });

    it('defaults limit to 1000 when only offset specified', () => {
      const index = createTestIndex(5);
      const spreadsheet = toSpreadsheet(index, {}, { hasParams: true, offset: 0 });

      assert.strictEqual(spreadsheet.limit, 5); // min(1000, 5)
    });

    it('defaults offset to 0 when only limit specified', () => {
      const index = createTestIndex(5);
      const spreadsheet = toSpreadsheet(index, {}, { hasParams: true, limit: 2 });

      assert.strictEqual(spreadsheet.offset, 0);
    });

    it('returns all items when pagination object is empty (no cap)', () => {
      const index = createTestIndex(5);
      const spreadsheet = toSpreadsheet(index, {}, {});

      assert.strictEqual(spreadsheet.total, 5);
      assert.strictEqual(spreadsheet.offset, 0);
      assert.strictEqual(spreadsheet.limit, 5);
    });

    it('caps at 1000 when hasParams is true but values are invalid', () => {
      const index = createTestIndex(5);
      // Simulates ?limit=abc — hasParams true but no valid limit/offset
      const spreadsheet = toSpreadsheet(index, {}, { hasParams: true });

      assert.strictEqual(spreadsheet.total, 5);
      assert.strictEqual(spreadsheet.limit, 5); // min(1000, 5)
    });

    it('maintains backward compatibility without pagination param', () => {
      // When no pagination param is provided, should still work
      const index = createTestIndex(3);
      const spreadsheet = toSpreadsheet(index, {});

      assert.strictEqual(spreadsheet[':type'], 'sheet');
      assert.ok(Array.isArray(spreadsheet.columns));
      assert.ok(Array.isArray(spreadsheet.data));
      assert.strictEqual(spreadsheet.data.length, 3);
      // Should include pagination metadata even without explicit params
      assert.strictEqual(spreadsheet.total, 3);
      assert.strictEqual(spreadsheet.offset, 0);
      assert.strictEqual(spreadsheet.limit, 3);
    });

    it('returns products sorted by key for deterministic pagination', () => {
      // Keys inserted in non-alphabetical order
      const index = {
        'zebra-product': { data: { title: 'Zebra' } },
        'apple-product': { data: { title: 'Apple' } },
        'mango-product': { data: { title: 'Mango' } },
        'banana-product': { data: { title: 'Banana' } },
      };

      const page1 = toSpreadsheet(index, {}, { hasParams: true, limit: 2, offset: 0 });
      const page2 = toSpreadsheet(index, {}, { hasParams: true, limit: 2, offset: 2 });

      // Should be sorted by key: apple, banana, mango, zebra
      assert.strictEqual(page1.data[0].sku, 'apple-product');
      assert.strictEqual(page1.data[1].sku, 'banana-product');
      assert.strictEqual(page2.data[0].sku, 'mango-product');
      assert.strictEqual(page2.data[1].sku, 'zebra-product');
    });
  });
  describe('toSpreadsheetJSON', () => {
    const index = {};
    for (let i = 0; i < 40; i += 1) {
      const variants = {};
      for (let v = 0; v < i % 4; v += 1) {
        variants[`v-${i}-${v}`] = v % 2 ? { sku: `V${i}${v}`, color: 'r€d' } : { price: `${v}` };
      }
      index[`/products/p-${(i * 7) % 40}`] = {
        data: {
          ...(i % 3 ? { sku: `S${i}` } : {}),
          title: `Title “${i}”\nline`,
          ...(i % 5 ? { variants } : {}),
        },
        ...(i % 11 === 0 ? { filters: { noindex: true } } : {}),
      };
    }

    it('renders the same text as JSON.stringify(toSpreadsheet(...), null, 2)', () => {
      const cases = [
        [{}, undefined],
        [{}, {}],
        [{ noindex: true }, { hasParams: true }],
        [{ all: true }, { hasParams: true, limit: 7, offset: 3 }],
        [{}, { hasParams: true, limit: 5, offset: 60 }],
        [{}, { hasParams: true, offset: 1000 }],
        [{}, { hasParams: true, limit: 0 }],
      ];
      for (const [includes, pagination] of cases) {
        assert.strictEqual(
          joinParts(toSpreadsheetJSON(index, includes, pagination)),
          JSON.stringify(toSpreadsheet(index, includes, pagination), null, 2),
          JSON.stringify({ includes, pagination }),
        );
      }
    });
  });
  describe('malformed stores', () => {
    const run = async (data, url) => {
      const { productIndexPipe: pipe } = await esmock('../src/product-index-pipe.js', {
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

    it('returns 500 for an entry without data (before the response starts)', async () => {
      const { resp } = await run({ '/products/a': {} }, 'https://acme.com/products/index.json');
      assert.strictEqual(resp.status, 500);
      assert.ok(resp.headers.get('x-error'));
    });

    it('aborts the body and logs when a row fails to render', async () => {
      const { resp, errors } = await run({ '/products/a': { data: { sku: 'a', n: 1n } } }, 'https://acme.com/products/index.json');
      assert.strictEqual(resp.status, 200);
      await assert.rejects(bodyText(resp));
      assert.ok(errors.some((m) => /index rendering failed mid-response/.test(m)));
    });
  });
});

describe('Product Index Pipe path validation', () => {
  const run = (path, s3Loader = new FileS3Loader()) => requestPath(
    productIndexPipe,
    DEFAULT_STATE,
    path,
    s3Loader,
  );

  for (const [path, status, error] of [
    ['/products/a%20b/index.json', 404, 'Unsupported characters in path'],
    ['/products/a..b/index.json', 400, 'Illegal path'],
    [pathOfLength('/index.json'), 400, 'Path too long (max length: 950)'],
    ['/products/a--b/index.json', 404, 'invalid path'],
    ['/products/-a/index.json', 404, 'invalid path'],
    ['/products/a_/b-/index.json', 404, 'invalid path'],
    // only index.json is an index
    ['/products/sitemap.json', 404, 'invalid path'],
    ['/products/merchant-center-feed.json', 404, 'invalid path'],
  ]) {
    it(`returns ${status} without reading storage for ${path.slice(0, 40)}`, async () => {
      const { resp, reads } = await run(path);
      assert.strictEqual(resp.status, status);
      assert.strictEqual(resp.headers.get('x-error'), error);
      assert.deepStrictEqual(reads, []);
    });
  }

  it('reads storage for a 950-character path', async () => {
    const path = pathOfLength('/index.json', 950);
    const { reads } = await run(path);
    assert.deepStrictEqual(reads, [`org/site/indices${path.slice(0, -'/index.json'.length)}/index.json`]);
  });

  for (const [path, key] of [
    ['/index.json', 'org/site/indices/index.json'],
    ['/products/_p/index.json', 'org/site/indices/products/_p/index.json'],
    ['/products/_p/_q/s_t/index.json', 'org/site/indices/products/_p/_q/s_t/index.json'],
    ['/products/V1.2/index.json', 'org/site/indices/products/V1.2/index.json'],
  ]) {
    it(`reads ${key}`, async () => {
      const { resp, reads } = await run(path);
      assert.strictEqual(resp.status, 200);
      assert.deepStrictEqual(reads, [key]);
    });
  }
});
