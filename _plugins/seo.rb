# frozen_string_literal: true

# Search engine details that follow from other settings.
#
# site.author.url is the home page, so that jekyll-seo-tag names the same
# Person as every post's author that _includes/person.html describes on the
# home and About pages. It follows `url` and `baseurl`, which change when the
# site moves to its own domain.
Jekyll::Hooks.register :site, :post_read do |site|
  author = site.config["author"] ||= {}
  author["url"] ||= "#{site.config['url']}#{site.config['baseurl']}/"
end

# jekyll-seo-tag gives the author (of every post, and of the site on the home
# and About pages) a name and URL but no "@id". Adding the "@id" of the Person
# in _includes/person.html makes search engines read them as one entity rather
# than match them by name.
require "jekyll-seo-tag"

module AuthorPersonId
  def author
    hash = super
    url = hash && hash["url"]
    if url && url == page_drop.send(:site)["author"]&.fetch("url", nil)
      hash = { "@id" => "#{url}#person" }.merge(hash)
    end
    hash
  end
end
Jekyll::SeoTag::JSONLDDrop.prepend(AuthorPersonId)
