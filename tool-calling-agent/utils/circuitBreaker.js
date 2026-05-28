export class CircuitBreaker {

    constructor(options = {}) {
  
      this.failureThreshold =
        options.failureThreshold || 3;
  
      this.cooldownPeriod =
        options.cooldownPeriod || 10000;
  
      this.state = "CLOSED";
  
      this.failureCount = 0;
  
      this.lastFailureTime = null;
    }
  
    async execute(fn) {
  
      // OPEN STATE
      if (this.state === "OPEN") {
  
        const now = Date.now();
  
        const timeSinceFailure =
          now - this.lastFailureTime;
  
        // MOVE TO HALF-OPEN
        if (
          timeSinceFailure >
          this.cooldownPeriod
        ) {
  
          console.log(
            "Circuit entering HALF-OPEN state"
          );
  
          this.state = "HALF_OPEN";
  
        } else {
  
          throw new Error(
            "Circuit breaker is OPEN"
          );
        }
      }
  
      try {
  
        const result = await fn();
  
        // SUCCESS IN HALF-OPEN
        if (this.state === "HALF_OPEN") {
  
          console.log(
            "Circuit CLOSED again"
          );
  
          this.state = "CLOSED";
  
          this.failureCount = 0;
        }
  
        return result;
  
      } catch (error) {
  
        this.failureCount++;
  
        this.lastFailureTime =
          Date.now();
  
        console.log(
          `Circuit failure count: ${this.failureCount}`
        );
  
        // OPEN CIRCUIT
        if (
          this.failureCount >=
          this.failureThreshold
        ) {
  
          console.log(
            "Circuit OPENED"
          );
  
          this.state = "OPEN";
        }
  
        throw error;
      }
    }
  }