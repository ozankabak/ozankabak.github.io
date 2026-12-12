# frozen_string_literal: true

# A footnote cited from several places holds an intro paragraph and one
# bullet per citing place, in text order. kramdown renders all of its
# backlinks together after the list; this hook moves the n-th backlink
# into the n-th bullet, without its number, so each bullet links back to
# the place it serves.
# It leaves a footnote alone when its bullet and backlink counts differ.
module FootnoteBacklinks
  FOOTNOTE = %r{(<li id="fn:[^"]+">\s*<p>.*?</p>\s*<ul>)(.*?)(</ul>\s*)<p>((?:<a href="#fnref:[^"]+" class="reversefootnote"[^>]*>.*?</a>\s*)+)</p>}m.freeze
  BACKLINK = %r{<a href="#fnref:[^"]+" class="reversefootnote"[^>]*>.*?</a>}m.freeze

  # Yields the footnote's name, bullet count and backlink count for each
  # footnote it leaves alone because the counts differ.
  def self.process(html)
    html.gsub(FOOTNOTE) do
      whole = Regexp.last_match(0)
      head, items, tail, links = Regexp.last_match.captures
      backlinks = links.scan(BACKLINK)
      parts = items.split("</li>", -1)
      unless parts.length - 1 == backlinks.length
        yield head[/id="fn:([^"]+)"/, 1], parts.length - 1, backlinks.length if block_given?
        next whole
      end

      merged = parts[0...-1].each_with_index.map { |item, i| "#{item} #{backlinks[i].sub(%r{<sup>\d+</sup>}, '')}</li>" }.join
      "#{head}#{merged}#{parts.last}#{tail}"
    end
  end
end

# Two footnote markers in a row (for example 1 and 2) read as one number
# (12), so a comma goes between them. It has to be markup: a CSS sibling
# selector also matches markers with plain text between them. Adding it
# right after conversion puts it in feeds too.
ADJACENT_MARKER = %r{</sup>(?=<sup id="fnref:)}.freeze

Jekyll::Hooks.register [:documents, :pages], :post_convert do |doc|
  next unless doc.content.include?('<sup id="fnref:')

  doc.content = doc.content.gsub(ADJACENT_MARKER, '</sup><sup class="fn-sep">,</sup>')
end

Jekyll::Hooks.register [:documents, :pages], :post_render do |doc|
  next unless doc.output_ext == ".html"

  # A footnote definition that kramdown failed to parse (for example, one
  # that follows a bulleted footnote without a blank line) leaves its
  # references as literal "[^name]" text. Warn so the build log shows it.
  stray = doc.output.scan(/\[\^[\w-]+\]/).uniq
  Jekyll.logger.warn "Footnotes:", "#{doc.relative_path} has unresolved #{stray.join(', ')}" unless stray.empty?

  next unless doc.output.include?('class="reversefootnote"')

  doc.output = FootnoteBacklinks.process(doc.output) do |name, bullets, backlinks|
    Jekyll.logger.warn "Footnotes:", "#{doc.relative_path}: footnote [^#{name}] has #{bullets} bullets " \
                                     "but is cited from #{backlinks} places; give it one bullet per citing place"
  end
end
