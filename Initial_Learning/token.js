import { encoding_for_model } from "tiktoken";

const enc = encoding_for_model("gpt-4");

const tokens = enc.encode("Explain Reactjs in 5 bulletPoints.");
console.log(tokens.length);