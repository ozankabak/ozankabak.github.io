# frozen_string_literal: true

# Private files.
#
# _private/ is a git submodule that points to a private repository. It holds
# what I keep out of this public repository: unpublished posts, such as my
# writing guide, and the contact lines of my resume. Its folders mirror
# this repository's, so publishing a file means moving it to the same path
# here:
#
#   _private/_posts/       posts, with Turkish versions in _private/tr/_posts/
#   _private/_includes/    includes, such as figures
#   _private/assets/       images and other static files
#   _private/resume/       contact.tex, which the resume's .tex reads
#
# A clone without access to the private repository has an empty _private/,
# and so does the deploy workflow, which doesn't fetch submodules. Jekyll
# skips _private/ like every folder whose name starts with an underscore.
#
# In a local build that isn't a production build, this plugin adds the
# private posts to the site at their usual URLs, and makes the private
# includes and static files available to them, so I can read them in the
# preview. Lists show them like other posts, labeled "private"
# (`page.private`). Their dates and lists of updates come from the private
# repository's history, under the same rules as public posts (see
# git_dates.rb and post_updates.rb). A production build, or an empty
# _private/, adds nothing.

module PrivateFiles
  DIR = "_private"

  Jekyll::Hooks.register :site, :post_read do |site|
    next if Jekyll.env == "production"

    root = File.join(site.source, DIR)
    next unless File.directory?(File.join(root, "_posts"))

    includes = File.join(root, "_includes")
    site.includes_load_paths << includes if File.directory?(includes)

    Dir.glob("**/*", base: File.join(root, "assets")).sort.each do |rel|
      path = File.join(root, "assets", rel)
      next unless File.file?(path)

      site.static_files << Jekyll::StaticFile.new(site, root, File.join("/assets", File.dirname(rel)), File.basename(rel))
    end

    Dir.glob("{,*/}_posts/**/*.{md,markdown,html}", base: root).sort.each do |rel|
      doc = Jekyll::Document.new(File.join(root, rel), site: site, collection: site.posts)
      # Read it as if it sat at the same path in this repository, so front
      # matter defaults, languages and URLs work as for a public post.
      doc.instance_variable_set(:@relative_path, rel)
      doc.read
      doc.data["private"] = true
      doc.data["created"] ||= doc.date
      site.posts.docs << doc
    end
  end
end
