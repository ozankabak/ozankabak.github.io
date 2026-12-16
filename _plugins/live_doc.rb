# Live documents: a post whose front matter says `live: <name>` takes its numbers, tables and
# figures from the model in code/<name>/page.js. The build fills them with the defaults (Node,
# _plugins/live_doc.mjs); in the browser assets/js/live-doc.js recomputes them when the reader
# changes an input in the control panel. assets/js/live-core.js describes the module.
#
#   {% live aselsan.n %} or {% live aselsan.grid.perEngMonth usd 2 %}  a value, with a format
#   {% liveblock costs %}                                                a table, figure or the panel
#   {% liveif group_plant_cheaper %}…{% endliveif %}                     inline text under a condition
#   {% liveifblock !shift_full %}…{% endliveifblock %}                   paragraphs under a condition
require "open3"

module LiveDoc
  NAME = /\A!?[A-Za-z0-9_.]+\z/

  def self.check!(arg, tag)
    raise Liquid::SyntaxError, "#{tag}: bad argument #{arg.inspect}" unless arg =~ NAME
    arg
  end

  class Value < Liquid::Tag
    def initialize(tag, markup, tokens)
      super
      # A format is a kind and an optional argument, such as `pct 1`; live-core.js checks it.
      @path, *fmt = markup.split
      raise Liquid::SyntaxError, "#{tag}: too many arguments in #{markup.strip.inspect}" if fmt.size > 2
      LiveDoc.check!(@path, tag)
      fmt.each { |f| LiveDoc.check!(f, tag) }
      @fmt = fmt.empty? ? "num" : fmt.join(" ")
    end

    def render(_context) = %(<span data-live="#{@path}" data-fmt="#{@fmt}"></span>)
  end

  class Block < Liquid::Tag
    def initialize(tag, markup, tokens)
      super
      @name = LiveDoc.check!(markup.strip, tag)
    end

    # On its own lines, so kramdown keeps it as a block of HTML.
    def render(_context) = %(\n<div data-liveblock="#{@name}"></div>\n)
  end

  class If < Liquid::Block
    def initialize(tag, markup, tokens)
      super
      @cond = LiveDoc.check!(markup.strip, tag)
    end

    def render(context) = %(<span data-liveif="#{@cond}">#{super}</span>)
  end

  class IfBlock < If
    def render(context)
      %(\n<div data-liveif="#{@cond}" markdown="1">\n\n#{super_render(context)}\n\n</div>\n)
    end

    def super_render(context) = Liquid::Block.instance_method(:render).bind(self).call(context)
  end
end

Liquid::Template.register_tag("live", LiveDoc::Value)
Liquid::Template.register_tag("liveblock", LiveDoc::Block)
Liquid::Template.register_tag("liveif", LiveDoc::If)
Liquid::Template.register_tag("liveifblock", LiveDoc::IfBlock)

Jekyll::Hooks.register :documents, :post_convert do |doc|
  name = doc.data["live"]
  next unless name

  site = doc.site
  mod = File.join(site.source, "code", name, "page.js")
  script = File.join(__dir__, "live_doc.mjs")
  out, err, status = Open3.capture3("node", script, mod, doc.data["lang"] || "en", stdin_data: doc.content, binmode: true)
  unless status.success?
    raise Jekyll::Errors::FatalException, "live_doc: #{doc.relative_path}: #{err.lines.grep(/Error/).first || err}"
  end
  doc.content = out.force_encoding(Encoding::UTF_8)
end

# Browsers cache scripts, and a module's own imports carry no version, so after an update a
# reader could run new code against old modules. In the written site, each relative import in the
# live documents' scripts gets the build's version, as the layout's script tags do.
Jekyll::Hooks.register :site, :post_write do |site|
  v = site.time.to_i
  files = Dir.glob(File.join(site.dest, "assets/js/live-*.js")) + Dir.glob(File.join(site.dest, "code/**/*.js"))
  files.each do |f|
    js = File.read(f)
    out = js.gsub(%r{((?:from|import)\s*\(?\s*)(["'])(\.{1,2}/[^"'?]+\.js)(?:\?v=\d+)?\2}) { "#{$1}#{$2}#{$3}?v=#{v}#{$2}" }
    File.write(f, out) unless out == js
  end
end

# Feeds keep only what reads without the page's scripts. Feed readers drop inline SVG, and a live
# figure has no fixed image to stand in for it, so each live figure becomes a line that points to
# the post (i18n `live_figure`), and so does the control panel (`live_panel`); the switch between
# sets of defaults goes. Readers also drop the `hidden` attribute, which would show every
# alternative of a condition at once, so the text the build hid goes too. This runs before
# figures.rb, which then sees only the site's static figures.
Jekyll::Hooks.register :pages, :post_render, priority: :high do |page|
  next unless page.url.end_with?(".xml") && page.output.include?("data-live")

  lang = page.url.start_with?("/tr/") ? "tr" : "en"
  words = page.site.data.dig("i18n", lang)
  out = page.output
    .gsub(%r{<div data-liveblock="[^"]*"><svg\b.*?</svg></div>}m) { "<p><em>#{words["live_figure"]}</em></p>" }
    .gsub(%r{<div data-liveblock="panel"><form\b.*?</form></div>}m) { "<p><em>#{words["live_panel"]}</em></p>" }
    .gsub(%r{<div data-liveblock="sets">.*?</button></div></div>}m, "")
  page.output = LiveDoc.drop_hidden(out)
end

module LiveDoc
  # Removes every element the build hid under a condition, with what it holds (conditions nest).
  def self.drop_hidden(html)
    out = +""
    pos = 0
    while (m = /<(span|div) data-liveif="[^"]*" hidden[ >]/.match(html, pos))
      out << html[pos...m.begin(0)]
      tag = /<(\/?)#{m[1]}\b[^>]*>/
      depth = 0
      i = m.begin(0)
      loop do
        t = tag.match(html, i) or raise Jekyll::Errors::FatalException, "live_doc: unclosed #{m[1]} in a feed"
        depth += t[1].empty? ? 1 : -1
        i = t.end(0)
        break if depth.zero?
      end
      pos = i
    end
    out << html[pos..]
  end
end
