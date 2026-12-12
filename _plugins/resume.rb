# frozen_string_literal: true

# Builds the public resume PDF from LaTeX on every site build and publishes it
# at `resume.url` (see _config.yml). Also sets `site.resume.updated` to the
# last commit to touch the resume folder (or the build time if none), so
# pages can show when the resume last changed. `resume.updated` in
# _config.yml overrides it.
#
# The build defines \PublicResume, which the .tex uses to leave out the
# private contact lines (_private/resume/contact.tex). Needs `pdflatex` on the PATH:
# The deploy workflow installs it; locally, MacTeX or BasicTeX provides it.
# Without it, a local build falls back to any PDF already at `resume.url`,
# and a CI build fails rather than publish a stale resume.

require "digest"
require "fileutils"
require "open3"
require "time"

module Resume
  # A static file whose content lives in the build cache, not in the source.
  class BuiltFile < Jekyll::StaticFile
    def initialize(site, built_path, url)
      @built_path = built_path
      super(site, site.source, File.dirname(url), File.basename(url))
    end

    def path
      @built_path
    end
  end

  class Generator < Jekyll::Generator
    safe true
    priority :high

    def generate(site)
      cfg = site.config["resume"]
      return unless cfg.is_a?(Hash) && cfg["source"]

      source = site.in_source_dir(cfg["source"])
      url = cfg["url"] || "/assets/files/resume.pdf"
      # The line after overwrites `updated`, so keep the value from _config.yml for the next
      # build of the same site (jekyll serve).
      @given = cfg["updated"] unless defined?(@given)
      cfg["updated"] = updated(site, cfg["source"], @given)

      unless File.file?(source)
        Jekyll.logger.warn "Resume:", "#{cfg["source"]} not found; skipping."
        return
      end

      pdf = build(site, source)
      if pdf
        site.static_files.reject! { |f| f.url == url }
        site.static_files << BuiltFile.new(site, pdf, url)
      elsif ENV["CI"]
        raise Jekyll::Errors::FatalException, "Resume: could not build #{cfg["source"]} (see the log above)."
      elsif site.static_files.any? { |f| f.url == url }
        Jekyll.logger.warn "Resume:", "using the existing #{url}, which may be out of date."
      else
        Jekyll.logger.warn "Resume:", "no PDF at #{url}; the resume link will be broken in this preview."
      end
    end

    private

    # Compiles the resume into .jekyll-cache/resume/, reusing the last PDF
    # when nothing in the resume folder changed. Returns the PDF path or nil.
    def build(site, source)
      dir = File.dirname(source)
      inputs = Dir[File.join(dir, "*.{tex,cls,sty}")].sort
      key = Digest::SHA256.hexdigest(inputs.map { |f| f + File.binread(f) }.join)[0, 16]
      cache = site.in_source_dir(".jekyll-cache", "resume")
      pdf = File.join(cache, "#{key}.pdf")
      return pdf if File.file?(pdf)

      FileUtils.mkdir_p(cache)
      tex = %(\\def\\PublicResume{}\\input{"#{File.basename(source)}"})
      out, status = Open3.capture2e(
        "pdflatex", "-interaction=nonstopmode", "-halt-on-error",
        "-output-directory=#{cache}", "-jobname=#{key}", tex,
        chdir: dir
      )
      unless status.success? && File.file?(pdf)
        Jekyll.logger.error "Resume:", "pdflatex failed:\n#{out.lines.last(20).join}"
        return nil
      end
      Dir[File.join(cache, "*")].each { |f| File.delete(f) unless f == pdf }
      Jekyll.logger.info "Resume:", "built #{File.basename(source)}"
      pdf
    rescue Errno::ENOENT
      Jekyll.logger.warn "Resume:", "pdflatex not found; install MacTeX or BasicTeX to build the resume."
      nil
    end

    def updated(site, source, given)
      return given if given.is_a?(Time)
      return given.to_time if given.is_a?(Date)
      return Jekyll::Utils.parse_date(given.to_s, "Invalid resume.updated in _config.yml.") if given

      folder = File.dirname(source)
      out, status = Open3.capture2("git", "-C", site.source, "log", "-1", "--format=%aI", "--", folder, err: File::NULL)
      status.success? && !out.strip.empty? ? Time.iso8601(out.strip).localtime : site.time
    rescue Errno::ENOENT, ArgumentError
      site.time
    end
  end
end
