# frozen_string_literal: true

# Gives every page and post two dates, read from git history:
#
#   page.created  first commit that touched the file (following renames)
#   page.updated  last commit that touched the file
#
# A file with no history yet (e.g. not committed) gets the build time.
# Front matter wins over git:
#
#   created: 2019-05-04     # also: an explicit `date:` in a post's front matter
#   updated: 2026-12-01     # also: `last_modified_at:`
#
# `updated` is also copied to `last_modified_at`, which jekyll-seo-tag,
# jekyll-sitemap and jekyll-feed use for "modified" timestamps.

require "open3"
require "time"

module GitDates
  class Generator < Jekyll::Generator
    safe true
    priority :high

    def generate(site)
      @site = site
      warn_if_shallow
      site.pages.each { |page| stamp(page, page.relative_path) if page.html? }
      site.documents.each { |doc| stamp(doc, doc.relative_path) if doc.write? }
    end

    private

    def stamp(item, relative_path)
      return unless File.file?(File.join(@site.source, relative_path))

      data = item.data
      history = nil
      git = -> { history ||= git_history(relative_path) }

      created = parse(data["created"], relative_path, "created")
      created ||= parse(explicit_post_date(item), relative_path, "date") if item.respond_to?(:collection) && item.collection&.label == "posts"
      created ||= git.call.last || @site.time

      updated = parse(data["updated"], relative_path, "updated")
      updated ||= parse(data["last_modified_at"], relative_path, "last_modified_at")
      updated ||= git.call.first || @site.time

      data["created"] = created
      data["updated"] = updated
      data["last_modified_at"] ||= updated
    end

    # Newest first: one author date per commit that touched the file.
    def git_history(relative_path)
      out, status = Open3.capture2(
        "git", "-C", @site.source, "log", "--follow", "--format=%aI", "--", relative_path,
        err: File::NULL
      )
      return [] unless status.success?

      out.split("\n").map { |line| Time.iso8601(line.strip).localtime }
    rescue Errno::ENOENT, ArgumentError
      []
    end

    # A post always has `date` (from the filename if nothing else), so only a
    # `date:` written in the front matter itself counts as a creation date.
    def explicit_post_date(doc)
      content = File.read(doc.path, **Jekyll::Utils.merged_file_read_opts(@site, {}))
      match = content.match(Jekyll::Document::YAML_FRONT_MATTER_REGEXP)
      return unless match

      front = SafeYAML.load(match[1])
      front.is_a?(Hash) ? front["date"] : nil
    rescue StandardError
      nil
    end

    def parse(value, path, field)
      case value
      when nil, "" then nil
      when Time then value
      when Date then value.to_time
      else
        Jekyll::Utils.parse_date(value.to_s, "Invalid `#{field}` in #{path}.")
      end
    end

    def warn_if_shallow
      out, status = Open3.capture2("git", "-C", @site.source, "rev-parse", "--is-shallow-repository", err: File::NULL)
      return unless status.success? && out.strip == "true"

      Jekyll.logger.warn "Git dates:", "shallow clone, so created/updated dates may be wrong. Fetch full history (fetch-depth: 0)."
    rescue Errno::ENOENT
      nil
    end
  end
end
