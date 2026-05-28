import axios from "axios";

import { retryWithBackoff }
from "../../utils/retry.js";

import { CircuitBreaker } from "../../utils/circuitBreaker.js";

const weatherCircuitBreaker =
  new CircuitBreaker({
    failureThreshold: 3,
    cooldownPeriod: 10000,
  });

export async function getWeather(city) {

  try {

    // RETRYABLE REQUEST
    const geoResponse =
      await weatherCircuitBreaker.execute(
        async () =>
          await retryWithBackoff(async () => {

            return await axios.get(
              "https://geocoding-api.open-meteo.com/v1/search",
              {
                params: {
                  name: city,
                  count: 1,
                },

                timeout: 5000,
              }
            );
          })
      );

    const location =
      geoResponse.data.results?.[0];

    // CITY NOT FOUND
    if (!location) {

      return {
        success: false,

        retryable: false,

        error:
          `Could not find city: ${city}`,
      };
    }

    const {
      latitude,
      longitude,
      name,
      country,
    } = location;

    // WEATHER REQUEST WITH RETRIES
    const weatherResponse =
      await weatherCircuitBreaker.execute(
        async () =>
          await retryWithBackoff(async () => {

            return await axios.get(
              "https://wrong-api.com/v1/forecast",
              {
                params: {
                  latitude,
                  longitude,
                  current_weather: true,
                },

                timeout: 5000,
              }
            );
          })
      );

    const current =
      weatherResponse.data.current_weather;

    return {
      success: true,

      location:
        `${name}, ${country}`,

      temperature:
        `${current.temperature}°C`,

      windspeed:
        `${current.windspeed} km/h`,

      weathercode:
        current.weathercode,

      time:
        current.time,
    };

  } catch (error) {

    return {
      success: false,

      retryable: true,

      provider: "open-meteo",

      error:
        "Weather service temporarily unavailable",
    };
  }
}