import type {
  PipelineRequest as ImportedPipelineRequest,
  PipelineResponse as ImportedPipelineResponse,
  PipelineState as ImportedPipelineState,
  PipelineStep as ImportedPipelineStep,
  PipelineSiteConfig as ImportedPipelineSiteConfig,
  PipelineContent as ImportedPipelineContent,
  PathInfo as ImportedPathInfo,
} from '@adobe/helix-html-pipeline';
import type { Root } from 'hast';

declare global {
  export * as SharedTypes from '@dylandepass/helix-product-shared/types';

  export interface PipelineRequest extends ImportedPipelineRequest {
    params: Record<string, string>;
  }

  export type PipelineStep = ImportedPipelineStep;

  export interface PipelineResponse extends ImportedPipelineResponse {
    document: Root;
  }

  export interface PipelineSiteConfig extends ImportedPipelineSiteConfig {
    public: PublicConfig;
    cdn?: {
      preview?: {
        host?: string;
      };
      live?: {
        host?: string;
      };
      prod?: {
        host?: string;
      };
    };
    lastModified?: string;
  }

  export interface PathInfo extends ImportedPathInfo {
    pathPrefix: string;
  }

  export interface PipelineState extends ImportedPipelineState {
    type: 'json' | 'html' | 'media' | 'index' | 'merchant-feed' | 'sitemap';
    redirect?: {
      status: number;
      location: string;
    };
    config: PipelineSiteConfig;
    info: PathInfo;
    content: PipelineContent;
    catalogPriceRules?: SharedTypes.CatalogPriceRules;
    stagePricing?: boolean;
  }

  export interface PipelineContent extends ImportedPipelineContent {
    edge?: string;
    edgeResponse?: Response;
    edgeHast?: Root;
    /** Description the HTML pipeline generated from the authored page body (lowest precedence) */
    implicitDescription?: string;
    data: ProductBusEntry;
  }

  export interface PublicConfig {
    merchantFeedConfig?: {
      title?: string;
      description?: string;
      link?: string;
    };

    productIndexerConfig?: {
      properties: Record<string, string | Record<string, string>>;
    }

    productSitemapConfig?: {
      lastmod?: string;
      extension?: string;
    };

    mixerConfig: {
      patterns: Record<string, string>
      backends: Record<
        string,
        {
          origin: string
          pathPrefix?: string
          path?: string
        }
      >
    }
  }
}

export { };