/*
 * Copyright 2022 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */
import { isValidDirectoryPath, isValidProductPath } from '@adobe/helix-commerce-shared';
import { extractLastModified, recordLastModified } from '../utils/last-modified.js';

/**
 * Storage prefix of an index root: `/products` → `/products`, `/` → `` (no double slash).
 * @param {string} rootPath
 * @returns {string}
 */
const indexPrefix = (rootPath) => (rootPath === '/' ? '' : rootPath);

/**
 * Storage file of each index-backed pipe, and the request file name it serves.
 * @type {Record<string, { file: string, store: string }>}
 */
const INDEX_FILES = {
  index: { file: '/index.json', store: 'index.json' },
  sitemap: { file: '/sitemap.xml', store: 'index.json' },
  'merchant-feed': { file: '/merchant-center-feed.xml', store: 'merchant-feed.json' },
};

/**
 * The storage key for the request, chosen by the pipe type, or `null` if nothing can be
 * stored under the request path.
 * @param {PipelineState} state
 * @returns {string|null}
 */
function storageKey(state) {
  const {
    info, org, site, type,
  } = state;
  const { path } = info;

  if (type === 'html' || type === 'json') {
    const productPath = type === 'json' ? path.replace(/\.json$/, '') : path;
    return isValidProductPath(productPath) ? `${org}/${site}/catalog${productPath}.json` : null;
  }

  const index = INDEX_FILES[type];
  if (!index || !path.endsWith(index.file)) {
    return null;
  }
  const rootPath = path.slice(0, -index.file.length) || '/';
  if (!isValidDirectoryPath(rootPath, { allowRoot: true })) {
    return null;
  }
  return `${org}/${site}/indices${indexPrefix(rootPath)}/${index.store}`;
}

/**
 * Loads the content from product-bus and stores it in `state.content.data`
 * @param {PipelineState} state
 * @param {PipelineRequest} req
 * @param {PipelineResponse} res
 * @returns {Promise<void>}
 */
export default async function fetchContent(state, req, res) {
  const bucketId = 'helix-product-bus';

  // nothing can be stored under an invalid path, so don't read storage
  const key = storageKey(state);
  if (!key) {
    res.status = 404;
    res.error = 'invalid path';
    return;
  }

  const ret = await state.s3Loader.getObject(bucketId, key);

  if (ret.status === 200) {
    try {
      res.status = 200;
      delete res.error;
      state.content.data = JSON.parse(ret.body);

      recordLastModified(state, res, 'content', extractLastModified(ret.headers));
    } catch (e) {
      res.status = 400;
      res.error = `failed to parse ${key} from product-bus: ${e.message}`;
    }
  } else {
    res.status = ret.status === 404 ? 404 : 502;
    res.error = `failed to load ${key} from product-bus: ${ret.status}`;
  }
}
