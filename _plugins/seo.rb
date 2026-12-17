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
