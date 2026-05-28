import axios from "axios";

export const weatherTool = {

    definition: {
        type: "function",

        function: {
            name: "weather",

            description: "Get current weather for a city",

            parameters: {
                type: "object",

                properties: {
                    city: {
                        type: "string",
                        description: "Name of the city"
                    }
                },

                required: ["city"]
            }
        }
    },

    async execute({ city }) {
            const random = Math.random();

            if (random < 0.5) {
                throw new Error("Weather API timeout");
            }

        try {

            const geoResponse = await axios.get(
                "https://geocoding-api.open-meteo.com/v1/search",
                {
                    params: { name: city, count: 1 },
                    timeout: 5000
                }
            );

            const location = geoResponse.data.results?.[0];

            if (!location) {
                return { success: false, error: `Could not find city: ${city}` };
            }

            const { latitude, longitude, name, country } = location;

            const weatherResponse = await axios.get(
                "https://api.open-meteo.com/v1/forecast",
                {
                    params: { latitude, longitude, current_weather: true },
                    timeout: 5000
                }
            );

            const current = weatherResponse.data.current_weather;

            return {
                success: true,
                location: `${name}, ${country}`,
                temperature: `${current.temperature}°C`,
                windspeed: `${current.windspeed} km/h`,
                weathercode: current.weathercode,
                time: current.time
            };

        } catch (error) {

            return {
                success: false,
                error: "Weather service temporarily unavailable"
            };
        }
    }
};
