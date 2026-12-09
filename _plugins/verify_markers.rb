# frozen_string_literal: true

# Agents mark claims they could not confirm with an inline TODO(verify)
# marker while drafting (see "Working with agents" in my writing guide).
# This hook catches any marker left in rendered prose. It ignores mentions
# in code spans and code blocks, so a post can talk about the marker
# itself. Local builds warn; production builds fail, so a marker
# can never be deployed.
module VerifyMarkers
  CODE = %r{<pre\b.*?</pre>|<code\b.*?</code>}m.freeze
  MARKER = /TODO\(verify\)/.freeze

  def self.count(html)
    html.gsub(CODE, "").scan(MARKER).length
  end
end

Jekyll::Hooks.register [:documents, :pages], :post_render do |doc|
  next unless doc.output_ext == ".html"

  n = VerifyMarkers.count(doc.content.to_s)
  next if n.zero?

  message = "#{doc.relative_path} has #{n} unresolved TODO(verify) marker(s)"
  raise "Verify markers: #{message}" if Jekyll.env == "production"

  Jekyll.logger.warn "Verify markers:", message
end
