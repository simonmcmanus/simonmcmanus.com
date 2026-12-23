const pluginRss = require('@11ty/eleventy-plugin-rss')
const htmlmin = require('html-minifier')
const { allLinks, allNotes, byYear, describePost, subjectPages } = require('./lib/catalogue')

const posts = (collection) => collection.getFilteredByGlob('posts/*.md').sort((a, b) => b.date - a.date)

module.exports = function (eleventyConfig) {
    eleventyConfig.setLiquidOptions({
        dynamicPartials: false,
        strictFilters: false, // renamed from `strict_filters` in Eleventy 1.0
    })
    eleventyConfig.addPlugin(pluginRss)
    eleventyConfig.addPassthroughCopy({ static: '/' })

    eleventyConfig.addCollection('blog', posts)
    eleventyConfig.addCollection('notes', () => allNotes)
    eleventyConfig.addCollection('linkYears', () => byYear(allLinks))
    eleventyConfig.addCollection('subjects', (collection) => subjectPages(posts(collection).map(describePost)))

    eleventyConfig.addTransform('htmlmin', function (content, outputPath) {
        if (!outputPath || !outputPath.endsWith('.html')) return content
        return htmlmin.minify(content, { useShortDoctype: true, removeComments: true, collapseWhitespace: true })
    })
}
