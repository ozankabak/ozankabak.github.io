# frozen_string_literal: true

# The list of updates of a post or page: the changes a reader should know
# about.
#
# The author writes the notes in the front matter, oldest first:
#
#   updates:
#     - Corrected the write-after-write example
#     - Added a section on retries
#
# Git supplies the rest. Walking the file's history (following renames), the
# plugin finds the commit adding each note and replaces the list with
# entries that have `date` (the commit's author date), `note`, `sha` and
# `url` (the commit on GitHub, scrolled to this file's diff; needs
# `repository` in _config.yml), newest first. A note that is not committed
# yet gets the build time and no link.
#
# Three rules tie every entry to the right commit:
#
#   1. New notes go at the end.
#   2. No commit changes or removes a note that an earlier commit adds.
#   3. A commit that adds a note also changes something else in the file,
#      unless the note corrects an earlier note and says so: It starts with
#      `note_correction` from _data/i18n.yml ("Correction to an earlier
#      note:" in English).
#
# A Markdown file also gets a default entry ("Minor edits", `note_default`
# in _data/i18n.yml) for each commit after the first that changes what
# readers see (title, description, text, included figures) without adding a
# note. Its link shows that commit's diff.
#
# A broken rule stops the build with an error that names the commit. The
# same check runs before every push (.githooks/pre-push calls
# script/check-updates, which uses PostUpdates::History below). The README's
# "Updates" section explains how to use it.

require "digest"
require "open3"
require "time"

