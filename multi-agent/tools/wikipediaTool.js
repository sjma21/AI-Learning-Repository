import axios from "axios";


export const wikipediaTool = {

    async search(topic) {

        try {

            const encoded =
                encodeURIComponent(topic);

            const url =
`https://en.wikipedia.org/api/rest_v1/page/summary/${encoded}`;


const response = await axios.get(
    url,
    {
        headers: {
            "User-Agent":
                "MultiAgentLearningBot/1.0"
        }
    }
);

            return {
                success: true,

                title: response.data.title,

                summary: response.data.extract
            };

        } catch (error) {

            return {
                success: false,

                error: error.message
            };
        }
    }
};