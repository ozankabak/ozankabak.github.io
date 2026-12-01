# frozen_string_literal: true

# Translations of posts, and hidden posts.
#
# Posts are written in English in _posts/. A translation is a file with the
# SAME filename in a language subfolder of _posts/, e.g.
#
#   _posts/2026-11-30-hello-world.md      ->  /blog/2026/hello-world/
#   _posts/tr/2026-11-30-hello-world.md   ->  /tr/blog/2026/hello-world/
#
# Languages are listed under `translations:` in _config.yml; a `defaults` entry
# there gives each subfolder its `lang` and URL. To pair files whose names
# differ, give both the same `translation_key:` in front matter.
#
# This plugin:
#
# - moves posts with `hidden: true` out of every list (see below);
# - moves translated posts out of site.posts into a "<lang>_posts" collection
#   (e.g. site.tr_posts), so the home page, blog list and main feed stay
#   English, and jekyll-feed can build /tr/feed.xml from it;
# - links Older/Newer on a translated post to other posts in its language;
# - gives every post that has a translation
#     page.versions      [{lang, url, title}, ...] for all languages, English first
#     page.translations  the same list without the page itself
#   which the post layout uses for the EN/TR switch and head.html for hreflang.
#
# Hidden posts (`hidden: true` in front matter) are still built at their URL,
# but they're left out of the home page, blog list, feeds, sitemap and
# Older/Newer links, and head.html marks them noindex. They're kept in a
# "hidden_posts" collection so they still get rendered.

module Translations
  class Generator < Jekyll::Generator
    safe true
    priority :highest # before jekyll-feed and jekyll-sitemap read the collections

    def generate(site)
      default_lang = site.config["lang"] || "en"
      langs = Array(site.config["translations"]).map(&:to_s)
      posts = site.posts.docs

      all_by_lang = { default_lang => [] }
      langs.each { |lang| all_by_lang[lang] = [] }
      posts.each do |doc|
        lang = langs.find { |l| doc.relative_path.start_with?("_posts/#{l}/") } || default_lang
        doc.data["lang"] = lang
        all_by_lang[lang] << doc
      end

      hidden, = posts.partition { |doc| hidden?(doc) }
      hidden.each { |doc| doc.data["sitemap"] = false }
      listed = all_by_lang.transform_values { |docs| docs - hidden }

      posts.replace(listed[default_lang])
      langs.each do |lang|
        collection = site.collections["#{lang}_posts"] ||= Jekyll::Collection.new(site, "#{lang}_posts")
        collection.docs.replace(listed[lang].sort)
        link_neighbours(collection.docs)
      end
      hidden_collection = site.collections["hidden_posts"] ||= Jekyll::Collection.new(site, "hidden_posts")
      hidden_collection.docs.replace(hidden)
      hidden.each { |doc| link_neighbours([doc]) } # no Older/Newer links

      pair(all_by_lang, [default_lang] + langs)
    end

    private

    def hidden?(doc)
      [true, "true", "yes"].include?(doc.data["hidden"])
    end

    # Document#previous_doc/next_doc look in site.posts, which no longer holds
    # translated posts; point them at their own language's list instead.
    def link_neighbours(docs)
      docs.each_with_index do |doc, i|
        prev_doc = i.positive? ? docs[i - 1] : nil
        next_doc = docs[i + 1]
        doc.define_singleton_method(:previous_doc) { prev_doc }
        doc.define_singleton_method(:next_doc) { next_doc }
      end
    end

    def pair(by_lang, order)
      groups = Hash.new { |h, k| h[k] = {} }
      by_lang.each do |lang, docs|
        docs.each do |doc|
          next unless doc.write?

          key = doc.data["translation_key"] || doc.basename_without_ext
          if groups[key].key?(lang)
            Jekyll.logger.warn "Translations:", "two #{lang} posts share the key #{key.inspect}; ignoring #{doc.relative_path}"
            next
          end
          groups[key][lang] = doc
        end
      end

      groups.each_value do |docs|
        next if docs.size < 2

        versions = docs.sort_by { |lang, _| order.index(lang) }.map do |lang, doc|
          { "lang" => lang, "url" => doc.url, "title" => doc.data["title"] }
        end
        docs.each do |lang, doc|
          doc.data["versions"] = versions
          doc.data["translations"] = versions.reject { |v| v["lang"] == lang }
        end
      end
    end
  end
end

# jekyll-feed titles a collection's feed "Site | Tr_posts" and marks it English.
# Use the language's name from _data/i18n.yml and its language code instead.
Jekyll::Hooks.register :pages, :post_render do |page|
  next unless page.url.end_with?(".xml")

  site = page.site
  Array(site.config["translations"]).map(&:to_s).each do |lang|
    label = "#{lang}_posts".capitalize
    next unless page.output&.include?(" | #{label}</title>")

    name = site.data.dig("i18n", lang, "name") || lang
    page.output = page.output
      .sub(" | #{label}</title>", " | #{name}</title>")
      .sub(/(<feed [^>]*xml:lang=")[^"]*"/, "\\1#{lang}\"")
  end
end
