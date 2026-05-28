function sleep(ms) {
    return new Promise((resolve) =>
      setTimeout(resolve, ms)
    );
  }
  
  export async function retryWithBackoff(
    fn,
    options = {}
  ) {
  
    const {
      retries = 3,
      baseDelay = 1000,
      maxDelay = 10000,
    } = options;
  
    let lastError;
  
    for (let attempt = 0; attempt <= retries; attempt++) {
  
      try {
  
        return await fn();
  
      } catch (error) {
  
        lastError = error;
  
        // LAST ATTEMPT FAILED
        if (attempt === retries) {
          break;
        }
  
        // EXPONENTIAL BACKOFF
        const exponentialDelay =
          baseDelay * Math.pow(2, attempt);
  
        // JITTER
        const jitter =
          Math.random() * 500;
  
        // FINAL DELAY
        const delay =
          Math.min(
            exponentialDelay + jitter,
            maxDelay
          );
  
        console.log(
          `Retry attempt ${
            attempt + 1
          } after ${Math.round(delay)}ms`
        );
  
        await sleep(delay);
      }
    }
  
    throw lastError;
  }