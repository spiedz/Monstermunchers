# 📝 Blog System Guide - MonsterMunchers

## 🎉 Automatic Index Generation

The blog index is now **automatically generated** from your markdown files! You no longer need to manually edit `index.json`.

---

## 🚀 Quick Start: Creating a New Blog Post

### Step 1: Create Your Markdown File

Create a new file in `public/blog/posts/`:

```
public/blog/posts/your-post-slug.md
```

### Step 2: Add Frontmatter & Content

```markdown
---
title: "Your Awesome Blog Post Title"
slug: "your-post-slug"
date: "2024-10-06"
author: "MonsterMunchers Team"
category: "Movie Lists"
tags: ["movies", "streaming", "recommendations"]
excerpt: "A compelling 1-2 sentence description that appears in search results and the blog listing."
featuredImage: "/blog/images/your-image.jpg"
---

# Your Main Heading

Write your introduction here...

## Section 1

Your content with **bold**, *italic*, and [links](https://example.com).

- Bullet points
- More bullets

1. Numbered lists
2. Work too

> Blockquotes for emphasis

## Conclusion

Wrap it up!
```

### Step 3: Generate Index & Build

Run one of these commands:

```bash
# Generate blog index only
npm run blog:index

# Generate index AND build the app
npm run build:blog

# Or do it manually
node generate-blog-index.js
npm run build
```

**That's it!** Your blog post is ready to deploy! 🎉

---

## 📋 Required Frontmatter Fields

| Field | Type | Description | Example |
|-------|------|-------------|---------|
| `title` | String | Post title (50-60 chars for SEO) | "Top 10 Horror Movies 2024" |
| `slug` | String | URL-friendly identifier (lowercase, hyphens) | "top-10-horror-movies-2024" |
| `date` | String | Publication date (YYYY-MM-DD) | "2024-10-06" |
| `author` | String | Author name | "MonsterMunchers Team" |
| `category` | String | Post category | "Movie Lists" |
| `tags` | Array | Keywords for search/filtering | ["horror", "movies", "2024"] |
| `excerpt` | String | Short description (150-160 chars) | "Discover the scariest..." |
| `featuredImage` | String | Image path (optional) | "/blog/images/horror.jpg" |

---

## 📂 Available Categories

- **News** - Announcements, updates, platform news
- **Movie Lists** - Top 10s, recommendations, rankings
- **Guides** - How-to articles, beginner guides
- **Reviews** - Movie/series reviews and critiques
- **Tips & Tricks** - Streaming tips, hidden features

*Feel free to create new categories!*

---

## 🎨 Markdown Features

The blog supports **GitHub Flavored Markdown (GFM)**:

### Text Formatting
```markdown
**Bold text**
*Italic text*
~~Strikethrough~~
`Inline code`
```

### Links & Images
```markdown
[Link text](https://example.com)
![Alt text](/blog/images/image.jpg)
```

### Lists
```markdown
- Unordered list
- Another item

1. Ordered list
2. Another item
```

### Quotes
```markdown
> This is a blockquote
> It can span multiple lines
```

### Code Blocks
````markdown
```javascript
const code = "highlighted code block";
```
````

### Tables
```markdown
| Column 1 | Column 2 |
|----------|----------|
| Data 1   | Data 2   |
```

### Horizontal Rules
```markdown
---
```

---

## 🖼️ Adding Featured Images

1. **Add image to:** `public/blog/images/your-image.jpg`
2. **Recommended sizes:**
   - 1200x630px (ideal for social sharing)
   - 800x400px (minimum)
3. **Formats:** JPG, PNG, WebP
4. **Reference in frontmatter:**
   ```yaml
   featuredImage: "/blog/images/your-image.jpg"
   ```

If no image is provided, a default placeholder will be used.

---

## 🛠️ NPM Scripts

| Command | Description |
|---------|-------------|
| `npm run blog:index` | Generate blog index from markdown files |
| `npm run build:blog` | Generate index + build app |
| `npm run build` | Build app (use after running blog:index) |
| `npm start` | Start development server |

---

## 📊 Automatic Features

The `generate-blog-index.js` script automatically:

✅ Scans all `.md` files in `public/blog/posts/`  
✅ Extracts frontmatter metadata  
✅ Calculates reading time (200 words/min)  
✅ Sorts posts by date (newest first)  
✅ Validates required fields  
✅ Generates `public/blog/index.json`  
✅ Shows summary with categories  

---

## 🎯 SEO Best Practices

