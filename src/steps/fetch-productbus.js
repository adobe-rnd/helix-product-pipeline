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
 * Loads the content from product-bus and stores it in `state.content.data`
 * @param {PipelineState} state
 * @param {PipelineRequest} req
 * @param {PipelineResponse} res
 * @returns {Promise<void>}
 */
export default async function fetchContent(state, req, res) {
  const { info, org, site } = state;
  const bucketId = 'helix-product-bus';

  // Remove extension from path (.json or .xml)
  const path = info.path.replace(/\.json$/, '').replace(/\.xml$/, '');

  let key;
  let valid;

  // Check if this is an index, sitemap
  if (path.endsWith('/index') || path.endsWith('/sitemap')) {
    // Extract rootPath (directory containing the index)
    // e.g., /products/index -> rootPath = /products
    const rootPath = path.replace(/\/(index|sitemap)$/, '') || '/';
    valid = isValidDirectoryPath(rootPath, { allowRoot: true });
    key = `${org}/${site}/indices${indexPrefix(rootPath)}/index.json`;
  } else if (path.endsWith('/merchant-center-feed')) {
    // Extract rootPath for merchant feed
    const rootPath = path.replace(/\/merchant-center-feed$/, '') || '/';
    valid = isValidDirectoryPath(rootPath, { allowRoot: true });
    key = `${org}/${site}/indices${indexPrefix(rootPath)}/merchant-feed.json`;
  } else {
    // Regular product path
    valid = isValidProductPath(path);
    key = `${org}/${site}/catalog${path}.json`;
  }

  // nothing can be stored under an invalid path, so don't read storage
  if (!valid) {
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
