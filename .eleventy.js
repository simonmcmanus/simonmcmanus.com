const pluginRss = require('@11ty/eleventy-plugin-rss')
const htmlmin = require('html-minifier')
const { drawCards } = require('./lib/cards')
const { allLinks, allNotes, byYear, describePost, subjectPages } = require('./lib/catalogue')

const posts = (collection) => collection.getFilteredByGlob('posts/*.md').sort((a, b) => b.date - a.date)

module.exports = function (eleventyConfig) {
    eleventyConfig.setLiquidOptions({
        dynamicPartials: false,
        strictFilters: false, // renamed from `strict_filters` in Eleventy 1.0
    })
    eleventyConfig.addPlugin(pluginRss)
    eleventyConfig.addPassthroughCopy({ static: '/' })

    // The posting page is the Chrome extension's form, with its own browser.js
    const shared = ['api.js', 'options.js', 'page.js', 'popup.js', 'scene.js', 'style.css', 'art']
    shared.forEach((file) => eleventyConfig.addPassthroughCopy({ [`chrome-extension/${file}`]: `post-link/${file}` }))
    const own = ['bookmark.js', 'browser.js', 'web.css']
    own.forEach((file) => eleventyConfig.addPassthroughCopy({ [`post-link/${file}`]: `post-link/${file}` }))

    // The page for choosing notes borrows the posting page's look and its key
    const picker = ['pick.js', 'draw.js', 'pick.css']
    picker.forEach((file) => eleventyConfig.addPassthroughCopy({ [`pick-notes/${file}`]: `pick-notes/${file}` }))

    eleventyConfig.addCollection('blog', posts)
    eleventyConfig.addCollection('notes', () => allNotes)
    eleventyConfig.addCollection('linkYears', () => byYear(allLinks))
    eleventyConfig.addCollection('subjects', (collection) => subjectPages(posts(collection).map(describePost)))

    eleventyConfig.on('eleventy.after', () => drawCards('_site'))

    eleventyConfig.addTransform('htmlmin', function (content, outputPath) {
        if (!outputPath || !outputPath.endsWith('.html')) return content
        return htmlmin.minify(content, { useShortDoctype: true, removeComments: true, collapseWhitespace: true })
    })
}
