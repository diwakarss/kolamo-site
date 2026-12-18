// Builds the minified landing-page tools: node site-src/build.cjs
// (kolam has no source here: site/tools/kolam.js is written by hand and readable.)
const fs = require('fs')
const path = require('path')
const esbuild = require('esbuild')

for (const id of ['guitar', 'sourdough', 'sql']) {
  const read = (ext) => fs.readFileSync(path.join(__dirname, id, `${id}.${ext}`), 'utf8')
  const write = (ext, code) => fs.writeFileSync(path.join(__dirname, '..', 'site', 'tools', `${id}.${ext}`), code)
  let js = read('js')
  let css = read('css')
  if (id === 'sourdough') {
    // Shorten its class names, the same way in both files.
    const names = new Map()
    const short = (text) =>
      text.replace(/t-(bake|dough)-([a-z0-9]+)/g, (name, tool) => {
        if (!names.has(name)) names.set(name, `t-${tool}-${names.size.toString(36)}`)
        return names.get(name)
      })
    js = short(js)
    css = short(css)
  }
  write('js', esbuild.transformSync(js, { minify: true, target: 'es2018' }).code)
  write('css', esbuild.transformSync(css, { loader: 'css', minify: true }).code)
}