### Title
- 50-60 characters
- Include main keyword
- Make it compelling and clickable

### Excerpt
- 150-160 characters
- Include keywords naturally
- Write like a meta description

### Tags
- 3-6 relevant tags
- Use lowercase
- Include variations (e.g., "movies", "films")

### Content
- **Minimum:** 800 words
- **Ideal:** 1500-2500 words
- Use headings (H2, H3) for structure
- Include internal links to movies/series
- Add images with alt text
- Write naturally, avoid keyword stuffing

### Internal Linking
```markdown
Check out [The Dark Knight](/movie/155) on MonsterMunchers!
Browse our [complete movie collection](/films).
```

---

## 📁 File Structure

```
streaming-app/
├── public/
│   └── blog/
│       ├── index.json          ← Auto-generated (don't edit manually!)
│       ├── posts/
│       │   ├── post-1.md
│       │   ├── post-2.md
│       │   └── ...
│       └── images/
│           ├── image-1.jpg
│           └── ...
├── generate-blog-index.js      ← Index generator script
└── BLOG_GUIDE.md              ← This file
```

---

## 🐛 Troubleshooting

### "Missing required fields" warning
**Solution:** Ensure all required frontmatter fields are present in your `.md` file.

### Blog post not appearing
**Solution:** 
1. Check the slug is unique
2. Run `npm run blog:index` again
3. Verify the `.md` file is in `public/blog/posts/`
4. Check for YAML syntax errors in frontmatter

### Featured image not loading
**Solution:**
1. Verify image exists in `public/blog/images/`
2. Check the path starts with `/blog/images/`
3. Ensure image format is supported (jpg, png, webp)

### Reading time is 0
**Solution:** Add more content! The script calculates based on word count.

---

## 📝 Example: Complete Blog Post

**File:** `public/blog/posts/netflix-hidden-gems-2024.md`

```markdown
---
title: "10 Netflix Hidden Gems You Need to Watch in 2024"
slug: "netflix-hidden-gems-2024"
date: "2024-10-06"
author: "MonsterMunchers Team"
category: "Movie Lists"
tags: ["netflix", "hidden gems", "movies", "2024", "recommendations"]
excerpt: "Tired of scrolling endlessly? Discover 10 incredible Netflix movies that flew under the radar but deserve your attention in 2024."
featuredImage: "/blog/images/netflix-gems-2024.jpg"
---

# 10 Netflix Hidden Gems You Need to Watch in 2024

Tired of the same old Netflix recommendations? We've dug deep to find 10 incredible movies that somehow slipped past most viewers' radars. These hidden gems deserve your attention!

## Why Hidden Gems Matter

While blockbusters get all the attention, some of the best storytelling happens in smaller, overlooked films...

## 1. [Movie Title]

**Genre:** Drama/Thriller  
**Why Watch:** Brief compelling description...

[Watch on MonsterMunchers](/movie/12345)

## 2. [Movie Title]

**Genre:** Sci-Fi  
**Why Watch:** Another great reason...

---

## Final Thoughts

These hidden gems prove that you don't need a massive budget to tell a great story. Which one will you watch first?

**Related Posts:**
- [Best Sci-Fi Movies 2024](/blog/best-scifi-2024)
- [Underrated Directors to Follow](/blog/underrated-directors)
```

---

## 🚀 Deployment Workflow

1. **Create** your markdown file
2. **Run** `npm run build:blog`
3. **Test** locally with `npm start`
4. **Deploy** the `build/` folder to your server
5. **Verify** at `https://monstermunchers.club/blog`

---

## 💡 Content Ideas

- Weekly "What to Watch This Weekend"
- Monthly "New Releases Roundup"
- Actor/Director spotlights
- Genre deep-dives (Horror, Sci-Fi, Romance)
- "Best of" lists (Best 2024 Movies, Best Netflix Shows)
- Streaming tips and tricks
- Behind-the-scenes content
- User-submitted reviews
- Comparison articles
- Holiday movie guides
- Award season predictions

---

## 📈 Success Metrics

Track these metrics to measure your blog's success:

- **Page views** per post
- **Time on page** (aim for 3+ minutes)
- **Bounce rate** (lower is better)
- **Social shares**
- **Internal link clicks**
- **Search rankings** for target keywords

---

## 🎉 You're All Set!

The blog system is now fully automated. Just create markdown files and run `npm run blog:index` - that's it!

**Questions?** Check the troubleshooting section or review the example posts in `public/blog/posts/`.

Happy blogging! 📝✨















