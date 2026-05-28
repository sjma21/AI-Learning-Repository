import axios from "axios";
import * as cheerio from "cheerio";

// -----------------------------------
// Fetch webpage
// -----------------------------------
const url = "https://www.semrush.com/website/top/";

const response = await axios.get(url);

const html = response.data;

// -----------------------------------
// Parse HTML
// -----------------------------------
const $ = cheerio.load(html);

// -----------------------------------
// Remove noisy elements
// -----------------------------------
$("script").remove();
$("style").remove();
$("nav").remove();
$("footer").remove();
$("header").remove();
$("aside").remove();

// -----------------------------------
// Extract body text
// -----------------------------------
const text = $("body").text();

// -----------------------------------
// Clean text
// -----------------------------------
function cleanText(text) {
  return text
    .replace(/\s+/g, " ")
    .trim();
}

const cleanedText = cleanText(text);

console.log("\nCLEANED TEXT:\n");
console.log(cleanedText);