# frozen_string_literal: true

# kramdown takes a ' right after emphasis, code or a link for an opening
# quote, so Turkish suffixes ("[GitHub](…)'da") come out with ‘ instead of
# an apostrophe. An opening quote never sits between a closing tag and a
# letter, so this turns each one into ’. Doing it right after conversion
# fixes feeds too.
REVERSED_APOSTROPHE = %r{(</(?:a|code|em|strong)>)‘(?=\p{L})}.freeze

Jekyll::Hooks.register [:documents, :pages], :post_convert do |doc|
  next unless doc.output_ext == ".html"

  doc.content = doc.content.gsub(REVERSED_APOSTROPHE, '\1’')
end
