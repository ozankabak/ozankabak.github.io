# frozen_string_literal: true

# Translations of posts and pages, and hidden posts.
#
# English is the default language. Each other language has a folder that
# holds its pages and, in its _posts/ folder, its posts. A translation has
# the same path as the English file inside that folder, e.g.
#
#   _posts/2026-11-30-hello-world.md      ->  /blog/2026/hello-world/
#   tr/_posts/2026-11-30-hello-world.md   ->  /tr/blog/2026/hello-world/
#   about.md                              ->  /about/
#   tr/about.md                           ->  /tr/about/
#
# _config.yml lists the languages under `translations:`, and a `defaults`
# entry there gives each language folder its `lang` and post URLs. Posts
# pair by filename (or a shared `translation_key:` in front matter), pages
# by URL without the language prefix.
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
#   gets page.original (true/false) and page.original_lang;
# - fills site.lists, one list per language, newest first, for the home page
#   and the blog list. A language's list shows every post that has a version
#   in that language, in that language, and every post written in English
#   that has none, in English;
# - gives every post and page that has a translation
#     page.versions      [{lang, url, title}, ...] for all languages, English first
#     page.translations  the same list without the page itself
#   which the layouts use for the language switch and head.html for hreflang.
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
        lang = langs.find { |l| doc.relative_path.match?(%r{\A#{l}/_(posts|drafts)/}) } || default_lang
        doc.data["lang"] = lang
        # Jekyll turns the folders above _posts/ into categories; a language
        # folder isn't one.
        doc.data["categories"] = Array(doc.data["categories"]) - [lang] unless lang == default_lang
        all_by_lang[lang] << doc
      end

      hidden = posts.select { |doc| hidden?(doc) }
      hidden.each { |doc| doc.data["sitemap"] = false }
      listed = all_by_lang.transform_values { |docs| docs - hidden }

      posts.replace(listed[default_lang])
      langs.each do |lang|
        collection = site.collections["#{lang}_posts"] ||= Jekyll::Collection.new(site, "#{lang}_posts")
        # jekyll-sitemap lists only collections that output; the posts in it
        # are written as posts either way.
        collection.metadata["output"] = true
        collection.docs.replace(listed[lang].sort)
        link_neighbours(collection.docs)
      end
      hidden_collection = site.collections["hidden_posts"] ||= Jekyll::Collection.new(site, "hidden_posts")
      hidden_collection.docs.replace(hidden)
      hidden.each { |doc| link_neighbours([doc]) } # no Older/Newer links

      order = [default_lang] + langs
      groups = pair(all_by_lang, order, default_lang)
      site.config["lists"] = order.to_h { |lang| [lang, list(groups, lang, default_lang, hidden)] }
      pair_pages(site, langs, order)
      describe_pages(site, langs)
    end

    private

    def truthy?(value)
      [true, "true", "yes"].include?(value)
    end

    def hidden?(doc)
      truthy?(doc.data["hidden"])
    end

    # Gives each item of every group { lang => post or page } with more than one version
    # page.versions and page.translations; the block gives an item's title.
    def link_versions(groups, order)
      groups.each_value do |items|
        next if items.size < 2

        versions = items.sort_by { |lang, _| order.index(lang) }.map do |lang, item|
          { "lang" => lang, "url" => item.url, "title" => yield(item) }
        end
        items.each do |lang, item|
          item.data["versions"] = versions
          item.data["translations"] = versions.reject { |v| v["lang"] == lang }
        end
      end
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

    # The posts that lists in `lang` show, newest first: each post's version
    # in `lang`, or else its original when that is in the default language.
    def list(groups, lang, default_lang, hidden)
      groups.each_value.filter_map do |docs|
        doc = docs[lang]
        doc ||= docs[default_lang] if docs[default_lang]&.data&.dig("original")
        doc unless doc.nil? || hidden.include?(doc)
      end.sort.reverse
    end

    # jekyll-seo-tag falls back to site.description, which is English, so a
    # page in another language with no description gets that language's.
    def describe_pages(site, langs)
      site.pages.each do |page|
        lang = langs.find { |l| page.url.start_with?("/#{l}/") }
        page.data["description"] ||= site.data.dig("i18n", lang, "description") if lang
      end
    end

    # Pages pair by URL: /tr/about/ is the Turkish version of /about/.
    def pair_pages(site, langs, order)
      groups = Hash.new { |h, k| h[k] = {} }
      site.pages.each do |page|
        next unless page.html?

        lang = langs.find { |l| page.url.start_with?("/#{l}/") }
        key = lang ? page.url.delete_prefix("/#{lang}") : page.url
        groups[key][lang || order.first] = page
      end
      link_versions(groups, order) { |page| page.data["title"] || site.config["title"] }
    end

    # Pairs the versions of each post, and returns them as
    # { key => { lang => document } }.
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

      groups.each_value do |docs|
        original_lang = docs.find { |_, doc| truthy?(doc.data["original"]) }&.first
        original_lang ||= docs.key?(default_lang) ? default_lang : docs.keys.first
        docs.each do |lang, doc|
          doc.data["original"] = lang == original_lang
          doc.data["original_lang"] = original_lang
        end
      end

      link_versions(groups, order) { |doc| doc.data["title"] }
      groups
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
