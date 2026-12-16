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
import { PipelineRequest, PipelineState, PipelineStatusError } from '@adobe/helix-html-pipeline';
import fetchMock from 'fetch-mock';
import { readFile } from 'fs/promises';
import { fileURLToPath } from 'url';
import { JSDOM } from 'jsdom';
import path from 'path';
import { FileS3Loader } from './FileS3Loader.js';
import { productHTMLPipe } from '../src/index.js';
import { getPathInfo } from '../src/utils/path.js';
import { getUnauthorizedBody } from '../src/utils/http-response.js';
import { requestPath, TOO_LONG_PATH } from './utils.js';

const DEFAULT_CONFIG = {
  contentBusId: 'foo-id',
  owner: 'adobe',
  repo: 'helix-pages',
  ref: 'main',
};

const DEFAULT_STATE = (config = DEFAULT_CONFIG, opts = {}) => (new PipelineState({
  config,
  site: 'site',
  org: 'org',
  ref: 'ref',
  partition: 'preview',
  s3Loader: new FileS3Loader(),
  ...opts,
}));

function assertSocialImageTags(html, expected) {
  const { document } = new JSDOM(html).window;
  for (const [selector, label] of [
    ['head meta[property="og:image"]', 'og:image'],
    ['head meta[name="twitter:image"]', 'twitter:image'],
  ]) {
    const tags = document.querySelectorAll(selector);
    assert.strictEqual(tags.length, 1, `expected one ${label} tag`);
    const content = tags[0].getAttribute('content');
    assert.strictEqual(content, `${expected}?width=1200&format=pjpg&optimize=medium`, `${label} URL`);
    assert.deepStrictEqual(Object.fromEntries(new URL(content).searchParams), {
      width: '1200', format: 'pjpg', optimize: 'medium',
    });
  }
  return document;
}

