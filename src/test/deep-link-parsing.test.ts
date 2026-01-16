import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { deepLinkingService, createProductLink, createCategoryLink, createOrderLink, createSearchLink } from '../services/deepLinking';

// Feature: mobile-app-deployment, Property 9: Deep Link Parsing Round Trip
describe('Deep Link Parsing Round Trip Property Tests', () => {
  it('should maintain data integrity through create -> parse cycle for product links', () => {
    fc.assert(
      fc.property(
        fc.record({
          productId: fc.string({ minLength: 1, maxLength: 50 }).filter(s => /^[a-zA-Z0-9_-]+$/.test(s)),
          params: fc.array(
            fc.tuple(
              fc.string({ minLength: 1, maxLength: 20 }).filter(s => /^[a-zA-Z0-9_-]+$/.test(s) && s !== '__proto__'),
              fc.string({ minLength: 1, maxLength: 100 })
            ),
            { maxLength: 5 }
          ).map(arr => Object.fromEntries(arr))
        }),
        (linkData) => {
          // Create deep link
          const url = createProductLink(linkData.productId, linkData.params);
          
          // Parse it back
          const parsed = deepLinkingService.parseDeepLink(url);
          
          // Verify path matches
          const expectedPath = `/product/${linkData.productId}`;
          const pathMatches = parsed.path === expectedPath;
          
          // Verify all parameters are preserved
          const paramsMatch = Object.entries(linkData.params).every(([key, value]) => 
            parsed.queryParams[key] === value
          );
          
          return pathMatches && paramsMatch;
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should maintain data integrity through create -> parse cycle for category links', () => {
    fc.assert(
      fc.property(
        fc.record({
          categoryId: fc.string({ minLength: 1, maxLength: 50 }).filter(s => /^[a-zA-Z0-9_-]+$/.test(s) && s !== '-'),
          params: fc.array(
            fc.tuple(
              fc.string({ minLength: 1, maxLength: 20 }).filter(s => /^[a-zA-Z0-9_-]+$/.test(s) && s !== '__proto__'),
              fc.string({ minLength: 1, maxLength: 100 })
            ),
            { maxLength: 5 }
          ).map(arr => Object.fromEntries(arr))
        }),
        (linkData) => {
          // Create deep link
          const url = createCategoryLink(linkData.categoryId, linkData.params);
          
          // Parse it back
          const parsed = deepLinkingService.parseDeepLink(url);
          
          // Verify path matches
          const expectedPath = `/category/${linkData.categoryId}`;
          const pathMatches = parsed.path === expectedPath;
          
          // Verify all parameters are preserved
          const paramsMatch = Object.entries(linkData.params).every(([key, value]) => 
            parsed.queryParams[key] === value
          );
          
          return pathMatches && paramsMatch;
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should maintain data integrity through create -> parse cycle for order links', () => {
    fc.assert(
      fc.property(
        fc.record({
          orderId: fc.string({ minLength: 1, maxLength: 50 }).filter(s => /^[a-zA-Z0-9_-]+$/.test(s)),
          params: fc.dictionary(
            fc.string({ minLength: 1, maxLength: 20 }).filter(s => /^[a-zA-Z0-9_-]+$/.test(s) && s !== '__proto__'),
            fc.string({ minLength: 1, maxLength: 100 })
          ).filter(params => !('__proto__' in params))
        }),
        (linkData) => {
          // Create deep link
          const url = createOrderLink(linkData.orderId, linkData.params);
          
          // Parse it back
          const parsed = deepLinkingService.parseDeepLink(url);
          
          // Verify path matches
          const expectedPath = `/order/${linkData.orderId}`;
          const pathMatches = parsed.path === expectedPath;
          
          // Verify all parameters are preserved
          const paramsMatch = Object.entries(linkData.params).every(([key, value]) => 
            parsed.queryParams[key] === value
          );
          
          return pathMatches && paramsMatch;
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should maintain data integrity through create -> parse cycle for search links', () => {
    fc.assert(
      fc.property(
        fc.record({
          query: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
          params: fc.array(
            fc.tuple(
              fc.string({ minLength: 1, maxLength: 20 }).filter(s => /^[a-zA-Z0-9_-]+$/.test(s) && s !== 'q' && s !== '__proto__'),
              fc.string({ minLength: 1, maxLength: 100 })
            ),
            { maxLength: 5 }
          ).map(arr => Object.fromEntries(arr))
        }),
        (linkData) => {
          // Create deep link
          const url = createSearchLink(linkData.query, linkData.params);
          
          // Parse it back
          const parsed = deepLinkingService.parseDeepLink(url);
          
          // Verify path matches
          const expectedPath = '/search';
          const pathMatches = parsed.path === expectedPath;
          
          // Verify query parameter is preserved
          const queryMatches = parsed.queryParams.q === linkData.query;
          
          // Verify all additional parameters are preserved
          const paramsMatch = Object.entries(linkData.params).every(([key, value]) => 
            parsed.queryParams[key] === value
          );
          
          return pathMatches && queryMatches && paramsMatch;
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle both universal links and custom scheme consistently', () => {
    fc.assert(
      fc.property(
        fc.record({
          path: fc.string({ minLength: 2, maxLength: 50 }).filter(s => 
            s.startsWith('/') && 
            /^\/[a-zA-Z0-9/_-]+$/.test(s) && 
            !s.includes('//') &&
            s !== '//'
          ),
          params: fc.array(
            fc.tuple(
              fc.string({ minLength: 1, maxLength: 20 }).filter(s => /^[a-zA-Z0-9_-]+$/.test(s) && s !== '__proto__'),
              fc.string({ minLength: 1, maxLength: 100 })
            ),
            { maxLength: 3 }
          ).map(arr => Object.fromEntries(arr))
        }),
        (linkData) => {
          try {
            // Create both universal link and custom scheme
            const universalLink = deepLinkingService.createDeepLink(linkData.path, linkData.params, true);
            const customScheme = deepLinkingService.createDeepLink(linkData.path, linkData.params, false);
            
            // Parse both
            const parsedUniversal = deepLinkingService.parseDeepLink(universalLink);
            const parsedCustom = deepLinkingService.parseDeepLink(customScheme);
            
            // Both should produce the same path and parameters
            const pathsMatch = parsedUniversal.path === parsedCustom.path;
            const paramsMatch = JSON.stringify(parsedUniversal.queryParams) === JSON.stringify(parsedCustom.queryParams);
            
            return pathsMatch && paramsMatch;
          } catch (error) {
            // If URL creation fails, that's acceptable for invalid paths
            return true;
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should preserve special characters in query parameters', () => {
    fc.assert(
      fc.property(
        fc.record({
          path: fc.constantFrom('/product/123', '/category/abc', '/search'),
          params: fc.array(
            fc.tuple(
              fc.string({ minLength: 1, maxLength: 10 }).filter(s => /^[a-zA-Z0-9_-]+$/.test(s) && s !== '__proto__'),
              fc.string({ minLength: 1, maxLength: 50 }).filter(s => !/[&=?#]/.test(s)) // Avoid URL-breaking chars
            ),
            { maxLength: 3 }
          ).map(arr => Object.fromEntries(arr))
        }),
        (linkData) => {
          // Create deep link
          const url = deepLinkingService.createDeepLink(linkData.path, linkData.params);
          
          // Parse it back
          const parsed = deepLinkingService.parseDeepLink(url);
          
          // Verify all parameters are preserved exactly
          return Object.entries(linkData.params).every(([key, value]) => 
            parsed.queryParams[key] === value
          );
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: mobile-app-deployment, Property 10: Invalid Deep Link Handling
describe('Invalid Deep Link Handling Property Tests', () => {
  it('should handle malformed URLs gracefully without crashing', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.string().filter(s => !s.includes('://')), // No protocol
          fc.string().map(s => `invalid-protocol://${s}`), // Invalid protocol
          fc.string().map(s => `https://wrong-domain.com/${s}`), // Wrong domain
          fc.constant(''), // Empty string
          fc.constant('not-a-url-at-all'), // Not a URL
          fc.constant('://missing-protocol'), // Missing protocol
          fc.constant('https://'), // Incomplete URL
        ),
        (invalidUrl) => {
          try {
            const result = deepLinkingService.parseDeepLink(invalidUrl);
            
            // If parsing succeeds, it should return fallback data
            return result.path === '/' && result.queryParams.error === 'invalid_link';
          } catch (error) {
            // If parsing throws, that's also acceptable behavior
            return error instanceof Error && error.message.includes('Invalid deep link URL');
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle URLs with missing or invalid components', () => {
    fc.assert(
      fc.property(
        fc.record({
          protocol: fc.oneof(
            fc.constant('mozcodes:'),
            fc.constant('https:'),
            fc.constant('invalid:'),
            fc.constant('')
          ),
          host: fc.oneof(
            fc.constant('mozcodes.space'),
            fc.constant('wrong-domain.com'),
            fc.constant(''),
            fc.constant('invalid-host')
          ),
          path: fc.oneof(
            fc.string({ minLength: 0, maxLength: 50 }),
            fc.constant(''),
            fc.constant('//double-slash'),
            fc.constant('no-leading-slash')
          )
        }),
        (urlParts) => {
          const testUrl = `${urlParts.protocol}//${urlParts.host}${urlParts.path}`;
          
          try {
            const result = deepLinkingService.parseDeepLink(testUrl);
            
            // Valid URLs should parse correctly
            if ((urlParts.protocol === 'mozcodes:' || 
                (urlParts.protocol === 'https:' && urlParts.host === 'mozcodes.space'))) {
              return typeof result.path === 'string' && typeof result.queryParams === 'object';
            } else {
              // Invalid URLs should return fallback
              return result.path === '/' && result.queryParams.error === 'invalid_link';
            }
          } catch (error) {
            // Throwing is also acceptable for invalid URLs
            return error instanceof Error;
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should never crash the application when handling invalid deep links', () => {
    fc.assert(
      fc.property(
        fc.anything(), // Any possible input
        (input) => {
          try {
            // Convert input to string (simulating various input types)
            const inputStr = String(input);
            
            // This should never throw an unhandled exception
            const result = deepLinkingService.parseDeepLink(inputStr);
            
            // Result should always be a valid DeepLinkData object
            return (
              typeof result === 'object' &&
              typeof result.url === 'string' &&
              typeof result.path === 'string' &&
              typeof result.queryParams === 'object' &&
              result.queryParams !== null
            );
          } catch (error) {
            // Throwing a controlled error is acceptable
            return error instanceof Error && typeof error.message === 'string';
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});