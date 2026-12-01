import { HtmlBasePlugin } from "@11ty/eleventy";

export default function (eleventyConfig) {
  // Rewrites root-relative links (href="/posts/...") to include pathPrefix,
  // so the site works under https://<user>.github.io/SSDLC-Project/.
  eleventyConfig.addPlugin(HtmlBasePlugin);

  eleventyConfig.addPassthroughCopy("src/css");

  eleventyConfig.addFilter("isoDate", (date) => date.toISOString().slice(0, 10));
}

export const config = {
  dir: {
    input: "src",
    includes: "_includes",
    output: "_site",
  },
  pathPrefix: "/SSDLC-Project/",
  markdownTemplateEngine: "njk",
  htmlTemplateEngine: "njk",
};