describe('Product HTML Pipe Test', () => {
  it('returns 400 when the path info was rejected (//, . or .. segments)', async () => {
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      ref: 'main',
      path: '/products/product-configurable.json',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = null;

    const result = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com//products/product-configurable.json')),
    );
    assert.strictEqual(result.status, 400);
    assert.strictEqual(result.headers.get('x-error'), 'Illegal path');
  });

  it('renders a configurable product html', async () => {
    const fetchMockGlobal = fetchMock.mockGlobal();
    // Mock edge content fetch to return 404 (no authored content)
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-configurable', { status: 404 });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-configurable',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/product-configurable');
    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-configurable')),
    );
    assert.strictEqual(resp.status, 200);
    assert.ok(resp.body.includes('<h1 id="blitzmax-5000">BlitzMax 5000</h1>'));
    assert.deepStrictEqual(Object.fromEntries(resp.headers.entries()), {
      'cache-control': 'max-age=7200, must-revalidate',
      'content-type': 'text/html; charset=utf-8',
      'last-modified': 'Fri, 30 Apr 2021 03:47:18 GMT',
    });
    fetchMock.unmockGlobal();
  });

  it('uses metaImage for social metadata without changing the product JSON-LD image', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();
    const product = {
      sku: 'meta-image',
      name: 'Social image test',
      url: 'https://www.blendify.com/us/en_us/products/meta-image',
      images: [{ url: './media_gallery.jpg' }],
      metaImage: './media_abc123def456abc123def456abc123def456abc1.avif',
      variants: [{ name: 'Blue', images: [{ url: './media_abc123def456abc123def456abc123def456abc1.avif' }] }],
    };
    fetchMockGlobal.get('https://main--site--org.aem.live/us/en_us/products/meta-image', { status: 404 });

    const s3Loader = new FileS3Loader();
    s3Loader.override('meta-image.json', JSON.stringify(product));
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/us/en_us/products/meta-image',
      partition: 'live',
      timer: { update: () => {} },
    });
    state.info = getPathInfo('/us/en_us/products/meta-image');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL(product.url), {
        headers: new Map([['host', 'www.blendify.com']]),
      }),
    );

    fetchMock.unmockGlobal();
    assert.strictEqual(resp.status, 200);
    const socialImage = 'https://www.blendify.com/us/en_us/products/media_abc123def456abc123def456abc123def456abc1.avif';
    const document = assertSocialImageTags(resp.body, socialImage);
    assert.strictEqual(state.content.data.metaImage, product.metaImage);
    assert.deepStrictEqual(state.content.data.images, product.images);
    assert.deepStrictEqual(state.content.data.variants[0].images, product.variants[0].images);
    const pictures = document.querySelectorAll('main picture img');
    assert.strictEqual(pictures[0].getAttribute('src'), './media_gallery.jpg');
    assert.strictEqual(pictures[1].getAttribute('src'), `${product.metaImage}?width=750&format=avif&optimize=medium`);
    const jsonld = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent);
    assert.deepStrictEqual(jsonld.image, [
      'https://www.blendify.com/us/en_us/products/media_gallery.jpg',
    ]);
    assert.deepStrictEqual(jsonld.offers[0].image, [socialImage]);
  });

  it('falls back from an empty metaImage to the first gallery image for social metadata', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();
    const product = {
      sku: 'meta-image',
      name: 'Social image test',
      url: 'https://www.blendify.com/us/en_us/products/meta-image',
      images: [{ url: './media_gallery.jpg' }],
      metaImage: '',
      variants: [],
    };
    fetchMockGlobal.get('https://main--site--org.aem.live/us/en_us/products/meta-image', { status: 404 });

    const s3Loader = new FileS3Loader();
    s3Loader.override('meta-image.json', JSON.stringify(product));
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/us/en_us/products/meta-image',
      partition: 'live',
      timer: { update: () => {} },
    });
    state.info = getPathInfo('/us/en_us/products/meta-image');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL(product.url), {
        headers: new Map([['host', 'www.blendify.com']]),
      }),
    );

    fetchMock.unmockGlobal();
    assert.strictEqual(resp.status, 200);
    const galleryImage = 'https://www.blendify.com/us/en_us/products/media_gallery.jpg';
    const document = assertSocialImageTags(resp.body, galleryImage);
    assert.deepStrictEqual(state.content.data.images, product.images);
    assert.strictEqual(document.querySelector('main picture img').getAttribute('src'), './media_gallery.jpg');
    const jsonld = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent);
    assert.deepStrictEqual(jsonld.image, [galleryImage]);
  });

  it('transforms image URLs with filename in rendered HTML', async () => {
    const fetchMockGlobal = fetchMock.mockGlobal();
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-with-image-filename', { status: 404 });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-with-image-filename',
      partition: 'live',
      timer: { update: () => {} },
    });
    state.info = getPathInfo('/products/product-with-image-filename');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-with-image-filename')),
    );

    assert.strictEqual(resp.status, 200);
    assert.ok(
      resp.body.includes('./media_a1b2c3d4e5f6789012345678901234567890abcd/test-product-image.png'),
      'Rendered HTML should contain the filename-appended image URL',
    );
    fetchMock.unmockGlobal();
  });

  it('renders a configurable product html from repoless site', async () => {
    const fetchMockGlobal = fetchMock.mockGlobal();
    // Mock edge content fetch to return 404 (no authored content)
    fetchMockGlobal.get('https://main--repoless-site--org.aem.live/products/product-configurable', { status: 404 });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE({
      ...DEFAULT_CONFIG,
      site: 'repoless-site',
    }, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-configurable',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });

    state.site = 'repoless-site';
    state.info = getPathInfo('/products/product-configurable');
    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(
        new URL('https://acme.com/products/product-configurable'),
        {
          headers: {
            'x-byo-cdn-type': 'fastly',
          },
        },
      ),
    );
    assert.strictEqual(resp.status, 200);
    assert.ok(resp.body.includes('<h1 id="blitzmax-5000">BlitzMax 5000</h1>'));
    assert.deepStrictEqual(Object.fromEntries(resp.headers.entries()), {
      'cache-control': 'max-age=7200, must-revalidate',
      'content-type': 'text/html; charset=utf-8',
      'last-modified': 'Fri, 30 Apr 2021 03:47:18 GMT',
      'surrogate-control': 'max-age=300, stale-while-revalidate=0',
      'surrogate-key': 'WTrfsmEbgzyUOR4j main--repoless-site--org mRN24kMQcclw-dMQ foo-id_metadata main--repoless-site--org_head foo-id',
    });
    fetchMock.unmockGlobal();
  });

  it('rewrites image URLs in edge content with /content-images/ prefix', async () => {
    const fetchMockGlobal = fetchMock.mockGlobal();

    // Mock the fetch call for edge content (extensionless URL, full HTML document)
    fetchMockGlobal.get('https://main--site--org.aem.live/products/authored-images', {
      body: `<!DOCTYPE html>
<html>
  <head>
    <title>Test</title>
    <meta name="viewport" content="width=device-width, initial-scale=1">
  </head>
  <body>
    <header></header>
    <main>
      <div>
        <h2>Product Features</h2>
        <picture>
          <source srcset="./images/media_1a2b3c4d5e6f7890abcdef1234567890abcdef12.avif?width=1200" type="image/avif">
          <img src="./images/media_1a2b3c4d5e6f7890abcdef1234567890abcdef12.jpg?width=1200" alt="Product">
        </picture>
        <p>This is the product description with an image.</p>
        <img src="./gallery/media_9876543210fedcba9876543210fedcba98765432.png" alt="Detail">
      </div>
    </main>
    <footer></footer>
  </body>
</html>`,
      headers: {
        'content-type': 'text/html',
        'last-modified': 'Fri, 30 Apr 2021 03:47:18 GMT',
      },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/authored-images',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/authored-images');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/authored-images')),
    );

    assert.strictEqual(resp.status, 200);

    // Verify that the image URLs were rewritten with /content-images/
    assert.ok(
      resp.body.includes('./images/content-images/media_1a2b3c4d5e6f7890abcdef1234567890abcdef12.avif?width=1200'),
      'Source srcset should have /content-images/ prefix',
    );
    assert.ok(
      resp.body.includes('./images/content-images/media_1a2b3c4d5e6f7890abcdef1234567890abcdef12.jpg?width=1200'),
      'Img src should have /content-images/ prefix',
    );
    assert.ok(
      resp.body.includes('./gallery/content-images/media_9876543210fedcba9876543210fedcba98765432.png'),
      'Second img src should have /content-images/ prefix',
    );

    // Verify edge content was included
    assert.ok(resp.body.includes('Product Features'), 'Should contain "Product Features" from edge content');
  });

  it('renders a configurable product html with CDN cache control headers', async () => {
    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-configurable',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/product-configurable');
    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-configurable'), {
        headers: {
          'x-byo-cdn-type': 'fastly',
        },
      }),
    );
    assert.strictEqual(resp.status, 200);
    assert.ok(resp.body.includes('<h1 id="blitzmax-5000">BlitzMax 5000</h1>'));
    assert.deepStrictEqual(Object.fromEntries(resp.headers.entries()), {
      'cache-control': 'max-age=7200, must-revalidate',
      'content-type': 'text/html; charset=utf-8',
      'last-modified': 'Fri, 30 Apr 2021 03:47:18 GMT',
      'surrogate-control': 'max-age=300, stale-while-revalidate=0',
      'surrogate-key': 'PQRh0Ll8tmPyJpcP main--site--org mRN24kMQcclw-dMQ foo-id_metadata main--site--org_head foo-id',
    });

    fetchMock.unmockGlobal();
  });

  it('renders a simple product html', async () => {
    const fetchMockGlobal = fetchMock.mockGlobal();
    // Mock edge content fetch to return 404 (no authored content)
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-simple', { status: 404 });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-simple',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/product-simple');
    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-simple'), {
        headers: {
          'x-byo-cdn-type': 'cloudflare',
        },
      }),
    );
    assert.strictEqual(resp.status, 200);
    assert.ok(resp.body.includes('<h1 id="blitzmax-5000">BlitzMax 5000</h1>'));
    assert.deepStrictEqual(Object.fromEntries(resp.headers.entries()), {
      'cache-control': 'max-age=7200, must-revalidate',
      'cache-tag': '1WGcEtArU5-0KpdD,main--site--org,XI4_5DVAssKv-Mlu,foo-id_metadata,main--site--org_head,foo-id',
      'cdn-cache-control': 'max-age=300, must-revalidate',
      'content-type': 'text/html; charset=utf-8',
      'last-modified': 'Fri, 30 Apr 2021 03:47:18 GMT',
    });
    fetchMock.unmockGlobal();
  });

  it('handles a 404', async () => {
    const dirname = path.dirname(fileURLToPath(import.meta.url));
    const fetchMockGlobal = fetchMock.mockGlobal();
    const html404 = await readFile(path.join(dirname, 'fixtures', 'product', '404.html'));
    fetchMockGlobal.get('https://main--site--org.aem.live/404.html', {
      body: html404,
      headers: {
        'cache-control': 'max-age=7200, must-revalidate',
        'Content-Type': 'text/html; charset=utf-8',
        'Last-Modified': 'Fri, 30 Apr 2025 03:47:18 GMT',
      },
    });
    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-404',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/product-404');
    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-404.html'), {
        headers: {
          'x-byo-cdn-type': 'cloudflare',
        },
      }),
    );
    assert.strictEqual(resp.status, 404);
    assert.deepStrictEqual(Object.fromEntries(resp.headers.entries()), {
      'cache-control': 'max-age=7200, must-revalidate',
      'content-type': 'text/html; charset=utf-8',
      'last-modified': 'Wed, 30 Apr 2025 03:47:18 GMT',
      'cache-tag': '9Bhm36MntXqXr3kA,main--site--org,main--site--org_404,uOhB41fFzP0Al-SD',
      'cdn-cache-control': 'max-age=300, must-revalidate',
      'x-error': 'failed to load org/site/catalog/products/product-404.json from product-bus: 404',
    });

    const resBody = resp.body;
    assert.strictEqual(resBody, html404.toString());
  });

  it('handles html generation exceptions during pipeline execution', async () => {
    // Mock the html step to throw an exception
    const { productHTMLPipe: mockedHTMLPipe } = await esmock('../src/index.js', {
      '../src/product-html-pipe.js': await esmock('../src/product-html-pipe.js', {
        '../src/steps/make-html.js': {
          default: () => {
            throw new Error('HTML generation failed');
          },
        },
      }),
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-configurable',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/product-configurable');

    const resp = await mockedHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-configurable')),
    );

    // The response should have an error set due to the exception
    assert.strictEqual(resp.status, 500);
    assert.strictEqual(resp.headers.get('x-error'), 'HTML generation failed');
  });

  it('handles PipelineStatusError during pipeline execution', async () => {
    // Mock the html step to throw an exception
    const { productHTMLPipe: mockedHTMLPipe } = await esmock('../src/index.js', {
      '../src/product-html-pipe.js': await esmock('../src/product-html-pipe.js', {
        '../src/steps/stringify-response.js': {
          default: () => {
            throw new PipelineStatusError(500, 'no response document');
          },
        },
      }),
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-configurable',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/product-configurable');

    const resp = await mockedHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-configurable')),
    );

    // The response should have an error set due to the exception
    assert.strictEqual(resp.status, 500);
    assert.strictEqual(resp.headers.get('x-error'), 'no response document');
  });

  it('forwards authorization header and sets user-agent on edge content fetch', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    fetchMock.clearHistory();
    const fetchMockGlobal = fetchMock.mockGlobal();

    // Mock the fetch call for edge content (extensionless URL)
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-configurable', {
      body: '<!DOCTYPE html><html><head><title>Test</title></head><body><main><div><p>Edge content</p></div></main></body></html>',
      headers: {
        'content-type': 'text/html',
        'last-modified': 'Fri, 30 Apr 2021 03:47:18 GMT',
      },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-configurable',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/product-configurable');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-configurable'), {
        headers: {
          authorization: 'my-auth-token',
        },
      }),
    );

    assert.strictEqual(resp.status, 200);
    const edgeCall = fetchMockGlobal.callHistory.calls()
      .find((c) => c.url.includes('aem.live/products/product-configurable'));
    assert.ok(edgeCall, 'should have made edge fetch call');
    assert.strictEqual(edgeCall.options.headers.authorization, 'my-auth-token');
    assert.strictEqual(edgeCall.options.headers['user-agent'], 'adobe/helix-product-pipeline');
    fetchMock.unmockGlobal();
  });

  it('forwards authorization header and sets user-agent on 404 fetch', async () => {
    const dirname = path.dirname(fileURLToPath(import.meta.url));
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    fetchMock.clearHistory();
    const fetchMockGlobal = fetchMock.mockGlobal();
    const html404 = await readFile(path.join(dirname, 'fixtures', 'product', '404.html'));

    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-404', { status: 404 });
    fetchMockGlobal.get('https://main--site--org.aem.live/404.html', {
      body: html404,
      headers: {
        'cache-control': 'max-age=7200, must-revalidate',
        'Content-Type': 'text/html; charset=utf-8',
        'Last-Modified': 'Fri, 30 Apr 2025 03:47:18 GMT',
      },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-404',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/product-404');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-404.html'), {
        headers: {
          authorization: 'my-auth-token',
        },
      }),
    );

    assert.strictEqual(resp.status, 404);
    const notFoundCall = fetchMockGlobal.callHistory.calls()
      .find((c) => c.url.endsWith('aem.live/404.html'));
    assert.ok(notFoundCall, 'should have made 404 fetch call');
    assert.strictEqual(notFoundCall.options.headers.authorization, 'my-auth-token');
    assert.strictEqual(notFoundCall.options.headers['user-agent'], 'adobe/helix-product-pipeline');
    fetchMock.unmockGlobal();
  });

  it('returns 401 when edge content fetch returns 401', async () => {
    // Clear any existing mocks and set up fresh
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();

    // Mock the fetch call for edge content to return 401 (extensionless URL)
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-simple', {
      status: 401,
      body: 'Unauthorized',
      headers: { 'content-type': 'text/plain' },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-simple',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/product-simple');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-simple')),
    );

    assert.strictEqual(resp.status, 401);
    assert.strictEqual(resp.headers.get('x-error'), 'unauthorized');
    assert.strictEqual(resp.body, getUnauthorizedBody());
    fetchMock.unmockGlobal();
  });

  it('returns 401 when 404 fetch returns 401', async () => {
    // Clear any existing mocks and set up fresh
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();

    // Mock the 404 fetch to return 401
    fetchMockGlobal.get('https://main--site--org.aem.live/404.html', {
      status: 401,
      body: 'Unauthorized',
      headers: { 'content-type': 'text/plain' },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-404',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/product-404');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-404.html')),
    );

    assert.strictEqual(resp.status, 401);
    assert.strictEqual(resp.headers.get('x-error'), 'unauthorized');
    assert.strictEqual(resp.body, getUnauthorizedBody());
    fetchMock.unmockGlobal();
  });

  it('reports a 502 during content fetch failure', async () => {
    // Mock the html step to throw an exception
    const { productHTMLPipe: mockedHTMLPipe } = await esmock('../src/index.js', {
      '../src/product-html-pipe.js': await esmock('../src/product-html-pipe.js', {
        '../src/steps/stringify-response.js': {
          default: () => {
            throw new PipelineStatusError(500, 'no response document');
          },
        },
      }),
    });

    const s3Loader = new FileS3Loader();
    s3Loader.status('product-configurable.json', 500);
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-configurable',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/product-configurable');

    const resp = await mockedHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-configurable')),
    );

    // The response should have an error set due to the exception
    assert.strictEqual(resp.status, 502);
  });

  it('extracts metadata from authored content head and adds to product head', async () => {
    // Clear any leftover mocks from previous tests
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();

    // Read the authored content (full HTML document with metadata in head)
    const authoredContent = await readFile(
      path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'product', 'product-with-authored-metadata-content.html'),
      'utf-8',
    );

    // Mock the fetch call for edge content (extensionless URL now)
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-with-authored-metadata', {
      body: authoredContent,
      headers: {
        'content-type': 'text/html',
        'last-modified': 'Fri, 30 Apr 2021 03:47:18 GMT',
      },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-with-authored-metadata',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/product-with-authored-metadata');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-with-authored-metadata')),
    );

    assert.strictEqual(resp.status, 200);

    // Verify custom metadata from authored head is in the output
    assert.ok(
      resp.body.includes('<meta name="robots" content="noindex, nofollow">'),
      'Should have robots meta tag from authored head',
    );
    assert.ok(
      resp.body.includes('<meta name="author" content="Test Author">'),
      'Should have author meta tag from authored head',
    );
    assert.ok(
      resp.body.includes('<meta name="keywords" content="test, product, metadata">'),
      'Should have keywords meta tag from authored head',
    );

    // The authored title differs from the page's first heading, so it was set
    // explicitly: it wins over the Product Bus metaTitle and og/twitter inherit it
    assert.ok(resp.body.includes('<title>Test Product Page</title>'), 'Authored title should win');
    assert.ok(
      resp.body.includes('<meta property="og:title" content="Test Product Page">'),
      'og:title should inherit the authored title',
    );
    assert.ok(
      resp.body.includes('<meta name="twitter:title" content="Test Product Page">'),
      'twitter:title should inherit the authored title',
    );
    assert.strictEqual((resp.body.match(/og:title/g) || []).length, 1, 'Exactly one og:title');

    // Verify exactly one description meta tag is rendered, and authored wins
    const descriptionMatches = resp.body.match(/<meta name="description"/g) || [];
    assert.strictEqual(
      descriptionMatches.length,
      1,
      'Should render exactly one description meta tag',
    );
    assert.ok(
      resp.body.includes('<meta name="description" content="Authored description that should win.">'),
      'Authored description should take precedence over PB-generated description',
    );
    assert.ok(
      resp.body.includes('<meta property="og:description" content="Authored description that should win.">'),
      'og:description should inherit the authored description',
    );
    assert.ok(
      resp.body.includes('<meta name="twitter:description" content="Authored description that should win.">'),
      'twitter:description should inherit the authored description',
    );
    assert.strictEqual((resp.body.match(/og:description/g) || []).length, 1, 'Exactly one og:description');
    assert.strictEqual((resp.body.match(/twitter:description/g) || []).length, 1, 'Exactly one twitter:description');

    // Verify authored main content is included
    assert.ok(
      resp.body.includes('Product Details'),
      'Should contain "Product Details" from authored main content',
    );
    assert.ok(
      resp.body.includes('This is authored content for the test product'),
      'Should contain authored content paragraph',
    );

    // Verify header/footer from authored content is NOT included
    // (we only extract main children)
    const headerCount = (resp.body.match(/<header><\/header>/g) || []).length;
    assert.strictEqual(headerCount, 1, 'Should have exactly one header (from product template, not authored)');
  });

  it('prefers Product Bus title and description over the ones generated from the authored body', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();

    // modeled on a real aem.live product page: no metadata block, so the HTML pipeline
    // generated the description from the first long paragraph of the body
    const excerpt = 'The BlitzMax travel cup keeps hot and cold drinks at the right temperature on the go, and pairs with any BlitzMax blade base for quick ...';
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-with-authored-metadata', {
      body: `<!DOCTYPE html>
<html>
  <head>
    <title>Features</title>
    <meta property="og:title" content="Features">
    <meta name="twitter:title" content="Features">
    <meta name="description" content="${excerpt}">
    <meta property="og:description" content="${excerpt}">
    <meta name="twitter:description" content="${excerpt}">
    <meta name="nav" content="/nav">
  </head>
  <body>
    <header></header>
    <main>
      <div>
        <h2>Features</h2>
        <p>The BlitzMax travel cup keeps hot and cold drinks at the right temperature on the go, and pairs with any BlitzMax blade base for quick single-serve blending at home or at work.</p>
      </div>
    </main>
    <footer></footer>
  </body>
</html>`,
      headers: {
        'content-type': 'text/html',
        'last-modified': 'Fri, 30 Apr 2021 03:47:18 GMT',
      },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-with-authored-metadata',
      partition: 'live',
      timer: { update: () => { } },
    });
    state.info = getPathInfo('/products/product-with-authored-metadata');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-with-authored-metadata')),
    );

    assert.strictEqual(resp.status, 200);
    const pbDescription = 'This is the default product description from the product bus.';
    assert.strictEqual((resp.body.match(/<meta name="description"/g) || []).length, 1);
    assert.ok(resp.body.includes(`<meta name="description" content="${pbDescription}">`));
    assert.ok(resp.body.includes(`<meta property="og:description" content="${pbDescription}">`));
    assert.ok(resp.body.includes(`<meta name="twitter:description" content="${pbDescription}">`));
    assert.ok(!resp.body.includes('content="The BlitzMax travel cup'), 'generated description must not be rendered');
    // the title aem.live generated from the first heading must not replace the Product Bus title
    assert.ok(resp.body.includes('<title>Test Product Title</title>'));
    assert.ok(resp.body.includes('<meta property="og:title" content="Test Product Title">'));
    assert.ok(resp.body.includes('<meta name="twitter:title" content="Test Product Title">'));
    // other authored metadata still applies
    assert.ok(resp.body.includes('<meta name="nav" content="/nav">'));

    fetchMock.unmockGlobal();
  });

  it('uses an authored title with the Product Bus description when only the title is authored', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();

    // metadata block sets Title only; aem.live generated the description from the body
    const excerpt = 'The BlitzMax travel cup keeps hot and cold drinks at the right temperature on the go, and pairs with any BlitzMax blade base for quick ...';
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-with-authored-metadata', {
      body: `<!DOCTYPE html>
<html>
  <head>
    <title>BlitzMax Travel Cup | Blendify</title>
    <meta property="og:title" content="BlitzMax Travel Cup | Blendify">
    <meta name="twitter:title" content="BlitzMax Travel Cup | Blendify">
    <meta name="description" content="${excerpt}">
    <meta property="og:description" content="${excerpt}">
    <meta name="twitter:description" content="${excerpt}">
  </head>
  <body>
    <header></header>
    <main>
      <div>
        <h2>Features</h2>
        <p>The BlitzMax travel cup keeps hot and cold drinks at the right temperature on the go, and pairs with any BlitzMax blade base for quick single-serve blending at home or at work.</p>
      </div>
    </main>
    <footer></footer>
  </body>
</html>`,
      headers: {
        'content-type': 'text/html',
        'last-modified': 'Fri, 30 Apr 2021 03:47:18 GMT',
      },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-with-authored-metadata',
      partition: 'live',
      timer: { update: () => { } },
    });
    state.info = getPathInfo('/products/product-with-authored-metadata');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-with-authored-metadata')),
    );

    assert.strictEqual(resp.status, 200);
    const title = 'BlitzMax Travel Cup | Blendify';
    assert.ok(resp.body.includes(`<title>${title}</title>`));
    assert.ok(resp.body.includes(`<meta property="og:title" content="${title}">`));
    assert.ok(resp.body.includes(`<meta name="twitter:title" content="${title}">`));
    const pbDescription = 'This is the default product description from the product bus.';
    assert.strictEqual((resp.body.match(/<meta name="description"/g) || []).length, 1);
    assert.ok(resp.body.includes(`<meta name="description" content="${pbDescription}">`));
    assert.ok(resp.body.includes(`<meta property="og:description" content="${pbDescription}">`));
    assert.ok(resp.body.includes(`<meta name="twitter:description" content="${pbDescription}">`));

    fetchMock.unmockGlobal();
  });

  it('keeps the Product Bus title when the authored page title came from an opening paragraph', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();

    // no metadata block and no heading: aem.live used the first paragraph as the title
    const generated = 'Professional performance for every kitchen.';
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-with-authored-metadata', {
      body: `<!DOCTYPE html>
<html>
  <head>
    <title>${generated}</title>
    <meta property="og:title" content="${generated}">
    <meta name="twitter:title" content="${generated}">
  </head>
  <body>
    <header></header>
    <main>
      <div>
        <p>${generated}</p>
      </div>
    </main>
    <footer></footer>
  </body>
</html>`,
      headers: {
        'content-type': 'text/html',
        'last-modified': 'Fri, 30 Apr 2021 03:47:18 GMT',
      },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-with-authored-metadata',
      partition: 'live',
      timer: { update: () => { } },
    });
    state.info = getPathInfo('/products/product-with-authored-metadata');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-with-authored-metadata')),
    );

    assert.strictEqual(resp.status, 200);
    assert.ok(resp.body.includes('<title>Test Product Title</title>'));
    assert.ok(resp.body.includes('<meta property="og:title" content="Test Product Title">'));
    assert.ok(resp.body.includes('<meta name="twitter:title" content="Test Product Title">'));
    assert.ok(!resp.body.includes(`<title>${generated}</title>`), 'generated title must not be rendered');

    fetchMock.unmockGlobal();
  });

  it('handles authored content with empty main element', async () => {
    // Clear any existing mocks and set up fresh
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();

    // Mock the fetch call for edge content with empty main
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-simple', {
      body: `<!DOCTYPE html>
<html>
  <head>
    <title>Test</title>
    <meta name="author" content="Test Author">
  </head>
  <body>
    <header></header>
    <main></main>
    <footer></footer>
  </body>
</html>`,
      headers: {
        'content-type': 'text/html',
        'last-modified': 'Fri, 30 Apr 2021 03:47:18 GMT',
      },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-simple',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/product-simple');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-simple')),
    );

    // Should still render successfully using product data
    assert.strictEqual(resp.status, 200);
    // Metadata from authored content should still be extracted
    assert.ok(
      resp.body.includes('<meta name="author" content="Test Author">'),
      'Should have author meta tag from authored head even with empty main',
    );
    fetchMock.unmockGlobal();
  });

  it('handles fetch error gracefully when fetching edge content', async () => {
    // Clear any existing mocks and set up fresh
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();

    // Mock the fetch call to throw a network error
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-simple', {
      throws: new Error('Network error'),
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-simple',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/product-simple');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-simple')),
    );

    // Should still render successfully using product data (edge content fetch failure is non-fatal)
    assert.strictEqual(resp.status, 200);
    assert.ok(resp.body.includes('<h1 id="blitzmax-5000">BlitzMax 5000</h1>'));
    fetchMock.unmockGlobal();
  });

  it('handles authored content with no head element', async () => {
    // Clear any existing mocks and set up fresh
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();

    // Mock the fetch call for edge content with no head
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-simple', {
      body: `<!DOCTYPE html>
<html>
  <body>
    <main>
      <div><p>Content without head</p></div>
    </main>
  </body>
</html>`,
      headers: {
        'content-type': 'text/html',
        'last-modified': 'Fri, 30 Apr 2021 03:47:18 GMT',
      },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-simple',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/product-simple');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-simple')),
    );

    // Should still render successfully using product data
    assert.strictEqual(resp.status, 200);
    // Should include main content from authored HTML
    assert.ok(resp.body.includes('Content without head'), 'Should include authored main content');
    fetchMock.unmockGlobal();
  });

  it('renders hreflang metadata as link tags in head', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();

    fetchMockGlobal.get('https://main--site--org.aem.live/products/hreflang', { status: 404 });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/hreflang',
      partition: 'live',
      timer: { update: () => {} },
    });
    state.info = getPathInfo('/products/hreflang');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/hreflang')),
    );

    assert.strictEqual(resp.status, 200);

    // standard hreflang entries emit as <link rel="alternate"> tags
    assert.ok(
      resp.body.includes('<link rel="alternate" hreflang="x-default" href="https://www.blendify.com/products/blitzmax-5000">'),
      'Should have x-default hreflang link tag',
    );
    assert.ok(
      resp.body.includes('<link rel="alternate" hreflang="en-us" href="https://www.blendify.com/us/en_us/shop/blitzmax-5000">'),
      'Should have en-us hreflang link tag',
    );
    assert.ok(
      resp.body.includes('<link rel="alternate" hreflang="de" href="https://www.blendify.com/de/de/shop/blitzmax-5000">'),
      'Should have de hreflang link tag',
    );

    // underscore in locale is replaced with hyphen and lowercased (hreflang-fr_FR → fr-fr)
    assert.ok(
      resp.body.includes('<link rel="alternate" hreflang="fr-fr" href="https://www.blendify.com/fr/fr/shop/blitzmax-5000">'),
      'Should normalize underscore locale separator to hyphen',
    );

    // prefix detection is case-insensitive (HREFLANG-en-au → en-au)
    assert.ok(
      resp.body.includes('<link rel="alternate" hreflang="en-au" href="https://www.blendify.com/au/en/shop/blitzmax-5000">'),
      'Should detect hreflang prefix case-insensitively',
    );

    // hreflang- with no locale suffix is silently skipped
    assert.ok(
      !resp.body.includes('skip-empty-locale'),
      'Should skip hreflang- entry with empty locale suffix',
    );

    // hreflang-it with empty URL is silently skipped
    assert.ok(
      !resp.body.includes('hreflang="it"'),
      'Should skip hreflang entry with empty URL',
    );

    // hreflang-* entries must NOT also appear as <meta> tags
    assert.ok(
      !resp.body.includes('<meta name="hreflang'),
      'hreflang entries must not be emitted as meta tags',
    );

    // non-hreflang metadata should still be emitted as <meta> tags
    assert.ok(
      resp.body.includes('<meta name="robots" content="noindex">'),
      'Non-hreflang metadata should still emit as meta tags',
    );

    fetchMock.unmockGlobal();
  });

  it('returns 301 when edge content returns a redirect', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();

    fetchMockGlobal.get('https://main--site--org.aem.live/products/old-product-url', {
      status: 301,
      headers: { location: '/products/new-product-url' },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/old-product-url',
      partition: 'live',
      timer: { update: () => {} },
    });
    state.info = getPathInfo('/products/old-product-url');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/old-product-url')),
    );

    assert.strictEqual(resp.status, 301);
    assert.strictEqual(resp.headers.get('location'), '/products/new-product-url');
    assert.strictEqual(resp.body, '');
    fetchMock.unmockGlobal();
  });

  it('returns 301 redirect even when product data also exists in R2', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();

    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-simple', {
      status: 301,
      headers: { location: '/products/new-url' },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-simple',
      partition: 'live',
      timer: { update: () => {} },
    });
    state.info = getPathInfo('/products/product-simple');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-simple')),
    );

    assert.strictEqual(resp.status, 301);
    assert.strictEqual(resp.headers.get('location'), '/products/new-url');
    fetchMock.unmockGlobal();
  });

  it('returns 301 redirect when product is also a 404 in R2', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();

    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-404', {
      status: 301,
      headers: { location: '/products/replacement' },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-404',
      partition: 'live',
      timer: { update: () => {} },
    });
    state.info = getPathInfo('/products/product-404');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-404')),
    );

    assert.strictEqual(resp.status, 301);
    assert.strictEqual(resp.headers.get('location'), '/products/replacement');
    fetchMock.unmockGlobal();
  });

  it('ignores 301 from edge content when location header is missing', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();

    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-simple', {
      status: 301,
      headers: {},
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-simple',
      partition: 'live',
      timer: { update: () => {} },
    });
    state.info = getPathInfo('/products/product-simple');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-simple')),
    );

    // No location → redirect is ignored, product renders normally
    assert.strictEqual(resp.status, 200);
    assert.ok(resp.body.includes('<h1 id="blitzmax-5000">BlitzMax 5000</h1>'));
    fetchMock.unmockGlobal();
  });

  it('handles authored content with meta tags without name value', async () => {
    // Clear any existing mocks and set up fresh
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();

    // Mock the fetch call for edge content with meta tags with empty/missing name
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-simple', {
      body: `<!DOCTYPE html>
<html>
  <head>
    <title>Test</title>
    <meta name="" content="empty name">
    <meta content="no name attribute">
    <meta name="author" content="Test Author">
  </head>
  <body>
    <main>
      <div><p>Content</p></div>
    </main>
  </body>
</html>`,
      headers: {
        'content-type': 'text/html',
        'last-modified': 'Fri, 30 Apr 2021 03:47:18 GMT',
      },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-simple',
      partition: 'live',
      timer: {
        update: () => { },
      },
    });
    state.info = getPathInfo('/products/product-simple');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-simple')),
    );

    assert.strictEqual(resp.status, 200);
    // Valid author meta should be extracted
    assert.ok(
      resp.body.includes('<meta name="author" content="Test Author">'),
      'Should have valid author meta tag',
    );
    fetchMock.unmockGlobal();
  });

  it('falls back to edge content when Product Bus returns 404', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();

    const edgeHTML = '<!DOCTYPE html><html><head><title>Marketing Page</title></head><body><main><h1>Winter Campaign</h1></main></body></html>';
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-404', {
      body: edgeHTML,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Last-Modified': 'Mon, 24 Mar 2026 10:00:00 GMT',
        'surrogate-key': 'edge-key-1 edge-key-2',
        'cache-control': 'max-age=600, must-revalidate',
      },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-404',
      partition: 'live',
      timer: { update: () => {} },
    });
    state.info = getPathInfo('/products/product-404');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-404'), {
        headers: {
          'x-byo-cdn-type': 'cloudflare',
        },
      }),
    );

    assert.strictEqual(resp.status, 200);
    // Body is a ReadableStream — read it to verify content
    const body = await new Response(resp.body).text();
    assert.strictEqual(body, edgeHTML);
    assert.strictEqual(resp.headers.get('content-type'), 'text/html; charset=utf-8');
    // Should pass through edge response headers, not product cache headers
    assert.strictEqual(resp.headers.get('surrogate-key'), 'edge-key-1 edge-key-2');
    assert.strictEqual(resp.headers.get('cache-control'), 'max-age=600, must-revalidate');
    assert.strictEqual(resp.headers.get('last-modified'), 'Mon, 24 Mar 2026 10:00:00 GMT');
    // Should NOT have x-error header
    assert.ok(!resp.headers.get('x-error'), 'Should not have x-error header');
    fetchMock.unmockGlobal();
  });

  it('rewrites media bus image URLs to /content-images/ in edge fallback content', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();

    const hash1 = 'media_1a2b3c4d5e6f7890abcdef1234567890abcdef12';
    const hash2 = 'media_9876543210fedcba9876543210fedcba98765432';
    const edgeHTML = '<!DOCTYPE html><html><head><title>Marketing Page</title></head><body><main>'
      + '<h1>Winter Campaign</h1>'
      + '<picture>'
      + `<source srcset="./images/${hash1}.avif?width=1200" type="image/avif">`
      + `<img src="./images/${hash1}.jpg?width=1200" alt="Hero">`
      + '</picture>'
      + `<img src="./gallery/${hash2}.png" alt="Gallery">`
      + '</main></body></html>';
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-404', {
      body: edgeHTML,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
      },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-404',
      partition: 'live',
      timer: { update: () => {} },
    });
    state.info = getPathInfo('/products/product-404');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-404')),
    );

    assert.strictEqual(resp.status, 200);
    const body = await new Response(resp.body).text();
    assert.ok(
      body.includes(`./images/content-images/${hash1}.avif?width=1200`),
      'source srcset should have /content-images/ prefix',
    );
    assert.ok(
      body.includes(`./images/content-images/${hash1}.jpg?width=1200`),
      'img src should have /content-images/ prefix',
    );
    assert.ok(
      body.includes(`./gallery/content-images/${hash2}.png`),
      'second img src should have /content-images/ prefix',
    );
    // Non-media markup untouched
    assert.ok(body.includes('<h1>Winter Campaign</h1>'), 'authored markup should be preserved');
    // No un-rewritten media URLs remain
    assert.ok(!/\/(images|gallery)\/media_/.test(body), 'no un-rewritten media_ URLs should remain');
    fetchMock.unmockGlobal();
  });

  it('rewrites media bus og:image URLs in the head of edge fallback content', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();

    const hash = 'media_abcdef0123456789abcdef0123456789abcdef01';
    const edgeHTML = '<!DOCTYPE html><html><head><title>Marketing Page</title>'
      + `<meta property="og:image" content="./media/${hash}.png">`
      + `<meta name="twitter:image" content="./media/${hash}.png">`
      + '</head><body><main><h1>Winter Campaign</h1></main></body></html>';
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-404', {
      body: edgeHTML,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
      },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-404',
      partition: 'live',
      timer: { update: () => {} },
    });
    state.info = getPathInfo('/products/product-404');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-404')),
    );

    assert.strictEqual(resp.status, 200);
    const body = await new Response(resp.body).text();
    // og:image and twitter:image in <head> are rewritten too — the whole-string rewrite
    // covers head meta URLs, which a HAST img/source-only rewrite would have missed.
    assert.ok(
      body.includes(`<meta property="og:image" content="./media/content-images/${hash}.png">`),
      'og:image content should have /content-images/ prefix',
    );
    assert.ok(
      body.includes(`<meta name="twitter:image" content="./media/content-images/${hash}.png">`),
      'twitter:image content should have /content-images/ prefix',
    );
    assert.ok(!/\/media\/media_/.test(body), 'no un-rewritten media_ URLs should remain');
    fetchMock.unmockGlobal();
  });

  it('does not copy stale content-length/content-encoding when rewriting edge fallback body', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();

    const hash = 'media_abcdef0123456789abcdef0123456789abcdef01';
    const edgeHTML = '<!DOCTYPE html><html><head><title>Marketing Page</title></head>'
      + `<body><main><img src="./images/${hash}.png" alt="Hero"></main></body></html>`;
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-404', {
      body: edgeHTML,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        // Edge advertises the *original* body length; the rewrite lengthens the body,
        // so copying this verbatim would make the CDN truncate the response.
        'Content-Length': String(edgeHTML.length),
        // A stale content-encoding on decompressed plaintext would corrupt the client's decode.
        'Content-Encoding': 'gzip',
        // Freshness/invalidation headers describe the resource and must still pass through.
        'Last-Modified': 'Mon, 24 Mar 2026 10:00:00 GMT',
        'surrogate-key': 'edge-key-1 edge-key-2',
        'cache-control': 'max-age=600, must-revalidate',
      },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-404',
      partition: 'live',
      timer: { update: () => {} },
    });
    state.info = getPathInfo('/products/product-404');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-404')),
    );

    assert.strictEqual(resp.status, 200);
    const body = await new Response(resp.body).text();
    // Body was rewritten and is longer than the edge-advertised content-length.
    assert.ok(body.length > edgeHTML.length, 'rewritten body should be longer than original');
    // Entity headers that describe the (now transformed) body must not be copied verbatim.
    assert.ok(
      !resp.headers.get('content-encoding'),
      'stale content-encoding must not be forwarded on a rewritten plaintext body',
    );
    const forwardedLength = resp.headers.get('content-length');
    assert.ok(
      !forwardedLength || Number(forwardedLength) === body.length,
      `content-length must be absent or match the rewritten body length, got ${forwardedLength}`,
    );
    // Freshness/invalidation headers describe the resource and must still pass through.
    assert.strictEqual(resp.headers.get('surrogate-key'), 'edge-key-1 edge-key-2');
    assert.strictEqual(resp.headers.get('cache-control'), 'max-age=600, must-revalidate');
    assert.strictEqual(resp.headers.get('last-modified'), 'Mon, 24 Mar 2026 10:00:00 GMT');
    fetchMock.unmockGlobal();
  });

  it('returns 404 when both Product Bus and Edge return 404', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const dirname = path.dirname(fileURLToPath(import.meta.url));
    const fetchMockGlobal = fetchMock.mockGlobal();
    const html404 = await readFile(path.join(dirname, 'fixtures', 'product', '404.html'));

    // Edge returns 404 for the product path
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-404', { status: 404 });
    // Mock 404.html fetch
    fetchMockGlobal.get('https://main--site--org.aem.live/404.html', {
      body: html404,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Last-Modified': 'Fri, 30 Apr 2025 03:47:18 GMT',
      },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-404',
      partition: 'live',
      timer: { update: () => {} },
    });
    state.info = getPathInfo('/products/product-404');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-404'), {
        headers: {
          'x-byo-cdn-type': 'cloudflare',
        },
      }),
    );

    assert.strictEqual(resp.status, 404);
    assert.strictEqual(resp.body, html404.toString());
    fetchMock.unmockGlobal();
  });

  it('prefers product data over edge fallback when Product Bus returns 200', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();

    // Edge returns 200 with marketing content
    const edgeHTML = '<!DOCTYPE html><html><head><title>Marketing</title></head><body><main><h1>Marketing</h1></main></body></html>';
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-simple', {
      body: edgeHTML,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
      },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-simple',
      partition: 'live',
      timer: { update: () => {} },
    });
    state.info = getPathInfo('/products/product-simple');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-simple')),
    );

    // Should render the product, not return raw edge HTML
    assert.strictEqual(resp.status, 200);
    assert.notStrictEqual(resp.body, edgeHTML);
    // Product rendering includes the product name from Product Bus data
    assert.ok(resp.body.includes('BlitzMax 5000'), 'Should contain product name from Product Bus');
    fetchMock.unmockGlobal();
  });

  it('redirect takes precedence over edge fallback', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const fetchMockGlobal = fetchMock.mockGlobal();

    // Edge returns 301 redirect for a path with no product data
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-404', {
      status: 301,
      headers: { location: '/products/new-location' },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-404',
      partition: 'live',
      timer: { update: () => {} },
    });
    state.info = getPathInfo('/products/product-404');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-404')),
    );

    assert.strictEqual(resp.status, 301);
    assert.strictEqual(resp.headers.get('location'), '/products/new-location');
    fetchMock.unmockGlobal();
  });

  it('returns 404 when edge fetch errors and Product Bus returns 404', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const dirname = path.dirname(fileURLToPath(import.meta.url));
    const fetchMockGlobal = fetchMock.mockGlobal();
    const html404 = await readFile(path.join(dirname, 'fixtures', 'product', '404.html'));

    // Edge fetch throws a network error
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-404', { throws: new Error('network error') });
    fetchMockGlobal.get('https://main--site--org.aem.live/404.html', {
      body: html404,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-404',
      partition: 'live',
      timer: { update: () => {} },
    });
    state.info = getPathInfo('/products/product-404');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-404'), {
        headers: { 'x-byo-cdn-type': 'cloudflare' },
      }),
    );

    assert.strictEqual(resp.status, 404);
    assert.strictEqual(resp.body, html404.toString());
    fetchMock.unmockGlobal();
  });

  it('returns 404 when edge returns 500 and Product Bus returns 404', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    const dirname = path.dirname(fileURLToPath(import.meta.url));
    const fetchMockGlobal = fetchMock.mockGlobal();
    const html404 = await readFile(path.join(dirname, 'fixtures', 'product', '404.html'));

    // Edge returns a server error
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-404', { status: 500 });
    fetchMockGlobal.get('https://main--site--org.aem.live/404.html', {
      body: html404,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-404',
      partition: 'live',
      timer: { update: () => {} },
    });
    state.info = getPathInfo('/products/product-404');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-404'), {
        headers: { 'x-byo-cdn-type': 'cloudflare' },
      }),
    );

    assert.strictEqual(resp.status, 404);
    assert.strictEqual(resp.body, html404.toString());
    fetchMock.unmockGlobal();
  });

  it('forwards x-byo-cdn-type, x-push-invalidation, and x-forwarded-host to edge content fetch', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    fetchMock.clearHistory();
    const fetchMockGlobal = fetchMock.mockGlobal();

    const edgeHTML = '<!DOCTYPE html><html><head><title>Edge</title></head><body><main><div><p>Edge content</p></div></main></body></html>';
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-404', {
      body: edgeHTML,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'surrogate-key': 'edge-key-1 edge-key-2',
        'cache-control': 'max-age=172800, must-revalidate',
      },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-404',
      partition: 'live',
      timer: { update: () => {} },
    });
    state.info = getPathInfo('/products/product-404');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-404'), {
        headers: {
          'x-byo-cdn-type': 'fastly',
          'x-push-invalidation': 'enabled',
          'x-forwarded-host': 'www.example.com',
        },
      }),
    );

    assert.strictEqual(resp.status, 200);
    assert.strictEqual(resp.headers.get('surrogate-key'), 'edge-key-1 edge-key-2');
    assert.strictEqual(resp.headers.get('cache-control'), 'max-age=172800, must-revalidate');

    // Verify headers were forwarded to edge fetch
    const edgeCalls = fetchMockGlobal.callHistory.calls();
    const edgeCall = edgeCalls.find((c) => c.url.includes('aem.live/products/product-404'));
    assert.ok(edgeCall, 'should have made edge fetch call');
    assert.strictEqual(edgeCall.options.headers['x-byo-cdn-type'], 'fastly');
    assert.strictEqual(edgeCall.options.headers['x-push-invalidation'], 'enabled');
    assert.strictEqual(edgeCall.options.headers['x-forwarded-host'], 'www.example.com');
    fetchMock.unmockGlobal();
  });

  it('does not forward headers to edge when they are absent from the request', async () => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
    fetchMock.clearHistory();
    const fetchMockGlobal = fetchMock.mockGlobal();

    const edgeHTML = '<!DOCTYPE html><html><head><title>Edge</title></head><body><main><div><p>Edge content</p></div></main></body></html>';
    fetchMockGlobal.get('https://main--site--org.aem.live/products/product-404', {
      body: edgeHTML,
      headers: { 'content-type': 'text/html; charset=utf-8' },
    });

    const s3Loader = new FileS3Loader();
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      s3Loader,
      ref: 'main',
      path: '/products/product-404',
      partition: 'live',
      timer: { update: () => {} },
    });
    state.info = getPathInfo('/products/product-404');

    const resp = await productHTMLPipe(
      state,
      new PipelineRequest(new URL('https://acme.com/products/product-404')),
    );

    assert.strictEqual(resp.status, 200);

    // Verify no extra headers were forwarded
    const edgeCalls = fetchMockGlobal.callHistory.calls();
    const edgeCall = edgeCalls.find((c) => c.url.includes('aem.live/products/product-404'));
    assert.ok(edgeCall, 'should have made edge fetch call');
    assert.strictEqual(edgeCall.options.headers['x-byo-cdn-type'], undefined);
    assert.strictEqual(edgeCall.options.headers['x-push-invalidation'], undefined);
    assert.strictEqual(edgeCall.options.headers['x-forwarded-host'], undefined);
    assert.strictEqual(edgeCall.options.headers.authorization, undefined);
    fetchMock.unmockGlobal();
  });
});