module PostUpdates
  class Error < StandardError; end

  # The history of the posts and pages at one revision. Plain Ruby apart
  # from Jekyll's YAML helpers, so script/check-updates can use it outside a
  # build.
  class History
    # `corrections` maps a language to its note_correction prefix and
    # `default_notes` to its default_note (see `entries`); a file's
    # language is its top folder when that is a language (tr/about.md,
    # tr/_posts/...), else `default_lang`.
    def initialize(dir, rev: "HEAD", repository: nil, corrections: {}, default_notes: {}, default_lang: "en")
      @dir = dir
      @rev = rev
      @repository = repository
      @corrections = corrections
      @default_notes = default_notes
      @default_lang = default_lang
    end

    # Posts and pages at this revision: posts in _posts/ and <lang>/_posts/,
    # and Markdown or HTML files outside folders that start with "_" or ".".
    # `skip` lists paths Jekyll leaves out (`exclude` in _config.yml).
    def files(skip: [])
      git("ls-tree", "-r", "--name-only", @rev).lines.map(&:strip).select do |p|
        next false unless p.end_with?(".md", ".markdown", ".html")
        next true if p.match?(%r{\A(?:[^/]+/)?_posts/})

        p.split("/").none? { |part| part.start_with?("_", ".") } &&
          skip.none? { |s| p == s || p.start_with?("#{s.chomp("/")}/") }
      end
    end

    # The entries for one post or page, newest first. `working` is the list
    # in the working copy, if there is one to check beyond the last commit.
    # Raises PostUpdates::Error when a rule is broken.
    def entries(path, working: nil, now: Time.now)
      defaults = markdown?(path)
      return [] if !defaults && Array(working).empty? && !ever_had_updates?(path)

      working &&= plain(working, path, "The uncommitted version")

      seen = [] # the committed notes so far, oldest first
      rest = nil # everything else in the file at the previous commit
      text = nil # what readers see, at the previous commit (see `reader_text`)
      out = []

      commits(path).each do |c|
        who = "Commit #{c[:sha][0, 7]}"
        content = git("show", "#{c[:sha]}:#{c[:path]}")
        notes, now_rest = split(content, path, who)
        figures = figures_at(c[:sha], content)
        now_rest = [now_rest, figures]
        check(notes, seen, path, who)
        added = notes.drop(seen.size)
        if added.any? && now_rest == rest && !added.all? { |note| correction?(note, path) }
          raise Error, "#{path}: #{who} adds a note to `updates` but changes nothing else in the file (rule 3). " \
                       "Only a note that starts with \"#{correction_prefix(path)}\" may come in a commit that changes nothing else in the file."
        end

        url = "https://github.com/#{@repository}/commit/#{c[:sha]}#diff-#{Digest::SHA256.hexdigest(c[:changed])}" if @repository
        added.each { |note| out << { "date" => c[:date], "note" => note, "sha" => c[:sha], "url" => url } }
        now_text = reader_text(content, figures)
        if defaults && added.empty? && text && now_text != text
          out << { "date" => c[:date], "note" => default_note(path), "sha" => c[:sha], "url" => url, "default" => true }
        end
        seen = notes
        rest = now_rest
        text = now_text
      end

      if working
        check(working, seen, path, "The uncommitted version")
        working.drop(seen.size).each { |note| out << { "date" => now, "note" => note, "sha" => nil, "url" => nil } }
      end
      out.reverse
    end

    private

    def markdown?(path)
      path.end_with?(".md", ".markdown")
    end

    def default_note(path)
      @default_notes[language(path)]
    end

    # What a reader sees change: the title, the description and the text,
    # with whitespace collapsed so rewrapping a line doesn't count, plus the
    # figures the text includes from _includes/figures/.
    def reader_text(content, figures)
      match = content.match(Jekyll::Document::YAML_FRONT_MATTER_REGEXP)
      front = match ? SafeYAML.load(match[1]) : {}
      front = {} unless front.is_a?(Hash)
      body = match ? match.post_match : content
      [front["title"], front["description"], body, figures].map { |part| part.to_s.gsub(/\s+/, " ").strip }
    end

    FIGURE = /\{%-?\s*include\s+(figures\/[^\s%]+)/.freeze

    def figure_paths(content)
      content.scan(FIGURE).flatten.map { |f| "_includes/#{f}" }.uniq
    end

    # The figures a version of the file includes, as they are at commit `sha`.
    def figures_at(sha, content)
      figure_paths(content).map { |f| [f, git("show", "#{sha}:#{f}")] }
    end

    def correction?(note, path)
      prefix = correction_prefix(path)
      !prefix.to_s.empty? && note.start_with?(prefix)
    end

    def correction_prefix(path)
      @corrections[language(path)]
    end

    def language(path)
      lang = path[%r{\A([^/]+)/}, 1]
      @corrections.key?(lang) ? lang : @default_lang
    end

    # Rules 1 and 2: The earlier notes come first, unchanged.
    def check(notes, seen, path, who)
      return if notes.first(seen.size) == seen

      raise Error, "#{path}: #{who} changes, removes or reorders an earlier note in `updates` (rules 1 and 2). " \
                   "The committed notes are: #{seen.inspect}."
    end

    # Oldest first: sha, author date, the file's path in each commit, and
    # the path whose diff the commit's link opens. Besides the commits that
    # change the file, this includes the later ones that change only a
    # figure it includes.
    def commits(path)
      own = log(path, follow: true)
      return own if own.empty?

      figures = own.flat_map { |c| figure_paths(git("show", "#{c[:sha]}:#{c[:path]}")) }.uniq
      return own if figures.empty?

      order = git("rev-list", "--reverse", @rev).lines.map(&:strip).each_with_index.to_h
      first = order.fetch(own.first[:sha], 0)
      known = own.to_h { |c| [c[:sha], c] }
      extra = log(*figures).reject { |c| known.key?(c[:sha]) || order.fetch(c[:sha], -1) < first }
      file = nil
      (own + extra).sort_by { |c| order.fetch(c[:sha], 0) }.map do |c|
        file = c[:path] if known.key?(c[:sha])
        c.merge(path: file)
      end
    end

    # Oldest first: the commits that change `paths` (one file when
    # following renames), each with the first of those paths it changes.
    def log(*paths, follow: false)
      out = git("log", *("--follow" if follow), "--name-only", "--format=%x1e%H %aI", @rev, "--", *paths)
      # git can't combine --follow with --reverse, so reverse here.
      out.split("\x1e").reverse.filter_map do |record|
        head, *files = record.lines.map(&:strip).reject(&:empty?)
        next unless head && files.first

        sha, date = head.split(" ", 2)
        { sha: sha, date: Time.iso8601(date).localtime, path: files.first, changed: files.first }
      end
    end

    # Removing the whole list breaks rule 2 too, so a file that ever had a
    # list gets checked even when it has none now.
    def ever_had_updates?(path)
      !git("log", "--follow", "-G", "^updates:", "--format=%H", @rev, "--", path).strip.empty?
    end

    # The file's notes, and everything else in it (front matter and text).
    def split(content, path, who)
      match = content.match(Jekyll::Document::YAML_FRONT_MATTER_REGEXP)
      return [[], content] unless match

      front = SafeYAML.load(match[1])
      front = {} unless front.is_a?(Hash)
      notes = plain(front.delete("updates"), path, who)
      [notes, [front, match.post_match]]
    end

    # Every note must be plain text. YAML reads an unquoted note that
    # contains ": ", such as a correction note, as a key and a value.
    def plain(list, path, who)
      Array(list).each do |note|
        next if note.is_a?(String)

        raise Error, "#{path}: #{who} has a note in `updates` that YAML doesn't read as text: #{note.inspect}. " \
                     "Put the note in quotes."
      end
    end

    # git's output, or "" if git fails (no repository, no history yet).
    def git(*args)
      out, status = Open3.capture2("git", "-C", @dir, *args, err: File::NULL)
      status.success? ? out.force_encoding(Encoding::UTF_8) : ""
    rescue Errno::ENOENT
      ""
    end
  end

  class Generator < Jekyll::Generator
    safe true
    priority :high # before git_dates.rb, which dates each post and page by its latest update

    def generate(site)
      i18n = site.data["i18n"] || {}
      options = { corrections: i18n.transform_values { |t| t["note_correction"] },
                  default_notes: i18n.transform_values { |t| t["note_default"] },
                  default_lang: site.config["lang"] || "en" }
      history = History.new(site.source, repository: site.config["repository"], **options)
      # A private post (see private.rb) takes its list from the private
      # repository's history, the same way.
      private_history = History.new(File.join(site.source, PrivateFiles::DIR),
                                    repository: site.config["private_repository"], **options)
      site.documents.each do |doc|
        next unless doc.write? && doc.collection.label.end_with?("posts")

        working = Array(doc.data["updates"])
        own = doc.data["private"] ? private_history : history
        doc.data["updates"] = own.entries(doc.relative_path, working: working, now: site.time)
      end
      site.pages.each do |page|
        next unless page.html? && File.file?(File.join(site.source, page.relative_path))

        working = Array(page.data["updates"])
        page.data["updates"] = history.entries(page.relative_path, working: working, now: site.time)
      end
    rescue Error => e
      raise Jekyll::Errors::FatalException, "Post updates: #{e.message} See \"Updates\" in the README."
    end
  end
end
