const fs = require('fs')
const { render } = require('eleventy-sizlate')
const { post } = require('./mappers/blog')

const moreOn = fs.readFileSync('./_includes/parts/more-on.html', 'utf8')
const template = fs.readFileSync('./_includes/layouts/post.html', 'utf8').replace('{% include parts/more-on.html %}', moreOn)

class PostLayout {
    data() {
        return { layout: 'layouts/layout.sizlate.11ty.js' }
    }

    render(data) {
        return render({ template }, post(data))
    }
}

module.exports = PostLayout
