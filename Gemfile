source "https://rubygems.org"

# Used both locally and by the GitHub Actions build (.github/workflows/pages.yml),
# so the preview matches the live site. Don't add the `github-pages` gem: it pins
# Jekyll 3 and doesn't install on Ruby 4.
gem "jekyll", "~> 4.4"

group :jekyll_plugins do
  gem "jekyll-feed"
  gem "jekyll-seo-tag"
  gem "jekyll-sitemap"
  gem "jekyll-redirect-from"
end

# Bundled gems that newer Rubies no longer load by default.
gem "logger"
gem "bigdecimal"
