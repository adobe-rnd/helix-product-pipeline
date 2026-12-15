/*
 * Copyright 2025 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

import { PipelineResponse, PipelineStatusError } from '@adobe/helix-html-pipeline';
import { cleanupHeaderValue } from '@adobe/helix-shared-utils';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc.js';
import { checkRequestPath, validatePathInfo } from './utils/path.js';
import { joinParts, renderOnce, toStreamBody } from './utils/body.js';
import initConfig from './steps/init-config.js';
import fetchProductBusContent from './steps/fetch-productbus.js';
import { setLastModified } from './utils/last-modified.js';
import { set404CacheHeaders, setSitemapCacheHeaders } from './steps/set-cache-headers.js';

dayjs.extend(utc);

/**
 * @param {string} key
 * @param {string} [value]
 * @returns {string}
 */
const optionalEntry = (key, value) => {
  if (value) {
    return `
    <${key}>${value}</${key}>`;
  }
  return '';
};

/**
 * @param {PipelineState} state
 * @param {SharedTypes.StoredMerchantFeed[string]['data']} data
 * @param {string} extension applied only if no url is defined
 * @returns {string}
 */
const resolveLocation = (state, data, extension) => {
  // If product has explicit canonical URL, use it
  if (data.url && typeof data.url === 'string') {
    return data.url;
  }

  // Otherwise construct URL from product's path
  if (data.path) {
    const { prodHost } = state;
    const host = /^https?:\/\//.test(prodHost) ? prodHost : `https://${prodHost}`;
    return `${host}${data.path}${extension}`;
  }

  // Products without url or path cannot be included in sitemap
  return null;
};

/**
 * @param {PipelineState} state
 * @param {SharedTypes.StoredMerchantFeed[string]['data']} data
 * @returns {string}
 */
const sitemapEntry = (state, data) => {
  const {
    lastmod: lastmodConfig,
    extension = '',
  } = state.config?.public?.productSitemapConfig ?? {};

  const location = resolveLocation(state, data, extension);
  if (!location) {
    return '';
  }

  let lastmod;
  if (lastmodConfig && data.lastModified !== undefined) {
    const date = dayjs.utc(new Date(data.lastModified));
    if (date.isValid()) {
      lastmod = date.format(lastmodConfig);
    }
  }

  return `
  <url>
    <loc>${location}</loc>\
${optionalEntry('lastmod', lastmod)}
  </url>`;
};

/**
 * @param {PipelineState} state
 * @param {SharedTypes.StoredIndex} index
 * @returns {Generator<string>}
 */
export function* sitemapXMLParts(state, index) {
  yield `\
<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">`;
  for (const key of Object.keys(index)) {
    const entry = index[key];
    if (!entry.filters?.noindex) {
      yield sitemapEntry(state, entry.data);
    }
  }
  yield `
</urlset>`;
}

/**
 * @param {PipelineState} state
 * @param {SharedTypes.StoredIndex} index
 * @returns {string}
 */
export function toSitemapXML(state, index) {
  return joinParts(sitemapXMLParts(state, index));
}

/**
 * @param {PipelineState} state
 * @param {PipelineRequest} req
 * @returns {Promise<PipelineResponse>}
 */
export async function productSitemapPipe(state, req) {
  const { log, info } = state;
  const { extension } = info;
  state.type = 'sitemap';

  const pathError = checkRequestPath(state.info);
  if (pathError) {
    return pathError;
  }

  if (!validatePathInfo(state.info)) {
    return new PipelineResponse('', {
      status: 404,
      headers: {
        'x-error': 'invalid path',
      },
    });
  }

  if (extension !== '.xml') {
    log.error('only xml resources supported.');
    return new PipelineResponse('', {
      status: 400,
      headers: {
        'x-error': 'only xml resources supported.',
      },
    });
  }

  const res = new PipelineResponse('', {
    headers: {
      'content-type': 'application/xml',
    },
  });

  try {
    await initConfig(state, req, res);

    state.timer?.update('content-fetch');
    await fetchProductBusContent(state, req, res);
    if (res.error) {
      if (res.status < 400) {
        return res;
      }
      throw new PipelineStatusError(res.status, res.error);
    }

    await setSitemapCacheHeaders(state, req, res);

    setLastModified(state, res);

    // fail here (500), not mid-stream
    renderOnce(sitemapXMLParts(state, state.content.data));
    res.body = toStreamBody(sitemapXMLParts(state, state.content.data), { log, name: 'sitemap' });
  } catch (e) {
    const errorRes = new PipelineResponse('', {
      /* c8 ignore next 6 */
      status: e instanceof PipelineStatusError ? e.code : 500,
      headers: {
        'x-error': cleanupHeaderValue(e.message),
      },
    });
    const level = errorRes.status >= 500 ? 'error' : 'info';
    log[level](`pipeline status: ${errorRes.status} ${e.message}`, e);
    errorRes.body = '';
    if (errorRes.status === 404) {
      await set404CacheHeaders(state, req, errorRes);
    }
    return errorRes;
  }

  return res;
}
