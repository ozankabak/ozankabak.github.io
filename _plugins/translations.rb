# frozen_string_literal: true

# Translations of posts, and hidden posts.
#
# English versions live in _posts/. A translation is a file with the SAME
# filename in the _posts/ folder of a language folder, e.g.
#
#   _posts/2026-11-30-hello-world.md      ->  /blog/2026/hello-world/
#   tr/_posts/2026-11-30-hello-world.md   ->  /tr/blog/2026/hello-world/
#
# _config.yml lists the languages under `translations:`, and a `defaults`
# entry there gives each language folder its `lang` and URL. To pair files whose names
# differ, give both the same `translation_key:` in front matter.
#
# This plugin:
#
# - moves posts with `hidden: true` out of every list (see below);
# - moves translated posts out of site.posts into a "<lang>_posts" collection
#   (e.g. site.tr_posts), so the main feed stays English and jekyll-feed
#   can build /tr/feed.xml from it;
# - links Older/Newer on a translated post to other posts in its language;
# - marks which version of each post is the original, the one I wrote:
#   English unless another version has `original: true` in front matter (a
#   post that exists only in one language is its own original). Each post
#   gets page.original (true/false) and page.original_lang, and
#   site.listed_posts holds the originals, newest first, so the home page and
#   blog list show each post in the language it was written in, with pills
#   linking to its translations;
# - gives every post that has a translation
#     page.versions      [{lang, url, title}, ...] for all languages, English first
#     page.translations  the same list without the page itself
#   which the post layout uses for the EN/TR switch and head.html for hreflang.
#
# The build still renders hidden posts (`hidden: true` in front matter) at
# their URL, but this plugin leaves them out of the home page, blog list,
# feeds, sitemap and Older/Newer links, and head.html marks them noindex.
# The plugin keeps them in a "hidden_posts" collection, which Jekyll renders.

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
        lang = langs.find { |l| doc.relative_path.start_with?("#{l}/_posts/") } || default_lang
        doc.data["lang"] = lang
        # Jekyll turns the folders above _posts/ into categories; a language
        # folder isn't one.
        doc.data["categories"] = Array(doc.data["categories"]) - [lang] unless lang == default_lang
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

      originals = pair(all_by_lang, [default_lang] + langs, default_lang)
      site.config["listed_posts"] = (originals - hidden).sort.reverse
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

    # Returns the original of every post (one document per post).
    def pair(by_lang, order, default_lang)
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

      originals = groups.each_value.map do |docs|
        original_lang = docs.find { |_, doc| [true, "true", "yes"].include?(doc.data["original"]) }&.first
        original_lang ||= docs.key?(default_lang) ? default_lang : docs.keys.first
        docs.each do |lang, doc|
          doc.data["original"] = lang == original_lang
          doc.data["original_lang"] = original_lang
        end
        docs[original_lang]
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

      originals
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
