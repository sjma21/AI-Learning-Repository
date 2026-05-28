const sendBtn =
  document.getElementById("sendBtn");

sendBtn.addEventListener(
  "click",
  async () => {

    const prompt =
      document.getElementById(
        "prompt"
      ).value;

    const response =
      await fetch("/api/chat", {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",
        },

        body: JSON.stringify({
          prompt,
        }),
      });

    const data =
      await response.json();

    document.getElementById(
      "cache"
    ).textContent =
      data.cache;

    const similarityEl =
      document.getElementById(
        "similarity"
      );

    similarityEl.textContent =
      typeof data.similarity ===
      "number"
        ? data.similarity.toFixed(4)
        : "-";

    document.getElementById(
      "latency"
    ).textContent =
      `${data.latency} ms`;

    document.getElementById(
      "response"
    ).textContent =
      data.response;

    document.getElementById(
      "promptMetrics"
    ).innerHTML = `
  <p>
    System Tokens:
    ${data.promptMetrics.systemTokens}
  </p>

  <p>
    User Tokens:
    ${data.promptMetrics.userTokens}
  </p>

  <p>
    Total Tokens:
    ${data.promptMetrics.totalTokens}
  </p>
`;
  }
);