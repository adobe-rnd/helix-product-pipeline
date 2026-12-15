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

import assert from 'assert';
import { HtmlDiffer } from '@markedjs/html-differ';
import { PipelineRequest } from '@adobe/helix-html-pipeline';

export function getDiffVersions(diff) {
  const charsAroundDiff = 40;
  const expected = [];
  const actual = [];
  diff.forEach((part, index) => {
    const partValue = part.value;
    if (part.added) {
      actual.push(partValue);
    } else if (part.removed) {
      expected.push(partValue);
    } else if (partValue.length < charsAroundDiff * 2) {
      expected.push(partValue);
      actual.push(partValue);
    } else {
      if (index > 0) {
        expected.push(partValue.substr(0, charsAroundDiff));
        actual.push(partValue.substr(0, charsAroundDiff));
      }
      if (index < diff.length - 1) {
        expected.push(`...\n${partValue.substr(partValue.length - charsAroundDiff)}`);
        actual.push(`...\n${partValue.substr(partValue.length - charsAroundDiff)}`);
      }
    }
  });
  return {
    expected: expected.join('\n'),
    actual: actual.join('\n'),
  };
}

class DiffAssertionError extends assert.AssertionError {
  constructor(opts) {
    super(opts);
    this.diff = opts.diff;
  }
}

export async function assertHTMLEquals(actualHtml, expectedHtml) {
  const htmlDiffer = new HtmlDiffer({
    ignoreAttributes: [],
    compareAttributesAsJSON: [],
    ignoreWhitespaces: true,
    ignoreComments: true,
    ignoreEndTags: false,
  });
  const diff = await htmlDiffer.diffHtml(expectedHtml, actualHtml);
  if (diff.length === 1 && !diff[0].added && !diff[0].removed) {
    return;
  }
  const { expected, actual } = getDiffVersions(diff);
  throw new DiffAssertionError({
    message: 'HTML differs.',
    actual,
    expected,
    diff,
  });
}

/**
 * Text of a pipeline response body (a string, or a stream for index / feed outputs).
 * @param {{ body: any }} resp
 * @returns {Promise<string>}
 */
export async function bodyText(resp) {
  return typeof resp.body === 'string' ? resp.body : new Response(resp.body).text();
}

/** A 951-character product path, one over the Edge Delivery limit. */
export const TOO_LONG_PATH = `/products/${'a'.repeat(941)}`;

/**
 * A request path of exactly `length` characters (default 951, one over the Edge Delivery
 * limit) under `/products/`, ending with `suffix`.
 * @param {string} suffix e.g. `/index.json`
 * @param {number} [length=951]
 * @returns {string}
 */
export function pathOfLength(suffix, length = 951) {
  return `/products/${'a'.repeat(length - '/products/'.length - suffix.length)}${suffix}`;
}

/**
 * Runs `pipe` for a request to `path`, with the path info the worker creates.
 * @param {Function} pipe
 * @param {(opts: object) => import('@adobe/helix-html-pipeline').PipelineState} makeState
 * @param {string} path
 * @param {import('./FileS3Loader.js').FileS3Loader} s3Loader
 * @returns {Promise<{ resp: any, reads: string[] }>} the response and the catalog or
 *   indices keys read from storage
 */
export async function requestPath(pipe, makeState, path, s3Loader) {
  const state = makeState({
    log: console,
    s3Loader,
    ref: 'main',
    path,
    partition: 'live',
    timer: { update: () => {} },
  });
  const resp = await pipe(state, new PipelineRequest(new URL(`https://acme.com${path}`)));
  const reads = s3Loader.keys.filter((key) => /^org\/site\/(catalog|indices)\//.test(key));
  return { resp, reads };
}
