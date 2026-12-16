/*
 * Copyright 2024 Adobe. All rights reserved.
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
import { constructImageUrl, constructSocialImageUrl, createOptimizedPicture } from '../../src/steps/create-pictures.js';

describe('constructImageUrl', () => {
  const baseState = {
    ref: 'main',
    site: 'helix-pages',
    org: 'adobe',
    info: {
      pathPrefix: '/',
    },
    config: {
      partition: 'preview',
    },
  };

  it('returns the original URL if it does not start with ./ or /', () => {
    const url = 'https://example.com/image.jpg';
    const result = constructImageUrl(baseState, url);
    assert.strictEqual(result, url);
  });

  it('returns the correct URL if it starts with / and no .', () => {
    const state = {
      ...baseState,
      partition: 'preview',
    };
    const url = '/images/test.jpg';
    const result = constructImageUrl(state, url);
    assert.strictEqual(result, 'https://main--helix-pages--adobe.aem.network/images/test.jpg');
  });

  it('constructs preview URL with previewHost when available', () => {
    const state = {
      ...baseState,
      partition: 'preview',
      previewHost: 'preview.example.com',
    };
    const result = constructImageUrl(state, './images/test.jpg');
    assert.strictEqual(result, 'https://preview.example.com/images/test.jpg');
  });

  it('constructs live URL with prodHost when available', () => {
    const state = {
      ...baseState,
      partition: 'live',
      prodHost: 'www.example.com',
    };
    const result = constructImageUrl(state, './images/test.jpg');
    assert.strictEqual(result, 'https://www.example.com/images/test.jpg');
  });

  it('constructs preview URL with default domain when no previewHost', () => {
    const state = {
      ...baseState,
      partition: 'preview',
    };
    const result = constructImageUrl(state, './images/test.jpg');
    assert.strictEqual(result, 'https://main--helix-pages--adobe.aem.network/images/test.jpg');
  });

  it('constructs live URL with default domain when no prodHost', () => {
    const state = {
      ...baseState,
      partition: 'live',
    };
    const result = constructImageUrl(state, './images/test.jpg');
    assert.strictEqual(result, 'https://main--helix-pages--adobe.aem.network/images/test.jpg');
  });

  it('removes trailing slash from path', () => {
    const state = {
      ...baseState,
      config: { partition: 'preview' },
    };
    const result = constructImageUrl(state, './images/test.jpg/');
    assert.strictEqual(result, 'https://main--helix-pages--adobe.aem.network/images/test.jpg');
  });

  it('removes trailing slash from host', () => {
    const state = {
      ...baseState,
      partition: 'preview',
      previewHost: 'preview.example.com',
    };
    const result = constructImageUrl(state, './images/test.jpg');
    assert.strictEqual(result, 'https://preview.example.com/images/test.jpg');
  });

  it('handles paths with multiple segments', () => {
    const state = {
      ...baseState,
      partition: 'preview',
    };
    const result = constructImageUrl(state, './images/products/featured/test.jpg');
    assert.strictEqual(result, 'https://main--helix-pages--adobe.aem.network/images/products/featured/test.jpg');
  });
});

describe('constructSocialImageUrl', () => {
  const state = {
    partition: 'preview',
    previewHost: 'preview.example.com',
    info: { pathPrefix: '/products' },
  };

  it('resolves the original path without its trailing slash', () => {
    const url = new URL(constructSocialImageUrl(state, './images/test.jpg/'));
    assert.strictEqual(url.origin, 'https://preview.example.com');
    assert.strictEqual(url.pathname, '/products/images/test.jpg');
    assert.deepStrictEqual([...url.searchParams].sort(), [
      ['format', 'pjpg'], ['optimize', 'medium'], ['width', '1200'],
    ]);
  });

  it('replaces only social parameters and keeps the fragment separate from the path', () => {
    const src = '/images/photo.avif?width=200&height=300&format=webp&width=400&optimize=low&v=2#view/';
    const url = new URL(constructSocialImageUrl(state, src));
    assert.strictEqual(url.pathname, '/products/images/photo.avif');
    assert.strictEqual(url.hash, '#view/');
    assert.deepStrictEqual([...url.searchParams].sort(), [
      ['format', 'pjpg'], ['height', '300'], ['optimize', 'medium'], ['v', '2'], ['width', '1200'],
    ]);
  });

  it('uses the fallback host and preserves a fragment without a query', () => {
    const fallback = {
      org: 'adobe', site: 'shop', ref: 'main', info: { pathPrefix: '/' },
    };
    const url = new URL(constructSocialImageUrl(fallback, './images/test.jpg/#view/'));
    assert.strictEqual(url.origin, 'https://main--shop--adobe.aem.network');
    assert.strictEqual(url.pathname, '/images/test.jpg');
    assert.strictEqual(url.hash, '#view/');
  });

  it('delegates absolute, protocol-relative and bare URLs to the original resolver', () => {
    for (const src of ['https://example.com/img.jpg?width=50', '//cdn.example.com/img.jpg', 'img.jpg']) {
      assert.strictEqual(constructSocialImageUrl(state, src), constructImageUrl(state, src));
    }
  });
});

describe('createOptimizedPicture', () => {
  it('creates optimized sources for media hash URL with filename segment', () => {
    const picture = createOptimizedPicture(
      './media_13f34abcff863c53e25028911749e9a9d1d6f1c4/blue-ceramic-mug.jpg',
      'A blue mug',
      'A blue mug',
    );

    assert.strictEqual(picture.tagName, 'picture');
    assert.ok(Array.isArray(picture.children));
    assert.ok(picture.children.length > 1, 'expected optimized source elements');
    assert.strictEqual(picture.children[0].tagName, 'source');
  });
});
