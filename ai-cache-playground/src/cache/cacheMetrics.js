export const cacheMetrics = {

    exactHits: 0,
  
    semanticHits: 0,
  
    misses: 0,
  };
  
  export function recordExactHit() {
    cacheMetrics.exactHits += 1;
  }
  
  export function recordSemanticHit() {
    cacheMetrics.semanticHits += 1;
  }
  
  export function recordMiss() {
    cacheMetrics.misses += 1;
  }