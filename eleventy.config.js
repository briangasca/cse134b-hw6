export default function (eleventyConfig) {
    eleventyConfig.addPassthroughCopy("src/styles");
    eleventyConfig.addPassthroughCopy("src/icons");
    eleventyConfig.addPassthroughCopy("src/theme.js");
    eleventyConfig.addPassthroughCopy("src/fact-box.js");
    eleventyConfig.addPassthroughCopy("src/form.js");
    eleventyConfig.addPassthroughCopy("src/repo-activity.js");
    eleventyConfig.addPassthroughCopy("src/experiments_audio.mp3");
    eleventyConfig.addPassthroughCopy("src/experiments_video.mp4");

    // every markdown file in src/projects/ is one project, sorted by its "order" field
    eleventyConfig.addCollection("projects", function (collectionApi) {
        return collectionApi.getFilteredByGlob("src/projects/*.md").sort(function (a, b) {
            return a.data.order - b.data.order;
        });
    });
    eleventyConfig.addPassthroughCopy("src/portrait.jpg");
    eleventyConfig.addPassthroughCopy("src/resume.pdf");

    return {
        dir: {
            input: "src",
            output: "_site"
        }
    };
}