describe('Product HTML Pipe path validation', () => {
  const run = (urlPath, s3Loader = new FileS3Loader()) => requestPath(
    productHTMLPipe,
    (opts) => DEFAULT_STATE(DEFAULT_CONFIG, opts),
    urlPath,
    s3Loader,
  );

  beforeEach(() => {
    fetchMock.removeRoutes();
    fetchMock.clearHistory();
    fetchMock.mockGlobal();
    fetchMock.get('https://main--site--org.aem.live/404.html', {
      body: '<html>not found</html>',
      headers: { 'content-type': 'text/html; charset=utf-8' },
    });
  });

  afterEach(() => {
    fetchMock.unmockGlobal();
    fetchMock.removeRoutes();
  });

  for (const [urlPath, status, error] of [
    ['/products/a%20b', 404, 'Unsupported characters in path'],
    ['/products/a..b/item', 400, 'Illegal path'],
    [TOO_LONG_PATH, 400, 'Path too long (max length: 950)'],
  ]) {
    it(`returns ${status} without any fetch for ${urlPath.slice(0, 40)}`, async () => {
      const { resp, reads } = await run(urlPath);
      assert.strictEqual(resp.status, status);
      assert.strictEqual(resp.headers.get('x-error'), error);
      assert.deepStrictEqual(reads, []);
      assert.strictEqual(fetchMock.callHistory.calls().length, 0);
    });
  }

  for (const urlPath of [
    '/products/test-path_0-1',
    '/products/Item',
    '/products/a--b/item',
    '/products/item.html',
  ]) {
    it(`serves the Edge Delivery 404 without reading the catalog for ${urlPath}`, async () => {
      fetchMock.get(`https://main--site--org.aem.live${urlPath}`, { status: 404 });
      const { resp, reads } = await run(urlPath);
      assert.strictEqual(resp.status, 404);
      assert.strictEqual(resp.headers.get('x-error'), 'invalid path');
      assert.strictEqual(resp.body, '<html>not found</html>');
      assert.deepStrictEqual(reads, []);
    });
  }

  it('serves authored Edge Delivery content for an invalid product path', async () => {
    const edgeHTML = '<!DOCTYPE html><html><head><title>Page</title></head><body><main><h1>Page</h1></main></body></html>';
    fetchMock.get('https://main--site--org.aem.live/products/test-path_0-1', {
      body: edgeHTML,
      headers: { 'content-type': 'text/html; charset=utf-8' },
    });
    const { resp, reads } = await run('/products/test-path_0-1');
    assert.strictEqual(resp.status, 200);
    assert.strictEqual(await new Response(resp.body).text(), edgeHTML);
    assert.ok(!resp.headers.get('x-error'));
    assert.deepStrictEqual(reads, []);
  });

  it('returns 404 for a site root parsed with getPathInfo', async () => {
    const state = DEFAULT_STATE(DEFAULT_CONFIG, {
      log: console,
      ref: 'main',
      path: '/',
      partition: 'live',
      timer: { update: () => {} },
    });
    state.info = getPathInfo('/');
    const resp = await productHTMLPipe(state, new PipelineRequest(new URL('https://acme.com/')));
    assert.strictEqual(resp.status, 404);
    assert.strictEqual(resp.headers.get('x-error'), 'invalid path');
  });

  it('returns 404 for the site root without reading storage', async () => {
    const { resp, reads } = await run('/');
    assert.strictEqual(resp.status, 404);
    assert.strictEqual(resp.headers.get('x-error'), 'invalid path');
    assert.deepStrictEqual(reads, []);
  });

  it('serves the Edge Delivery redirect for an invalid product path', async () => {
    fetchMock.get('https://main--site--org.aem.live/products/test-path_0-1', {
      status: 301,
      headers: { location: '/products/test-path-0-1' },
    });
    const { resp, reads } = await run('/products/test-path_0-1');
    assert.strictEqual(resp.status, 301);
    assert.strictEqual(resp.headers.get('location'), '/products/test-path-0-1');
    assert.deepStrictEqual(reads, []);
  });

  for (const urlPath of [
    '/products/_p/_q/s_t/test-path-0-1797280652',
    '/products/V1.2/item',
    // product names, not index files: only the catalog is read
    '/products/sitemap',
    '/products/merchant-center-feed',
  ]) {
    it(`renders the product for ${urlPath}`, async () => {
      fetchMock.get(`https://main--site--org.aem.live${urlPath}`, { status: 404 });
      const s3Loader = new FileS3Loader();
      s3Loader.rewrite(`${urlPath}.json`, 'product-configurable.json');
      const { resp, reads } = await run(urlPath, s3Loader);
      assert.strictEqual(resp.status, 200);
      assert.ok(resp.body.includes('BlitzMax 5000'));
      assert.deepStrictEqual(reads, [`org/site/catalog${urlPath}.json`]);
    });
  }
});
