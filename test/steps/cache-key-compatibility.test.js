/*
 * Copyright 2026 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

import assert from 'node:assert/strict';
import { PipelineRequest, PipelineResponse } from '@adobe/helix-html-pipeline';
import {
  setProductCacheHeaders,
  setProduct404CacheHeaders,
  setIndexCacheHeaders,
  setSitemapCacheHeaders,
  setMerchantFeedCacheHeaders,
} from '../../src/steps/set-cache-headers.js';

// Fixed values captured from pipeline 2.16.1 with shared 1.16.5, before migration.
// Do not derive expectations from the current shared helpers: both versions must
// emit the same identifiers, group/dependency tags, and ordering.
[
  ['fastly', 'surrogate-key', ' '],
  ['cloudflare', 'cache-tag', ','],
  ['akamai', 'edge-cache-tag', ' '],
].forEach(([cdn, header, separator]) => {
  describe(`${cdn} cache-key compatibility with shared 1.16.5`, () => {
    async function assertTags(tagger, state, expectedTags, status = 200) {
      const req = new PipelineRequest(new URL(`https://example.com${state.info.path}`));
      req.headers.set('x-byo-cdn-type', cdn);
      const resp = new PipelineResponse('', { status });

      await tagger({ org: 'org', site: 'site', ...state }, req, resp);

      assert.strictEqual(resp.headers.get(header), expectedTags.join(separator));
    }

    [
      [setIndexCacheHeaders, '/index.json', 'iSl7X5i6Mp_rPxA3'],
      [setIndexCacheHeaders, '/us/en/products/index.json', 'iu8Dt-5D5e5EqYw5'],
      [setSitemapCacheHeaders, '/sitemap.xml', 'EIl92DXEvKwblZj2'],
      [setSitemapCacheHeaders, '/us/en/sitemap.xml', 'oV14TNm9uoGaA44E'],
      [setMerchantFeedCacheHeaders, '/merchant-center-feed.xml', 'YThIzUdLGXHUjiia'],
      [setMerchantFeedCacheHeaders, '/us/en/products/merchant-center-feed.xml', 'b4fPkwbU1F1OAMrv'],
    ].forEach(([tagger, path, pathKey]) => {
      [undefined, 'content-bus'].forEach((contentBusId) => {
        it(`preserves aggregate tags for ${path} with contentBusId=${contentBusId}`, async () => {
          await assertTags(tagger, { contentBusId, info: { path } }, [
            pathKey, 'main--site--org', 'main--site--org_pricerules',
          ]);
        });
      });
    });

    [
      ['/products/blender', '-QVG1XBsqwV8Oxg2', 'fQiptgMRFcJMDdfP'],
      ['/products/blender.json', 'pv9C0LWPDWCiuVcE', 'Y4H5zVlfWPJU9cuE'],
    ].forEach(([path, pathKey, authoredKey]) => {
      it(`preserves product tags for ${path} without authored content`, async () => {
        await assertTags(setProductCacheHeaders, { info: { path } }, [
          pathKey, 'main--site--org',
        ]);
      });

      it(`preserves product and dependency tags for ${path} with authored content`, async () => {
        await assertTags(setProductCacheHeaders, { contentBusId: 'content-bus', info: { path } }, [
          pathKey, 'main--site--org', authoredKey,
          'content-bus_metadata', 'main--site--org_head', 'content-bus',
        ]);
      });
    });

    it('preserves product 404 tags using the original path for authored content', async () => {
      await assertTags(setProduct404CacheHeaders, {
        contentBusId: 'content-bus',
        info: { path: '/products/missing', originalPath: '/authored/missing' },
      }, [
        'GZeyNApvQmD9z5no', 'main--site--org', 'main--site--org_404', 'IPvUIIrAkwoA2Mni',
      ], 404);
    });
  });
});
