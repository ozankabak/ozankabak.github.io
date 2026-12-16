# frozen_string_literal: true

require "digest"
require "zlib"

# Figures: one SVG source, with PNG copies for places that can't show it.
#
# Every figure, banner and cover is an SVG in _includes/figures/, drawn with
# the site's CSS variables (var(--text), var(--accent), ...) so it follows
# light and dark mode. A page shows it inline. Next to each SVG,
# script/render-figures keeps two PNG copies, one per theme, at the same
# path under assets/figures/:
#
#   _includes/figures/hello-world.svg  ->  assets/figures/hello-world.png
#                                          assets/figures/hello-world.dark.png
#
# The PNGs serve the places that drop or break inline SVG: the feeds, where
# this plugin swaps each figure for its PNGs (the dark one for readers in
# dark mode), and og:image, which must be a raster image. Private figures
# follow the same rule under _private/ (see private.rb).
#
# Each PNG records a hash of its SVG and of the theme colors it was drawn
# with. If a PNG is missing, or its SVG or the colors changed since it was
# drawn, the build fails and names the figures to redraw.
#
# A figure may also have a layout for phones next to it, `<name>.narrow.svg`
# (`<name>.narrow.tr.svg` in Turkish), with the class `fig-narrow`; main.css
# shows it instead of the wide one on narrow screens. It needs no PNGs: the
# feeds and og:image use the wide figure, so the feeds drop the narrow one.
module Figures
  SOURCES = { "_includes/figures" => "assets/figures",
              "_private/_includes/figures" => "_private/assets/figures" }.freeze
  THEMES = { "light" => ".png", "dark" => ".dark.png" }.freeze
  KEY = "figure-source-sha256"
  CSS = "assets/css/main.css"

  module_function

  # The two blocks of color tokens at the top of main.css, which is all a
  # figure may depend on.
  def theme_css(root)
    css = File.read(File.join(root, CSS), encoding: "UTF-8")
    css[/^:root \{.*?^\}\n\[data-theme="dark"\] \{.*?^\}/m] or raise "Figures: no color tokens found in #{CSS}"
  end

  def digest(svg_path, theme_css)
    Digest::SHA256.hexdigest(File.binread(svg_path) + "\n" + theme_css)
  end

  # [svg, png_dir, relative name without .svg] for every figure source.
  def sources(root)
    SOURCES.flat_map do |src, dst|
      dir = File.join(root, src)
      Dir.glob("**/*.svg", base: dir).sort.map { |rel| [File.join(dir, rel), File.join(root, dst), rel.delete_suffix(".svg")] }
    end
  end

  # A phone layout of another figure (see above).
  def narrow?(name)
    File.basename(name).split(".").include?("narrow")
  end

  # The figure sources that need PNGs: all but the phone layouts.
  def png_sources(root)
    sources(root).reject { |_, _, name| narrow?(name) }
  end

  def png_path(png_dir, name, theme)
    File.join(png_dir, name + THEMES.fetch(theme))
  end

  # Figures whose PNGs are missing or out of date, as [svg, theme, png].
  def stale(root)
    css = theme_css(root)
    png_sources(root).flat_map do |svg, png_dir, name|
      want = digest(svg, css)
      THEMES.keys.filter_map do |theme|
        png = png_path(png_dir, name, theme)
        [svg, theme, png] unless File.file?(png) && png_text(png, KEY) == want
      end
    end
  end

  # PNG text chunks (tEXt).
  def png_text(path, key)
    data = File.binread(path)
    pos = 8
    while pos + 8 <= data.bytesize
      len = data.byteslice(pos, 4).unpack1("N")
      type = data.byteslice(pos + 4, 4)
      if type == "tEXt"
        k, v = data.byteslice(pos + 8, len).split("\0", 2)
        return v if k == key
      end
      break if type == "IEND"

      pos += 12 + len
    end
    nil
  end

  def write_png_text(path, key, value)
    data = File.binread(path)
    body = "#{key}\0#{value}".b
    chunk = [body.bytesize].pack("N") + "tEXt".b + body + [Zlib.crc32("tEXt" + body)].pack("N")
    ihdr_end = 8 + 12 + data.byteslice(8, 4).unpack1("N")
    File.binwrite(path, data.byteslice(0, ihdr_end) + chunk + data.byteslice(ihdr_end..))
  end

  # Width and height of an SVG in CSS pixels, from its viewBox.
  def size(svg)
    box = svg[/viewBox="([^"]+)"/, 1] or raise "Figures: no viewBox"
    box.split(/[\s,]+/).map(&:to_f).last(2).map(&:round)
  end

  def squeeze(svg)
    svg.gsub(/\s+/, "")
  end

  def title(svg)
    svg[%r{<title[^>]*>(.*?)</title>}m, 1].to_s.strip
  end
end

if defined?(Jekyll)
  Jekyll::Hooks.register :site, :post_read do |site|
    stale = Figures.stale(site.source)
    next if stale.empty?

    names = stale.map { |svg, theme, _| "#{svg.delete_prefix(site.source + "/")} (#{theme})" }.uniq
    raise "Figures: missing or out-of-date PNGs for #{names.join(", ")}. Run script/render-figures."
  end

  # In the feeds, swap each inline figure for its PNGs. Feed readers drop
  # <svg>, or the <style> inside it, so the figure would vanish or lose its
  # colors.
  Jekyll::Hooks.register :pages, :post_render do |page|
    next unless page.url.end_with?(".xml") && page.output.include?("<svg")

    site = page.site
    base = site.config["url"].to_s + site.baseurl.to_s
    # Markdown rewrites an inline SVG's whitespace, so match on the SVG
    # with all whitespace removed.
    known = Figures.sources(site.source).to_h do |svg_path, png_dir, name|
      svg = File.read(svg_path, encoding: "UTF-8")
      url = "#{base}/#{png_dir.delete_prefix("#{site.source}/").delete_prefix("_private/")}/#{name}"
      [Figures.squeeze(svg), [url, svg, Figures.narrow?(name)]]
    end
    page.output = page.output.gsub(%r{<svg\b.*?</svg>}m) do |found|
      url, svg, narrow = known[Figures.squeeze(found)]
      next "" if narrow

      raise "Figures: #{page.url} has an SVG that isn't a figure in _includes/figures/, so it has no PNG for the feed" unless url

      w, h = Figures.size(svg)
      alt = Figures.title(svg).gsub('"', "&quot;")
      %(<picture><source media="(prefers-color-scheme: dark)" srcset="#{url}.dark.png">) +
        %(<img src="#{url}.png" alt="#{alt}" width="#{w}" height="#{h}"></picture>)
    end
  end
end
