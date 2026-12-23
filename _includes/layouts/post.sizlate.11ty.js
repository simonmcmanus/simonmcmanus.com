const fs = require('fs')
const { render } = require('eleventy-sizlate')
const { post } = require('./mappers/blog')

const template = fs.readFileSync('./_includes/layouts/post.html', 'utf8')

class PostLayout {
    data() {
        return { layout: 'layouts/layout.sizlate.11ty.js' }
    }

    render(data) {
        return render({ template }, post(data))
    }
}

module.exports = PostLayout
